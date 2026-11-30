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
  TextureSlot,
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

function slotToGltfTransformPattern(slot: TextureSlot): string | null {
  switch (slot) {
    case 'baseColor':
      return 'baseColorTexture';
    case 'normal':
      return 'normalTexture';
    case 'metallicRoughness':
      return 'metallicRoughnessTexture';
    case 'occlusion':
      return 'occlusionTexture';
    case 'emissive':
      return 'emissiveTexture';
    default:
      return null;
  }
}

/**
 * POSIX-safe single-quote escaping: blocks $(), backticks, $VAR, and backslash expansion.
 */
export function shellQuote(p: string): string {
  if (/^[a-zA-Z0-9._/\-:]+$/.test(p)) return p;
  return `'${p.replace(/'/g, "'\\''")}'`;
}

function resolveSourceTarget(relPath: string, sourceRoot?: string): string {
  if (!sourceRoot) return relPath;
  const cleanRoot = sourceRoot.replace(/\/+$/, '');
  return `${cleanRoot}/${relPath.replace(/^\/+/, '')}`;
}

function formatSlotsGlob(slots: string[]): string {
  const unique = Array.from(new Set(slots)).sort();
  if (unique.length === 1) return unique[0]!;
  return `{${unique.join(',')}}`;
}

export function generatePrescriptions(
  assets: AssetEntry[],
  textures: TextureInfo[],
  htmlFindings: HtmlFinding[],
  network: NetworkProfile,
  maxTextureDimension = 2048,
  remoteAssets: RemoteAssetRef[] = [],
  sourceRoot?: string,
): Prescription[] {
  const prescriptions: Prescription[] = [];
  let seq = 1;
  const nextId = () => `RX-${String(seq++).padStart(2, '0')}`;

  // 1. Combined, non-conflicting optimization pipeline PER GLB (never clobbers out.glb!)
  for (const asset of assets) {
    if (!asset.glb) continue;
    const glb = asset.glb;
    const srcPath = resolveSourceTarget(asset.path, sourceRoot);
    const outPath = srcPath.replace(/\.(glb|gltf)$/i, '.opt.glb');
    const srcQ = shellQuote(srcPath);
    const outQ = shellQuote(outPath);

    let needsResize = false;
    const uastcSlots = new Set<string>();
    const etc1sSlots = new Set<string>();
    let hasUnknownUastc = false;
    let hasUnknownEtc1s = false;
    let totalSaveVram = 0;
    let totalSaveTransfer = 0;
    let worstTexVram = 0;
    const texHighlights: string[] = [];

    for (const tex of glb.embeddedTextures) {
      if (tex.compression !== 'uncompressed') continue;
      const maxDim = Math.max(tex.width, tex.height);
      const isOversized = maxDim > maxTextureDimension;
      const isHeavy = tex.estVramBytes >= 4 * MB;
      if (!isOversized && !isHeavy) continue;

      if (isOversized) needsResize = true;
      if (tex.estVramBytes > worstTexVram) worstTexVram = tex.estVramBytes;

      const uastc = needsUastc(tex);
      const scale = isOversized ? maxTextureDimension / maxDim : 1;
      const newW = Math.max(4, Math.round(tex.width * scale));
      const newH = Math.max(4, Math.round(tex.height * scale));
      const targetVram = calcBlockCompressedVramBytes(
        newW,
        newH,
        4,
        4,
        uastc ? 16 : 8,
        fullMipLevelCount(newW, newH),
      );
      totalSaveVram += Math.max(0, tex.estVramBytes - targetVram);

      const transferFactor = isOversized
        ? 0.55
        : tex.format === 'png'
          ? uastc
            ? 0.35
            : 0.65
          : uastc
            ? 0
            : 0.2;
      totalSaveTransfer += Math.round(tex.diskBytes * transferFactor);

      const gltfSlot = slotToGltfTransformPattern(tex.slot);
      if (uastc) {
        if (gltfSlot) uastcSlots.add(gltfSlot);
        else hasUnknownUastc = true;
      } else {
        if (gltfSlot) etc1sSlots.add(gltfSlot);
        else hasUnknownEtc1s = true;
      }

      if (texHighlights.length < 3) {
        texHighlights.push(
          `${tex.name} (${tex.width}x${tex.height} ${tex.format.toUpperCase()} -> ${formatBytes(tex.estVramBytes)} VRAM)`,
        );
      }
    }

    const needsMeshopt = !glb.hasDraco && !glb.hasMeshopt && glb.geometryDiskBytes >= 500 * KB;
    const needsAnimOpt = !glb.hasMeshopt && glb.animationDiskBytes >= 500 * KB;

    if (needsMeshopt) {
      totalSaveTransfer += Math.round(glb.geometryDiskBytes * 0.65);
    }
    if (needsAnimOpt) {
      const scaleBr = asset.diskBytes > 0 ? asset.brotliBytes / asset.diskBytes : 1;
      totalSaveTransfer += Math.round(glb.animationDiskBytes * scaleBr * 0.5);
    }

    const hasTextureWork =
      needsResize ||
      uastcSlots.size > 0 ||
      etc1sSlots.size > 0 ||
      hasUnknownUastc ||
      hasUnknownEtc1s;

    if (!hasTextureWork && !needsMeshopt && !needsAnimOpt) continue;

    // Build ONE sequential, non-conflicting command chain (first step src -> out, subsequent out -> out)
    const steps: string[] = [];
    const prerequisites: string[] = [];
    const slotsUsed: string[] = [];
    const ioArgs = () => (steps.length === 0 ? `${srcQ} ${outQ}` : `${outQ} ${outQ}`);

    if (needsResize) {
      steps.push(
        `npx @gltf-transform/cli resize ${ioArgs()} --width ${maxTextureDimension} --height ${maxTextureDimension}`,
      );
    }

    const hasBothKtxModes =
      (uastcSlots.size > 0 || hasUnknownUastc) && (etc1sSlots.size > 0 || hasUnknownEtc1s);

    if (uastcSlots.size > 0 || hasUnknownUastc) {
      prerequisites.push('KTX-Software (toktx)', 'Three.js/Babylon KTX2Loader');
      if (hasBothKtxModes && uastcSlots.size > 0 && !hasUnknownUastc) {
        const glob = formatSlotsGlob(Array.from(uastcSlots));
        slotsUsed.push(`uastc:${glob}`);
        steps.push(`npx @gltf-transform/cli uastc ${ioArgs()} --slots ${shellQuote(glob)}`);
      } else {
        // If all textures need UASTC or unknown slots exist alongside UASTC, run UASTC cleanly without clobbering
        slotsUsed.push('uastc:*');
        steps.push(`npx @gltf-transform/cli uastc ${ioArgs()}`);
      }
    }

    if (etc1sSlots.size > 0 || hasUnknownEtc1s) {
      if (!prerequisites.includes('KTX-Software (toktx)')) {
        prerequisites.push('KTX-Software (toktx)', 'Three.js/Babylon KTX2Loader');
      }
      if (hasBothKtxModes && uastcSlots.size > 0 && !hasUnknownUastc && etc1sSlots.size > 0) {
        const glob = formatSlotsGlob(Array.from(etc1sSlots));
        slotsUsed.push(`etc1s:${glob}`);
        steps.push(`npx @gltf-transform/cli etc1s ${ioArgs()} --slots ${shellQuote(glob)}`);
      } else if (!hasBothKtxModes) {
        slotsUsed.push('etc1s:*');
        steps.push(`npx @gltf-transform/cli etc1s ${ioArgs()}`);
      }
    }

    if (needsAnimOpt) {
      steps.push(`npx @gltf-transform/cli resample ${ioArgs()}`);
    }
    if (needsMeshopt || needsAnimOpt) {
      prerequisites.push('MeshoptDecoder (EXT_meshopt_compression)');
      steps.push(`npx @gltf-transform/cli meshopt ${ioArgs()}`);
    }

    const severity: PrescriptionSeverity =
      worstTexVram >= 40 * MB || totalSaveVram >= 80 * MB
        ? 'critical'
        : worstTexVram >= 16 * MB || totalSaveVram >= 20 * MB || glb.geometryDiskBytes >= 3 * MB
          ? 'high'
          : 'medium';

    const parts: string[] = [];
    if (texHighlights.length > 0) parts.push(`textures: ${texHighlights.join(', ')}`);
    if (needsMeshopt) parts.push(`uncompressed mesh ${formatBytes(glb.geometryDiskBytes)}`);
    if (needsAnimOpt) {
      parts.push(`${glb.animationCount} animation clip(s) ${formatBytes(glb.animationDiskBytes)}`);
    }

    const sourceHint = sourceRoot
      ? `Edit source under ${sourceRoot}/ (not dist/).`
      : 'Run on your source asset (e.g. public/), not dist/ build output.';
    const prereqNote = prerequisites.length
      ? ` Requires: ${prerequisites.join(' + ')}.`
      : '';

    const title = hasTextureWork
      ? `Optimize GLB (${formatBytes(asset.diskBytes)} disk -> ${formatBytes(glb.totalVramBytes)} static VRAM)`
      : needsAnimOpt
        ? `Heavy GLB animation tracks (${formatBytes(glb.animationDiskBytes)} raw across ${glb.animationCount} clip(s))`
        : `Uncompressed GLB mesh buffers (${formatBytes(glb.geometryDiskBytes)}, ${glb.triangleCount.toLocaleString()} tris)`;

    prescriptions.push({
      id: nextId(),
      rule: hasTextureWork
        ? 'GLB_OPTIMIZE_PIPELINE'
        : needsAnimOpt
          ? 'GLB_HEAVY_ANIMATIONS'
          : 'GLB_NO_GEOMETRY_COMPRESSION',
      severity,
      target: asset.path,
      sourceTarget: sourceRoot ? srcPath : undefined,
      slots: slotsUsed.length ? slotsUsed : undefined,
      prerequisites: prerequisites.length ? prerequisites : undefined,
      title,
      detail: `${parts.join(' · ')}. ${sourceHint}${prereqNote}`,
      estSaveTransferBytes: totalSaveTransfer,
      estSaveVramBytes: totalSaveVram,
      estSaveTransferMs: calcTransferDeltaMs(totalSaveTransfer, network),
      command: steps.join(' && '),
    });
  }

  // 2. Standalone textures, HDR/EXR environment maps, and DOM images (non-GLB-embedded)
  for (const tex of textures) {
    if (tex.embeddedIn) continue;
    const maxDim = Math.max(tex.width, tex.height);
    const srcPath = resolveSourceTarget(tex.sourcePath, sourceRoot);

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
          sourceTarget: sourceRoot ? srcPath : undefined,
          prerequisites: ['ffmpeg'],
          title: `Oversized ${tex.format.toUpperCase()} environment map (${tex.width}x${tex.height})`,
          detail: `Disk ${formatBytes(tex.diskBytes)} expands to ${formatBytes(tex.estVramBytes)} RGBA16F VRAM (+PMREM). Downsample IBL env map to ${targetW}x${targetH}.`,
          estSaveTransferBytes: saveTransfer,
          estSaveVramBytes: saveVram,
          estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
          command: `ffmpeg -i ${shellQuote(srcPath)} -vf scale=${targetW}:${targetH} ${shellQuote(`env_1k.${tex.format}`)}`,
        });
      }
      continue;
    }

    if (tex.compression !== 'uncompressed') {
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
          sourceTarget: sourceRoot ? srcPath : undefined,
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

    // Confirmed HTML <img> or CSS url() image: recommend resize + WebP (NOT KTX2)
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
      const saveTransfer = Math.round(
        tex.diskBytes * (isOversized ? 0.6 : tex.format === 'png' ? 0.55 : 0.25),
      );
      const outWebp = `${tex.name.replace(/\.[^.]+$/, '')}.webp`;
      const scaleFilter = isOversized ? `-vf scale=${newW}:${newH} ` : '';
      prescriptions.push({
        id: nextId(),
        rule: isOversized ? 'DOM_IMAGE_OVERSIZED' : 'DOM_IMAGE_UNOPTIMIZED',
        severity: tex.estVramBytes >= 40 * MB ? 'high' : 'medium',
        target: tex.sourcePath,
        sourceTarget: sourceRoot ? srcPath : undefined,
        prerequisites: ['ffmpeg'],
        title: isOversized
          ? `Oversized DOM image (${tex.width}x${tex.height} ${tex.format.toUpperCase()})`
          : `Heavy DOM ${tex.format.toUpperCase()} image (${tex.width}x${tex.height})`,
        detail: `Referenced by HTML/CSS (excluded from WebGL VRAM; not KTX2-compatible). Disk ${formatBytes(tex.diskBytes)} decodes to ~${formatBytes(tex.estVramBytes)} bitmap RAM. ${
          isOversized
            ? `Resize to ${newW}x${newH} and convert to WebP/AVIF.`
            : 'Convert to WebP/AVIF to shrink transfer.'
        }`,
        estSaveTransferBytes: saveTransfer,
        estSaveVramBytes: saveMem,
        estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
        command: `ffmpeg -i ${shellQuote(srcPath)} ${scaleFilter}-quality 82 ${shellQuote(outWebp)}`,
      });
      continue;
    }

    const uastc = needsUastc(tex);
    const targetDim = isOversized ? maxTextureDimension : maxDim;
    const scale = isOversized ? targetDim / maxDim : 1;
    const newW = Math.max(4, Math.round(tex.width * scale));
    const newH = Math.max(4, Math.round(tex.height * scale));
    const targetBpb = uastc ? 16 : 8;
    const targetVram = calcBlockCompressedVramBytes(
      newW,
      newH,
      4,
      4,
      targetBpb,
      fullMipLevelCount(newW, newH),
    );
    const saveVram = Math.max(0, tex.estVramBytes - targetVram);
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

    const outName = `${tex.name.replace(/\.[^.]+$/, '')}.ktx2`;
    const resizeFlag = isOversized ? ` --resize ${newW}x${newH}` : '';
    const command = uastc
      ? `toktx --t2 --encode uastc --zcmp 18 --genmipmap${resizeFlag} ${shellQuote(outName)} ${shellQuote(srcPath)}`
      : `toktx --t2 --encode etc1s --clevel 2 --qlevel 128 --genmipmap${resizeFlag} ${shellQuote(outName)} ${shellQuote(srcPath)}`;

    const isTrueVramBomb = tex.estVramBytes >= 16 * MB;
    const severity: PrescriptionSeverity =
      tex.estVramBytes >= 40 * MB ? 'critical' : isTrueVramBomb ? 'high' : 'medium';

    const slotNote = tex.slot !== 'standalone' && tex.slot !== 'unknown' ? ` [${tex.slot}]` : '';
    const domCaveat =
      tex.slot === 'standalone'
        ? ' (If rendered via DOM <img> instead of WebGL, resize & use WebP/AVIF rather than KTX2.)'
        : '';

    prescriptions.push({
      id: nextId(),
      rule: isOversized ? 'VRAM_BOMB_RESIZE_AND_KTX2' : 'TEXTURE_UNCOMPRESSED_GPU',
      severity,
      target: tex.sourcePath,
      sourceTarget: sourceRoot ? srcPath : undefined,
      prerequisites: ['KTX-Software (toktx)', 'Three.js/Babylon KTX2Loader'],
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

  // 3. Uncompressed WAV audio
  for (const asset of assets) {
    if (!asset.audio?.isUncompressedPcm || asset.diskBytes < 100 * KB) continue;
    const estOggBytes = asset.audio.durationSec
      ? Math.round(asset.audio.durationSec * 16_000)
      : Math.round(asset.diskBytes * 0.12);
    const saveTransfer = Math.max(0, asset.brotliBytes - estOggBytes);
    if (saveTransfer < 64 * KB) continue;
    const srcPath = resolveSourceTarget(asset.path, sourceRoot);
    const outAudio = `${srcPath.replace(/\.wav$/i, '')}.ogg`;
    prescriptions.push({
      id: nextId(),
      rule: 'AUDIO_UNCOMPRESSED_WAV',
      severity: asset.diskBytes >= 2 * MB ? 'high' : 'medium',
      target: asset.path,
      sourceTarget: sourceRoot ? srcPath : undefined,
      prerequisites: ['ffmpeg'],
      title: `Uncompressed PCM WAV audio (${formatBytes(asset.diskBytes)})`,
      detail: `Transcoding to 128 kbps OGG/Opus or MP3 saves ~${formatBytes(saveTransfer)} transfer.`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: 0,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
      command: `ffmpeg -i ${shellQuote(srcPath)} -c:a libvorbis -b:a 128k ${shellQuote(outAudio)}`,
    });
  }

  // 4. Duplicate assets & duplicate embedded textures by SHA-256
  const hashGroups = new Map<
    string,
    { path: string; diskBytes: number; brotliBytes: number; vramBytes: number }[]
  >();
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

  // 5. Missing Brotli precompression only where modern CDNs fail or leave major savings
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

  // 6. HTML critical path blocking scripts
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

  // 7. Heavy unsplit JS chunks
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

  // 8. Unaudited remote CDN 3D / Wasm assets referenced in JS/HTML/JSON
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

  prescriptions.forEach((p, idx) => {
    p.id = `RX-${String(idx + 1).padStart(2, '0')}`;
  });

  return prescriptions;
}
