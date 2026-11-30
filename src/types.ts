export type AssetCategory =
  | 'js'
  | 'css'
  | 'wasm'
  | 'html'
  | 'glb'
  | 'texture'
  | 'audio'
  | 'font'
  | 'engine-data'
  | 'other';

export type TextureSlot =
  | 'baseColor'
  | 'normal'
  | 'metallicRoughness'
  | 'occlusion'
  | 'emissive'
  | 'environment'
  | 'dom-image'
  | 'standalone'
  | 'unknown';

export type TextureCompression =
  | 'uncompressed'
  | 'ktx2-uastc'
  | 'ktx2-etc1s'
  | 'ktx2-vkformat'
  | 'hdr-float';

export interface TextureInfo {
  name: string;
  sourcePath: string;
  embeddedIn?: string;
  slot: TextureSlot;
  format: string;
  compression: TextureCompression;
  width: number;
  height: number;
  mipLevels: number;
  faces: number;
  layers: number;
  hasAlpha?: boolean;
  diskBytes: number;
  estVramBytes: number;
  estFallbackVramBytes?: number;
  vramBpp: number;
  vramFormula: string;
  sha256?: string;
}

export interface GlbInfo {
  extensionsUsed: string[];
  extensionsRequired: string[];
  hasDraco: boolean;
  hasMeshopt: boolean;
  hasKtx2: boolean;
  hasWebp: boolean;
  meshCount: number;
  primitiveCount: number;
  vertexCount: number;
  triangleCount: number;
  morphTargetCount: number;
  instancingCount: number;
  animationCount: number;
  geometryDiskBytes: number;
  animationDiskBytes: number;
  geometryVramBytes: number;
  embeddedTextures: TextureInfo[];
  totalVramBytes: number;
  externalImageRefs: { uri: string; slot: TextureSlot }[];
}

export interface AudioInfo {
  format: 'wav' | 'mp3' | 'ogg' | 'm4a' | 'flac' | 'other';
  sampleRate?: number;
  channels?: number;
  bitDepth?: number;
  durationSec?: number;
  isUncompressedPcm: boolean;
}

export type BrotliSource = 'precompressed' | 'measured' | 'estimated-from-gzip';

export interface AssetEntry {
  path: string;
  category: AssetCategory;
  diskBytes: number;
  gzipBytes: number;
  brotliBytes: number;
  brotliSource: BrotliSource;
  hasPrecompressedBr: boolean;
  hasPrecompressedGz: boolean;
  sha256: string;
  excludedFromVram?: boolean;
  estVramBytes: number;
  domImageMemoryBytes?: number;
  texture?: TextureInfo;
  glb?: GlbInfo;
  audio?: AudioInfo;
}

export interface UnparsedAsset {
  path: string;
  category: AssetCategory;
  reason: string;
}

export interface SceneSummary {
  name: string;
  files: number;
  diskBytes: number;
  brotliBytes: number;
  estVramBytes: number;
}

export interface HtmlFinding {
  file: string;
  blockingScripts: string[];
  preloadedHrefs: string[];
  missingWasmPreloads: string[];
}

export type RemoteAssetKind = '3d' | 'wasm' | 'texture' | 'audio' | 'video';

export interface RemoteAssetRef {
  url: string;
  kind: RemoteAssetKind;
  referencedBy: string[];
}

export type DetectedEngine =
  | 'three'
  | 'babylon'
  | 'unity-webgl'
  | 'godot-web'
  | 'pixi'
  | 'phaser'
  | 'playcanvas'
  | 'generic-webgl';

export interface OpaqueContainerInfo {
  path: string;
  engine: 'unity-webgl' | 'godot-web';
  diskBytes: number;
  brotliBytes: number;
}

export interface EngineDetection {
  detected: DetectedEngine[];
  opaqueContainers: OpaqueContainerInfo[];
  is2dOnly: boolean;
}

export type NetworkProfileName = 'fast-4g' | '4g-typical' | 'slow-4g' | 'wifi';

export interface NetworkProfile {
  name: NetworkProfileName;
  label: string;
  bandwidthBps: number;
  rttMs: number;
}

export type PresetName =
  | 'mobile-ios'
  | 'youtube-playables'
  | 'crazygames-mobile'
  | 'poki'
  | 'playable-ad';

export interface BudgetThresholds {
  transferWarnBytes?: number;
  transferFailBytes?: number;
  vramWarnBytes?: number;
  vramFailBytes?: number;
  diskFailBytes?: number;
  maxSingleFileBytes?: number;
  maxFiles?: number;
  maxTextureDimension?: number;
  maxTransferBaselineMs?: number;
}

export interface BudgetPreset {
  name: PresetName;
  label: string;
  description: string;
  isHeuristic: boolean;
  sourceUrl?: string;
  scopeNote: string;
  thresholds: BudgetThresholds;
}

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface BudgetCheck {
  metric: string;
  label: string;
  actual: number;
  warnLimit?: number;
  failLimit?: number;
  unit: 'bytes' | 'count' | 'px' | 'ms';
  status: CheckStatus;
  scope?: string;
  detail?: string;
}

