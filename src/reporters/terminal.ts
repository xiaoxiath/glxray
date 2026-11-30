import pc from 'picocolors';
import {
  formatBytes,
  formatDeltaBytes,
  formatDeltaMs,
  formatMs,
} from '../format.js';
import type { CheckStatus, PrescriptionSeverity, ScanReport } from '../types.js';

function statusBadge(status: CheckStatus): string {
  if (status === 'pass') return pc.green('✓ PASS');
  if (status === 'warn') return pc.yellow('⚠ WARN');
  return pc.red('✗ FAIL');
}

function severityTag(sev: PrescriptionSeverity): string {
  if (sev === 'critical') return pc.bgRed(pc.white(' CRITICAL '));
  if (sev === 'high') return pc.red('[HIGH]');
  if (sev === 'medium') return pc.yellow('[MED]');
  return pc.cyan('[LOW]');
}

function bar(ratio: number, width = 16): string {
  const filled = Math.max(0, Math.min(width, Math.round(ratio * width)));
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

function padEnd(str: string, len: number): string {
  return str.length >= len ? str : str + ' '.repeat(len - str.length);
}

export function renderTerminalReport(report: ScanReport, top = 8): string {
  const lines: string[] = [];
  const { totals, network, preset } = report;

  lines.push('');
  lines.push(
    `${pc.bold(pc.cyan(`glxray v${report.toolVersion}`))} · ${pc.bold(report.targetDir)}  ${pc.dim(
      `[preset: ${preset} | ${network.name}]`,
    )}  ${pc.dim(`(${totals.files} files in ${(report.scanDurationMs / 1000).toFixed(2)}s)`)}`,
  );
  lines.push(
    `${pc.dim('Detected stack:')} ${report.engines.detected.join(', ')}${
      totals.ignoredSourceMaps > 0
        ? pc.dim(` · ignored ${totals.ignoredSourceMaps} .map file(s)`)
        : ''
    }`,
  );
  lines.push('');

  // Three ledgers + traffic-light budgets
  const transferBudget = report.budgets.find((b) => b.metric === 'brotliTransfer');
  const vramBudget = report.budgets.find((b) => b.metric === 'estVram');

  lines.push(pc.bold('  THREE LEDGERS'));
  lines.push(
    `  ${padEnd('Disk Size', 20)} ${pc.bold(padEnd(formatBytes(totals.diskBytes), 12))} ${pc.dim(
      `(${totals.files} logical assets)`,
    )}`,
  );
  lines.push(
    `  ${padEnd('Brotli Transfer', 20)} ${pc.bold(padEnd(formatBytes(totals.brotliBytes), 12))} ${
      transferBudget ? statusBadge(transferBudget.status) : ''
    }  ${pc.dim(
      `gzip ${formatBytes(totals.gzipBytes)} · est. ${formatMs(totals.estTransferBaselineMs)} @ ${network.name}`,
    )}`,
  );
  lines.push(
    `  ${padEnd('Static Asset VRAM', 20)} ${pc.bold(padEnd(formatBytes(totals.estVramBytes), 12))} ${
      vramBudget ? statusBadge(vramBudget.status) : ''
    }  ${pc.dim(
      `textures ${formatBytes(totals.estTextureVramBytes)} + geo ${formatBytes(totals.estGeometryVramBytes)} (scope: ${report.budgetScope}; excl. RenderTargets)`,
    )}`,
  );
  if (totals.estDomImageMemoryBytes > 0) {
    lines.push(
      `  ${padEnd('DOM Image RAM', 20)} ${pc.bold(padEnd(formatBytes(totals.estDomImageMemoryBytes), 12))} ${pc.dim(
        '(HTML/CSS <img> bitmap decode; excluded from WebGL VRAM)',
      )}`,
    );
  }
  if (report.unparsedAssets.length > 0) {
    lines.push(
      `  ${padEnd('Unparsed Assets', 20)} ${pc.yellow(padEnd(`${report.unparsedAssets.length} file(s)`, 12))} ${pc.yellow('⚠ WARN')}  ${pc.dim(
        report.unparsedAssets.slice(0, 2).map((u) => u.path).join(', '),
      )}`,
    );
  }

  // Additional budget rows (file count, single file, texture dim, PR regression)
  const extraBudgets = report.budgets.filter(
    (b) => b.metric !== 'brotliTransfer' && b.metric !== 'estVram' && b.status !== 'pass',
  );
  for (const b of extraBudgets) {
    const valStr =
      b.unit === 'bytes'
        ? formatBytes(b.actual)
        : b.unit === 'px'
          ? `${b.actual}px`
          : b.unit === 'ms'
            ? formatMs(b.actual)
            : String(b.actual);
    const lim = b.failLimit ?? b.warnLimit;
    const limStr =
      lim === undefined
        ? ''
        : b.unit === 'bytes'
          ? formatBytes(lim)
          : b.unit === 'px'
            ? `${lim}px`
            : b.unit === 'ms'
              ? formatMs(lim)
              : String(lim);
    lines.push(
      `  ${padEnd(b.label, 20)} ${pc.bold(padEnd(valStr, 12))} ${statusBadge(b.status)}  ${pc.dim(
        limStr ? `(limit: ${limStr})` : '',
      )}`,
    );
  }

  // PR Diff summary if --compare was provided
  if (report.diff) {
    lines.push('');
    lines.push(pc.bold('  DIFF VS BASELINE'));
    lines.push(
      `  Transfer (br): ${
        report.diff.brotliDeltaBytes > 0
          ? pc.red(formatDeltaBytes(report.diff.brotliDeltaBytes))
          : pc.green(formatDeltaBytes(report.diff.brotliDeltaBytes))
      }  |  Est. VRAM: ${
        report.diff.vramDeltaBytes > 0
          ? pc.red(formatDeltaBytes(report.diff.vramDeltaBytes))
          : pc.green(formatDeltaBytes(report.diff.vramDeltaBytes))
      }  |  Transfer Baseline: ${formatDeltaMs(report.diff.transferMsDelta)}`,
    );
  }

  // Category breakdown
  if (report.byCategory.length > 0) {
    lines.push('');
    lines.push(pc.bold('  BREAKDOWN BY CATEGORY (Transfer vs Est. VRAM)'));
    const maxTransfer = Math.max(1, ...report.byCategory.map((c) => c.brotliBytes));
    for (const cat of report.byCategory) {
      const ratio = cat.brotliBytes / maxTransfer;
      const vramCol = cat.estVramBytes > 0 ? pc.magenta(`VRAM ${formatBytes(cat.estVramBytes)}`) : pc.dim('-');
      lines.push(
        `  ${padEnd(cat.category, 12)} ${pc.cyan(bar(ratio, 14))} ${padEnd(
          formatBytes(cat.brotliBytes),
          10,
        )} ${pc.dim(`(${String(cat.count).padStart(3)} files)`)}  ${vramCol}`,
      );
    }
  }

  // Scene breakdown if configured
  if (report.scenes && report.scenes.length > 0) {
    lines.push('');
    lines.push(pc.bold('  SCENES BREAKDOWN'));
    for (const s of report.scenes) {
      lines.push(
        `  ${padEnd(s.name, 16)} ${padEnd(formatBytes(s.brotliBytes), 10)} br  ${pc.magenta(
          `VRAM ${formatBytes(s.estVramBytes)}`,
        )}  ${pc.dim(`(${s.files} files)`)}`,
      );
    }
  }

  // Top VRAM offenders (textures)
  const topTextures = report.textures.filter((t) => t.slot !== 'dom-image').slice(0, Math.min(top, 5));
  if (topTextures.length > 0) {
    lines.push('');
    lines.push(pc.bold('  TOP GPU VRAM TEXTURES (Disk -> GPU Expansion)'));
    for (const tex of topTextures) {
      const ratio = tex.diskBytes > 0 ? (tex.estVramBytes / tex.diskBytes).toFixed(1) : '0';
      const vramColor = tex.estVramBytes >= 20 * 1024 * 1024 ? pc.red : pc.yellow;
      lines.push(
        `  ${vramColor(padEnd(formatBytes(tex.estVramBytes), 10))} ${pc.dim(
          `<- ${padEnd(formatBytes(tex.diskBytes), 9)} (${ratio}x)`,
        )} ${tex.width}x${tex.height} ${tex.format.toUpperCase()}  ${tex.sourcePath}`,
      );
    }
  }

  // Remote asset URLs referenced in code (unaudited by offline scan)
  if (report.remoteAssets.length > 0) {
    lines.push('');
    lines.push(
      `${pc.bold('  REMOTE ASSET URLS DETECTED')} ${pc.dim(
        `(${report.remoteAssets.length} unaudited by static scan)`,
      )}`,
    );
    for (const r of report.remoteAssets.slice(0, 5)) {
      lines.push(`  ${pc.yellow(`[${r.kind}]`.padEnd(10))} ${r.url}`);
    }
    if (report.remoteAssets.length > 5) {
      lines.push(pc.dim(`  ... and ${report.remoteAssets.length - 5} more`));
    }
  }

  // Actionable prescriptions
  lines.push('');
  if (report.prescriptions.length === 0) {
    lines.push(pc.green('  ✓ No major asset bloat or VRAM issues detected.'));
  } else {
    const shown = report.prescriptions.slice(0, top);
    const totalSaveTransfer = report.prescriptions.reduce((s, p) => s + p.estSaveTransferBytes, 0);
    const totalSaveVram = report.prescriptions.reduce((s, p) => s + p.estSaveVramBytes, 0);
    lines.push(
      `${pc.bold(`  ACTIONABLE PRESCRIPTIONS`)} ${pc.dim(
        `(showing ${shown.length}/${report.prescriptions.length} · potential savings up to ${formatBytes(
          totalSaveTransfer,
        )} transfer, ${formatBytes(totalSaveVram)} VRAM)`,
      )}`,
    );
    for (const rx of shown) {
      const savings: string[] = [];
      if (rx.estSaveVramBytes > 0) savings.push(`-${formatBytes(rx.estSaveVramBytes)} VRAM`);
      if (rx.estSaveTransferBytes > 0) {
        savings.push(
          `-${formatBytes(rx.estSaveTransferBytes)} transfer (-${formatMs(rx.estSaveTransferMs)})`,
        );
      }
      lines.push('');
      lines.push(`  ${severityTag(rx.severity)} ${pc.bold(rx.title)}`);
      lines.push(`    ${pc.dim('Target:')} ${rx.target}`);
      lines.push(`    ${rx.detail}`);
      if (savings.length > 0) {
        lines.push(`    ${pc.green('Est. Save:')} ${pc.green(savings.join(' · '))}`);
      }
      if (rx.command) {
        lines.push(`    ${pc.dim('Run:')} ${pc.cyan(rx.command)}`);
      }
    }
  }

  // Caveats & Overall Verdict
  lines.push('');
  for (const caveat of report.caveats) {
    lines.push(pc.dim(`  * ${caveat}`));
  }
  lines.push('');
  lines.push(
    `  ${pc.bold('Overall Verdict:')} ${statusBadge(report.status)} ${pc.dim(
      `(exit code ${report.exitCode})`,
    )}`,
  );
  lines.push('');

  return lines.join('\n');
}
