#!/usr/bin/env node
/**
 * Reproducible public benchmark script for glxray using official Khronos
 * glTF-Sample-Assets and Three.js sample models (downloaded on demand into
 * benchmarks/cache/, never committed to git).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const cacheDir = resolve(__dirname, 'cache');
const rawDir = resolve(cacheDir, 'raw');
const cliPath = resolve(__dirname, '../dist/cli.mjs');

const SAMPLES = [
  {
    name: 'DamagedHelmet.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
  },
  {
    name: 'ChronographWatch.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/ChronographWatch/glTF-Binary/ChronographWatch.glb',
  },
  {
    name: 'MosquitoInAmber.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MosquitoInAmber/glTF-Binary/MosquitoInAmber.glb',
  },
  {
    name: 'DragonAttenuation.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DragonAttenuation/glTF-Binary/DragonAttenuation.glb',
  },
  {
    name: 'LittlestTokyo.glb',
    url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LittlestTokyo.glb',
  },
];

mkdirSync(rawDir, { recursive: true });

for (const sample of SAMPLES) {
  const dest = resolve(rawDir, sample.name);
  if (existsSync(dest)) continue;
  console.log(`Downloading ${sample.name}...`);
  const res = await fetch(sample.url);
  if (!res.ok) throw new Error(`Failed to fetch ${sample.url}: ${res.status}`);
  const arr = new Uint8Array(await res.arrayBuffer());
  writeFileSync(dest, arr);
}

console.log('\nRunning glxray on combined public showcase...');
try {
  execFileSync(
    process.execPath,
    [cliPath, rawDir, '--preset', 'mobile-ios', '--html', resolve(cacheDir, 'benchmark-report.html')],
    { stdio: 'inherit' },
  );
} catch (err) {
  // Exit code 1 is expected when combined showcase exceeds mobile-ios VRAM budget
  if (err && typeof err === 'object' && 'status' in err && err.status === 1) {
    process.exit(0);
  }
  throw err;
}
