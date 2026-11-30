# glxray

**Fast, deterministic PR regression guard & static X-ray for WebGL, Three.js, Babylon.js & HTML5 Web Game builds.**  
Inspects local `dist/` folders in **< 2 seconds** — with **zero headless browser, zero GPU runner requirements, and only 3 zero-dependency runtime packages** (`image-size`, `ktx-parse`, `picocolors`).

```bash
npx glxray ./dist --preset mobile-ios --source-root public
```

## Where `glxray` Fits (and Where It Doesn't)

Generic bundle tools (`size-limit`, `compressed-size-action`) cannot see inside `.glb` models or calculate GPU texture expansion (e.g., a 1.4 MB 4K JPG inside a `.glb` expands to **85.3 MB** of decoded RGBA8+mipmap GPU memory). Browser profilers are flaky on GPU-less CI runners and require a live URL.

- **Best fit**: PR asset regression checks and pre-release audits for Three.js / R3F / Babylon.js / PixiJS / H5 projects whose models, textures, and audio ship inside `dist/`.
- **Not a live GPU profiler**: Runtime `renderer.info`, Safari/Chrome memory profiling, RenderTargets/FBOs, draw calls, and shader compilation still belong to runtime browser tests. `glxray` is the fast, deterministic **static front gate** in CI.

## Real-World Benchmark: Public Khronos & Three.js Models

