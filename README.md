# glxray

**Static X-ray for WebGL, Three.js & Web Game builds.**  
Catches hidden iOS GPU VRAM bombs, uncompressed GLB meshes, audio bloat, and platform budget regressions in **< 2 seconds** — with **zero headless browser, zero GPU runner requirements, and zero cloud uploads**.

```bash
npx glxray ./dist --preset mobile-ios
```

## Why `glxray`?

A `dist/` folder that looks like **12 MB on disk** can explode to **340+ MB of GPU VRAM** when PNG/JPG/WebP textures (especially those buried inside `.glb` files) decode into uncompressed `RGBA8 + mipmaps` on mobile GPUs — silently triggering iOS Safari / WKWebView OOM crashes.

Generic bundle tools (`size-limit`, `compressed-size-action`) cannot see inside `.glb` models or calculate GPU VRAM expansion. Browser-based profilers are flaky on GPU-less CI runners and require a live public URL. **`glxray` inspects your local `dist/` binaries deterministically in <2s.**

## What It Audits

- **Three Ledgers in One View**
  1. **Disk Size** (merges companion `.br`/`.gz` files; ignores `.map` source maps by default)
  2. **Transfer Size** (real Brotli + Gzip + transparent pure-network transfer baseline)
  3. **Est. GPU VRAM** (standalone + GLB-embedded textures + GLB geometry buffers)
- **Zero-Crash GLB / glTF 2.0 Parser**: Inspects `KHR_draco_mesh_compression`, `EXT_meshopt_compression`, `KHR_texture_basisu`, `EXT_texture_webp`, material slots (`normal`, `baseColor`, `metallicRoughness`), and embedded textures without needing heavy Draco WASM decoders.
- **5 Platform Budget Presets**: `mobile-ios`, `youtube-playables`, `crazygames-mobile`, `poki`, `playable-ad`.
- **Actionable Per-File Prescriptions**: Exact MB / VRAM savings with copyable `gltf-transform`, `toktx`, and `ffmpeg` commands.
- **Single-File Offline HTML Report (`--html`)**: Interactive Squarified Treemap with one-click **`Est. GPU VRAM` ⇄ `Transfer (Brotli)` ⇄ `Disk`** switching.
- **GitHub Action PR Gate**: Sticky PR comments with file-by-file Transfer & VRAM deltas (`--compare`).
- **AI Coding Agent Ready**: Compact `< 2 KB` `--json` output, semantic exit codes (`0` pass, `1` budget fail, `2` error), and bundled `skills/glxray/SKILL.md` (`npx glxray skill`).

## Transparent Math & Honest Caveats

| Asset Type | GPU VRAM Formula | Reference Size |
| :--- | :--- | :--- |
| **PNG / JPG / WebP / AVIF** | Exact sum of `RGBA8` (4 B/px, 32 bpp) across full mip chain (`~1.333×` base) | 2K = **21.33 MB**, 4K = **85.33 MB** |
| **KTX2 UASTC** | Exact block sum (`4×4`, 16 B/block = **8 bpp**, ASTC 4×4 / BC7) across `levelCount` | 2K = **5.33 MB**, 4K = **21.33 MB** |
| **KTX2 ETC1S** | Exact block sum (`4×4`, **4 bpp** opaque ETC2/BC1; **8 bpp** with alpha) | 2K opaque = **2.67 MB** |
| **HDR / EXR** | `RGBA16F` HalfFloat base (8 B/px, 64 bpp; +PMREM note if used as envMap) | 4K×2K = **64.0 MB** |

- **Transfer time (`estTransferBaselineMs`)** is strictly a **pure network transfer baseline** (`bytes * 8 / bandwidth + RTT`) and explicitly excludes JS/Wasm parse, instantiation, and GPU shader compilation.
- **Est. GPU VRAM** represents a **worst-case concurrent peak** across non-icon textures in `dist/` (favicons / OG / PWA icons are excluded automatically).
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
          node-version: 20
      - run: npm ci && npm run build
      - uses: <owner>/glxray@v0
        with:
          dir: ./dist
          preset: mobile-ios
          html-out: glxray-report.html
```

## License

MIT
