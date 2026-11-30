import { analyzeTextureBuffer } from './texture.js';
import type { GlbInfo, TextureInfo, TextureSlot } from '../types.js';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_TYPE_BIN = 0x004e4942; // 'BIN\0'

interface GltfAccessor {
  bufferView?: number;
  componentType: number;
  count: number;
  type: string;
}

interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
}

interface GltfImage {
  name?: string;
  uri?: string;
  mimeType?: string;
  bufferView?: number;
}

interface GltfTexture {
  source?: number;
  extensions?: {
    KHR_texture_basisu?: { source?: number };
    EXT_texture_webp?: { source?: number };
  };
}

interface GltfMaterial {
  pbrMetallicRoughness?: {
    baseColorTexture?: { index: number };
    metallicRoughnessTexture?: { index: number };
  };
  normalTexture?: { index: number };
  occlusionTexture?: { index: number };
  emissiveTexture?: { index: number };
}

interface GltfPrimitive {
  attributes?: Record<string, number>;
  indices?: number;
  mode?: number;
  targets?: Record<string, number>[];
  extensions?: {
    KHR_draco_mesh_compression?: { bufferView?: number };
  };
}

interface GltfAnimation {
  samplers?: { input?: number; output?: number }[];
}

interface GltfNode {
  extensions?: {
    EXT_mesh_gpu_instancing?: {
      attributes?: Record<string, number>;
    };
  };
}

interface GltfJson {
  asset?: { version?: string };
  extensionsUsed?: string[];
  extensionsRequired?: string[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
  images?: GltfImage[];
  textures?: GltfTexture[];
  materials?: GltfMaterial[];
  meshes?: { primitives?: GltfPrimitive[] }[];
  nodes?: GltfNode[];
  animations?: GltfAnimation[];
}

function componentByteSize(componentType: number): number {
  switch (componentType) {
    case 5120: // BYTE
    case 5121: // UNSIGNED_BYTE
      return 1;
    case 5122: // SHORT
    case 5123: // UNSIGNED_SHORT
      return 2;
    case 5125: // UNSIGNED_INT
    case 5126: // FLOAT
      return 4;
    default:
      return 4;
  }
}

function accessorComponents(type: string): number {
  switch (type) {
    case 'SCALAR':
      return 1;
    case 'VEC2':
      return 2;
    case 'VEC3':
      return 3;
    case 'VEC4':
    case 'MAT2':
      return 4;
    case 'MAT3':
      return 9;
    case 'MAT4':
      return 16;
    default:
      return 1;
  }
}

function mimeToExt(mimeType?: string): string {
  if (!mimeType) return '';
  const m = mimeType.toLowerCase();
  if (m.includes('ktx2')) return 'ktx2';
  if (m.includes('png')) return 'png';
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('webp')) return 'webp';
  if (m.includes('avif')) return 'avif';
  return '';
}

function decodeDataUri(uri: string): { buf: Uint8Array; ext: string } | null {
  const match = uri.match(/^data:([^;,]+)?(;base64)?,(.*)$/i);
  if (!match) return null;
  const mime = match[1];
  const isBase64 = Boolean(match[2]);
  const payload = match[3] ?? '';
  const buf = isBase64
    ? Buffer.from(payload, 'base64')
    : Buffer.from(decodeURIComponent(payload), 'utf8');
  return { buf, ext: mimeToExt(mime) };
}

function buildImageSlotMap(json: GltfJson): Map<number, TextureSlot> {
  const texToSlot = new Map<number, TextureSlot>();
  const priority: Record<TextureSlot, number> = {
    normal: 5,
    metallicRoughness: 4,
    baseColor: 3,
    emissive: 2,
    occlusion: 1,
    environment: 1,
    'dom-image': 0,
    standalone: 0,
    unknown: 0,
  };

  const assignTex = (texIdx: number | undefined, slot: TextureSlot) => {
    if (texIdx === undefined) return;
    const prev = texToSlot.get(texIdx);
    if (!prev || priority[slot] > priority[prev]) {
      texToSlot.set(texIdx, slot);
    }
  };

  for (const mat of json.materials ?? []) {
    assignTex(mat.pbrMetallicRoughness?.baseColorTexture?.index, 'baseColor');
    assignTex(mat.pbrMetallicRoughness?.metallicRoughnessTexture?.index, 'metallicRoughness');
    assignTex(mat.normalTexture?.index, 'normal');
    assignTex(mat.occlusionTexture?.index, 'occlusion');
    assignTex(mat.emissiveTexture?.index, 'emissive');
  }

  const imageToSlot = new Map<number, TextureSlot>();
  const textures = json.textures ?? [];
  for (let texIdx = 0; texIdx < textures.length; texIdx++) {
    const tex = textures[texIdx];
    if (!tex) continue;
    const slot = texToSlot.get(texIdx) ?? 'unknown';
    const imgIdx =
      tex.extensions?.KHR_texture_basisu?.source ??
      tex.extensions?.EXT_texture_webp?.source ??
      tex.source;
    if (imgIdx !== undefined) {
      const prev = imageToSlot.get(imgIdx);
      if (!prev || priority[slot] > priority[prev]) {
        imageToSlot.set(imgIdx, slot);
      }
    }
  }
  return imageToSlot;
}

