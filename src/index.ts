import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { computeReportDiff, evaluateBudgets } from './budgets/evaluate.js';
import { BUDGET_PRESETS, NETWORK_PROFILES } from './budgets/presets.js';
import { calcTransferBaselineMs } from './format.js';
import { generatePrescriptions } from './rules/prescriptions.js';
import { scanBuildDirectory } from './scanner.js';
import type {
  AssetCategory,
  AssetEntry,
  CategorySummary,
  GlxrayConfig,
  NetworkProfileName,
  PresetName,
  ReportTotals,
  ScanOptions,
  ScanReport,
  SceneSummary,
} from './types.js';

export const TOOL_VERSION = '0.2.0';

export * from './types.js';
export { BUDGET_PRESETS, NETWORK_PROFILES, isValidPreset, isValidNetworkProfile } from './budgets/presets.js';
export { renderTerminalReport } from './reporters/terminal.js';
export { renderCompactJson, renderFullJson, toCompactAgentReport } from './reporters/json.js';
export { renderMarkdownReport, STICKY_COMMENT_MARKER } from './reporters/markdown.js';
export { renderHtmlReport } from './reporters/html.js';
export { formatBytes, formatDeltaBytes, formatMs } from './format.js';

function matchSimpleGlob(path: string, pattern: string): boolean {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '::GLOBSTAR::')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '.')
    .replace(/::GLOBSTAR::/g, '.*');
  return new RegExp(`^${escaped}$`, 'i').test(path);
}

function buildSceneSummaries(
  assets: AssetEntry[],
  sceneDefs?: Record<string, string[]>,
): SceneSummary[] | undefined {
  if (!sceneDefs || Object.keys(sceneDefs).length === 0) return undefined;
  const summaries: SceneSummary[] = [];
  for (const [name, patterns] of Object.entries(sceneDefs)) {
    let files = 0;
    let diskBytes = 0;
    let brotliBytes = 0;
    let estVramBytes = 0;
    for (const asset of assets) {
      if (patterns.some((pat) => matchSimpleGlob(asset.path, pat))) {
        files++;
        diskBytes += asset.diskBytes;
        brotliBytes += asset.brotliBytes;
        estVramBytes += asset.estVramBytes;
      }
    }
    summaries.push({ name, files, diskBytes, brotliBytes, estVramBytes });
  }
  return summaries;
}

