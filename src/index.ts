import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { computeReportDiff, evaluateBudgets } from './budgets/evaluate.js';
import { BUDGET_PRESETS, NETWORK_PROFILES } from './budgets/presets.js';
import { calcTransferBaselineMs } from './format.js';
import { generatePrescriptions } from './rules/prescriptions.js';
import { scanBuildDirectory } from './scanner.js';
import type {
  AssetCategory,
  CategorySummary,
  GlxrayConfig,
  NetworkProfileName,
  PresetName,
  ReportTotals,
  ScanOptions,
  ScanReport,
} from './types.js';

export const TOOL_VERSION = '0.1.0';

export * from './types.js';
export { BUDGET_PRESETS, NETWORK_PROFILES, isValidPreset, isValidNetworkProfile } from './budgets/presets.js';
export { renderTerminalReport } from './reporters/terminal.js';
export { renderCompactJson, renderFullJson, toCompactAgentReport } from './reporters/json.js';
export { renderMarkdownReport, STICKY_COMMENT_MARKER } from './reporters/markdown.js';
export { renderHtmlReport } from './reporters/html.js';
export { formatBytes, formatDeltaBytes, formatMs } from './format.js';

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
  const network = NETWORK_PROFILES[networkName];

  const raw = await scanBuildDirectory(options.targetDir, config);

  // Aggregate by category
  const catMap = new Map<AssetCategory, CategorySummary>();
  let diskBytes = 0;
  let gzipBytes = 0;
  let brotliBytes = 0;
  let estTextureVramBytes = 0;
  let estGeometryVramBytes = 0;
  let maxSingleFileBytes = 0;

  for (const asset of raw.assets) {
    diskBytes += asset.diskBytes;
    gzipBytes += asset.gzipBytes;
    brotliBytes += asset.brotliBytes;
    if (asset.diskBytes > maxSingleFileBytes) {
      maxSingleFileBytes = asset.diskBytes;
    }

    if (asset.glb) {
      estGeometryVramBytes += asset.glb.geometryVramBytes;
      estTextureVramBytes += asset.glb.embeddedTextures.reduce((s, t) => s + t.estVramBytes, 0);
    } else if (asset.texture && !asset.excludedFromVram) {
      estTextureVramBytes += asset.texture.estVramBytes;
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
    (max, t) => Math.max(max, t.width, t.height),
    0,
  );

  const totals: ReportTotals = {
    files: raw.assets.length,
    ignoredSourceMaps: raw.ignoredSourceMaps,
    diskBytes,
    gzipBytes,
    brotliBytes,
    estVramBytes,
    estTextureVramBytes,
    estGeometryVramBytes,
    maxTextureDimension,
    maxSingleFileBytes,
    estTransferBaselineMs: calcTransferBaselineMs(brotliBytes, network),
    estTransferGzipBaselineMs: calcTransferBaselineMs(gzipBytes, network),
  };

  const byCategory = Array.from(catMap.values()).sort((a, b) => b.brotliBytes - a.brotliBytes);

  const diff = options.compareReport
    ? computeReportDiff(totals, raw.assets, options.compareReport)
    : undefined;

  const { budgets, status, exitCode } = evaluateBudgets(totals, presetName, config, diff);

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
  );

  const caveats: string[] = [
    `Transfer time is a pure network baseline at ${network.label}; excludes JS/Wasm parse & instantiation, HTTP/2 concurrency variance, and GPU shader compilation.`,
    'Est. Static Asset VRAM estimates decoded texture + geometry buffers only (RGBA8 + mipmaps for uncompressed images; block-accurate mip sum for KTX2) assuming all non-icon textures are loaded together — it does NOT measure live device peak VRAM (excludes runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and dynamic allocations).',
  ];

  if (raw.remoteAssets.length > 0) {
    caveats.push(
      `Detected ${raw.remoteAssets.length} hardcoded remote asset URL(s) in JS/HTML/JSON; remote CDN payloads are not fetched or counted in local Disk/Transfer/VRAM totals.`,
    );
  }

  if (raw.engines.opaqueContainers.length > 0) {
    caveats.push(
      `Opaque engine container(s) detected (${raw.engines.opaqueContainers
        .map((c) => c.path)
        .join(', ')}): v0.1 checks outer compression & platform budgets only without unpacking Unity .data / Godot .pck internals.`,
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
    network,
    status,
    exitCode,
    totals,
    byCategory,
    budgets,
    engines: raw.engines,
    htmlFindings: raw.htmlFindings,
    remoteAssets: raw.remoteAssets,
    prescriptions,
    assets: raw.assets,
    textures: raw.textures,
    diff,
    caveats,
  };
}
