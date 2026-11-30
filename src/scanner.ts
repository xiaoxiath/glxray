import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, posix, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants as zlibConstants, gzip } from 'node:zlib';
import { parseAudioBuffer } from './parsers/audio.js';
import { parseGlbBuffer, parseGltfBuffer } from './parsers/glb.js';
import { analyzeHtmlEntry, detectEngines } from './parsers/html.js';
import { analyzeTextureBuffer, isNonGpuWebIcon } from './parsers/texture.js';
import type {
  AssetCategory,
  AssetEntry,
  EngineDetection,
  GlxrayConfig,
  HtmlFinding,
  TextureInfo,
} from './types.js';

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);

const DEFAULT_IGNORED_DIRS = new Set(['node_modules', '.git', '.svn', '.hg']);

const ALREADY_COMPRESSED_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.mp3',
  '.ogg',
  '.opus',
  '.m4a',
  '.aac',
  '.woff2',
  '.zip',
  '.mp4',
  '.webm',
]);

const TEXTURE_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.bmp',
  '.ktx2',
  '.hdr',
  '.exr',
]);

const AUDIO_EXTS = new Set(['.wav', '.mp3', '.ogg', '.opus', '.m4a', '.aac', '.flac']);
const FONT_EXTS = new Set(['.woff2', '.woff', '.ttf', '.otf', '.eot']);

function toPosixPath(p: string): string {
  return p.split('\\').join('/');
}

function classifyExtension(ext: string): AssetCategory {
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs') return 'js';
  if (ext === '.css') return 'css';
  if (ext === '.wasm') return 'wasm';
  if (ext === '.html' || ext === '.htm') return 'html';
  if (ext === '.glb' || ext === '.gltf') return 'glb';
  if (TEXTURE_EXTS.has(ext)) return 'texture';
  if (AUDIO_EXTS.has(ext)) return 'audio';
  if (FONT_EXTS.has(ext)) return 'font';
  if (ext === '.data' || ext === '.pck' || ext === '.unityweb') return 'engine-data';
  return 'other';
}

