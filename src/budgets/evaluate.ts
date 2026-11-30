import { formatBytes } from '../format.js';
import type {
  AssetEntry,
  BudgetCheck,
  BudgetThresholds,
  CheckStatus,
  FileDelta,
  GlxrayConfig,
  PresetName,
  ReportDiff,
  ReportTotals,
  ScanReport,
  SceneSummary,
} from '../types.js';
import { BUDGET_PRESETS } from './presets.js';

function checkLimit(
  metric: string,
  label: string,
  actual: number,
  unit: BudgetCheck['unit'],
  warnLimit?: number,
  failLimit?: number,
  scope?: string,
  detail?: string,
): BudgetCheck {
  let status: CheckStatus = 'pass';
  if (failLimit !== undefined && actual > failLimit) {
    status = 'fail';
  } else if (warnLimit !== undefined && actual > warnLimit) {
    status = 'warn';
  }
  return {
    metric,
    label,
    actual,
    warnLimit,
    failLimit,
    unit,
    status,
    scope,
    detail,
  };
}

export function evaluateBudgets(
  totals: ReportTotals,
  presetName: PresetName,
  config?: GlxrayConfig,
  diff?: ReportDiff,
  entryScene?: SceneSummary,
): { budgets: BudgetCheck[]; status: CheckStatus; exitCode: 0 | 1; budgetScope: string } {
  const preset = BUDGET_PRESETS[presetName];
  const t: BudgetThresholds = {
    ...preset.thresholds,
    ...(config?.budgets ?? {}),
  };

  const scope = entryScene ? `scene:${entryScene.name}` : 'full-directory';
  const transferActual = entryScene ? entryScene.brotliBytes : totals.brotliBytes;
  const vramActual = entryScene ? entryScene.estVramBytes : totals.estVramBytes;

  const budgets: BudgetCheck[] = [];

  if (t.transferWarnBytes !== undefined || t.transferFailBytes !== undefined) {
    budgets.push(
      checkLimit(
        'brotliTransfer',
        'Brotli Transfer',
        transferActual,
        'bytes',
        t.transferWarnBytes,
        t.transferFailBytes,
        scope,
        !entryScene && totals.files > 10
          ? 'Measured across full directory (configure scenes/entryScene for lazy-loaded games)'
          : undefined,
      ),
    );
  }

  if (t.vramWarnBytes !== undefined || t.vramFailBytes !== undefined) {
    budgets.push(
      checkLimit(
        'estVram',
        'Est. Static Asset VRAM',
        vramActual,
        'bytes',
        t.vramWarnBytes,
        t.vramFailBytes,
        scope,
        vramActual > (t.vramFailBytes ?? Infinity)
          ? `Static texture/geometry VRAM exceeds ${preset.isHeuristic ? 'heuristic ' : ''}budget (excludes runtime RenderTargets/FBOs)`
          : undefined,
      ),
    );
  }

  if (t.diskFailBytes !== undefined) {
    budgets.push(
      checkLimit(
        'diskSize',
        'Total Disk Size',
        totals.diskBytes,
        'bytes',
        undefined,
        t.diskFailBytes,
        'full-directory',
      ),
    );
  }

  if (t.maxSingleFileBytes !== undefined) {
    budgets.push(
      checkLimit(
        'maxSingleFile',
        'Largest Single File',
        totals.maxSingleFileBytes,
        'bytes',
        undefined,
        t.maxSingleFileBytes,
        'full-directory',
      ),
    );
  }

  if (t.maxFiles !== undefined) {
    budgets.push(
      checkLimit(
        'fileCount',
        'Total File Count',
        totals.files,
        'count',
        undefined,
        t.maxFiles,
        'full-directory',
      ),
    );
  }

  if (t.maxTextureDimension !== undefined && totals.maxTextureDimension > 0) {
    budgets.push(
      checkLimit(
        'maxTextureDimension',
        'Max Texture Dimension',
        totals.maxTextureDimension,
        'px',
        t.maxTextureDimension,
        undefined,
        'full-directory',
        totals.maxTextureDimension > t.maxTextureDimension
          ? `Textures above ${t.maxTextureDimension}px risk slow upload & OOM on mobile`
          : undefined,
      ),
    );
  }

  if (t.maxTransferBaselineMs !== undefined) {
    budgets.push(
      checkLimit(
        'transferBaselineMs',
        'Est. Transfer Baseline',
        totals.estTransferBaselineMs,
        'ms',
        undefined,
        t.maxTransferBaselineMs,
        scope,
      ),
    );
  }

  // PR regression gates: NEVER silently pass if regression thresholds are configured without --compare!
  const hasRegressionGate =
    config?.maxTransferRegressionBytes !== undefined ||
    config?.maxVramRegressionBytes !== undefined;

  if (hasRegressionGate && !diff) {
    budgets.push({
      metric: 'compareBaselineMissing',
      label: 'PR Regression Baseline',
      actual: 0,
      unit: 'count',
      status: 'fail',
      scope: 'pr-diff',
      detail:
        'Regression budget configured (maxTransferRegressionBytes / maxVramRegressionBytes), but no --compare baseline report was supplied.',
    });
  }

  if (diff && config?.maxTransferRegressionBytes !== undefined) {
    budgets.push(
      checkLimit(
        'transferRegression',
        'PR Transfer Delta',
        Math.max(0, diff.brotliDeltaBytes),
        'bytes',
        undefined,
        config.maxTransferRegressionBytes,
        'pr-diff',
        diff.brotliDeltaBytes > config.maxTransferRegressionBytes
          ? `Transfer grew by +${formatBytes(diff.brotliDeltaBytes)} vs base`
          : undefined,
      ),
    );
  }

  if (diff && config?.maxVramRegressionBytes !== undefined) {
    budgets.push(
      checkLimit(
        'vramRegression',
        'PR VRAM Delta',
        Math.max(0, diff.vramDeltaBytes),
        'bytes',
        undefined,
        config.maxVramRegressionBytes,
        'pr-diff',
        diff.vramDeltaBytes > config.maxVramRegressionBytes
          ? `Est. Static Asset VRAM grew by +${formatBytes(diff.vramDeltaBytes)} vs base`
          : undefined,
      ),
    );
  }

  const hasFail = budgets.some((b) => b.status === 'fail');
  const hasWarn = budgets.some((b) => b.status === 'warn');
  const status: CheckStatus = hasFail ? 'fail' : hasWarn ? 'warn' : 'pass';
  const exitCode: 0 | 1 = hasFail ? 1 : 0;

  return { budgets, status, exitCode, budgetScope: scope };
}

