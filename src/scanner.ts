import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, posix, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants as zlibConstants, gzip } from 'node:zlib';
import { parseAudioBuffer } from './parsers/audio.js';
import { parseGlbBuffer, parseGltfBuffer } from './parsers/glb.js';
import { analyzeHtmlEntry, detectEngines } from './parsers/html.js';
import {
  analyzeTextureBuffer,
  calcUncompressedVramBytes,
  isNonGpuWebIcon,
} from './parsers/texture.js';
import type {
  AssetCategory,
  AssetEntry,
  BrotliSource,
  EngineDetection,
  GlxrayConfig,
  HtmlFinding,
  RemoteAssetKind,
  RemoteAssetRef,
  TextureInfo,
  UnparsedAsset,
} from './types.js';

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);

const DEFAULT_IGNORED_DIRS = new Set(['node_modules', '.git', '.svn', '.hg']);
const MAX_CONCURRENCY = 8;
const MAX_INFLIGHT_BYTES = 64 * 1024 * 1024; // 64 MB memory cap for concurrent file buffers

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

const REMOTE_ASSET_URL_RE =
  /["'`](https?:\/\/[^\s"'`<>\\]{6,300}?\.(glb|gltf|ktx2|hdr|exr|wasm|png|jpe?g|webp|avif|mp3|ogg|wav|mp4|webm)(?:[?#][^\s"'`<>\\]*)?)["'`]/gi;

const IGNORED_REMOTE_HOSTS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  'example.com',
  'example.org',
  'example.net',
  'w3.org',
  'schema.org',
  'github.com',
  'npmjs.org',
  'developer.mozilla.org',
  // Engine SDK built-in default fallback URLs bundled inside vendor chunks
  'assets.babylonjs.com',
  'cdn.babylonjs.com',
  'playground.babylonjs.com',
];

const DOM_IMG_REF_RE = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
const CSS_URL_REF_RE = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;

function classifyRemoteKind(ext: string): RemoteAssetKind {
  const e = ext.toLowerCase();
  if (e === 'glb' || e === 'gltf' || e === 'ktx2' || e === 'hdr' || e === 'exr') return '3d';
  if (e === 'wasm') return 'wasm';
  if (e === 'mp3' || e === 'ogg' || e === 'wav') return 'audio';
  if (e === 'mp4' || e === 'webm') return 'video';
  return 'texture';
}

function isIgnoredRemoteUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith('.example') || host.endsWith('.local') || host.endsWith('.invalid')) {
      return true;
    }
    return IGNORED_REMOTE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return true;
  }
}

function collectRemoteAssetUrls(
  text: string,
  sourceRelPath: string,
  map: Map<string, { kind: RemoteAssetKind; refs: Set<string> }>,
): void {
  const slice = text.length > 4_000_000 ? text.slice(0, 4_000_000) : text;
  for (const match of slice.matchAll(REMOTE_ASSET_URL_RE)) {
    const url = match[1];
    const ext = match[2];
    if (!url || !ext || url.includes('${') || isIgnoredRemoteUrl(url)) continue;
    const existing = map.get(url);
    if (existing) {
      existing.refs.add(sourceRelPath);
    } else if (map.size < 100) {
      map.set(url, { kind: classifyRemoteKind(ext), refs: new Set([sourceRelPath]) });
    }
  }
}

