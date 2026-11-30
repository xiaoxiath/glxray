# glxray

**Static X-ray for WebGL, Three.js & Web Game builds.**  
Catches hidden iOS GPU VRAM bombs, uncompressed GLB meshes & animation tracks, audio bloat, and platform budget regressions in **< 2 seconds** — with **zero headless browser, zero GPU runner requirements, and zero cloud uploads**.

```bash
npx glxray ./dist --preset mobile-ios
```

## Real-World Eye-Opener: Iconic Public 3D Models

Scanned directly from official [Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) and [Three.js Examples](https://github.com/mrdoob/three.js) in **0.54 seconds** (`node benchmarks/run.mjs`):

| Public Model | Disk Size | Brotli Transfer | Est. Static Asset VRAM\*\* | Hidden Expansion Highlight |
| :--- | ---: | ---: | ---: | :--- |
| **`DamagedHelmet.glb`** | 3.60 MB | 3.21 MB | **107.2 MB** (`29.8×`) | 95.2 KB emissive JPG → **21.33 MB VRAM** (`229×`) |
| **`LittlestTokyo.glb`** *(Draco)* | 3.94 MB | 3.44 MB | **108.1 MB** (`27.4×`) | 1.41 MB 4K JPG → **85.33 MB VRAM** (`60.5×`) |
| **`DragonAttenuation.glb`** | 6.11 MB | 3.78 MB | **48.21 MB** (`7.9×`) | **2.5 KB** 2K PNG → **21.33 MB VRAM** (`8,916×`!) |
| **`ChronographWatch.glb`** | 7.10 MB | 5.65 MB | **72.25 MB** (`10.2×`) | 3× 2K PNGs → **64.0 MB VRAM** |
| **`MosquitoInAmber.glb`** | 23.11 MB | 22.57 MB | **235.7 MB** (`10.2×`) | 2× 4K textures → **170.7 MB VRAM** |
| **Combined 5-Model Scene** | 43.85 MB | 38.65 MB | **571.5 MB 🔴 FAIL** | Exceeds 256 MB mobile-ios static texture budget (`2.2×`) |

### Verified Before / After (`MosquitoInAmber.glb` + `DamagedHelmet.glb`)

Running `glxray`'s prescribed `gltf-transform resize` + `meshopt` commands (even *before* KTX2 texture compression):

| Metric | Before | After | Real Measured Delta (`--compare`) |
| :--- | ---: | ---: | ---: |
| **Disk Size** | 26.71 MB | 11.63 MB | **-15.08 MB (-56%)** |
| **Brotli Transfer** | 25.78 MB 🔴 | 11.52 MB 🟡 | **-14.26 MB (-55%)** |
| **Est. Static Asset VRAM**\*\* | 342.9 MB 🔴 | **134.0 MB 🟢** | **-208.8 MB (-61%)** |
| **Est. 4G Transfer Baseline**\* | 21.8s | 9.8s | **-12.0s** |

*(Add KTX2 UASTC/ETC1S to drop VRAM another ~4× down to ~35 MB.)*

## Why `glxray`?

A `dist/` folder that looks like **12 MB on disk** can explode to **340+ MB of GPU VRAM** when PNG/JPG/WebP textures (especially those buried inside `.glb` files) decode into uncompressed `RGBA8 + mipmaps` on mobile GPUs — silently triggering iOS Safari / WKWebView Jetsam crashes.

- Generic bundle tools (`size-limit`, `compressed-size-action`) cannot inspect `.glb` internals or GPU VRAM expansion.
- Browser-based profilers require a live public URL and flake on GPU-less CI runners.
- **`glxray` runs 100% locally on your `dist/` folder in < 2 seconds with only 3 zero-dependency runtime packages.**

## What It Audits

- **Three Ledgers in One View**
  1. **Disk Size** (merges companion `.br`/`.gz` artifacts; ignores `.map` source maps by default)
  2. **Transfer Size** (real Brotli + Gzip + transparent pure-network transfer baseline)
  3. **Est. GPU VRAM** (standalone + GLB-embedded textures + GLB geometry buffers)
- **Zero-Crash GLB / glTF 2.0 Static Parser**: Inspects `KHR_draco_mesh_compression`, `EXT_meshopt_compression`, `KHR_texture_basisu`, `EXT_texture_webp`, material slots (`normal`, `baseColor`, `metallicRoughness`), embedded textures, and animation keyframe buffers (`animations[]`) without loading Draco WASM decoders.
- **5 Built-in Platform Presets**: `mobile-ios`, `youtube-playables`, `crazygames-mobile`, `poki`, `playable-ad`.
- **High-Signal Per-File Prescriptions**: Exact MB / VRAM savings with copyable `gltf-transform`, `toktx`, and `ffmpeg` commands — automatically distinguishes HTML/CSS DOM images (recommends WebP resize instead of KTX2), avoids noisy alerts on CDN-compressed `.js`/`.wasm` or thin LUT strips, and flags hardcoded remote CDN 3D/Wasm URLs (`UNAUDITED_REMOTE_ASSETS`) offline.
- **Single-File Offline HTML Report (`--html`)**: Interactive Squarified Treemap with one-click **`Est. GPU VRAM` ⇄ `Transfer (Brotli)` ⇄ `Disk`** switching, zero external CDN links.
- **GitHub Action PR Gate**: Zero-install bundled Node action posting Sticky PR Comments with file-by-file Transfer & VRAM deltas (`--compare`).
- **AI Coding Agent Ready**: Token-friendly compact `--json` output, semantic exit codes (`0` pass, `1` budget fail, `2` error), and bundled `skills/glxray/SKILL.md` (`npx glxray skill`).

## Transparent Math & Honest Caveats

| Asset Type | GPU VRAM Formula | Reference Size |
| :--- | :--- | :--- |
| **PNG / JPG / WebP / AVIF** | Exact sum of `RGBA8` (4 B/px, 32 bpp) across full mip chain (`~1.333×` base) | 2K = **21.33 MB**, 4K = **85.33 MB** |
| **KTX2 UASTC** | Exact block sum (`4×4`, 16 B/block = **8 bpp**, ASTC 4×4 / BC7) across `levelCount` | 2K = **5.33 MB**, 4K = **21.33 MB** |
| **KTX2 ETC1S** | Exact block sum (`4×4`, **4 bpp** opaque ETC2/BC1; **8 bpp** with alpha) | 2K opaque = **2.67 MB** |
| **HDR / EXR** | `RGBA16F` HalfFloat base (8 B/px, 64 bpp; +PMREM note if used as envMap) | 4K×2K = **64.0 MB** |

- **\*Transfer time (`estTransferBaselineMs`)** is strictly a **pure network transfer baseline** (`bytes * 8 / bandwidth + RTT`) and explicitly excludes JS/Wasm parse, instantiation, HTTP/2 concurrency variance, and GPU shader compilation.
- **Static Asset VRAM (`estVramBytes`)** is a **static texture & geometry memory estimate** assuming non-icon assets in `dist/` are decoded together (favicons / OG / PWA icons are excluded automatically). It is **not** a live device peak VRAM profiler — runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, PMREM cubemaps, and dynamically generated textures add on top of this static baseline.
- **Unity WebGL `.data` / Godot `.pck`**: v0.1 checks outer delivery compression and platform budgets without unpacking proprietary engine containers.

## Quick Usage

```bash
# Terminal report with iOS Safari / WKWebView budget
npx glxray ./dist --preset mobile-ios

# Generate single-file offline interactive HTML Treemap
npx glxray ./dist --html glxray-report.html

# Compare against main branch baseline JSON (PR diff)
npx glxray ./dist --compare base-report.json --out pr-report.json --markdown pr-comment.md

# Token-friendly JSON gate for AI Coding Agents
npx glxray ./dist --preset youtube-playables --json

# Print bundled AI Coding Agent SKILL.md
npx glxray skill
```

## GitHub Action

```yaml
name: WebGL Build Audit
on: [pull_request]

jobs:
  glxray:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci && npm run build
      - uses: xiaoxiath/glxray@v0
        with:
          dir: ./dist
          preset: mobile-ios
          html-out: glxray-report.html
```

## License

MIT
