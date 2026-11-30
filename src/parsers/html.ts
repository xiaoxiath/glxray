import type { AssetEntry, DetectedEngine, EngineDetection, HtmlFinding } from '../types.js';

const SCRIPT_TAG_RE = /<script\b([^>]*)>/gi;
const LINK_TAG_RE = /<link\b([^>]*)>/gi;

function getAttr(attrs: string, name: string): string | undefined {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = attrs.match(re);
  return m?.[1] ?? m?.[2] ?? m?.[3];
}

function hasBoolAttr(attrs: string, name: string): boolean {
  return new RegExp(`\\b${name}(?:\\s*=|\\s|$)`, 'i').test(attrs);
}

export function analyzeHtmlEntry(
  relPath: string,
  htmlText: string,
  largeWasmPaths: string[],
): HtmlFinding {
  const blockingScripts: string[] = [];
  const preloadedHrefs: string[] = [];

  for (const match of htmlText.matchAll(SCRIPT_TAG_RE)) {
    const attrs = match[1] ?? '';
    const src = getAttr(attrs, 'src');
    if (!src) continue;
    const type = (getAttr(attrs, 'type') ?? '').toLowerCase();
    const isDeferred =
      hasBoolAttr(attrs, 'defer') ||
      hasBoolAttr(attrs, 'async') ||
      type === 'module' ||
      type === 'importmap';
    if (!isDeferred) {
      blockingScripts.push(src);
    }
  }

  for (const match of htmlText.matchAll(LINK_TAG_RE)) {
    const attrs = match[1] ?? '';
    const rel = (getAttr(attrs, 'rel') ?? '').toLowerCase();
    const href = getAttr(attrs, 'href');
    if (href && (rel === 'preload' || rel === 'modulepreload')) {
      preloadedHrefs.push(href);
    }
  }

  const normalizedPreloads = preloadedHrefs.map((h) => h.replace(/^\.?\//, '').toLowerCase());
  const missingWasmPreloads = largeWasmPaths.filter((wasmPath) => {
    const lower = wasmPath.toLowerCase();
    const base = lower.split('/').pop() ?? lower;
    return !normalizedPreloads.some((p) => p.endsWith(lower) || p.endsWith(base));
  });

  return {
    file: relPath,
    blockingScripts,
    preloadedHrefs,
    missingWasmPreloads,
  };
}

export function detectEngines(
  assets: AssetEntry[],
  jsSampleText: string,
): EngineDetection {
  const detected = new Set<DetectedEngine>();
  const opaqueContainers: EngineDetection['opaqueContainers'] = [];

  const paths = assets.map((a) => a.path.toLowerCase());
  const hasUnityFramework = paths.some(
    (p) => p.endsWith('.framework.js') || p.endsWith('.loader.js'),
  );

  for (const asset of assets) {
    const lower = asset.path.toLowerCase();
    if (lower.endsWith('.data') && (hasUnityFramework || lower.includes('build/'))) {
      detected.add('unity-webgl');
      opaqueContainers.push({
        path: asset.path,
        engine: 'unity-webgl',
        diskBytes: asset.diskBytes,
        brotliBytes: asset.brotliBytes,
      });
    } else if (lower.endsWith('.pck')) {
      detected.add('godot-web');
      opaqueContainers.push({
        path: asset.path,
        engine: 'godot-web',
        diskBytes: asset.diskBytes,
        brotliBytes: asset.brotliBytes,
      });
    }
  }

  if (hasUnityFramework) detected.add('unity-webgl');
  if (
    /THREE\.|WebGLRenderer|WebGPURenderer|three\.module|@react-three/i.test(jsSampleText) ||
    paths.some((p) => /three/i.test(p))
  ) {
    detected.add('three');
  }
  if (/BABYLON\.|@babylonjs|babylon/i.test(jsSampleText) || paths.some((p) => /babylon/i.test(p))) {
    detected.add('babylon');
  }
  if (/PIXI\.|pixi\.js/i.test(jsSampleText) || paths.some((p) => /pixi/i.test(p))) {
    detected.add('pixi');
  }
  if (/Phaser\.|phaser/i.test(jsSampleText) || paths.some((p) => /phaser/i.test(p))) {
    detected.add('phaser');
  }
  if (/PlayCanvas|pc\.Application/i.test(jsSampleText)) {
    detected.add('playcanvas');
  }

  if (detected.size === 0) {
    detected.add('generic-webgl');
  }

  const has3dEngine =
    detected.has('three') ||
    detected.has('babylon') ||
    detected.has('playcanvas') ||
    detected.has('unity-webgl') ||
    detected.has('godot-web') ||
    assets.some((a) => a.category === 'glb');
  const is2dOnly = !has3dEngine && (detected.has('pixi') || detected.has('phaser'));

  return {
    detected: Array.from(detected),
    opaqueContainers,
    is2dOnly,
  };
}