export function computeReportDiff(
  currentTotals: ReportTotals,
  currentAssets: AssetEntry[],
  baseReport: ScanReport,
): ReportDiff {
  const baseByPath = new Map(baseReport.assets.map((a) => [a.path, a]));
  const currByPath = new Map(currentAssets.map((a) => [a.path, a]));
  const changes: FileDelta[] = [];

  for (const curr of currentAssets) {
    const prev = baseByPath.get(curr.path);
    if (!prev) {
      changes.push({
        path: curr.path,
        category: curr.category,
        status: 'added',
        diskDeltaBytes: curr.diskBytes,
        brotliDeltaBytes: curr.brotliBytes,
        vramDeltaBytes: curr.estVramBytes,
        currentBrotliBytes: curr.brotliBytes,
        currentVramBytes: curr.estVramBytes,
      });
    } else {
      const diskDelta = curr.diskBytes - prev.diskBytes;
      const brotliDelta = curr.brotliBytes - prev.brotliBytes;
      const vramDelta = curr.estVramBytes - prev.estVramBytes;
      if (diskDelta !== 0 || brotliDelta !== 0 || vramDelta !== 0) {
        changes.push({
          path: curr.path,
          category: curr.category,
          status: 'changed',
          diskDeltaBytes: diskDelta,
          brotliDeltaBytes: brotliDelta,
          vramDeltaBytes: vramDelta,
          currentBrotliBytes: curr.brotliBytes,
          currentVramBytes: curr.estVramBytes,
        });
      }
    }
  }

  for (const prev of baseReport.assets) {
    if (!currByPath.has(prev.path)) {
      changes.push({
        path: prev.path,
        category: prev.category,
        status: 'removed',
        diskDeltaBytes: -prev.diskBytes,
        brotliDeltaBytes: -prev.brotliBytes,
        vramDeltaBytes: -prev.estVramBytes,
        currentBrotliBytes: 0,
        currentVramBytes: 0,
      });
    }
  }

  changes.sort((a, b) => {
    const scoreA = Math.abs(a.vramDeltaBytes) + Math.abs(a.brotliDeltaBytes) * 4;
    const scoreB = Math.abs(b.vramDeltaBytes) + Math.abs(b.brotliDeltaBytes) * 4;
    return scoreB - scoreA;
  });

  return {
    baseGeneratedAt: baseReport.generatedAt,
    diskDeltaBytes: currentTotals.diskBytes - baseReport.totals.diskBytes,
    gzipDeltaBytes: currentTotals.gzipBytes - baseReport.totals.gzipBytes,
    brotliDeltaBytes: currentTotals.brotliBytes - baseReport.totals.brotliBytes,
    vramDeltaBytes: currentTotals.estVramBytes - baseReport.totals.estVramBytes,
    transferMsDelta:
      currentTotals.estTransferBaselineMs - baseReport.totals.estTransferBaselineMs,
    filesDelta: currentTotals.files - baseReport.totals.files,
    topChanges: changes.slice(0, 15),
  };
}