export type PrescriptionSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface Prescription {
  id: string;
  rule: string;
  severity: PrescriptionSeverity;
  target: string;
  sourceTarget?: string;
  slots?: string[];
  prerequisites?: string[];
  title: string;
  detail: string;
  estSaveTransferBytes: number;
  estSaveVramBytes: number;
  estSaveTransferMs: number;
  command?: string;
}

export interface CategorySummary {
  category: AssetCategory;
  count: number;
  diskBytes: number;
  gzipBytes: number;
  brotliBytes: number;
  estVramBytes: number;
}

export interface ReportTotals {
  files: number;
  ignoredSourceMaps: number;
  unparsedCount: number;
  estimatedBrotliCount: number;
  diskBytes: number;
  gzipBytes: number;
  brotliBytes: number;
  estVramBytes: number;
  estTextureVramBytes: number;
  estGeometryVramBytes: number;
  estVramFallbackMaxBytes: number;
  estDomImageMemoryBytes: number;
  maxTextureDimension: number;
  maxSingleFileBytes: number;
  estTransferBaselineMs: number;
  estTransferGzipBaselineMs: number;
}

export interface FileDelta {
  path: string;
  category: AssetCategory;
  status: 'added' | 'removed' | 'changed';
  diskDeltaBytes: number;
  brotliDeltaBytes: number;
  vramDeltaBytes: number;
  currentBrotliBytes: number;
  currentVramBytes: number;
}

export interface ReportDiff {
  baseGeneratedAt?: string;
  diskDeltaBytes: number;
  gzipDeltaBytes: number;
  brotliDeltaBytes: number;
  vramDeltaBytes: number;
  transferMsDelta: number;
  filesDelta: number;
  topChanges: FileDelta[];
}

export interface ScanReport {
  schemaVersion: '1.0';
  toolVersion: string;
  generatedAt: string;
  targetDir: string;
  scanDurationMs: number;
  preset: PresetName;
  budgetScope: string;
  network: NetworkProfile;
  status: CheckStatus;
  exitCode: 0 | 1;
  totals: ReportTotals;
  byCategory: CategorySummary[];
  scenes?: SceneSummary[];
  budgets: BudgetCheck[];
  engines: EngineDetection;
  htmlFindings: HtmlFinding[];
  remoteAssets: RemoteAssetRef[];
  unparsedAssets: UnparsedAsset[];
  prescriptions: Prescription[];
  assets: AssetEntry[];
  textures: TextureInfo[];
  diff?: ReportDiff;
  caveats: string[];
}

export interface CompactAgentReport {
  schemaVersion: '1.0';
  toolVersion: string;
  status: CheckStatus;
  exitCode: 0 | 1;
  preset: PresetName;
  budgetScope: string;
  network: string;
  scanDurationMs: number;
  totals: {
    files: number;
    unparsedCount: number;
    diskBytes: number;
    gzipBytes: number;
    brotliBytes: number;
    estVramBytes: number;
    estTextureVramBytes: number;
    estGeometryVramBytes: number;
    estVramFallbackMaxBytes?: number;
    estDomImageMemoryBytes?: number;
    estTransferBaselineMs: number;
  };
  budgets: {
    metric: string;
    status: CheckStatus;
    actual: number;
    limit?: number;
    unit: string;
    scope?: string;
    detail?: string;
  }[];
  scenes?: SceneSummary[];
  topOffenders: {
    target: string;
    kind: string;
    diskBytes: number;
    brotliBytes?: number;
    estVramBytes: number;
    dims?: string;
    format?: string;
  }[];
  prescriptions: {
    rule: string;
    severity: PrescriptionSeverity;
    target: string;
    sourceTarget?: string;
    slots?: string[];
    prerequisites?: string[];
    title: string;
    detail: string;
    estSaveTransferBytes: number;
    estSaveVramBytes: number;
    estSaveTransferMs: number;
    command?: string;
  }[];
  unparsedAssets?: UnparsedAsset[];
  remoteAssets?: {
    count: number;
    sample: { url: string; kind: RemoteAssetKind }[];
  };
  diff?: {
    brotliDeltaBytes: number;
    vramDeltaBytes: number;
    transferMsDelta: number;
    topChanges: {
      path: string;
      status: string;
      brotliDeltaBytes: number;
      vramDeltaBytes: number;
    }[];
  };
  caveats: string[];
}

export interface GlxrayConfig {
  preset?: PresetName;
  network?: NetworkProfileName;
  sourceRoot?: string;
  mipmaps?: boolean;
  scenes?: Record<string, string[]>;
  entryScene?: string;
  budgets?: Partial<BudgetThresholds>;
  ignore?: string[];
  excludeFromVram?: string[];
  includeSourceMaps?: boolean;
  maxVramRegressionBytes?: number;
  maxTransferRegressionBytes?: number;
}

export interface ScanOptions {
  targetDir: string;
  preset?: PresetName;
  network?: NetworkProfileName;
  sourceRoot?: string;
  config?: GlxrayConfig;
  compareReport?: ScanReport;
  top?: number;
}
