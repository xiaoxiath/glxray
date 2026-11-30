import type { ScanReport } from '../types.js';

interface TreemapDatum {
  id: string;
  label: string;
  path: string;
  category: string;
  disk: number;
  transfer: number;
  vram: number;
  meta: string;
}

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return ch;
    }
  });
}

function buildTreemapData(report: ScanReport): TreemapDatum[] {
  const items: TreemapDatum[] = [];

  for (const asset of report.assets) {
    if (asset.glb && asset.glb.embeddedTextures.length > 0) {
      // Break out embedded textures and remaining GLB geometry/overhead for crystal-clear VRAM X-ray
      const embeddedDiskSum = asset.glb.embeddedTextures.reduce((s, t) => s + t.diskBytes, 0);
      const nonTexDisk = Math.max(0, asset.diskBytes - embeddedDiskSum);
      const scaleBr = asset.diskBytes > 0 ? asset.brotliBytes / asset.diskBytes : 1;

      if (nonTexDisk > 0 || asset.glb.geometryVramBytes > 0) {
        items.push({
          id: `${asset.path}#geometry`,
          label: `${asset.path.split('/').pop()} (mesh)`,
          path: `${asset.path} [geometry & scene]`,
          category: 'glb',
          disk: nonTexDisk,
          transfer: Math.round(nonTexDisk * scaleBr),
          vram: asset.glb.geometryVramBytes,
          meta: `${asset.glb.triangleCount.toLocaleString()} tris · ${
            asset.glb.hasDraco ? 'Draco' : asset.glb.hasMeshopt ? 'Meshopt' : 'Uncompressed mesh'
          }`,
        });
      }

      for (const tex of asset.glb.embeddedTextures) {
        items.push({
          id: tex.sourcePath,
          label: tex.name,
          path: tex.sourcePath,
          category: 'glb-texture',
          disk: tex.diskBytes,
          transfer: Math.round(tex.diskBytes * scaleBr),
          vram: tex.estVramBytes,
          meta: `${tex.width}x${tex.height} ${tex.format.toUpperCase()} [${tex.slot}] · ${tex.vramFormula}`,
        });
      }
      continue;
    }

    const meta = asset.texture
      ? `${asset.texture.width}x${asset.texture.height} ${asset.texture.format.toUpperCase()} · ${asset.texture.vramFormula}`
      : asset.audio
        ? `${asset.audio.format.toUpperCase()}${asset.audio.durationSec ? ` · ${asset.audio.durationSec}s` : ''}`
        : asset.glb
          ? `${asset.glb.triangleCount.toLocaleString()} tris`
          : asset.category.toUpperCase();

    items.push({
      id: asset.path,
      label: asset.path.split('/').pop() ?? asset.path,
      path: asset.path,
      category: asset.category,
      disk: asset.diskBytes,
      transfer: asset.brotliBytes,
      vram: asset.estVramBytes,
      meta,
    });
  }

  return items;
}

/**
 * Generates a 100% self-contained, zero-CDN offline HTML report with
 * interactive Dual-View Squarified Treemap (Transfer / Disk / GPU VRAM).
 */