interface RawFileGroup {
  logicalRelPath: string;
  primaryAbsPath: string;
  primaryEncoding: 'raw' | 'br' | 'gz';
  brAbsPath?: string;
  gzAbsPath?: string;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx]!);
    }
  }

  const workerCount = Math.min(limit, Math.max(1, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

export interface RawScanOutput {
  assets: AssetEntry[];
  textures: TextureInfo[];
  htmlFindings: HtmlFinding[];
  engines: EngineDetection;
  ignoredSourceMaps: number;
}

export async function scanBuildDirectory(
  targetDir: string,
  config?: GlxrayConfig,
): Promise<RawScanOutput> {
  const absRoot = resolve(targetDir);
  const rootStat = await stat(absRoot);
  if (!rootStat.isDirectory()) {
    throw new Error(`Target path is not a directory: ${targetDir}`);
  }

  const entries = await readdir(absRoot, { recursive: true, withFileTypes: true });
  const includeSourceMaps = Boolean(config?.includeSourceMaps);
  const extraIgnore = config?.ignore ?? [];

  let ignoredSourceMaps = 0;
  const groups = new Map<string, RawFileGroup>();

  for (const dirent of entries) {
    if (!dirent.isFile()) continue;
    const parentPath = dirent.parentPath ?? absRoot;
    const absPath = resolve(parentPath, dirent.name);
    const relPath = toPosixPath(relative(absRoot, absPath));

    const segments = relPath.split('/');
    if (segments.some((seg) => DEFAULT_IGNORED_DIRS.has(seg))) continue;
    if (dirent.name === '.DS_Store' || dirent.name === 'Thumbs.db') continue;
    if (extraIgnore.some((pat) => pat && relPath.includes(pat))) continue;

    if (!includeSourceMaps && relPath.endsWith('.map')) {
      ignoredSourceMaps++;
      continue;
    }

    // Group companion pre-compressed .br / .gz files under their logical asset path
    let logicalRelPath = relPath;
    let encoding: 'raw' | 'br' | 'gz' = 'raw';
    if (relPath.endsWith('.br') && relPath.length > 3) {
      logicalRelPath = relPath.slice(0, -3);
      encoding = 'br';
    } else if (relPath.endsWith('.gz') && relPath.length > 3) {
      logicalRelPath = relPath.slice(0, -3);
      encoding = 'gz';
    }

    let group = groups.get(logicalRelPath);
    if (!group) {
      group = {
        logicalRelPath,
        primaryAbsPath: absPath,
        primaryEncoding: encoding,
      };
      groups.set(logicalRelPath, group);
    }

    if (encoding === 'raw') {
      group.primaryAbsPath = absPath;
      group.primaryEncoding = 'raw';
    } else if (encoding === 'br') {
      group.brAbsPath = absPath;
      if (group.primaryEncoding === 'gz') {
        group.primaryAbsPath = absPath;
        group.primaryEncoding = 'br';
      }
    } else if (encoding === 'gz') {
      group.gzAbsPath = absPath;
    }
  }

  const htmlTexts: { path: string; text: string }[] = [];
  const jsSamples: string[] = [];

  const fileList = Array.from(groups.values());
  const assets = await mapWithConcurrency(fileList, 8, async (group): Promise<AssetEntry> => {
    const ext = extname(group.logicalRelPath).toLowerCase();
    const category = classifyExtension(ext);
    const primaryBuf = await readFile(group.primaryAbsPath);
    const sha256 = createHash('sha256').update(primaryBuf).digest('hex');

    const hasPrecompressedBr = Boolean(group.brAbsPath);
    const hasPrecompressedGz = Boolean(group.gzAbsPath);

    let diskBytes = primaryBuf.byteLength;
    let brotliBytes: number;
    let gzipBytes: number;

    if (group.primaryEncoding === 'br') {
      // Only a pre-compressed .br file exists (common in Unity WebGL production builds)
      brotliBytes = primaryBuf.byteLength;
      gzipBytes = group.gzAbsPath
        ? (await stat(group.gzAbsPath)).size
        : Math.round(primaryBuf.byteLength * 1.15);
      diskBytes = primaryBuf.byteLength;
    } else if (group.primaryEncoding === 'gz') {
      gzipBytes = primaryBuf.byteLength;
      brotliBytes = group.brAbsPath
        ? (await stat(group.brAbsPath)).size
        : Math.round(primaryBuf.byteLength * 0.88);
      diskBytes = primaryBuf.byteLength;
    } else {
      if (group.brAbsPath) {
        brotliBytes = (await stat(group.brAbsPath)).size;
      } else if (ALREADY_COMPRESSED_EXTS.has(ext) || primaryBuf.byteLength === 0) {
        brotliBytes = primaryBuf.byteLength;
      } else {
        const compressed = await brotliAsync(primaryBuf, {
          params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
        });
        brotliBytes = Math.min(primaryBuf.byteLength, compressed.byteLength);
      }

      if (group.gzAbsPath) {
        gzipBytes = (await stat(group.gzAbsPath)).size;
      } else if (ALREADY_COMPRESSED_EXTS.has(ext) || primaryBuf.byteLength === 0) {
        gzipBytes = primaryBuf.byteLength;
      } else {
        const compressed = await gzipAsync(primaryBuf, { level: 6 });
        gzipBytes = Math.min(primaryBuf.byteLength, compressed.byteLength);
      }
    }

    const entry: AssetEntry = {
      path: group.logicalRelPath,
      category,
      diskBytes,
      gzipBytes,
      brotliBytes,
      hasPrecompressedBr,
      hasPrecompressedGz,
      sha256,
      estVramBytes: 0,
    };

    if (group.primaryEncoding === 'raw') {
      if (category === 'texture') {
        const excluded = isNonGpuWebIcon(group.logicalRelPath, config?.excludeFromVram);
        const tex = analyzeTextureBuffer({
          buf: primaryBuf,
          name: group.logicalRelPath.split('/').pop() ?? group.logicalRelPath,
          sourcePath: group.logicalRelPath,
          ext,
        });
        if (tex) {
          tex.sha256 = sha256;
          entry.texture = tex;
          if (excluded) {
            entry.excludedFromVram = true;
            entry.estVramBytes = 0;
          } else {
            entry.estVramBytes = tex.estVramBytes;
          }
        }
      } else if (category === 'glb') {
        const glb =
          ext === '.glb'
            ? parseGlbBuffer(primaryBuf, group.logicalRelPath)
            : parseGltfBuffer(primaryBuf, group.logicalRelPath);
        if (glb) {
          entry.glb = glb;
          entry.estVramBytes = glb.totalVramBytes;
        }
      } else if (category === 'audio') {
        entry.audio = parseAudioBuffer(primaryBuf, ext);
      } else if (category === 'html') {
        htmlTexts.push({ path: group.logicalRelPath, text: primaryBuf.toString('utf8') });
      } else if (category === 'js' && jsSamples.length < 8) {
        // Sample first 64KB of entry/main JS files for lightweight engine detection
        jsSamples.push(primaryBuf.subarray(0, 65536).toString('utf8'));
      }
    }

    return entry;
  });

  // Associate external glTF image material slots with standalone textures (no double counting)
  const assetByPath = new Map(assets.map((a) => [a.path, a]));
  for (const asset of assets) {
    if (!asset.glb?.externalImageRefs.length) continue;
    const baseDir = dirname(asset.path);
    for (const ref of asset.glb.externalImageRefs) {
      const resolvedRel = posix.normalize(
        baseDir === '.' ? ref.uri : `${baseDir}/${ref.uri}`,
      );
      const target = assetByPath.get(resolvedRel);
      if (target?.texture && ref.slot !== 'unknown') {
        target.texture.slot = ref.slot;
      }
    }
  }

  // Collect all GPU-relevant textures (standalone non-excluded + GLB embedded)
  const textures: TextureInfo[] = [];
  for (const asset of assets) {
    if (asset.texture && !asset.excludedFromVram) {
      textures.push(asset.texture);
    }
    if (asset.glb?.embeddedTextures.length) {
      textures.push(...asset.glb.embeddedTextures);
    }
  }

  const largeWasmPaths = assets
    .filter((a) => a.category === 'wasm' && a.diskBytes >= 256 * 1024)
    .map((a) => a.path);

  const htmlFindings: HtmlFinding[] = htmlTexts.map((h) =>
    analyzeHtmlEntry(h.path, h.text, largeWasmPaths),
  );

  const engines = detectEngines(assets, jsSamples.join('\n'));

  assets.sort((a, b) => b.brotliBytes - a.brotliBytes);
  textures.sort((a, b) => b.estVramBytes - a.estVramBytes);

  return {
    assets,
    textures,
    htmlFindings,
    engines,
    ignoredSourceMaps,
  };
}
