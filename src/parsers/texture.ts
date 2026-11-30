import { createHash } from 'node:crypto';
import { imageSize } from 'image-size';
import { read as readKtx2 } from 'ktx-parse';
import type { TextureInfo, TextureSlot } from '../types.js';

const KHR_DF_MODEL_ETC1S = 163;
const KHR_DF_MODEL_UASTC = 166;

interface BlockFormatSpec {
  name: string;
  blockW: number;
  blockH: number;
  bytesPerBlock: number;
}

/**
 * Subset of common Vulkan VkFormat values used in WebGL/WebGPU KTX2 assets.
 */
const VK_FORMAT_SPECS: Record<number, BlockFormatSpec> = {
  // Uncompressed formats
  37: { name: 'R8G8B8A8_UNORM', blockW: 1, blockH: 1, bytesPerBlock: 4 },
  43: { name: 'R8G8B8A8_SRGB', blockW: 1, blockH: 1, bytesPerBlock: 4 },
  97: { name: 'R16G16B16A16_SFLOAT', blockW: 1, blockH: 1, bytesPerBlock: 8 },
  109: { name: 'R32G32B32A32_SFLOAT', blockW: 1, blockH: 1, bytesPerBlock: 16 },
  // BCn formats
  131: { name: 'BC1_RGB_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  132: { name: 'BC1_RGB_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  133: { name: 'BC1_RGBA_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  134: { name: 'BC1_RGBA_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  137: { name: 'BC3_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  138: { name: 'BC3_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  139: { name: 'BC4_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  141: { name: 'BC5_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  145: { name: 'BC7_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  146: { name: 'BC7_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  // ETC2 formats
  147: { name: 'ETC2_R8G8B8_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  148: { name: 'ETC2_R8G8B8_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  149: { name: 'ETC2_R8G8B8A1_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  150: { name: 'ETC2_R8G8B8A1_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 8 },
  151: { name: 'ETC2_R8G8B8A8_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  152: { name: 'ETC2_R8G8B8A8_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  // ASTC formats
  157: { name: 'ASTC_4x4_UNORM', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  158: { name: 'ASTC_4x4_SRGB', blockW: 4, blockH: 4, bytesPerBlock: 16 },
  161: { name: 'ASTC_5x5_UNORM', blockW: 5, blockH: 5, bytesPerBlock: 16 },
  162: { name: 'ASTC_5x5_SRGB', blockW: 5, blockH: 5, bytesPerBlock: 16 },
  165: { name: 'ASTC_6x6_UNORM', blockW: 6, blockH: 6, bytesPerBlock: 16 },
  166: { name: 'ASTC_6x6_SRGB', blockW: 6, blockH: 6, bytesPerBlock: 16 },
  171: { name: 'ASTC_8x8_UNORM', blockW: 8, blockH: 8, bytesPerBlock: 16 },
  172: { name: 'ASTC_8x8_SRGB', blockW: 8, blockH: 8, bytesPerBlock: 16 },
};

const NON_GPU_ICON_PATTERNS = [
  /(^|\/)favicon[^/]*$/i,
  /(^|\/)apple-touch-icon[^/]*$/i,
  /(^|\/)android-chrome[^/]*$/i,
  /(^|\/)mstile[^/]*$/i,
  /(^|\/)(og|open-graph|twitter)[-_][^/]*$/i,
  /(^|\/)(pwa|maskable|manifest)[-_]?icon[^/]*$/i,
  /(^|\/)icon[-_]?(16|32|48|64|72|96|120|128|144|152|180|192|384|512)[^/]*$/i,
];

export function isNonGpuWebIcon(relPath: string, extraPatterns?: string[]): boolean {
  const normalized = relPath.replace(/\\/g, '/');
  if (NON_GPU_ICON_PATTERNS.some((re) => re.test(normalized))) {
    return true;
  }
  if (extraPatterns?.length) {
    const lower = normalized.toLowerCase();
    for (const pat of extraPatterns) {
      if (pat && lower.includes(pat.toLowerCase())) {
        return true;
      }
    }
  }
  return false;
}

export function fullMipLevelCount(width: number, height: number): number {
  const maxDim = Math.max(1, width, height);
  return Math.floor(Math.log2(maxDim)) + 1;
}

/**
 * Exact GPU VRAM for uncompressed RGBA8 (4 bytes/pixel) with full mipmap chain.
 * Matches WebGL2 / Three.js default RGBA8 upload + generateMipmap().
 */
export function calcUncompressedVramBytes(
  width: number,
  height: number,
  bytesPerPixel = 4,
  withMipmaps = true,
  faces = 1,
  layers = 1,
): { bytes: number; mipLevels: number } {
  const w0 = Math.max(1, width);
  const h0 = Math.max(1, height);
  const levels = withMipmaps ? fullMipLevelCount(w0, h0) : 1;
  let total = 0;
  for (let i = 0; i < levels; i++) {
    const wi = Math.max(1, w0 >> i);
    const hi = Math.max(1, h0 >> i);
    total += wi * hi * bytesPerPixel;
  }
  return {
    bytes: total * Math.max(1, faces) * Math.max(1, layers),
    mipLevels: levels,
  };
}

/**
 * Exact block-compressed GPU VRAM across explicit mip levels.
 */
export function calcBlockCompressedVramBytes(
  width: number,
  height: number,
  blockW: number,
  blockH: number,
  bytesPerBlock: number,
  mipLevels: number,
  faces = 1,
  layers = 1,
): number {
  const w0 = Math.max(1, width);
  const h0 = Math.max(1, height);
  const levels = mipLevels > 0 ? mipLevels : fullMipLevelCount(w0, h0);
  let total = 0;
  for (let i = 0; i < levels; i++) {
    const wi = Math.max(1, w0 >> i);
    const hi = Math.max(1, h0 >> i);
    const blocksX = Math.ceil(wi / blockW);
    const blocksY = Math.ceil(hi / blockH);
    total += blocksX * blocksY * bytesPerBlock;
  }
  return total * Math.max(1, faces) * Math.max(1, layers);
}

/**
 * Parses Radiance RGBE (.hdr) text header to extract pixel dimensions.
 */
export function parseHdrDimensions(buf: Uint8Array): { width: number; height: number } | null {
  const maxHeaderBytes = Math.min(buf.byteLength, 4096);
  const headerText = Buffer.from(buf.subarray(0, maxHeaderBytes)).toString('ascii');
  if (!headerText.startsWith('#?RADIANCE') && !headerText.startsWith('#?RGBE')) {
    return null;
  }
  const match = headerText.match(/(?:^|\r?\n)\s*([-+])([XY])\s+(\d+)\s+([-+])([XY])\s+(\d+)\s*(?:\r?\n|$)/);
  if (!match) return null;
  const axis1 = match[2];
  const val1 = Number(match[3]);
  const axis2 = match[5];
  const val2 = Number(match[6]);
  if (!Number.isFinite(val1) || !Number.isFinite(val2) || val1 <= 0 || val2 <= 0) {
    return null;
  }
  if (axis1 === 'Y' && axis2 === 'X') return { width: val2, height: val1 };
  if (axis1 === 'X' && axis2 === 'Y') return { width: val1, height: val2 };
  return null;
}

/**
 * Parses OpenEXR (.exr) header attributes to extract dataWindow box2i dimensions.
 */
export function parseExrDimensions(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.byteLength < 20) return null;
  // OpenEXR magic: 0x76, 0x2f, 0x31, 0x01
  if (buf[0] !== 0x76 || buf[1] !== 0x2f || buf[2] !== 0x31 || buf[3] !== 0x01) {
    return null;
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 8; // 4-byte magic + 4-byte version/flags
  const limit = Math.min(buf.byteLength, 65536);

  const readCString = (): string | null => {
    const start = offset;
    while (offset < limit && buf[offset] !== 0) offset++;
    if (offset >= limit) return null;
    const str = Buffer.from(buf.subarray(start, offset)).toString('ascii');
    offset++; // consume null byte
    return str;
  };

  while (offset < limit) {
    if (buf[offset] === 0) break; // end of header
    const attrName = readCString();
    if (!attrName) break;
    const attrType = readCString();
    if (!attrType) break;
    if (offset + 4 > limit) break;
    const attrSize = view.getInt32(offset, true);
    offset += 4;
    if (attrSize < 0 || offset + attrSize > buf.byteLength) break;

    if (attrName === 'dataWindow' && attrType === 'box2i' && attrSize === 16) {
      const xMin = view.getInt32(offset, true);
      const yMin = view.getInt32(offset + 4, true);
      const xMax = view.getInt32(offset + 8, true);
      const yMax = view.getInt32(offset + 12, true);
      const width = xMax - xMin + 1;
      const height = yMax - yMin + 1;
      if (width > 0 && height > 0) return { width, height };
      return null;
    }
    offset += attrSize;
  }
  return null;
}

function detectPngAlpha(buf: Uint8Array): boolean | undefined {
  // PNG signature + IHDR chunk (colorType at byte 25)
  if (
    buf.byteLength >= 26 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const colorType = buf[25];
    if (colorType === 4 || colorType === 6) return true;
    if (colorType === 0 || colorType === 2 || colorType === 3) {
      // Quick scan for tRNS chunk in first 4KB
      const slice = Buffer.from(buf.subarray(0, Math.min(buf.byteLength, 4096)));
      return slice.includes('tRNS');
    }
  }
  return undefined;
}

function isKtx2Buffer(buf: Uint8Array): boolean {
  return (
    buf.byteLength >= 12 &&
    buf[0] === 0xab &&
    buf[1] === 0x4b &&
    buf[2] === 0x54 &&
    buf[3] === 0x58 &&
    buf[4] === 0x20 &&
    buf[5] === 0x32 &&
    buf[6] === 0x30 &&
    buf[7] === 0xbb
  );
}

export interface AnalyzeTextureInput {
  buf: Uint8Array;
  name: string;
  sourcePath: string;
  ext?: string;
  slot?: TextureSlot;
  embeddedIn?: string;
  computeHash?: boolean;
  withMipmaps?: boolean;
}

export function analyzeTextureBuffer(input: AnalyzeTextureInput): TextureInfo | null {
  const { buf, name, sourcePath, embeddedIn } = input;
  const ext = (input.ext ?? '').toLowerCase().replace(/^\./, '');
  const slot: TextureSlot =
    input.slot ?? (ext === 'hdr' || ext === 'exr' ? 'environment' : 'standalone');
  const sha256 = input.computeHash
    ? createHash('sha256').update(buf).digest('hex')
    : undefined;

  // 1. KTX2 container
  if (ext === 'ktx2' || isKtx2Buffer(buf)) {
    try {
      const container = readKtx2(buf);
      const width = container.pixelWidth;
      const height = Math.max(1, container.pixelHeight);
      const faces = Math.max(1, container.faceCount || 1);
      const layers = Math.max(1, container.layerCount || 1);
      const mipLevels =
        container.levelCount === 0
          ? fullMipLevelCount(width, height)
          : Math.max(container.levelCount, container.levels.length);

      if (container.vkFormat !== 0) {
        const spec = VK_FORMAT_SPECS[container.vkFormat] ?? {
          name: `VK_${container.vkFormat}`,
          blockW: 4,
          blockH: 4,
          bytesPerBlock: 16,
        };
        const bpp = (spec.bytesPerBlock * 8) / (spec.blockW * spec.blockH);
        const estVramBytes = calcBlockCompressedVramBytes(
          width,
          height,
          spec.blockW,
          spec.blockH,
          spec.bytesPerBlock,
          mipLevels,
          faces,
          layers,
        );
        return {
          name,
          sourcePath,
          embeddedIn,
          slot,
          format: 'ktx2',
          compression: 'ktx2-vkformat',
          width,
          height,
          mipLevels,
          faces,
          layers,
          diskBytes: buf.byteLength,
          estVramBytes,
          vramBpp: Number(bpp.toFixed(2)),
          vramFormula: `KTX2 ${spec.name} (${bpp.toFixed(1)} bpp, ${mipLevels} mips)`,
          sha256,
        };
      }

      // Basis Universal supercompressed KTX2 (vkFormat === 0)
      const dfd = container.dataFormatDescriptor[0];
      const colorModel = dfd?.colorModel;
      const sampleCount = dfd?.samples?.length ?? 1;
      const hasAlpha = sampleCount > 1;

      if (colorModel === KHR_DF_MODEL_UASTC || container.supercompressionScheme === 2) {
        const estVramBytes = calcBlockCompressedVramBytes(
          width,
          height,
          4,
          4,
          16,
          mipLevels,
          faces,
          layers,
        );
        const fallbackRgba = calcUncompressedVramBytes(width, height, 4, mipLevels > 1, faces, layers).bytes;
        return {
          name,
          sourcePath,
          embeddedIn,
          slot,
          format: 'ktx2',
          compression: 'ktx2-uastc',
          width,
          height,
          mipLevels,
          faces,
          layers,
          hasAlpha,
          diskBytes: buf.byteLength,
          estVramBytes,
          estFallbackVramBytes: fallbackRgba,
          vramBpp: 8,
          vramFormula: `KTX2 UASTC -> ASTC4x4/BC7 (8 bpp, ${mipLevels} mips; RGBA8 fallback ${Math.round(fallbackRgba / 1048576)}MB)`,
          sha256,
        };
      }

      // Default BasisLZ / ETC1S
      const bytesPerBlock = hasAlpha ? 16 : 8;
      const bpp = hasAlpha ? 8 : 4;
      const estVramBytes = calcBlockCompressedVramBytes(
        width,
        height,
        4,
        4,
        bytesPerBlock,
        mipLevels,
        faces,
        layers,
      );
      const fallbackRgba = calcUncompressedVramBytes(width, height, 4, mipLevels > 1, faces, layers).bytes;
      return {
        name,
        sourcePath,
        embeddedIn,
        slot,
        format: 'ktx2',
        compression: 'ktx2-etc1s',
        width,
        height,
        mipLevels,
        faces,
        layers,
        hasAlpha,
        diskBytes: buf.byteLength,
        estVramBytes,
        estFallbackVramBytes: fallbackRgba,
        vramBpp: bpp,
        vramFormula: hasAlpha
          ? `KTX2 ETC1S+alpha -> ETC2_RGBA/BC7/ASTC4x4 (8 bpp, ${mipLevels} mips)`
          : `KTX2 ETC1S -> ETC2/BC1 (4 bpp mobile; up to 8 bpp BC7 desktop, ${mipLevels} mips)`,
        sha256,
      };
    } catch {
      return null;
    }
  }

  // 2. Radiance HDR (.hdr)
  if (ext === 'hdr') {
    const dims = parseHdrDimensions(buf);
    if (!dims) return null;
    const { bytes } = calcUncompressedVramBytes(dims.width, dims.height, 8, false);
    return {
      name,
      sourcePath,
      embeddedIn,
      slot: 'environment',
      format: 'hdr',
      compression: 'hdr-float',
      width: dims.width,
      height: dims.height,
      mipLevels: 1,
      faces: 1,
      layers: 1,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 64,
      vramFormula: 'RGBA16F HalfFloat base (64 bpp; +PMREM overhead if envMap)',
      sha256,
    };
  }

  // 3. OpenEXR (.exr)
  if (ext === 'exr') {
    const dims = parseExrDimensions(buf);
    if (!dims) return null;
    const { bytes } = calcUncompressedVramBytes(dims.width, dims.height, 8, false);
    return {
      name,
      sourcePath,
      embeddedIn,
      slot: 'environment',
      format: 'exr',
      compression: 'hdr-float',
      width: dims.width,
      height: dims.height,
      mipLevels: 1,
      faces: 1,
      layers: 1,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 64,
      vramFormula: 'RGBA16F HalfFloat base (64 bpp; +PMREM overhead if envMap)',
      sha256,
    };
  }

  // 4. Standard 2D image formats (PNG, JPG, WebP, AVIF, GIF, BMP, etc.)
  try {
    const dim = imageSize(buf);
    if (!dim.width || !dim.height) return null;
    // SVG is vector / DOM-rendered, not a raster GPU texture unless rasterized
    if (dim.type === 'svg') return null;

    const useMips = input.withMipmaps !== false;
    const { bytes, mipLevels } = calcUncompressedVramBytes(dim.width, dim.height, 4, useMips);
    const fmt = (dim.type ?? ext) || 'image';
    const hasAlpha = fmt === 'png' ? detectPngAlpha(buf) : fmt === 'jpg' || fmt === 'jpeg' ? false : undefined;

    return {
      name,
      sourcePath,
      embeddedIn,
      slot,
      format: fmt,
      compression: 'uncompressed',
      width: dim.width,
      height: dim.height,
      mipLevels,
      faces: 1,
      layers: 1,
      hasAlpha,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 32,
      vramFormula: useMips
        ? `RGBA8 + ${mipLevels} mips (32 bpp × ~1.333)`
        : 'RGBA8 base only (32 bpp, no mipmaps)',
      sha256,
    };
  } catch {
    return null;
  }
}