export function renderHtmlReport(report: ScanReport): string {
  const payload = {
    meta: {
      toolVersion: report.toolVersion,
      generatedAt: report.generatedAt,
      targetDir: report.targetDir,
      preset: report.preset,
      network: report.network,
      status: report.status,
      scanDurationMs: report.scanDurationMs,
      engines: report.engines.detected,
    },
    totals: report.totals,
    budgets: report.budgets,
    prescriptions: report.prescriptions.slice(0, 20),
    caveats: report.caveats,
    items: buildTreemapData(report),
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>glxray Report — ${escapeHtml(report.targetDir)}</title>
<style>
  :root {
    --bg: #0b0f17;
    --surface: #131926;
    --surface-2: #1a2233;
    --border: #253047;
    --text: #e6edf7;
    --muted: #8b9bb4;
    --pass: #22c55e;
    --warn: #f59e0b;
    --fail: #ef4444;
    --accent: #38bdf8;
    --vram: #f43f5e;
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: #f6f8fb;
      --surface: #ffffff;
      --surface-2: #f0f4fa;
      --border: #d8e1ee;
      --text: #0f172a;
      --muted: #475569;
      --accent: #0284c7;
      --vram: #e11d48;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    line-height: 1.5;
  }
  .wrap { max-width: 1180px; margin: 0 auto; }
  header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 20px;
  }
  .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
  .brand span { color: var(--accent); font-family: var(--mono); }
  .meta-line { font-size: 13px; color: var(--muted); font-family: var(--mono); }
  .badge {
    display: inline-block; padding: 3px 10px; border-radius: 999px;
    font-size: 12px; font-weight: 700; font-family: var(--mono); text-transform: uppercase;
  }
  .badge-pass { background: rgba(34,197,94,0.16); color: var(--pass); border: 1px solid rgba(34,197,94,0.4); }
  .badge-warn { background: rgba(245,158,11,0.16); color: var(--warn); border: 1px solid rgba(245,158,11,0.4); }
  .badge-fail { background: rgba(239,68,68,0.18); color: var(--fail); border: 1px solid rgba(239,68,68,0.45); }

  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px;
  }
  .card-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .card-val { font-size: 24px; font-weight: 700; font-family: var(--mono); margin: 4px 0; }
  .card-sub { font-size: 12px; color: var(--muted); font-family: var(--mono); }

  .panel {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 16px; margin-bottom: 20px;
  }
  .panel-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 12px;
  }
  .panel-title { font-size: 15px; font-weight: 700; margin: 0; }
  .tabs { display: inline-flex; background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 3px; gap: 3px; }
  .tab {
    border: 0; background: transparent; color: var(--muted); font-size: 13px; font-weight: 600;
    padding: 6px 12px; border-radius: 6px; cursor: pointer; font-family: var(--sans);
  }
  .tab.active { background: var(--accent); color: #fff; }
  .tab.active[data-mode="vram"] { background: var(--vram); }

  .treemap-box { position: relative; width: 100%; height: 420px; border-radius: 8px; overflow: hidden; background: var(--surface-2); }
  svg { width: 100%; height: 100%; display: block; }
  .tile rect { stroke: var(--bg); stroke-width: 1.5; transition: opacity 0.12s; cursor: pointer; }
  .tile:hover rect { opacity: 0.85; stroke: #fff; stroke-width: 2; }
  .tile text { pointer-events: none; fill: #fff; font-family: var(--mono); text-shadow: 0 1px 2px rgba(0,0,0,0.65); }

  .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; font-size: 12px; color: var(--muted); }
  .legend-item { display: inline-flex; align-items: center; gap: 6px; }
  .swatch { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

  .tooltip {
    position: fixed; z-index: 99; pointer-events: none; display: none;
    background: #0f172a; color: #f8fafc; border: 1px solid #334155;
    border-radius: 8px; padding: 10px 12px; font-size: 12px; max-width: 380px;
    box-shadow: 0 10px 28px rgba(0,0,0,0.45); font-family: var(--mono);
  }
  .rx-list { display: grid; gap: 10px; }
  .rx {
    background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 12px 14px;
  }
  .rx-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px; }
  .sev { font-size: 11px; font-weight: 700; font-family: var(--mono); padding: 2px 7px; border-radius: 4px; text-transform: uppercase; }
  .sev-critical { background: rgba(239,68,68,0.22); color: #f87171; }
  .sev-high { background: rgba(249,115,22,0.2); color: #fb923c; }
  .sev-medium { background: rgba(245,158,11,0.2); color: #fbbf24; }
  .sev-low { background: rgba(56,189,248,0.18); color: #38bdf8; }
  .rx-title { font-weight: 600; font-size: 14px; }
  .rx-target { font-size: 12px; color: var(--muted); font-family: var(--mono); word-break: break-all; }
  .rx-detail { font-size: 13px; margin: 6px 0; }
  .rx-save { font-size: 12px; font-family: var(--mono); color: var(--pass); font-weight: 600; }
  .cmd-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .cmd {
    flex: 1; background: var(--bg); border: 1px solid var(--border); border-radius: 6px;
    padding: 6px 10px; font-family: var(--mono); font-size: 12px; overflow-x: auto; white-space: nowrap;
  }
  .copy-btn {
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    border-radius: 6px; padding: 6px 10px; font-size: 12px; cursor: pointer;
  }
  .copy-btn:hover { border-color: var(--accent); }
  footer { font-size: 12px; color: var(--muted); margin-top: 16px; }
  footer ul { margin: 6px 0 0 18px; padding: 0; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="brand"><span>glxray</span> Build X-Ray Report</div>
      <div class="meta-line" id="meta-line"></div>
    </div>
    <div id="verdict-badge"></div>
  </header>

  <section class="cards" id="cards"></section>

  <section class="panel">
    <div class="panel-head">
      <h2 class="panel-title" id="treemap-title">Asset Treemap</h2>
      <div class="tabs" role="tablist">
        <button class="tab active" data-mode="vram">Static Asset VRAM</button>
        <button class="tab" data-mode="transfer">Transfer (Brotli)</button>
        <button class="tab" data-mode="disk">Disk Size</button>
      </div>
    </div>
    <div class="treemap-box" id="treemap-box">
      <svg id="treemap-svg"></svg>
    </div>
    <div class="legend" id="legend"></div>
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2 class="panel-title">Actionable Prescriptions</h2>
    </div>
    <div class="rx-list" id="rx-list"></div>
  </section>

  <footer>
    <strong>Methodology &amp; Caveats</strong>
    <ul id="caveats"></ul>
  </footer>
</div>
<div class="tooltip" id="tooltip"></div>

<script>
const DATA = ${escapeJsonForScript(payload)};

const COLORS = {
  'glb-texture': '#e11d48',
  texture: '#f97316',
  glb: '#8b5cf6',
  wasm: '#0ea5e9',
  js: '#3b82f6',
  audio: '#10b981',
  'engine-data': '#ec4899',
  css: '#06b6d4',
  font: '#6366f1',
  html: '#64748b',
  other: '#475569',
};

function fmtBytes(b) {
  const abs = Math.abs(b);
  if (abs >= 1048576) return (b / 1048576).toFixed(abs >= 104857600 ? 1 : 2) + ' MB';
  if (abs >= 1024) return (b / 1024).toFixed(abs >= 102400 ? 0 : 1) + ' KB';
  return Math.round(b) + ' B';
}
function fmtMs(ms) {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : Math.round(ms) + 'ms';
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// Header & cards
document.getElementById('meta-line').textContent =
  DATA.meta.targetDir + ' · preset: ' + DATA.meta.preset + ' · ' + DATA.meta.network.label +
  ' · ' + DATA.totals.files + ' files (' + (DATA.meta.scanDurationMs / 1000).toFixed(2) + 's)';
document.getElementById('verdict-badge').innerHTML =
  '<span class="badge badge-' + DATA.meta.status + '">' + DATA.meta.status + '</span>';

const tBudget = DATA.budgets.find(b => b.metric === 'brotliTransfer');
const vBudget = DATA.budgets.find(b => b.metric === 'estVram');
document.getElementById('cards').innerHTML = [
  {
    label: 'Disk Size',
    val: fmtBytes(DATA.totals.diskBytes),
    sub: DATA.totals.files + ' logical assets'
  },
  {
    label: 'Brotli Transfer',
    val: fmtBytes(DATA.totals.brotliBytes),
    sub: 'gzip ' + fmtBytes(DATA.totals.gzipBytes) + (tBudget && tBudget.failLimit ? ' · limit ' + fmtBytes(tBudget.failLimit) : ''),
    status: tBudget ? tBudget.status : null
  },
  {
    label: 'Est. Static Asset VRAM',
    val: fmtBytes(DATA.totals.estVramBytes),
    sub: 'tex ' + fmtBytes(DATA.totals.estTextureVramBytes) + ' + geo ' + fmtBytes(DATA.totals.estGeometryVramBytes) + ' (excl. RenderTargets)' + (vBudget && vBudget.failLimit ? ' · limit ' + fmtBytes(vBudget.failLimit) : ''),
    status: vBudget ? vBudget.status : null
  },
  {
    label: 'Est. Transfer Baseline*',
    val: fmtMs(DATA.totals.estTransferBaselineMs),
    sub: DATA.meta.network.name + ' (network only)'
  }
].map(c => '<div class="card"><div class="card-label">' + c.label +
  (c.status ? ' <span class="badge badge-' + c.status + '" style="float:right;padding:1px 7px;font-size:10px">' + c.status + '</span>' : '') +
  '</div><div class="card-val">' + c.val + '</div><div class="card-sub">' + c.sub + '</div></div>').join('');

// Squarified Treemap layout (Bruls et al.)
function squarify(items, x, y, w, h) {
  const valid = items.filter(d => d.val > 0).sort((a, b) => b.val - a.val);
  const total = valid.reduce((s, d) => s + d.val, 0);
  if (!valid.length || total <= 0 || w <= 0 || h <= 0) return [];
  const scale = (w * h) / total;
  const nodes = valid.map(d => ({ ...d, area: d.val * scale }));
  const rects = [];

  function worst(row, side) {
    if (!row.length) return Infinity;
    const sum = row.reduce((s, d) => s + d.area, 0);
    const maxA = Math.max(...row.map(d => d.area));
    const minA = Math.min(...row.map(d => d.area));
    const s2 = side * side;
    return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
  }

  let rx = x, ry = y, rw = w, rh = h;
  let i = 0;
  while (i < nodes.length) {
    const side = Math.min(rw, rh);
    const row = [nodes[i++]];
    while (i < nodes.length) {
      const next = [...row, nodes[i]];
      if (worst(next, side) <= worst(row, side)) {
        row.push(nodes[i++]);
      } else break;
    }
    const rowArea = row.reduce((s, d) => s + d.area, 0);
    if (rw >= rh) {
      const colW = rowArea / rh;
      let cy = ry;
      for (const d of row) {
        const ch = d.area / colW;
        rects.push({ ...d, x: rx, y: cy, w: colW, h: ch });
        cy += ch;
      }
      rx += colW; rw -= colW;
    } else {
      const rowH = rowArea / rw;
      let cx = rx;
      for (const d of row) {
        const cw = d.area / rowH;
        rects.push({ ...d, x: cx, y: ry, w: cw, h: rowH });
        cx += cw;
      }
      ry += rowH; rh -= rowH;
    }
  }
  return rects;
}

let currentMode = DATA.totals.estVramBytes > 0 ? 'vram' : 'transfer';
const svg = document.getElementById('treemap-svg');
const tooltip = document.getElementById('tooltip');

function renderTreemap() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === currentMode);
  });
  const box = document.getElementById('treemap-box');
  const W = Math.max(320, box.clientWidth);
  const H = box.clientHeight;
  const mapped = DATA.items.map(it => ({ ...it, val: it[currentMode] || 0 })).filter(it => it.val > 0);
  const totalVal = mapped.reduce((s, d) => s + d.val, 0);
  const titleMap = { vram: 'Est. Static Asset VRAM Treemap (Textures + Geometry)', transfer: 'Brotli Transfer Treemap', disk: 'Disk Size Treemap' };
  document.getElementById('treemap-title').textContent = titleMap[currentMode] + ' (' + fmtBytes(totalVal) + ')';

  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  if (!mapped.length) {
    svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="#94a3b8" font-size="14">No GPU VRAM assets detected in this directory. Switch to Transfer or Disk view.</text>';
    return;
  }

  const rects = squarify(mapped, 0, 0, W, H);
  const usedCats = new Set();
  svg.innerHTML = rects.map((r, idx) => {
    usedCats.add(r.category);
    const fill = COLORS[r.category] || COLORS.other;
    const pct = ((r.val / totalVal) * 100).toFixed(1);
    const showLabel = r.w > 78 && r.h > 34;
    const showSub = r.w > 78 && r.h > 50;
    const maxChars = Math.max(4, Math.floor((r.w - 12) / 7));
    const lbl = r.label.length > maxChars ? r.label.slice(0, maxChars - 1) + '…' : r.label;
    return '<g class="tile" data-idx="' + idx + '">' +
      '<rect x="' + r.x.toFixed(1) + '" y="' + r.y.toFixed(1) + '" width="' + Math.max(0, r.w).toFixed(1) + '" height="' + Math.max(0, r.h).toFixed(1) + '" fill="' + fill + '" rx="3" />' +
      (showLabel ? '<text x="' + (r.x + 7).toFixed(1) + '" y="' + (r.y + 18).toFixed(1) + '" font-size="12" font-weight="600">' + esc(lbl) + '</text>' : '') +
      (showSub ? '<text x="' + (r.x + 7).toFixed(1) + '" y="' + (r.y + 34).toFixed(1) + '" font-size="11" opacity="0.9">' + fmtBytes(r.val) + ' (' + pct + '%)</text>' : '') +
      '</g>';
  }).join('');

  document.getElementById('legend').innerHTML = Array.from(usedCats).map(c =>
    '<span class="legend-item"><span class="swatch" style="background:' + (COLORS[c] || COLORS.other) + '"></span>' + esc(c) + '</span>'
  ).join('');

  svg.querySelectorAll('.tile').forEach(el => {
    const r = rects[Number(el.dataset.idx)];
    el.addEventListener('mousemove', e => {
      tooltip.style.display = 'block';
      tooltip.style.left = Math.min(window.innerWidth - 390, e.clientX + 14) + 'px';
      tooltip.style.top = Math.min(window.innerHeight - 150, e.clientY + 14) + 'px';
      tooltip.innerHTML =
        '<div style="font-weight:700;margin-bottom:4px;word-break:break-all">' + esc(r.path) + '</div>' +
        '<div>Disk: ' + fmtBytes(r.disk) + ' · Transfer(br): ' + fmtBytes(r.transfer) + '</div>' +
        '<div style="color:#fb7185;font-weight:700">Static VRAM: ' + fmtBytes(r.vram) + '</div>' +
        '<div style="color:#94a3b8;margin-top:4px">' + esc(r.meta) + '</div>';
    });
    el.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });
  });
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => { currentMode = btn.dataset.mode; renderTreemap(); });
});
window.addEventListener('resize', renderTreemap);
renderTreemap();