export async function loadConfig(configPath?: string): Promise<GlxrayConfig | undefined> {
  const path = configPath ? resolve(configPath) : resolve(process.cwd(), 'glxray.config.json');
  try {
    const raw = await readFile(path, 'utf8');
    return JSON.parse(raw) as GlxrayConfig;
  } catch (err) {
    if (configPath) {
      throw new Error(
        `Failed to load config file "${configPath}": ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    return undefined;
  }
}

export async function loadCompareReport(reportPath: string): Promise<ScanReport> {
  const raw = await readFile(resolve(reportPath), 'utf8');
  const parsed = JSON.parse(raw) as ScanReport;
  if (!parsed || parsed.schemaVersion !== '1.0' || !Array.isArray(parsed.assets)) {
    throw new Error(`Invalid glxray baseline report JSON: ${reportPath}`);
  }
  return parsed;
}

export async function analyzeDirectory(options: ScanOptions): Promise<ScanReport> {
  const startedAt = performance.now();
  const config = options.config;
  const presetName: PresetName = options.preset ?? config?.preset ?? 'mobile-ios';
  const networkName: NetworkProfileName = options.network ?? config?.network ?? '4g-typical';
  const sourceRoot = options.sourceRoot ?? config?.sourceRoot;
  const network = NETWORK_PROFILES[networkName];

  const raw = await scanBuildDirectory(options.targetDir, config);

  const catMap = new Map<AssetCategory, CategorySummary>();
  let diskBytes = 0;
  let gzipBytes = 0;
  let brotliBytes = 0;
  let estTextureVramBytes = 0;
  let estGeometryVramBytes = 0;
  let estVramFallbackMaxBytes = 0;
  let estDomImageMemoryBytes = 0;
  let maxSingleFileBytes = 0;
  let estimatedBrotliCount = 0;

  for (const asset of raw.assets) {
    diskBytes += asset.diskBytes;
    gzipBytes += asset.gzipBytes;
    brotliBytes += asset.brotliBytes;
    if (asset.brotliSource === 'estimated-from-gzip') estimatedBrotliCount++;
    if (asset.diskBytes > maxSingleFileBytes) {
      maxSingleFileBytes = asset.diskBytes;
    }

    if (asset.domImageMemoryBytes) {
      estDomImageMemoryBytes += asset.domImageMemoryBytes;
    }

    if (asset.glb) {
      estGeometryVramBytes += asset.glb.geometryVramBytes;
      estVramFallbackMaxBytes += asset.glb.geometryVramBytes;
      for (const tex of asset.glb.embeddedTextures) {
        estTextureVramBytes += tex.estVramBytes;
        estVramFallbackMaxBytes += tex.estFallbackVramBytes ?? tex.estVramBytes;
      }
    } else if (asset.texture && !asset.excludedFromVram && asset.texture.slot !== 'dom-image') {
      estTextureVramBytes += asset.texture.estVramBytes;
      estVramFallbackMaxBytes += asset.texture.estFallbackVramBytes ?? asset.texture.estVramBytes;
    }

    const existing = catMap.get(asset.category) ?? {
      category: asset.category,
      count: 0,
      diskBytes: 0,
      gzipBytes: 0,
      brotliBytes: 0,
      estVramBytes: 0,
    };
    existing.count++;
    existing.diskBytes += asset.diskBytes;
    existing.gzipBytes += asset.gzipBytes;
    existing.brotliBytes += asset.brotliBytes;
    existing.estVramBytes += asset.estVramBytes;
    catMap.set(asset.category, existing);
  }

  const estVramBytes = estTextureVramBytes + estGeometryVramBytes;
  const maxTextureDimension = raw.textures.reduce(
    (max, t) => (t.slot === 'dom-image' ? max : Math.max(max, t.width, t.height)),
    0,
  );

  const scenes = buildSceneSummaries(raw.assets, config?.scenes);
  const entrySceneName = config?.entryScene ?? (scenes?.find((s) => s.name === 'boot') ? 'boot' : undefined);
  const entryScene = entrySceneName ? scenes?.find((s) => s.name === entrySceneName) : undefined;

  const transferForBaseline = entryScene ? entryScene.brotliBytes : brotliBytes;
  const totals: ReportTotals = {
    files: raw.assets.length,
    ignoredSourceMaps: raw.ignoredSourceMaps,
    unparsedCount: raw.unparsedAssets.length,
    estimatedBrotliCount,
    diskBytes,
    gzipBytes,
    brotliBytes,
    estVramBytes,
    estTextureVramBytes,
    estGeometryVramBytes,
    estVramFallbackMaxBytes,
    estDomImageMemoryBytes,
    maxTextureDimension,
    maxSingleFileBytes,
    estTransferBaselineMs: calcTransferBaselineMs(transferForBaseline, network),
    estTransferGzipBaselineMs: calcTransferBaselineMs(gzipBytes, network),
  };

  const byCategory = Array.from(catMap.values()).sort((a, b) => b.brotliBytes - a.brotliBytes);

  const diff = options.compareReport
    ? computeReportDiff(totals, raw.assets, options.compareReport)
    : undefined;

  const { budgets, status, exitCode, budgetScope } = evaluateBudgets(
    totals,
    presetName,
    config,
    diff,
    entryScene,
  );

  const maxTexDimLimit =
    config?.budgets?.maxTextureDimension ??
    BUDGET_PRESETS[presetName].thresholds.maxTextureDimension ??
    2048;

  const prescriptions = generatePrescriptions(
    raw.assets,
    raw.textures,
    raw.htmlFindings,
    network,
    maxTexDimLimit,
    raw.remoteAssets,
    sourceRoot,
  );

  const presetInfo = BUDGET_PRESETS[presetName];
  const caveats: string[] = [
    `Transfer time is a pure network baseline at ${network.label}; excludes JS/Wasm parse & instantiation, HTTP/2 concurrency variance, and GPU shader compilation.`,
    `Est. Static Asset VRAM estimates decoded texture + geometry buffers only (${raw.engines.is2dOnly ? '2D non-mipmapped RGBA8 for detected 2D engine' : 'RGBA8 + mipmaps for uncompressed 3D textures; block-accurate mip sum for KTX2'}) — excludes runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and live device peak.`,
  ];

  if (estVramFallbackMaxBytes > estVramBytes) {
    caveats.push(
      `KTX2 software RGBA8 fallback upper bound: ${(estVramFallbackMaxBytes / (1024 * 1024)).toFixed(1)} MB if target GPU lacks compressed texture support (desktop ETC1S may also transcode to 8 bpp BC7 instead of 4 bpp ETC2).`,
    );
  }
  if (raw.unparsedAssets.length > 0) {
    caveats.push(
      `${raw.unparsedAssets.length} asset(s) failed binary header parsing (${raw.unparsedAssets.slice(0, 3).map((u) => u.path).join(', ')}); their GPU VRAM is NOT included in totals.`,
    );
  }
  if (estimatedBrotliCount > 0) {
    caveats.push(
      `${estimatedBrotliCount} .gz-only asset(s) had Brotli transfer estimated as gzip × 0.88.`,
    );
  }
  if (raw.remoteAssets.length > 0) {
    caveats.push(
      `Detected ${raw.remoteAssets.length} hardcoded remote asset URL(s) in JS/HTML/JSON; remote CDN payloads are not fetched or counted in local totals.`,
    );
  }
  if (presetInfo.isHeuristic) {
    caveats.push(`Preset "${presetName}" uses community heuristic limits (${presetInfo.scopeNote})`);
  }
  if (raw.engines.opaqueContainers.length > 0) {
    caveats.push(
      `Opaque engine container(s) detected (${raw.engines.opaqueContainers.map((c) => c.path).join(', ')}): v0.2 checks outer delivery compression & platform budgets without unpacking Unity .data / Godot .pck internals.`,
    );
  }

  const scanDurationMs = Math.max(1, Math.round(performance.now() - startedAt));

  return {
    schemaVersion: '1.0',
    toolVersion: TOOL_VERSION,
    generatedAt: new Date().toISOString(),
    targetDir: options.targetDir,
    scanDurationMs,
    preset: presetName,
    budgetScope,
    network,
    status,
    exitCode,
    totals,
    byCategory,
    scenes,
    budgets,
    engines: raw.engines,
    htmlFindings: raw.htmlFindings,
    remoteAssets: raw.remoteAssets,
    unparsedAssets: raw.unparsedAssets,
    prescriptions,
    assets: raw.assets,
    textures: raw.textures,
    diff,
    caveats,
  };
}
