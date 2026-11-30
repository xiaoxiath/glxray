import {
  formatBytes,
  formatDeltaBytes,
  formatDeltaMs,
  formatMs,
} from '../format.js';
import type { CheckStatus, ScanReport } from '../types.js';

export const STICKY_COMMENT_MARKER = '<!-- glxray-report -->';

function statusEmoji(status: CheckStatus): string {
  if (status === 'pass') return '🟢 PASS';
  if (status === 'warn') return '🟡 WARN';
  return '🔴 FAIL';
}

function escapePipe(text: string): string {
  return text.replace(/\|/g, '\\|');
}

export function renderMarkdownReport(report: ScanReport, top = 8): string {
  const { totals, diff } = report;
  const lines: string[] = [
    STICKY_COMMENT_MARKER,
    `### 🩻 glxray Build Audit — ${statusEmoji(report.status)}`,
    '',
    `> **Preset**: \`${report.preset}\` · **Scope**: \`${report.budgetScope}\` · **Network**: \`${report.network.label}\` · **Files**: ${totals.files} · **Scan**: ${(report.scanDurationMs / 1000).toFixed(2)}s`,
    '',
    '| Metric | Current | Delta vs Base | Budget | Status |',
    '| :--- | ---: | ---: | ---: | :---: |',
  ];

  const transferBudget = report.budgets.find((b) => b.metric === 'brotliTransfer');
  const vramBudget = report.budgets.find((b) => b.metric === 'estVram');

  lines.push(
    `| **Disk Size** | ${formatBytes(totals.diskBytes)} | ${diff ? formatDeltaBytes(diff.diskDeltaBytes) : '—'} | — | — |`,
  );
  lines.push(
    `| **Brotli Transfer** | ${formatBytes(totals.brotliBytes)} | ${diff ? formatDeltaBytes(diff.brotliDeltaBytes) : '—'} | ${transferBudget?.failLimit ? formatBytes(transferBudget.failLimit) : '—'} | ${transferBudget ? statusEmoji(transferBudget.status) : '—'} |`,
  );
  lines.push(
    `| **Est. Static Asset VRAM**\\*\\* | **${formatBytes(totals.estVramBytes)}** | ${diff ? `**${formatDeltaBytes(diff.vramDeltaBytes)}**` : '—'} | ${vramBudget?.failLimit ? formatBytes(vramBudget.failLimit) : '—'} | ${vramBudget ? statusEmoji(vramBudget.status) : '—'} |`,
  );
  lines.push(
    `| **Est. Transfer Baseline**\\* | ${formatMs(totals.estTransferBaselineMs)} | ${diff ? formatDeltaMs(diff.transferMsDelta) : '—'} | — | — |`,
  );

  if (diff && diff.topChanges.length > 0) {
    lines.push('');
    lines.push('#### Changed Assets (Top Regressions / Deltas)');
    lines.push('| File | Change | Transfer Δ (br) | Est. VRAM Δ | Current VRAM |');
    lines.push('| :--- | :---: | ---: | ---: | ---: |');
    for (const c of diff.topChanges.slice(0, top)) {
      lines.push(
        `| \`${escapePipe(c.path)}\` | ${c.status} | ${formatDeltaBytes(c.brotliDeltaBytes)} | ${formatDeltaBytes(c.vramDeltaBytes)} | ${c.currentVramBytes > 0 ? formatBytes(c.currentVramBytes) : '—'} |`,
      );
    }
  }

  if (report.prescriptions.length > 0) {
    lines.push('');
    lines.push('#### Top Actionable Prescriptions');
    lines.push('| Severity | Target | Issue | Est. Savings |');
    lines.push('| :---: | :--- | :--- | :--- |');
    for (const rx of report.prescriptions.slice(0, 6)) {
      const saveParts: string[] = [];
      if (rx.estSaveVramBytes > 0) saveParts.push(`-${formatBytes(rx.estSaveVramBytes)} VRAM`);
      if (rx.estSaveTransferBytes > 0) {
        saveParts.push(`-${formatBytes(rx.estSaveTransferBytes)} transfer`);
      }
      lines.push(
        `| \`${rx.severity.toUpperCase()}\` | \`${escapePipe(rx.target)}\` | ${escapePipe(rx.title)} | ${saveParts.join(', ') || 'See detail'} |`,
      );
    }

    const seenCmds = new Set<string>();
    const withCommands = report.prescriptions
      .filter((p) => {
        if (!p.command || seenCmds.has(p.command)) return false;
        seenCmds.add(p.command);
        return true;
      })
      .slice(0, 5);
    if (withCommands.length > 0) {
      lines.push('');
      lines.push('<details>');
      lines.push('<summary>Copyable optimization commands</summary>');
      lines.push('');
      lines.push('```bash');
      for (const rx of withCommands) {
        lines.push(`# ${rx.target} (${rx.rule})`);
        lines.push(rx.command!);
      }
      lines.push('```');
      lines.push('</details>');
    }
  }

  if (report.unparsedAssets.length > 0) {
    lines.push('');
    lines.push(
      `> ⚠️ **Unparsed Assets**: ${report.unparsedAssets.length} file(s) failed header parsing (\`${report.unparsedAssets
        .slice(0, 3)
        .map((u) => escapePipe(u.path))
        .join('`, `')}\`) — their VRAM is excluded from totals.`,
    );
  }

  if (report.remoteAssets.length > 0) {
    const heavyCount = report.remoteAssets.filter((r) => r.kind === '3d' || r.kind === 'wasm').length;
    lines.push('');
    lines.push(
      `> ⚠️ **Unaudited Remote Assets**: Detected ${report.remoteAssets.length} hardcoded CDN/remote asset URL(s) (${heavyCount} 3D/Wasm) in JS/HTML/JSON — not counted in local \`dist/\` totals.`,
    );
  }

  lines.push('');
  lines.push(
    `<sub>* Pure network transfer baseline at ${report.network.label}; excludes JS/Wasm parsing and GPU shader compilation. ** Static texture & geometry VRAM estimate only (excludes runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and live device peak). Audited by <a href="https://www.npmjs.com/package/glxray">glxray</a> v${report.toolVersion}.</sub>`,
  );

  return lines.join('\n');
}
