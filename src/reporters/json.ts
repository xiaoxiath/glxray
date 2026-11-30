import type { CompactAgentReport, ScanReport } from '../types.js';

/**
 * Produces a concise (~2-4 KB typical) structured JSON report for AI Coding Agents
 * and CI scripts, including prescription details, slots, and prerequisites.
 */
export function toCompactAgentReport(report: ScanReport, top = 6): CompactAgentReport {
  type Offender = CompactAgentReport['topOffenders'][number];
  const offenders: Offender[] = [];

  for (const tex of report.textures) {
    if (tex.slot === 'dom-image') continue;
    offenders.push({
      target: tex.sourcePath,
      kind: tex.embeddedIn ? 'glb-texture' : 'texture',
      diskBytes: tex.diskBytes,
      estVramBytes: tex.estVramBytes,
      dims: `${tex.width}x${tex.height}`,
      format: tex.compression === 'uncompressed' ? tex.format : tex.compression,
    });
  }

  for (const asset of report.assets) {
    if (asset.category === 'texture') continue;
    // Avoid duplicating GLB embedded texture VRAM already broken out above
    if (asset.glb && asset.glb.embeddedTextures.length > 0) {
      offenders.push({
        target: `${asset.path} [mesh/anim]`,
        kind: 'glb',
        diskBytes: asset.diskBytes,
        brotliBytes: asset.brotliBytes,
        estVramBytes: asset.glb.geometryVramBytes,
      });
      continue;
    }
    offenders.push({
      target: asset.path,
      kind: asset.category,
      diskBytes: asset.diskBytes,
      brotliBytes: asset.brotliBytes,
      estVramBytes: asset.estVramBytes,
    });
  }

  offenders.sort(
    (a, b) =>
      b.estVramBytes +
      (b.brotliBytes ?? b.diskBytes) * 4 -
      (a.estVramBytes + (a.brotliBytes ?? a.diskBytes) * 4),
  );

  const compact: CompactAgentReport = {
    schemaVersion: report.schemaVersion,
    toolVersion: report.toolVersion,
    status: report.status,
    exitCode: report.exitCode,
    preset: report.preset,
    budgetScope: report.budgetScope,
    network: report.network.name,
    scanDurationMs: report.scanDurationMs,
    totals: {
      files: report.totals.files,
      unparsedCount: report.totals.unparsedCount,
      diskBytes: report.totals.diskBytes,
      gzipBytes: report.totals.gzipBytes,
      brotliBytes: report.totals.brotliBytes,
      estVramBytes: report.totals.estVramBytes,
      estTextureVramBytes: report.totals.estTextureVramBytes,
      estGeometryVramBytes: report.totals.estGeometryVramBytes,
      estVramFallbackMaxBytes:
        report.totals.estVramFallbackMaxBytes > report.totals.estVramBytes
          ? report.totals.estVramFallbackMaxBytes
          : undefined,
      estDomImageMemoryBytes:
        report.totals.estDomImageMemoryBytes > 0
          ? report.totals.estDomImageMemoryBytes
          : undefined,
      estTransferBaselineMs: report.totals.estTransferBaselineMs,
    },
    budgets: report.budgets.map((b) => ({
      metric: b.metric,
      status: b.status,
      actual: b.actual,
      limit: b.failLimit ?? b.warnLimit,
      unit: b.unit,
      scope: b.scope,
      detail: b.detail,
    })),
    scenes: report.scenes,
    topOffenders: offenders.slice(0, top),
    prescriptions: report.prescriptions.slice(0, top).map((p) => ({
      rule: p.rule,
      severity: p.severity,
      target: p.target,
      sourceTarget: p.sourceTarget,
      slots: p.slots,
      prerequisites: p.prerequisites,
      title: p.title,
      detail: p.detail,
      estSaveTransferBytes: p.estSaveTransferBytes,
      estSaveVramBytes: p.estSaveVramBytes,
      estSaveTransferMs: p.estSaveTransferMs,
      command: p.command,
    })),
    caveats: report.caveats,
  };

  if (report.unparsedAssets.length > 0) {
    compact.unparsedAssets = report.unparsedAssets.slice(0, 10);
  }

  if (report.remoteAssets.length > 0) {
    compact.remoteAssets = {
      count: report.remoteAssets.length,
      sample: report.remoteAssets.slice(0, 5).map((r) => ({ url: r.url, kind: r.kind })),
    };
  }

  if (report.diff) {
    compact.diff = {
      brotliDeltaBytes: report.diff.brotliDeltaBytes,
      vramDeltaBytes: report.diff.vramDeltaBytes,
      transferMsDelta: report.diff.transferMsDelta,
      topChanges: report.diff.topChanges.slice(0, top).map((c) => ({
        path: c.path,
        status: c.status,
        brotliDeltaBytes: c.brotliDeltaBytes,
        vramDeltaBytes: c.vramDeltaBytes,
      })),
    };
  }

  return compact;
}

export function renderCompactJson(report: ScanReport, top = 6): string {
  return JSON.stringify(toCompactAgentReport(report, top));
}

export function renderFullJson(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}