function inspectGltfJson(
  json: GltfJson,
  binChunk: Uint8Array | null,
  relPath: string,
): GlbInfo {
  const extensionsUsed = json.extensionsUsed ?? [];
  const extensionsRequired = json.extensionsRequired ?? [];
  const allExts = new Set([...extensionsUsed, ...extensionsRequired]);

  const hasDraco = allExts.has('KHR_draco_mesh_compression');
  const hasMeshopt = allExts.has('EXT_meshopt_compression');
  const hasKtx2 = allExts.has('KHR_texture_basisu');
  const hasWebp = allExts.has('EXT_texture_webp');

  const accessors = json.accessors ?? [];
  const bufferViews = json.bufferViews ?? [];
  const meshes = json.meshes ?? [];

  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  let morphTargetCount = 0;
  let instancingCount = 0;
  const geomAccessorIndices = new Set<number>();
  const geomBufferViewIndices = new Set<number>();

  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      primitiveCount++;
      const attrs = prim.attributes ?? {};
      const posIdx = attrs.POSITION;
      if (posIdx !== undefined && accessors[posIdx]) {
        vertexCount += accessors[posIdx].count;
      }

      const mode = prim.mode ?? 4; // 4 = TRIANGLES
      if (prim.indices !== undefined && accessors[prim.indices]) {
        geomAccessorIndices.add(prim.indices);
        const idxCount = accessors[prim.indices]!.count;
        if (mode === 4) triangleCount += Math.floor(idxCount / 3);
        else if (mode === 5 || mode === 6) triangleCount += Math.max(0, idxCount - 2);
      } else if (posIdx !== undefined && accessors[posIdx]) {
        const vCount = accessors[posIdx]!.count;
        if (mode === 4) triangleCount += Math.floor(vCount / 3);
      }

      for (const accIdx of Object.values(attrs)) {
        geomAccessorIndices.add(accIdx);
      }

      // Morph targets (facial expressions / blendshapes — significant GPU buffer footprint)
      for (const target of prim.targets ?? []) {
        morphTargetCount++;
        for (const accIdx of Object.values(target)) {
          geomAccessorIndices.add(accIdx);
        }
      }

      const dracoBv = prim.extensions?.KHR_draco_mesh_compression?.bufferView;
      if (dracoBv !== undefined) {
        geomBufferViewIndices.add(dracoBv);
      }
    }
  }

  // EXT_mesh_gpu_instancing instance transform buffers
  for (const node of json.nodes ?? []) {
    const instAttrs = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
    if (!instAttrs) continue;
    instancingCount++;
    for (const accIdx of Object.values(instAttrs)) {
      geomAccessorIndices.add(accIdx);
    }
  }

  let geometryVramBytes = 0;
  for (const accIdx of geomAccessorIndices) {
    const acc = accessors[accIdx];
    if (!acc) continue;
    geometryVramBytes +=
      acc.count * componentByteSize(acc.componentType) * accessorComponents(acc.type);
    if (acc.bufferView !== undefined) {
      geomBufferViewIndices.add(acc.bufferView);
    }
  }

  let geometryDiskBytes = 0;
  for (const bvIdx of geomBufferViewIndices) {
    const bv = bufferViews[bvIdx];
    if (bv) geometryDiskBytes += bv.byteLength;
  }

  // Animation keyframe buffer footprint (often 60-90% of rigged character GLBs)
  const animations = json.animations ?? [];
  const animBufferViewIndices = new Set<number>();
  for (const anim of animations) {
    for (const sampler of anim.samplers ?? []) {
      for (const accIdx of [sampler.input, sampler.output]) {
        if (accIdx === undefined) continue;
        const acc = accessors[accIdx];
        if (acc?.bufferView !== undefined && !geomBufferViewIndices.has(acc.bufferView)) {
          animBufferViewIndices.add(acc.bufferView);
        }
      }
    }
  }
  let animationDiskBytes = 0;
  for (const bvIdx of animBufferViewIndices) {
    const bv = bufferViews[bvIdx];
    if (bv) animationDiskBytes += bv.byteLength;
  }

  // Embedded and external images
  const imageSlots = buildImageSlotMap(json);
  const embeddedTextures: TextureInfo[] = [];
  const externalImageRefs: { uri: string; slot: TextureSlot }[] = [];

  const images = json.images ?? [];
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (!img) continue;
    const slot = imageSlots.get(i) ?? 'unknown';
    const fallbackName = img.name?.trim() || `image_${i}`;

    if (img.bufferView !== undefined && binChunk) {
      const bv = bufferViews[img.bufferView];
      if (!bv) continue;
      const start = bv.byteOffset ?? 0;
      const end = start + bv.byteLength;
      if (start < 0 || end > binChunk.byteLength) continue;
      const slice = binChunk.subarray(start, end);
      const ext = mimeToExt(img.mimeType);
      const displayName =
        ext && !fallbackName.toLowerCase().endsWith(`.${ext}`)
          ? `${fallbackName}.${ext}`
          : fallbackName;
      const texInfo = analyzeTextureBuffer({
        buf: slice,
        name: displayName,
        sourcePath: `${relPath} -> ${displayName}`,
        embeddedIn: relPath,
        ext,
        slot,
        computeHash: true,
      });
      if (texInfo) embeddedTextures.push(texInfo);
    } else if (img.uri) {
      if (img.uri.startsWith('data:')) {
        const decoded = decodeDataUri(img.uri);
        if (decoded) {
          const displayName =
            decoded.ext && !fallbackName.toLowerCase().endsWith(`.${decoded.ext}`)
              ? `${fallbackName}.${decoded.ext}`
              : fallbackName;
          const texInfo = analyzeTextureBuffer({
            buf: decoded.buf,
            name: displayName,
            sourcePath: `${relPath} -> ${displayName}`,
            embeddedIn: relPath,
            ext: decoded.ext,
            slot,
            computeHash: true,
          });
          if (texInfo) embeddedTextures.push(texInfo);
        }
      } else {
        externalImageRefs.push({ uri: img.uri, slot });
      }
    }
  }

  const embeddedVram = embeddedTextures.reduce((sum, t) => sum + t.estVramBytes, 0);

  return {
    extensionsUsed,
    extensionsRequired,
    hasDraco,
    hasMeshopt,
    hasKtx2,
    hasWebp,
    meshCount: meshes.length,
    primitiveCount,
    vertexCount,
    triangleCount,
    morphTargetCount,
    instancingCount,
    animationCount: animations.length,
    geometryDiskBytes,
    animationDiskBytes,
    geometryVramBytes,
    embeddedTextures,
    totalVramBytes: geometryVramBytes + embeddedVram,
    externalImageRefs,
  };
}

