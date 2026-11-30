import { calcTransferDeltaMs, formatBytes, KB, MB } from '../format.js';
import { calcBlockCompressedVramBytes, fullMipLevelCount } from '../parsers/texture.js';
import type {
  AssetEntry,
  HtmlFinding,
  NetworkProfile,
  Prescription,
  PrescriptionSeverity,
  RemoteAssetRef,
  TextureInfo,
} from '../types.js';

const SEVERITY_RANK: Record<PrescriptionSeverity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function needsUastc(tex: TextureInfo): boolean {
  return (
    tex.slot === 'normal' ||
    tex.slot === 'metallicRoughness' ||
    tex.slot === 'occlusion' ||
    tex.hasAlpha === true
  );
}

function shellQuote(p: string): string {
  return /^[a-zA-Z0-9._/\-]+$/.test(p) ? p : `"${p.replace(/"/g, '\\"')}"`;
}

export function generatePrescriptions(
  assets: AssetEntry[],
  textures: TextureInfo[],
  htmlFindings: HtmlFinding[],
  network: NetworkProfile,
  maxTextureDimension = 2048,
  remoteAssets: RemoteAssetRef[] = [],
): Prescription[] {
  const prescriptions: Prescription[] = [];
  let seq = 1;
  const nextId = () => `RX-${String(seq++).padStart(2, '0')}`;

  // 1 & 2. Texture VRAM bombs: oversized (>maxDim) and/or uncompressed RGBA8
  for (const tex of textures) {
    const maxDim = Math.max(tex.width, tex.height);

    // Rule 3: Oversized HDR/EXR environment maps
    if (tex.compression === 'hdr-float') {
      if (maxDim > 2048 || tex.estVramBytes >= 16 * MB) {
        const targetW = Math.min(tex.width, 1024);
        const targetH = Math.min(tex.height, 512);
        const targetVram = targetW * targetH * 8;
        const saveVram = Math.max(0, tex.estVramBytes - targetVram);
        const saveTransfer = Math.round(tex.diskBytes * 0.65);
        prescriptions.push({
          id: nextId(),
          rule: 'HDR_OVERSIZED',
          severity: tex.estVramBytes >= 32 * MB ? 'critical' : 'high',
          target: tex.sourcePath,
          title: `Oversized ${tex.format.toUpperCase()} environment map (${tex.width}x${tex.height})`,
          detail: `Disk ${formatBytes(tex.diskBytes)} expands to ${formatBytes(tex.estVramBytes)} RGBA16F VRAM (+PMREM). Downsample IBL env map to ${targetW}x${targetH}.`,
          estSaveTransferBytes: saveTransfer,
          estSaveVramBytes: saveVram,
          estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
          command: `ffmpeg -i ${shellQuote(tex.sourcePath)} -vf scale=${targetW}:${targetH} env_1k.${tex.format}`,
        });
      }
      continue;
    }

    if (tex.compression !== 'uncompressed') {
      // Already KTX2 compressed, only warn if resolution is huge (>maxTextureDimension)
      if (maxDim > maxTextureDimension) {
        const scale = maxTextureDimension / maxDim;
        const newW = Math.max(4, Math.round(tex.width * scale));
        const newH = Math.max(4, Math.round(tex.height * scale));
        const targetVram = Math.round(tex.estVramBytes * scale * scale);
        const saveVram = Math.max(0, tex.estVramBytes - targetVram);
        const saveTransfer = Math.round(tex.diskBytes * (1 - scale * scale) * 0.8);
        prescriptions.push({
          id: nextId(),
          rule: 'TEXTURE_OVERSIZED',
          severity: saveVram >= 16 * MB ? 'high' : 'medium',
          target: tex.sourcePath,
          title: `Oversized KTX2 texture (${tex.width}x${tex.height} > ${maxTextureDimension}px)`,
          detail: `Downscaling to ${newW}x${newH} cuts GPU VRAM by ${formatBytes(saveVram)} on mobile devices.`,
          estSaveTransferBytes: saveTransfer,
          estSaveVramBytes: saveVram,
          estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
        });
      }
      continue;
    }

    const isOversized = maxDim > maxTextureDimension;
    const isHeavyUncompressed = tex.estVramBytes >= 4 * MB;

    if (!isOversized && !isHeavyUncompressed) continue;

    // Confirmed HTML <img> or CSS url() image: recommend resize + WebP (NOT KTX2!)
    if (tex.slot === 'dom-image') {
      if (!isOversized && (tex.format === 'webp' || tex.format === 'avif')) {
        continue;
      }
      const targetDim = isOversized ? maxTextureDimension : maxDim;
      const scale = isOversized ? targetDim / maxDim : 1;
      const newW = Math.max(4, Math.round(tex.width * scale));
      const newH = Math.max(4, Math.round(tex.height * scale));
      const targetMem = Math.round(tex.estVramBytes * scale * scale);
      const saveMem = Math.max(0, tex.estVramBytes - targetMem);
      const saveTransfer = Math.round(tex.diskBytes * (isOversized ? 0.6 : tex.format === 'png' ? 0.55 : 0.25));
      const outWebp = `${tex.name.replace(/\.[^.]+$/, '')}.webp`;
      const scaleFilter = isOversized ? `-vf scale=${newW}:${newH} ` : '';
      prescriptions.push({
        id: nextId(),
        rule: isOversized ? 'DOM_IMAGE_OVERSIZED' : 'DOM_IMAGE_UNOPTIMIZED',
        severity: tex.estVramBytes >= 40 * MB ? 'high' : 'medium',
        target: tex.sourcePath,
        title: isOversized
          ? `Oversized DOM image (${tex.width}x${tex.height} ${tex.format.toUpperCase()})`
          : `Heavy DOM ${tex.format.toUpperCase()} image (${tex.width}x${tex.height})`,
        detail: `Referenced by HTML/CSS (not KTX2-compatible). Disk ${formatBytes(tex.diskBytes)} decodes to ~${formatBytes(tex.estVramBytes)} raster memory. ${
          isOversized ? `Resize to ${newW}x${newH} and convert to WebP/AVIF.` : 'Convert to WebP/AVIF to shrink transfer.'
        }`,
        estSaveTransferBytes: saveTransfer,
        estSaveVramBytes: saveMem,
        estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
        command: `ffmpeg -i ${shellQuote(tex.sourcePath)} ${scaleFilter}-quality 82 ${shellQuote(outWebp)}`,
      });
      continue;
    }

    const uastc = needsUastc(tex);
    const targetDim = isOversized ? maxTextureDimension : maxDim;
    const scale = isOversized ? targetDim / maxDim : 1;
    const newW = Math.max(4, Math.round(tex.width * scale));
    const newH = Math.max(4, Math.round(tex.height * scale));
    const targetBpb = uastc ? 16 : 8; // UASTC -> ASTC4x4/BC7 (8 bpp), ETC1S -> ETC2/BC1 (4 bpp)
    const targetVram = calcBlockCompressedVramBytes(
      newW,
      newH,
      4,
      4,
      targetBpb,
      fullMipLevelCount(newW, newH),
    );
    const saveVram = Math.max(0, tex.estVramBytes - targetVram);
    // Conservative transfer estimate: resizing shrinks PNG/JPG sharply; UASTC+Zstd is often similar or slightly smaller than PNG, bigger than aggressive JPG
    const transferFactor = isOversized
      ? 0.55
      : tex.format === 'png'
        ? uastc
          ? 0.35
          : 0.65
        : uastc
          ? 0
          : 0.2;
    const saveTransfer = Math.round(tex.diskBytes * transferFactor);
    const ktxMode = uastc ? 'uastc' : 'etc1s';

    let command: string;
    if (tex.embeddedIn) {
      const glbQ = shellQuote(tex.embeddedIn);
      command = isOversized
        ? `npx @gltf-transform/cli resize ${glbQ} out.glb --width ${targetDim} --height ${targetDim} && npx @gltf-transform/cli ${ktxMode} out.glb out.glb`
        : `npx @gltf-transform/cli ${ktxMode} ${glbQ} out.glb`;
    } else {
      const inQ = shellQuote(tex.sourcePath);
      const outName = `${tex.name.replace(/\.[^.]+$/, '')}.ktx2`;
      const resizeFlag = isOversized ? ` --resize ${newW}x${newH}` : '';
      command = uastc
        ? `toktx --t2 --encode uastc --zcmp 18 --genmipmap${resizeFlag} ${shellQuote(outName)} ${inQ}`
        : `toktx --t2 --encode etc1s --clevel 2 --qlevel 128 --genmipmap${resizeFlag} ${shellQuote(outName)} ${inQ}`;
    }

    const isTrueVramBomb = tex.estVramBytes >= 16 * MB;
    const severity: PrescriptionSeverity =
      tex.estVramBytes >= 40 * MB
        ? 'critical'
        : isTrueVramBomb
          ? 'high'
          : 'medium';

    const slotNote = tex.slot !== 'standalone' && tex.slot !== 'unknown' ? ` [${tex.slot}]` : '';
    const domCaveat = !tex.embeddedIn && tex.slot === 'standalone'
      ? ' (If rendered via DOM <img> instead of WebGL, resize & use WebP/AVIF rather than KTX2.)'
      : '';
    prescriptions.push({
      id: nextId(),
      rule: isOversized ? 'VRAM_BOMB_RESIZE_AND_KTX2' : 'TEXTURE_UNCOMPRESSED_GPU',
      severity,
      target: tex.sourcePath,
      title: isOversized
        ? isTrueVramBomb
          ? `VRAM bomb: ${tex.width}x${tex.height} uncompressed ${tex.format.toUpperCase()}${slotNote}`
          : `Oversized texture dimension (${tex.width}x${tex.height} > ${maxTextureDimension}px) ${tex.format.toUpperCase()}${slotNote}`
        : `Uncompressed ${tex.width}x${tex.height} ${tex.format.toUpperCase()} texture${slotNote}`,
      detail: `Disk ${formatBytes(tex.diskBytes)} expands to ${formatBytes(tex.estVramBytes)} VRAM (${tex.vramFormula}). ${
        isOversized ? `Resize to ${newW}x${newH} + convert to ` : 'Convert to '
      }KTX2 (${ktxMode.toUpperCase()}) -> est. ${formatBytes(targetVram)} VRAM.${domCaveat}`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: saveVram,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
      command,
    });
  }

  // 4. Uncompressed GLB geometry & heavy animation keyframe tracks
  for (const asset of assets) {
    if (!asset.glb) continue;
    const { hasDraco, hasMeshopt, geometryDiskBytes, animationDiskBytes, animationCount, triangleCount } =
      asset.glb;
    if (!hasDraco && !hasMeshopt && geometryDiskBytes >= 500 * KB) {
      const saveTransfer = Math.round(geometryDiskBytes * 0.65);
      prescriptions.push({
        id: nextId(),
        rule: 'GLB_NO_GEOMETRY_COMPRESSION',
        severity: geometryDiskBytes >= 3 * MB ? 'high' : 'medium',
        target: asset.path,
        title: `Uncompressed GLB mesh buffers (${formatBytes(geometryDiskBytes)}, ${triangleCount.toLocaleString()} tris)`,
        detail: `No Draco or Meshopt geometry compression detected. Meshopt or Draco typically shrinks mesh payloads by 60-75%.`,
        estSaveTransferBytes: saveTransfer,
        estSaveVramBytes: 0,
        estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
        command: `npx @gltf-transform/cli meshopt ${shellQuote(asset.path)} out.glb`,
      });
    }
    if (!hasMeshopt && animationDiskBytes >= 500 * KB) {
      const scaleBr = asset.diskBytes > 0 ? asset.brotliBytes / asset.diskBytes : 1;
      const animTransfer = Math.round(animationDiskBytes * scaleBr);
      const saveTransfer = Math.round(animTransfer * 0.5);
      prescriptions.push({
        id: nextId(),
        rule: 'GLB_HEAVY_ANIMATIONS',
        severity: animationDiskBytes >= 2 * MB ? 'high' : 'medium',
        target: asset.path,
        title: `Heavy GLB animation tracks (${formatBytes(animationDiskBytes)} raw across ${animationCount} clip(s))`,
        detail: `Keyframe buffers dominate this GLB without EXT_meshopt_compression. Resampling/deduplicating keyframes + Meshopt typically cuts animation payload by 40-60%.`,
        estSaveTransferBytes: saveTransfer,
        estSaveVramBytes: 0,
        estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
        command: `npx @gltf-transform/cli resample ${shellQuote(asset.path)} out.glb && npx @gltf-transform/cli meshopt out.glb out.glb`,
      });
    }
  }

  // 5. Uncompressed WAV audio
  for (const asset of assets) {
    if (!asset.audio?.isUncompressedPcm || asset.diskBytes < 100 * KB) continue;
    const estOggBytes = asset.audio.durationSec
      ? Math.round(asset.audio.durationSec * 16_000) // ~128 kbps
      : Math.round(asset.diskBytes * 0.12);
    const saveTransfer = Math.max(0, asset.brotliBytes - estOggBytes);
    if (saveTransfer < 64 * KB) continue;
    const outAudio = `${asset.path.replace(/\.wav$/i, '')}.ogg`;
    prescriptions.push({
      id: nextId(),
      rule: 'AUDIO_UNCOMPRESSED_WAV',
      severity: asset.diskBytes >= 2 * MB ? 'high' : 'medium',
      target: asset.path,
      title: `Uncompressed PCM WAV audio (${formatBytes(asset.diskBytes)})`,
      detail: `Transcoding to 128 kbps OGG/Opus or MP3 saves ~${formatBytes(saveTransfer)} transfer.`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: 0,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
      command: `ffmpeg -i ${shellQuote(asset.path)} -c:a libvorbis -b:a 128k ${shellQuote(outAudio)}`,
    });
  }

  // 6. Duplicate assets & duplicate embedded textures by SHA-256
  const hashGroups = new Map<string, { path: string; diskBytes: number; brotliBytes: number; vramBytes: number }[]>();
  for (const asset of assets) {
    if (asset.diskBytes < 50 * KB) continue;
    const list = hashGroups.get(asset.sha256) ?? [];
    list.push({
      path: asset.path,
      diskBytes: asset.diskBytes,
      brotliBytes: asset.brotliBytes,
      vramBytes: asset.estVramBytes,
    });
    hashGroups.set(asset.sha256, list);
  }
  for (const tex of textures) {
    if (!tex.embeddedIn || !tex.sha256 || tex.diskBytes < 50 * KB) continue;
    const list = hashGroups.get(tex.sha256) ?? [];
    list.push({
      path: tex.sourcePath,
      diskBytes: tex.diskBytes,
      brotliBytes: tex.diskBytes,
      vramBytes: tex.estVramBytes,
    });
    hashGroups.set(tex.sha256, list);
  }

  for (const group of hashGroups.values()) {
    if (group.length < 2) continue;
    const dupCount = group.length - 1;
    const sample = group[0]!;
    const saveTransfer = sample.brotliBytes * dupCount;
    const saveVram = sample.vramBytes * dupCount;
    const pathsPreview = group
      .slice(0, 3)
      .map((g) => g.path)
      .join(', ');
    prescriptions.push({
      id: nextId(),
      rule: 'DUPLICATE_ASSET_HASH',
      severity: saveVram >= 8 * MB || saveTransfer >= 1 * MB ? 'high' : 'medium',
      target: sample.path,
      title: `Duplicate asset bundled ${group.length}x (${formatBytes(sample.diskBytes)} each)`,
      detail: `Identical SHA-256 found across: ${pathsPreview}${group.length > 3 ? ` (+${group.length - 3} more)` : ''}. Deduplicate or share external asset.`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: saveVram,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
    });
  }

  // 7. Missing Brotli precompression only where modern CDNs fail or leave major savings:
  //    - Unity .data / Godot .pck (>= 1 MB): skipped by default MIME allowlists on Cloudflare & CloudFront
  //    - Huge .wasm (>= 10 MB): exceeds CloudFront's 10 MB auto-compression cap; q11 beats CF dynamic q4
  for (const asset of assets) {
    if (asset.hasPrecompressedBr) continue;
    const compressibleDelta = asset.diskBytes - asset.brotliBytes;
    if (compressibleDelta < 256 * KB) continue;

    if (asset.category === 'engine-data' && asset.diskBytes >= 1 * MB) {
      prescriptions.push({
        id: nextId(),
        rule: 'MISSING_PRECOMPRESSION',
        severity: 'medium',
        target: asset.path,
        title: `Uncompressed engine container (${formatBytes(asset.diskBytes)} raw -> ${formatBytes(asset.brotliBytes)} br)`,
        detail: `Cloudflare and CloudFront skip .data/.pck (application/octet-stream) by default. Enable CDN Compression Rules or pre-compress (.br) to avoid shipping ${formatBytes(compressibleDelta)} extra.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
        command: `brotli -q 11 -k ${shellQuote(asset.path)}`,
      });
    } else if (asset.category === 'wasm' && asset.diskBytes >= 10 * MB) {
      prescriptions.push({
        id: nextId(),
        rule: 'MISSING_PRECOMPRESSION',
        severity: 'low',
        target: asset.path,
        title: `Large WASM >= 10 MB without .br (${formatBytes(asset.diskBytes)} raw -> ${formatBytes(asset.brotliBytes)} br)`,
        detail: `Exceeds AWS CloudFront's 10 MB automatic compression cap; on Cloudflare, pre-compressing at Brotli q11 can also beat edge dynamic q4 by ~10-20%.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
        command: `brotli -q 11 -k ${shellQuote(asset.path)}`,
      });
    }
  }

  // 8. HTML critical path blocking scripts (skip Wasm preload suggestions to avoid preloading lazy/fallback Wasm)
  for (const finding of htmlFindings) {
    if (finding.blockingScripts.length > 0) {
      prescriptions.push({
        id: nextId(),
        rule: 'HTML_CRITICAL_PATH_BLOCKING',
        severity: 'medium',
        target: finding.file,
        title: `${finding.blockingScripts.length} render-blocking <script> tag(s) in ${finding.file}`,
        detail: `Blocking scripts: ${finding.blockingScripts.slice(0, 4).join(', ')}. Add defer or type="module" to unblock first paint.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
      });
    }
  }

  // 9. Heavy unsplit JS chunks (raised to 600 KB brotli to avoid false positives on standard Three/Babylon bundles)
  for (const asset of assets) {
    if (asset.category === 'js' && asset.brotliBytes >= 600 * KB) {
      prescriptions.push({
        id: nextId(),
        rule: 'LARGE_UNSPLIT_JS',
        severity: asset.brotliBytes >= 1500 * KB ? 'high' : 'medium',
        target: asset.path,
        title: `Heavy JS chunk (${formatBytes(asset.brotliBytes)} brotli / ${formatBytes(asset.diskBytes)} raw)`,
        detail: `Consider splitting non-initial 3D loaders, physics engines, or post-processing behind dynamic import() and verifying tree-shaking.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
      });
    }
  }

  // 10. Unaudited remote CDN 3D / Wasm assets referenced in JS/HTML/JSON
  const heavyRemote = remoteAssets.filter((r) => r.kind === '3d' || r.kind === 'wasm');
  if (heavyRemote.length > 0) {
    const sampleUrls = heavyRemote
      .slice(0, 3)
      .map((r) => r.url)
      .join(', ');
    const targetRef = heavyRemote[0]!.referencedBy[0] ?? 'dist/';
    prescriptions.push({
      id: nextId(),
      rule: 'UNAUDITED_REMOTE_ASSETS',
      severity: 'medium',
      target: targetRef,
      title: `${heavyRemote.length} remote 3D/Wasm URL(s) fetched at runtime — unaudited by local scan`,
      detail: `Remote CDN 3D/Wasm assets are excluded from local dist/ Disk/Transfer/VRAM totals. Sample: ${sampleUrls}${heavyRemote.length > 3 ? ` (+${heavyRemote.length - 3} more)` : ''}. Audit CDN assets separately before shipping to mobile.`,
      estSaveTransferBytes: 0,
      estSaveVramBytes: 0,
      estSaveTransferMs: 0,
    });
  }

  prescriptions.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (sevDiff !== 0) return sevDiff;
    const scoreA = a.estSaveVramBytes + a.estSaveTransferBytes * 4;
    const scoreB = b.estSaveVramBytes + b.estSaveTransferBytes * 4;
    return scoreB - scoreA;
  });

  // Re-number sequentially after sorting
  prescriptions.forEach((p, idx) => {
    p.id = `RX-${String(idx + 1).padStart(2, '0')}`;
  });

  return prescriptions;
}
