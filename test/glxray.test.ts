import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDefaultContainer, write as writeKtx2 } from 'ktx-parse';
import { describe, expect, it } from 'vitest';
import {
  analyzeDirectory,
  renderCompactJson,
  renderHtmlReport,
  renderMarkdownReport,
  renderTerminalReport,
} from '../src/index.js';
import { shellQuote } from '../src/rules/prescriptions.js';
import { parseAudioBuffer } from '../src/parsers/audio.js';
import { parseGlbBuffer } from '../src/parsers/glb.js';
import {
  analyzeTextureBuffer,
  calcUncompressedVramBytes,
  isNonGpuWebIcon,
  parseExrDimensions,
  parseHdrDimensions,
} from '../src/parsers/texture.js';

/** Builds a minimal valid PNG header buffer with arbitrary width & height. */
function makeFakePng(width: number, height: number, colorType = 6, extraPad = 64): Uint8Array {
  const buf = Buffer.alloc(33 + extraPad);
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR length = 13
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8; // bit depth
  buf[25] = colorType; // 6 = RGBA, 2 = RGB
  return buf;
}

/** Builds a minimal valid KTX2 buffer via ktx-parse. */
function makeFakeKtx2(
  width: number,
  height: number,
  mode: 'uastc' | 'etc1s-opaque' | 'etc1s-alpha',
  levels = 11,
): Uint8Array {
  const c = createDefaultContainer();
  c.vkFormat = 0;
  c.typeSize = 1;
  c.pixelWidth = width;
  c.pixelHeight = height;
  c.faceCount = 1;
  c.layerCount = 0;
  c.levelCount = levels;
  c.supercompressionScheme = mode === 'uastc' ? 2 : 1;
  c.dataFormatDescriptor = [
    {
      vendorId: 0,
      descriptorType: 0,
      versionNumber: 2,
      colorModel: mode === 'uastc' ? 166 : 163,
      colorPrimaries: 1,
      transferFunction: 2,
      flags: 0,
      texelBlockDimension: [4, 4, 1, 1],
      bytesPlane: [16, 0, 0, 0, 0, 0, 0, 0],
      samples:
        mode === 'etc1s-alpha'
          ? [
              {
                bitOffset: 0,
                bitLength: 63,
                channelType: 0,
                samplePosition: [0, 0, 0, 0],
                sampleLower: 0,
                sampleUpper: 0xffffffff,
              },
              {
                bitOffset: 64,
                bitLength: 63,
                channelType: 15,
                samplePosition: [0, 0, 0, 0],
                sampleLower: 0,
                sampleUpper: 0xffffffff,
              },
            ]
          : [
              {
                bitOffset: 0,
                bitLength: 63,
                channelType: 0,
                samplePosition: [0, 0, 0, 0],
                sampleLower: 0,
                sampleUpper: 0xffffffff,
              },
            ],
    },
  ];
  c.levels = Array.from({ length: levels }, () => ({
    levelData: new Uint8Array(16),
    uncompressedByteLength: 16,
  }));
  return writeKtx2(c);
}

/** Builds a valid binary GLB 2.0 buffer from JSON object + BIN payload. */
function makeGlb(jsonObj: object, binPayload: Uint8Array): Uint8Array {
  const jsonRaw = Buffer.from(JSON.stringify(jsonObj), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]);

  const binPad = (4 - (binPayload.byteLength % 4)) % 4;
  const binBuf = Buffer.concat([Buffer.from(binPayload), Buffer.alloc(binPad, 0x00)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const out = Buffer.alloc(totalLen);
  out.writeUInt32LE(0x46546c67, 0); // glTF
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);

  let off = 12;
  out.writeUInt32LE(jsonBuf.length, off);
  out.writeUInt32LE(0x4e4f534a, off + 4); // JSON
  jsonBuf.copy(out, off + 8);
  off += 8 + jsonBuf.length;

  out.writeUInt32LE(binBuf.length, off);
  out.writeUInt32LE(0x004e4942, off + 4); // BIN\0
  binBuf.copy(out, off + 8);

  return out;
}