Scanned directly from official [Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) and [Three.js Examples](https://github.com/mrdoob/three.js) (`node benchmarks/run.mjs`) — **0.00% byte error** vs `@gltf-transform/cli inspect --format=csv`:

| Single Public Model | Scan Time | Disk Size | Brotli Transfer | Est. Static Asset VRAM\*\* | Hidden Expansion Highlight |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **`DamagedHelmet.glb`** | 105 ms | 3.60 MB | 3.21 MB | **107.2 MB** (`29.8×`) | 95.2 KB emissive JPG → **21.33 MB VRAM** (`229×`) |
| **`LittlestTokyo.glb`** *(Draco)* | 103 ms | 3.94 MB | 3.44 MB | **108.1 MB** (`27.4×`) | 1.41 MB 4K JPG → **85.33 MB VRAM** (`60.5×`) |
| **`DragonAttenuation.glb`** | 207 ms | 6.11 MB | 3.78 MB | **48.21 MB** (`7.9×`) | **2.5 KB** 2K PNG → **21.33 MB VRAM** (`8,916×`) |
| **`ChronographWatch.glb`** | 222 ms | 7.10 MB | 5.65 MB | **72.25 MB** (`10.2×`) | 3× 2K PNGs → **64.0 MB VRAM** |
| **`MosquitoInAmber.glb`** | 489 ms | 23.11 MB | 22.57 MB | **235.7 MB** (`10.2×`) | 2× 4K textures → **170.7 MB VRAM** |

### Empirical Before / After (`MosquitoInAmber.glb` + `DamagedHelmet.glb`)

Running `gltf-transform resize` + `meshopt` (without KTX2 yet):

| Metric | Before | After | Measured Delta (`--compare`) |
| :--- | ---: | ---: | ---: |
| **Disk Size** | 26.71 MB | 11.63 MB | **-15.08 MB (-56%)** |
| **Brotli Transfer** | 25.78 MB | 11.52 MB | **-14.26 MB (-55%)** |
| **Est. Static Asset VRAM**\*\* | 342.9 MB | **134.0 MB** | **-208.8 MB (-61%)** |
| **Est. 4G Transfer Baseline**\* | 21.8s | 9.8s | **-12.0s** |

*(Adding KTX2 UASTC/ETC1S requires `KTX-Software` (`toktx`) + runtime `KTX2Loader` and further cuts static texture VRAM by ~4×.)*

## Key Capabilities (`v0.2.0`)

- **Three Ledgers + Explicit Gaps**: Disk Size, real Brotli/Gzip Transfer Size (with `.gz`-only estimate tracking), and **Est. Static Asset VRAM** — plus explicit `unparsedAssets` reporting (corrupt/truncated GLBs are never silently counted as `0 B`) and separate `DOM Image RAM` tracking (HTML/CSS `<img>` images do not inflate WebGL VRAM).
- **Zero-Crash GLB / glTF 2.0 Static Parser**: Reads Draco, Meshopt, KTX2, WebP, material slots, `primitive.targets` (morph targets), `EXT_mesh_gpu_instancing`, and `animations[]` keyframe buffers without loading Draco WASM decoders.
- **Merged Per-GLB Optimization Pipeline (`--slots`)**: Emits **one non-conflicting command chain per GLB** (`resize` → `uastc --slots` for normal/metallicRoughness/occlusion → `etc1s --slots` for opaque baseColor/emissive → `resample`/`meshopt`), with explicit prerequisites and `--source-root` mapping back to source directories.
- **Scene-Scoped Budgets (`scenes` / `entryScene`)**: Group multi-level or lazy-loaded builds in `glxray.config.json` so initial-load budgets evaluate your active boot scene instead of penalizing Level 5 assets.
- **Engine-Aware Mipmaps & KTX2 Fallback Range**: Automatically disables 3D mipmap assumptions on 2D-only PixiJS/Phaser builds and reports the 32 bpp RGBA8 fallback upper bound when KTX2 textures are present.
- **Offline Remote CDN Detection**: Flags hardcoded remote 3D/Wasm URLs (`UNAUDITED_REMOTE_ASSETS`) in JS/HTML/JSON without making network requests.
- **Single-File Offline HTML Treemap (`--html`)** + **Safe GitHub Action PR Gate (`xiaoxiath/glxray@v0`)** + **Compact AI Agent `--json` (~2–4 KB) & `SKILL.md`**.

## Platform Presets & Sources

| Preset | Transfer (Warn / Fail) | Static VRAM (Warn / Fail) | Classification & Reference |
| :--- | :--- | :--- | :--- |
| `mobile-ios` *(default)* | 8 MB / 15 MB | 180 MB / 256 MB | **Community heuristic** (iOS Jetsam limits total unified process memory, not GPU VRAM alone) |
| `youtube-playables` | 15 MB / 30 MB | 200 MB / 300 MB *(heuristic)* | [YouTube Playables Technical Requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability) (`<30 MiB` initial to `gameReady`, `<=30 MB` single file, `<=250 MB` total) |
| `crazygames-mobile` | 15 MB / 20 MB | 200 MB / 300 MB *(heuristic)* | [CrazyGames Technical Requirements](https://docs.crazygames.com/requirements/technical/) (`<=20 MB` mobile homepage, `<=250 MB` total, `<=1,500` files) |
| `poki` | 5 MB / 8 MB | 180 MB / 256 MB *(heuristic)* | [Poki Technical Requirements](https://sdk.poki.com/technical-requirements.html) (fast time-to-play target) |
| `playable-ad` | 2 MB / 5 MB | 64 MB / 128 MB | **Community heuristic** (ad-network payload ceiling) |

## Transparent Math & Caveats

- **\*Transfer time (`estTransferBaselineMs`)** is strictly a **pure network transfer baseline** (`bytes * 8 / bandwidth + RTT`) and excludes JS/Wasm parsing, HTTP/2 concurrency variance, and GPU shader compilation.
- **\*\*Est. Static Asset VRAM (`estVramBytes`)** estimates decoded texture + geometry buffers only (RGBA8 + mipmaps for 3D uncompressed textures; non-mipmapped RGBA8 for 2D Pixi/Phaser; exact block sum for KTX2 UASTC 8 bpp / ETC1S 4 bpp mobile or up to 8 bpp BC7 desktop; RGBA16F for HDR/EXR). It is **not** live device peak VRAM — runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and dynamic allocations add on top.
- **Unity WebGL `.data` / Godot `.pck`**: v0.2 audits outer compression & platform budgets without unpacking proprietary engine containers.

## Configuration (`glxray.config.json`)

```json
{
  "preset": "mobile-ios",
  "sourceRoot": "public",
  "entryScene": "boot",
  "scenes": {
    "boot": ["index.html", "assets/index-*.js", "models/lobby.glb"],
    "level-1": ["models/level1/**"]
  },
  "maxVramRegressionBytes": 20971520,
  "maxTransferRegressionBytes": 1048576
}
```

## GitHub Action (PR Diff + Regression Gate)

`fail-on-budget` defaults to `false` (advisory Sticky PR Comments; fork PR read-only tokens degrade cleanly to a warning without failing outputs). For PR diff regression gates, save a baseline report on `main` (or build base + PR in one job) and pass `compare`:

```yaml
name: WebGL Build Audit
on: [pull_request]

jobs:
  glxray:
    runs-on: ubuntu-latest
    permissions:
      contents: read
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
          # Optional: pass compare: base-report.json and fail-on-budget: 'true' for hard PR gates
          html-out: glxray-report.html
```

## License

MIT