// Prescriptions
const rxList = document.getElementById('rx-list');
if (!DATA.prescriptions.length) {
  rxList.innerHTML = '<div style="color:var(--pass);font-weight:600">No major asset bloat or VRAM issues detected.</div>';
} else {
  rxList.innerHTML = DATA.prescriptions.map((rx, idx) => {
    const saves = [];
    if (rx.estSaveVramBytes > 0) saves.push('-' + fmtBytes(rx.estSaveVramBytes) + ' VRAM');
    if (rx.estSaveTransferBytes > 0) saves.push('-' + fmtBytes(rx.estSaveTransferBytes) + ' transfer (-' + fmtMs(rx.estSaveTransferMs) + ')');
    return '<div class="rx">' +
      '<div class="rx-top"><span class="sev sev-' + rx.severity + '">' + rx.severity + '</span><span class="rx-title">' + esc(rx.title) + '</span></div>' +
      '<div class="rx-target">' + esc(rx.target) + '</div>' +
      '<div class="rx-detail">' + esc(rx.detail) + '</div>' +
      (saves.length ? '<div class="rx-save">Est. Save: ' + saves.join(' · ') + '</div>' : '') +
      (rx.command ? '<div class="cmd-row"><code class="cmd">' + esc(rx.command) + '</code><button class="copy-btn" data-cmd="' + idx + '">Copy</button></div>' : '') +
      '</div>';
  }).join('');

  rxList.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = DATA.prescriptions[Number(btn.dataset.cmd)].command;
      navigator.clipboard?.writeText(cmd);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
    });
  });
}

document.getElementById('caveats').innerHTML = DATA.caveats.map(c => '<li>' + esc(c) + '</li>').join('');
</script>
</body>
</html>`;
}