/** Builds a valid minimal PCM WAV buffer. */
function makeWav(durationSec: number, sampleRate = 44100, channels = 2, bitDepth = 16): Uint8Array {
  const byteRate = sampleRate * channels * (bitDepth / 8);
  const dataSize = Math.round(durationSec * byteRate);
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(channels * (bitDepth / 8), 32);
  buf.writeUInt16LE(bitDepth, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  // Populate realistic non-zero PCM entropy so Brotli does not collapse all-zero silence
  let seed = 0x12345678;
  for (let i = 44; i < buf.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    buf[i] = (seed >>> 24) & 0xff;
  }
  return buf;
}

describe('Texture VRAM calculations', () => {
  it('computes exact RGBA8 + full mipmap VRAM matching industry benchmarks', () => {
    const v1k = calcUncompressedVramBytes(1024, 1024, 4, true);
    const v2k = calcUncompressedVramBytes(2048, 2048, 4, true);
    const v4k = calcUncompressedVramBytes(4096, 4096, 4, true);

    expect(v1k.mipLevels).toBe(11);
    expect(v1k.bytes / (1024 * 1024)).toBeCloseTo(5.333, 2);
    expect(v2k.bytes / (1024 * 1024)).toBeCloseTo(21.333, 2);
    expect(v4k.bytes / (1024 * 1024)).toBeCloseTo(85.333, 2);
  });

  it('parses KTX2 UASTC (8 bpp) and ETC1S (4 bpp opaque / 8 bpp alpha)', () => {
    const uastc = analyzeTextureBuffer({
      buf: makeFakeKtx2(2048, 2048, 'uastc', 12),
      name: 'normal.ktx2',
      sourcePath: 'normal.ktx2',
      ext: 'ktx2',
    });
    expect(uastc).not.toBeNull();
    expect(uastc!.compression).toBe('ktx2-uastc');
    expect(uastc!.vramBpp).toBe(8);
    expect(uastc!.estVramBytes / (1024 * 1024)).toBeCloseTo(5.333, 2);

    const etc1sOpaque = analyzeTextureBuffer({
      buf: makeFakeKtx2(2048, 2048, 'etc1s-opaque', 12),
      name: 'albedo.ktx2',
      sourcePath: 'albedo.ktx2',
      ext: 'ktx2',
    });
    expect(etc1sOpaque!.compression).toBe('ktx2-etc1s');
    expect(etc1sOpaque!.vramBpp).toBe(4);
    expect(etc1sOpaque!.estVramBytes / (1024 * 1024)).toBeCloseTo(2.667, 2);

    const etc1sAlpha = analyzeTextureBuffer({
      buf: makeFakeKtx2(2048, 2048, 'etc1s-alpha', 12),
      name: 'leaf.ktx2',
      sourcePath: 'leaf.ktx2',
      ext: 'ktx2',
    });
    expect(etc1sAlpha!.vramBpp).toBe(8);
  });

  it('parses Radiance HDR and OpenEXR headers into RGBA16F VRAM', () => {
    const hdr = Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2048 +X 4096\nDATA', 'ascii');
    expect(parseHdrDimensions(hdr)).toEqual({ width: 4096, height: 2048 });
    const hdrTex = analyzeTextureBuffer({
      buf: hdr,
      name: 'studio.hdr',
      sourcePath: 'studio.hdr',
      ext: 'hdr',
    });
    expect(hdrTex!.estVramBytes).toBe(4096 * 2048 * 8); // 64 MiB

    // Build minimal OpenEXR header with dataWindow box2i (0,0)-(1023,511)
    const exr = Buffer.alloc(64);
    Buffer.from([0x76, 0x2f, 0x31, 0x01, 0x02, 0x00, 0x00, 0x00]).copy(exr, 0);
    let o = 8;
    o += exr.write('dataWindow\0', o, 'ascii');
    o += exr.write('box2i\0', o, 'ascii');
    exr.writeInt32LE(16, o);
    o += 4;
    exr.writeInt32LE(0, o);
    exr.writeInt32LE(0, o + 4);
    exr.writeInt32LE(1023, o + 8);
    exr.writeInt32LE(511, o + 12);
    expect(parseExrDimensions(exr)).toEqual({ width: 1024, height: 512 });
  });

  it('excludes non-GPU web metadata icons from VRAM', () => {
    expect(isNonGpuWebIcon('favicon.png')).toBe(true);
    expect(isNonGpuWebIcon('assets/apple-touch-icon-180x180.png')).toBe(true);
    expect(isNonGpuWebIcon('og-image.jpg')).toBe(true);
    expect(isNonGpuWebIcon('textures/character_albedo.png')).toBe(false);
  });
});

describe('Zero-dep GLB parser & audio parser', () => {
  it('inspects Draco-required GLB without crashing and maps embedded normal texture slot', () => {
    const png4k = makeFakePng(4096, 4096, 2, 128);
    const glbBuf = makeGlb(
      {
        asset: { version: '2.0' },
        extensionsUsed: ['KHR_draco_mesh_compression'],
        extensionsRequired: ['KHR_draco_mesh_compression'],
        buffers: [{ byteLength: png4k.byteLength }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: png4k.byteLength }],
        accessors: [
          { componentType: 5126, count: 10000, type: 'VEC3' },
          { componentType: 5123, count: 15000, type: 'SCALAR' },
        ],
        meshes: [
          {
            primitives: [
              {
                attributes: { POSITION: 0 },
                indices: 1,
                extensions: { KHR_draco_mesh_compression: { bufferView: 0 } },
              },
            ],
          },
        ],
        images: [{ name: 'brick_normal', mimeType: 'image/png', bufferView: 0 }],
        textures: [{ source: 0 }],
        materials: [{ normalTexture: { index: 0 } }],
      },
      png4k,
    );

    const parsed = parseGlbBuffer(glbBuf, 'models/wall.glb');
    expect(parsed).not.toBeNull();
    expect(parsed!.hasDraco).toBe(true);
    expect(parsed!.vertexCount).toBe(10000);
    expect(parsed!.triangleCount).toBe(5000);
    expect(parsed!.embeddedTextures).toHaveLength(1);
    expect(parsed!.embeddedTextures[0]!.slot).toBe('normal');
    expect(parsed!.embeddedTextures[0]!.estVramBytes / (1024 * 1024)).toBeCloseTo(85.333, 2);
  });

  it('tracks GLB animation keyframe buffer footprint separately from mesh geometry', () => {
    const animPayload = Buffer.alloc(700 * 1024, 0x3f);
    const glbBuf = makeGlb(
      {
        asset: { version: '2.0' },
        buffers: [{ byteLength: animPayload.byteLength }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: animPayload.byteLength }],
        accessors: [{ bufferView: 0, componentType: 5126, count: 44800, type: 'VEC4' }],
        animations: [{ samplers: [{ input: 0, output: 0 }] }],
      },
      animPayload,
    );

    const parsed = parseGlbBuffer(glbBuf, 'models/dance.glb');
    expect(parsed).not.toBeNull();
    expect(parsed!.animationCount).toBe(1);
    expect(parsed!.animationDiskBytes).toBe(700 * 1024);
    expect(parsed!.geometryDiskBytes).toBe(0);
  });

  it('parses PCM WAV header metadata accurately', () => {
    const wav = makeWav(2.0, 44100, 2, 16);
    const info = parseAudioBuffer(wav, '.wav');
    expect(info.isUncompressedPcm).toBe(true);
    expect(info.channels).toBe(2);
    expect(info.sampleRate).toBe(44100);
    expect(info.durationSec).toBeCloseTo(2.0, 1);
  });
});