/**
 * Zero-dependency binary GLB 2.0 static inspector.
 * Never invokes Draco/Meshopt WASM decoders, so it handles any extension without crashing.
 */
export function parseGlbBuffer(buf: Uint8Array, relPath: string): GlbInfo | null {
  if (buf.byteLength < 20) return null;
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);
  if (magic !== GLB_MAGIC || version !== 2) return null;
  if (declaredLength < 20 || declaredLength > buf.byteLength) return null;

  let offset = 12;
  let jsonChunk: GltfJson | null = null;
  let binChunk: Uint8Array | null = null;

  while (offset + 8 <= declaredLength) {
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkLength > declaredLength) return null;

    if (chunkType === CHUNK_TYPE_JSON && !jsonChunk) {
      try {
        const text = Buffer.from(buf.subarray(offset, offset + chunkLength)).toString('utf8');
        jsonChunk = JSON.parse(text) as GltfJson;
      } catch {
        return null;
      }
    } else if (chunkType === CHUNK_TYPE_BIN && !binChunk) {
      binChunk = buf.subarray(offset, offset + chunkLength);
    }

    offset += chunkLength;
  }

  if (!jsonChunk) return null;
  return inspectGltfJson(jsonChunk, binChunk, relPath);
}

/**
 * Zero-dependency JSON glTF 2.0 static inspector.
 */
export function parseGltfBuffer(buf: Uint8Array, relPath: string): GlbInfo | null {
  try {
    const json = JSON.parse(Buffer.from(buf).toString('utf8')) as GltfJson;
    if (!json || typeof json !== 'object') return null;
    return inspectGltfJson(json, null, relPath);
  } catch {
    return null;
  }
}