function extractDomImageRefs(text: string, isCss: boolean, refs: Set<string>): void {
  const re = isCss ? CSS_URL_REF_RE : DOM_IMG_REF_RE;
  for (const match of text.matchAll(re)) {
    const raw = match[1]?.trim();
    if (!raw || raw.startsWith('data:') || /^https?:\/\//i.test(raw)) continue;
    const clean = raw.split(/[?#]/)[0]?.replace(/^\.?\//, '');
    if (clean) refs.add(clean.toLowerCase());
  }
}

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
  estimatedBytes: number;
  brAbsPath?: string;
  gzAbsPath?: string;
}

/**
 * Concurrency pool bounded by BOTH worker count and in-flight buffer bytes,
 * preventing memory spikes on large multi-hundred-MB WebGL builds.
 */
async function mapWithByteBudget<T, R>(
  items: T[],
  getBytes: (item: T) => number,
  maxWorkers: number,
  maxInFlightBytes: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;
  let activeCount = 0;
  let inFlightBytes = 0;

  return new Promise<R[]>((resolveAll, rejectAll) => {
    let settled = false;

    const launch = () => {
      if (settled) return;
      if (nextIdx >= items.length && activeCount === 0) {
        settled = true;
        resolveAll(results);
        return;
      }

      while (nextIdx < items.length && activeCount < maxWorkers) {
        const item = items[nextIdx]!;
        const cost = Math.max(1, getBytes(item));
        // Always allow at least 1 task even if a single file exceeds maxInFlightBytes
        if (activeCount > 0 && inFlightBytes + cost > maxInFlightBytes) {
          break;
        }
        const idx = nextIdx++;
        activeCount++;
        inFlightBytes += cost;

        fn(item)
          .then((res) => {
            results[idx] = res;
            activeCount--;
            inFlightBytes -= cost;
            launch();
          })
          .catch((err) => {
            if (!settled) {
              settled = true;
              rejectAll(err);
            }
          });
      }
    };

    launch();
  });
}

export interface RawScanOutput {
  assets: AssetEntry[];
  textures: TextureInfo[];
  htmlFindings: HtmlFinding[];
  remoteAssets: RemoteAssetRef[];
  unparsedAssets: UnparsedAsset[];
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
        estimatedBytes: 0,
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

  const fileList = Array.from(groups.values());
  // Lightweight stat pass so byte-budgeted worker pool knows file sizes upfront
  await Promise.all(
    fileList.map(async (g) => {
      g.estimatedBytes = (await stat(g.primaryAbsPath)).size;
    }),
  );

  const htmlTexts: { path: string; text: string }[] = [];
  const jsSamples: string[] = [];
  const remoteUrlMap = new Map<string, { kind: RemoteAssetKind; refs: Set<string> }>();
  const domImageRefs = new Set<string>();
  const unparsedAssets: UnparsedAsset[] = [];

  const assets = await mapWithByteBudget(
    fileList,
    (g) => g.estimatedBytes,
    MAX_CONCURRENCY,
    MAX_INFLIGHT_BYTES,
    async (group): Promise<AssetEntry> => {
      const ext = extname(group.logicalRelPath).toLowerCase();
      const category = classifyExtension(ext);
      const primaryBuf = await readFile(group.primaryAbsPath);
      const sha256 = createHash('sha256').update(primaryBuf).digest('hex');

      const hasPrecompressedBr = Boolean(group.brAbsPath);
      const hasPrecompressedGz = Boolean(group.gzAbsPath);

      let diskBytes = primaryBuf.byteLength;
      let brotliBytes: number;
      let gzipBytes: number;
      let brotliSource: BrotliSource = 'measured';

      if (group.primaryEncoding === 'br') {
        brotliBytes = primaryBuf.byteLength;
        brotliSource = 'precompressed';
        gzipBytes = group.gzAbsPath
          ? (await stat(group.gzAbsPath)).size
          : Math.round(primaryBuf.byteLength * 1.15);
        diskBytes = primaryBuf.byteLength;
      } else if (group.primaryEncoding === 'gz') {
        gzipBytes = primaryBuf.byteLength;
        if (group.brAbsPath) {
          brotliBytes = (await stat(group.brAbsPath)).size;
          brotliSource = 'precompressed';
        } else {
          brotliBytes = Math.round(primaryBuf.byteLength * 0.88);
          brotliSource = 'estimated-from-gzip';
        }
        diskBytes = primaryBuf.byteLength;
      } else {
        if (group.brAbsPath) {
          brotliBytes = (await stat(group.brAbsPath)).size;
          brotliSource = 'precompressed';
        } else if (ALREADY_COMPRESSED_EXTS.has(ext) || primaryBuf.byteLength === 0) {
          brotliBytes = primaryBuf.byteLength;
          brotliSource = 'measured';
        } else {
          const compressed = await brotliAsync(primaryBuf, {
            params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
          });
          brotliBytes = Math.min(primaryBuf.byteLength, compressed.byteLength);
          brotliSource = 'measured';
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
        brotliSource,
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
            withMipmaps: config?.mipmaps !== false,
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
          } else {
            unparsedAssets.push({
              path: group.logicalRelPath,
              category,
              reason: `Failed to parse ${ext || 'image'} header; VRAM excluded from totals`,
            });
          }
        } else if (category === 'glb') {
          const glb =
            ext === '.glb'
              ? parseGlbBuffer(primaryBuf, group.logicalRelPath)
              : parseGltfBuffer(primaryBuf, group.logicalRelPath);
          if (glb) {
            entry.glb = glb;
            entry.estVramBytes = glb.totalVramBytes;
          } else {
            unparsedAssets.push({
              path: group.logicalRelPath,
              category,
              reason: `Invalid or truncated ${ext} container; geometry & embedded texture VRAM excluded`,
            });
          }
        } else if (category === 'audio') {
          entry.audio = parseAudioBuffer(primaryBuf, ext);
        } else if (category === 'html') {
          const text = primaryBuf.toString('utf8');
          htmlTexts.push({ path: group.logicalRelPath, text });
          extractDomImageRefs(text, false, domImageRefs);
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (category === 'css') {
          const text = primaryBuf.toString('utf8');
          extractDomImageRefs(text, true, domImageRefs);
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (category === 'js') {
          const text = primaryBuf.toString('utf8');
          if (jsSamples.length < 8) {
            jsSamples.push(text.slice(0, 65536));
          }
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (ext === '.json' && primaryBuf.byteLength <= 2 * 1024 * 1024) {
          collectRemoteAssetUrls(primaryBuf.toString('utf8'), group.logicalRelPath, remoteUrlMap);
        }
      }

      return entry;
    },
  );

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

  // Mark standalone images directly referenced by HTML <img> or CSS url() as dom-image:
  // track decoded bitmap RAM separately (no mipmaps) and exclude from WebGL GPU VRAM!
  if (domImageRefs.size > 0) {
    for (const asset of assets) {
      if (!asset.texture || asset.texture.slot !== 'standalone') continue;
      const lowerPath = asset.path.toLowerCase();
      const baseName = lowerPath.split('/').pop() ?? lowerPath;
      for (const ref of domImageRefs) {
        if (lowerPath === ref || lowerPath.endsWith(`/${ref}`) || baseName === ref) {
          asset.texture.slot = 'dom-image';
          const decoded = calcUncompressedVramBytes(
            asset.texture.width,
            asset.texture.height,
            4,
            false,
          );
          asset.texture.mipLevels = 1;
          asset.texture.estVramBytes = decoded.bytes;
          asset.texture.vramFormula = 'DOM RGBA8 decoded bitmap (no mipmaps; excluded from WebGL VRAM)';
          asset.domImageMemoryBytes = decoded.bytes;
          asset.estVramBytes = 0;
          break;
        }
      }
    }
  }

  const engines = detectEngines(assets, jsSamples.join('\n'));

  // 2D-only engines (PixiJS / Phaser) do not generate mipmaps by default
  if (engines.is2dOnly && config?.mipmaps === undefined) {
    for (const asset of assets) {
      if (
        asset.texture &&
        asset.texture.compression === 'uncompressed' &&
        asset.texture.slot !== 'dom-image' &&
        !asset.excludedFromVram
      ) {
        const base = calcUncompressedVramBytes(asset.texture.width, asset.texture.height, 4, false);
        asset.texture.mipLevels = 1;
        asset.texture.estVramBytes = base.bytes;
        asset.texture.vramFormula = 'RGBA8 2D sprite (32 bpp, no mipmaps)';
        asset.estVramBytes = base.bytes;
      }
    }
  }

  // Collect all analyzed textures (non-excluded standalone + GLB embedded)
  const textures: TextureInfo[] = [];
  for (const asset of assets) {
    if (asset.texture && !asset.excludedFromVram) {
      textures.push(asset.texture);
    }
    if (asset.glb?.embeddedTextures.length) {
      textures.push(...asset.glb.embeddedTextures);
    }
  }

  const remoteKindRank: Record<RemoteAssetKind, number> = {
    '3d': 5,
    wasm: 4,
    video: 3,
    texture: 2,
    audio: 1,
  };
  const remoteAssets: RemoteAssetRef[] = Array.from(remoteUrlMap.entries())
    .map(([url, info]) => ({
      url,
      kind: info.kind,
      referencedBy: Array.from(info.refs).slice(0, 5),
    }))
    .sort((a, b) => remoteKindRank[b.kind] - remoteKindRank[a.kind] || a.url.localeCompare(b.url))
    .slice(0, 50);

  const largeWasmPaths = assets
    .filter((a) => a.category === 'wasm' && a.diskBytes >= 256 * 1024)
    .map((a) => a.path);

  const htmlFindings: HtmlFinding[] = htmlTexts.map((h) =>
    analyzeHtmlEntry(h.path, h.text, largeWasmPaths),
  );

  assets.sort((a, b) => b.brotliBytes - a.brotliBytes);
  textures.sort((a, b) => b.estVramBytes - a.estVramBytes);

  return {
    assets,
    textures,
    htmlFindings,
    remoteAssets,
    unparsedAssets,
    engines,
    ignoredSourceMaps,
  };
}