describe('End-to-end directory scan, budgets, diff & reporters', () => {
  it('detects VRAM bombs, generates prescriptions, computes PR diff, and builds offline HTML + compact JSON', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'glxray-test-'));
    try {
      await mkdir(join(dir, 'models'), { recursive: true });
      await mkdir(join(dir, 'assets'), { recursive: true });

      // 1. index.html with blocking script
      await writeFile(
        join(dir, 'index.html'),
        '<!doctype html><html><head><script src="/app.js"></script></head><body></body></html>',
      );
      await writeFile(join(dir, 'app.js'), 'import * as THREE from "three"; console.log(THREE.WebGLRenderer);');
      await writeFile(join(dir, 'app.js.map'), '{"version":3,"mappings":"AAAA"}');

      // 2. Favicon should NOT inflate VRAM
      await writeFile(join(dir, 'favicon.png'), makeFakePng(512, 512));

      // 3. GLB with 4x 4096x4096 embedded PNGs (> 340 MB VRAM -> breaks 256 MB mobile-ios!)
      // Opaque baseColor (colorType=2) -> ETC1S; normal/rough/ao -> UASTC (tests dual --slots!)
      const texA = makeFakePng(4096, 4096, 2, 400);
      const texB = makeFakePng(4096, 4096, 2, 410);
      const texC = makeFakePng(4096, 4096, 2, 420);
      const texD = makeFakePng(4096, 4096, 2, 430);
      const bin = Buffer.concat([texA, texB, texC, texD]);
      let off = 0;
      const bvs = [texA, texB, texC, texD].map((b) => {
        const bv = { buffer: 0, byteOffset: off, byteLength: b.byteLength };
        off += b.byteLength;
        return bv;
      });
      const glb = makeGlb(
        {
          asset: { version: '2.0' },
          buffers: [{ byteLength: bin.byteLength }],
          bufferViews: bvs,
          images: [
            { name: 'albedo', mimeType: 'image/png', bufferView: 0 },
            { name: 'normal', mimeType: 'image/png', bufferView: 1 },
            { name: 'rough', mimeType: 'image/png', bufferView: 2 },
            { name: 'ao', mimeType: 'image/png', bufferView: 3 },
          ],
          textures: [{ source: 0 }, { source: 1 }, { source: 2 }, { source: 3 }],
          materials: [
            {
              pbrMetallicRoughness: {
                baseColorTexture: { index: 0 },
                metallicRoughnessTexture: { index: 2 },
              },
              normalTexture: { index: 1 },
              occlusionTexture: { index: 3 },
            },
          ],
        },
        bin,
      );
      await writeFile(join(dir, 'models/hero.glb'), glb);

      // 4. Uncompressed WAV audio (~352 KB)
      await writeFile(join(dir, 'assets/bgm.wav'), makeWav(2.0));

      const report = await analyzeDirectory({ targetDir: dir, preset: 'mobile-ios' });

      expect(report.totals.ignoredSourceMaps).toBe(1);
      expect(report.engines.detected).toContain('three');
      expect(report.status).toBe('fail');
      expect(report.exitCode).toBe(1);
      expect(report.totals.estVramBytes).toBeGreaterThan(340 * 1024 * 1024);

      // Check merged per-GLB optimization pipeline + WAV + blocking script
      const rules = new Set(report.prescriptions.map((p) => p.rule));
      expect(rules.has('GLB_OPTIMIZE_PIPELINE')).toBe(true);
      expect(rules.has('AUDIO_UNCOMPRESSED_WAV')).toBe(true);
      expect(rules.has('HTML_CRITICAL_PATH_BLOCKING')).toBe(true);

      // Single merged GLB command chain uses --slots for both UASTC and ETC1S without clobbering out.glb
      const glbPrescriptions = report.prescriptions.filter((p) => p.target === 'models/hero.glb');
      expect(glbPrescriptions).toHaveLength(1);
      expect(glbPrescriptions[0]!.command).toContain('resize');
      expect(glbPrescriptions[0]!.command).toContain('uastc');
      expect(glbPrescriptions[0]!.command).toContain('etc1s');
      expect(glbPrescriptions[0]!.command).toContain("--slots '{");
      expect(glbPrescriptions[0]!.command).toContain('models/hero.opt.glb');

      // Compact JSON for AI Agents stays concise and includes detail + prerequisites
      const compactJson = renderCompactJson(report, 6);
      expect(compactJson.length).toBeLessThan(5000);
      const parsedCompact = JSON.parse(compactJson);
      expect(parsedCompact.exitCode).toBe(1);
      expect(parsedCompact.prescriptions[0].detail).toBeTruthy();

      // Offline HTML report is self-contained with zero CDN script/link tags
      const html = renderHtmlReport(report);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).not.toMatch(/<script[^>]+src=/i);
      expect(html).toContain('Static Asset VRAM');

      // Terminal & Markdown render cleanly
      expect(renderTerminalReport(report)).toContain('THREE LEDGERS');

      // Now remove the WAV & add a new KTX2 to test PR Diff engine
      await rm(join(dir, 'assets/bgm.wav'));
      await writeFile(join(dir, 'assets/env.ktx2'), makeFakeKtx2(1024, 1024, 'uastc', 11));
      const report2 = await analyzeDirectory({
        targetDir: dir,
        preset: 'mobile-ios',
        compareReport: report,
      });
      expect(report2.diff).toBeDefined();
      expect(report2.diff!.topChanges.some((c) => c.path === 'assets/bgm.wav' && c.status === 'removed')).toBe(true);
      expect(report2.diff!.topChanges.some((c) => c.path === 'assets/env.ktx2' && c.status === 'added')).toBe(true);

      const md = renderMarkdownReport(report2);
      expect(md).toContain('<!-- glxray-report -->');
      expect(md).toContain('assets/bgm.wav');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('detects remote CDN 3D/Wasm URLs while ignoring noise, and separates DOM images from WebGL textures', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'glxray-remote-dom-'));
    try {
      await mkdir(join(dir, 'assets'), { recursive: true });
      await writeFile(
        join(dir, 'index.html'),
        '<!doctype html><html><body><img src="/assets/banner.png" /><script type="module" src="/app.js"></script></body></html>',
      );
      await writeFile(
        join(dir, 'style.css'),
        '.hero { background: url("./assets/bg_css.png"); }',
      );
      await writeFile(
        join(dir, 'app.js'),
        [
          'const model = "https://cdn.mygame.io/models/boss.glb";',
          'const wasm = "https://cdn.mygame.io/engine/physics.wasm?v=2";',
          'const ignoredLocal = "http://localhost:3000/test.glb";',
          'const ignoredExample = "https://example.com/fake.png";',
          'const ignoredTemplate = `https://cdn.mygame.io/${id}.glb`;',
        ].join('\n'),
      );
      // Oversized HTML <img> banner (4096x2048) -> should prescribe WebP resize, NOT toktx
      await writeFile(join(dir, 'assets/banner.png'), makeFakePng(4096, 2048, 6, 128));
      // CSS background image (2048x1024) -> should also be classified as dom-image
      await writeFile(join(dir, 'assets/bg_css.png'), makeFakePng(2048, 1024, 6, 128));
      // Standalone WebGL texture loaded from JS (2048x2048) -> keeps toktx + DOM caveat
      await writeFile(join(dir, 'assets/terrain.png'), makeFakePng(2048, 2048, 2, 128));

      const report = await analyzeDirectory({ targetDir: dir, preset: 'mobile-ios' });

      // Remote assets: 2 valid CDN URLs captured, localhost/example/template ignored
      expect(report.remoteAssets.map((r) => r.url)).toEqual([
        'https://cdn.mygame.io/models/boss.glb',
        'https://cdn.mygame.io/engine/physics.wasm?v=2',
      ]);
      expect(report.prescriptions.some((p) => p.rule === 'UNAUDITED_REMOTE_ASSETS')).toBe(true);
      const compact = JSON.parse(renderCompactJson(report, 6));
      expect(compact.remoteAssets.count).toBe(2);

      // HTML & CSS images get DOM_IMAGE_* WebP prescriptions, never toktx
      const bannerRx = report.prescriptions.find((p) => p.target === 'assets/banner.png');
      expect(bannerRx?.rule).toBe('DOM_IMAGE_OVERSIZED');
      expect(bannerRx?.command).toContain('.webp');
      expect(bannerRx?.command).not.toContain('toktx');

      const cssRx = report.prescriptions.find((p) => p.target === 'assets/bg_css.png');
      expect(cssRx?.rule).toBe('DOM_IMAGE_UNOPTIMIZED');

      // Standalone WebGL texture gets toktx + honest DOM caveat
      const terrainRx = report.prescriptions.find((p) => p.target === 'assets/terrain.png');
      expect(terrainRx?.rule).toBe('TEXTURE_UNCOMPRESSED_GPU');
      expect(terrainRx?.command).toContain('toktx');
      expect(terrainRx?.detail).toContain('DOM <img>');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('suppresses CDN-handled JS/Wasm precompression noise, thin LUT strips, already-WebP DOM images, and SDK fallback URLs', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'glxray-noise-'));
    try {
      await mkdir(join(dir, 'assets'), { recursive: true });

      // Minimal valid VP8X WebP header (1280x720)
      const webp1280 = Buffer.alloc(30);
      webp1280.write('RIFF', 0, 'ascii');
      webp1280.writeUInt32LE(22, 4);
      webp1280.write('WEBP', 8, 'ascii');
      webp1280.write('VP8X', 12, 'ascii');
      webp1280.writeUInt32LE(10, 16);
      // width - 1 = 1279 (24-bit LE at offset 24), height - 1 = 719 (24-bit LE at offset 27)
      webp1280.writeUIntLE(1279, 24, 3);
      webp1280.writeUIntLE(719, 27, 3);

      await writeFile(
        join(dir, 'index.html'),
        '<!doctype html><html><body><img src="/assets/hero.webp" /><script type="module" src="/app.js"></script></body></html>',
      );
      // 900 KB compressible JS containing engine SDK fallback URL -> should NOT trigger MISSING_PRECOMPRESSION or UNAUDITED_REMOTE_ASSETS
      const jsLine = 'const x="https://cdn.babylonjs.com/Assets/babylonLogo.png";\n';
      await writeFile(join(dir, 'app.js'), jsLine.repeat(15000));
      // 3 MB Wasm (< 10 MB CloudFront cap) -> should NOT trigger MISSING_PRECOMPRESSION or HTML_MISSING_WASM_PRELOAD
      await writeFile(join(dir, 'draco.wasm'), Buffer.alloc(3 * 1024 * 1024, 0x41));
      // 1.5 MB Unity .data (skipped by CF/CloudFront default MIME) -> SHOULD trigger MISSING_PRECOMPRESSION
      await writeFile(join(dir, 'game.data'), Buffer.alloc(1500 * 1024, 0x42));
      // 1024x32 thin LUT strip (~170 KB VRAM) -> should NOT trigger TEXTURE_UNCOMPRESSED_GPU
      await writeFile(join(dir, 'assets/lut.png'), makeFakePng(1024, 32, 2, 64));
      // Already-WebP 1280x720 DOM image -> should NOT trigger DOM_IMAGE_UNOPTIMIZED
      await writeFile(join(dir, 'assets/hero.webp'), webp1280);

      const report = await analyzeDirectory({ targetDir: dir, preset: 'mobile-ios' });
      const rules = report.prescriptions.map((p) => `${p.rule}:${p.target}`);

      expect(rules).not.toContain('MISSING_PRECOMPRESSION:app.js');
      expect(rules).not.toContain('MISSING_PRECOMPRESSION:draco.wasm');
      expect(rules).toContain('MISSING_PRECOMPRESSION:game.data');
      expect(rules.some((r) => r.startsWith('HTML_MISSING_WASM_PRELOAD'))).toBe(false);
      expect(rules.some((r) => r.includes('lut.png'))).toBe(false);
      expect(rules.some((r) => r.includes('hero.webp'))).toBe(false);
      expect(report.remoteAssets).toHaveLength(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('counts GLB morph targets & GPU instancing, rejects truncated GLBs into unparsedAssets, and prevents HTML/shell injection', async () => {
    // 1. Morph target geometry VRAM: 3 vertices * VEC3 FLOAT (36 B) + 1 morph target (36 B) = 72 B
    const payload = Buffer.alloc(72);
    const morphGlb = makeGlb(
      {
        asset: { version: '2.0' },
        buffers: [{ byteLength: 72 }],
        bufferViews: [
          { buffer: 0, byteOffset: 0, byteLength: 36 },
          { buffer: 0, byteOffset: 36, byteLength: 36 },
        ],
        accessors: [
          { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
          { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' },
        ],
        meshes: [
          {
            primitives: [
              {
                attributes: { POSITION: 0 },
                targets: [{ POSITION: 1 }],
              },
            ],
          },
        ],
      },
      payload,
    );
    const parsedMorph = parseGlbBuffer(morphGlb, 'face.glb');
    expect(parsedMorph).not.toBeNull();
    expect(parsedMorph!.morphTargetCount).toBe(1);
    expect(parsedMorph!.geometryVramBytes).toBe(72);

    // 2. Truncated GLB must return null instead of partial silent output
    const truncated = morphGlb.subarray(0, morphGlb.byteLength - 12);
    expect(parseGlbBuffer(truncated, 'broken.glb')).toBeNull();

    // 3. POSIX shellQuote must block $() and backtick expansion
    const malicious = '$(touch /tmp/pwned)`id`\'quoted\'.glb';
    const quoted = shellQuote(malicious);
    expect(quoted.startsWith("'")).toBe(true);
    expect(quoted.endsWith("'")).toBe(true);
    expect(quoted).not.toContain('"');

    // 4. End-to-end: truncated GLB reported in unparsedAssets, XSS escaped in HTML title,
    //    regression gate without --compare fails explicitly, scenes isolate lazy levels, and Pixi 2D skips mipmaps
    const dir = await mkdtemp(join(tmpdir(), 'glxray-v02-'));
    try {
      await mkdir(join(dir, 'boot'), { recursive: true });
      await mkdir(join(dir, 'level2'), { recursive: true });

      await writeFile(join(dir, 'index.html'), '<!doctype html><img src="/boot/banner.png" /><script type="module" src="/boot/app.js"></script>');
      await writeFile(join(dir, 'boot/app.js'), 'import * as PIXI from "pixi.js"; console.log(PIXI.Application);');
      await writeFile(join(dir, 'boot/banner.png'), makeFakePng(2048, 1024, 6, 64)); // DOM image -> excluded from WebGL VRAM
      await writeFile(join(dir, 'boot/sprite.png'), makeFakePng(1024, 1024, 6, 64)); // 2D Pixi sprite -> 4.0 MB exact (no mips)
      await writeFile(join(dir, 'level2/huge.png'), makeFakePng(4096, 4096, 6, 64)); // Lazy level 2 (64 MB non-mip)
      await writeFile(join(dir, 'level2/broken.glb'), truncated);

      const report = await analyzeDirectory({
        targetDir: dir,
        preset: 'mobile-ios',
        sourceRoot: 'public',
        config: {
          entryScene: 'boot',
          scenes: {
            boot: ['index.html', 'boot/**'],
            level2: ['level2/**'],
          },
          maxVramRegressionBytes: 0,
        },
      });

      // Unparsed truncated GLB is surfaced explicitly
      expect(report.unparsedAssets).toHaveLength(1);
      expect(report.unparsedAssets[0]!.path).toBe('level2/broken.glb');

      // DOM image excluded from WebGL VRAM and tracked separately
      expect(report.totals.estDomImageMemoryBytes).toBe(2048 * 1024 * 4);
      // With a .glb present, hybrid 3D mipmaps apply; scenes still isolate boot from level2
      const bootScene = report.scenes?.find((s) => s.name === 'boot');
      const level2Scene = report.scenes?.find((s) => s.name === 'level2');
      expect(bootScene!.estVramBytes).toBeLessThan(6 * 1024 * 1024);
      expect(level2Scene!.estVramBytes).toBeGreaterThan(80 * 1024 * 1024);
      expect(report.budgetScope).toBe('scene:boot');

      // Missing --compare baseline with regression budget MUST fail (never silent exit 0!)
      expect(report.exitCode).toBe(1);
      expect(report.budgets.some((b) => b.metric === 'compareBaselineMissing' && b.status === 'fail')).toBe(true);

      // HTML title escapes XSS payloads cleanly
      const xssReport = { ...report, targetDir: '</title><script>alert(1)</script>' };
      const html = renderHtmlReport(xssReport);
      expect(html).not.toContain('</title><script>alert(1)</script>');
      expect(html).toContain('&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }

    // 5. Pure 2D PixiJS build (no 3D engine / no GLB) disables 3D mipmaps by default
    const dir2d = await mkdtemp(join(tmpdir(), 'glxray-pixi-2d-'));
    try {
      await writeFile(join(dir2d, 'app.js'), 'import * as PIXI from "pixi.js"; console.log(PIXI.Application);');
      await writeFile(join(dir2d, 'sprite.png'), makeFakePng(1024, 1024, 6, 64));
      const r2d = await analyzeDirectory({ targetDir: dir2d, preset: 'mobile-ios' });
      expect(r2d.engines.is2dOnly).toBe(true);
      expect(r2d.totals.estTextureVramBytes).toBe(1024 * 1024 * 4); // exact 4 MiB, no mipmaps!
    } finally {
      await rm(dir2d, { recursive: true, force: true });
    }
  });
});
