---
name: glxray
description: Static bundle size & GPU VRAM budget gate for WebGL, Three.js, Babylon.js, and H5/Web game builds. Run after building dist/ to catch iOS VRAM OOM bombs, oversized textures, uncompressed GLB meshes, and platform budget regressions without a headless browser.
---

# glxray — Static WebGL / Web Game Build Gate

Run `glxray` after `npm run build` whenever generating or modifying a Three.js, React Three Fiber, Babylon.js, PixiJS, or HTML5/WebGL game.

## Command

```bash
npx glxray ./dist --preset mobile-ios --json
```

Available `--preset` targets:
- `mobile-ios` (default): 256 MB VRAM hard ceiling, 15 MB Brotli transfer, <=2048px textures
- `youtube-playables`: 30 MiB initial hard ceiling, <=30 MB single file
- `crazygames-mobile`: 20 MB initial mobile homepage cap, <=1,500 files
- `poki`: 8 MB transfer target, <=8s 4G baseline
- `playable-ad`: 5 MB transfer cap, 128 MB VRAM cap, <=1024px textures

## Interpreting Output & Fixing Failures

- **Exit codes**: `0` = pass (warnings allowed), `1` = hard budget exceeded, `2` = CLI/path error.
- Inspect `prescriptions[]` in the JSON output (sorted by severity & impact):
  1. `VRAM_BOMB_RESIZE_AND_KTX2` / `TEXTURE_UNCOMPRESSED_GPU` / `HDR_OVERSIZED`: Highest priority for iOS Safari OOM crashes. Resize textures >2048px and use KTX2 (`uastc` for normal/roughness/alpha maps; `etc1s` for opaque albedo) or lower-resolution IBL HDR maps. For HTML/CSS `DOM_IMAGE_*` hits, resize and convert to WebP/AVIF instead of KTX2.
  2. `GLB_NO_GEOMETRY_COMPRESSION` / `GLB_HEAVY_ANIMATIONS`: Apply `gltf-transform meshopt` / `resample` to shrink mesh and animation keyframe buffers.
  3. `AUDIO_UNCOMPRESSED_WAV`: Transcode PCM `.wav` to 128 kbps `.ogg`/`.mp3`.
  4. `DUPLICATE_ASSET_HASH` / `HTML_CRITICAL_PATH_BLOCKING` / `LARGE_UNSPLIT_JS` / `UNAUDITED_REMOTE_ASSETS`: Deduplicate identical assets, add `defer`/`type="module"`, preload large `.wasm`, lazy-load heavy modules, and audit any hardcoded remote CDN 3D/Wasm URLs listed under `remoteAssets`.
- Re-run `npx glxray ./dist --preset <preset> --json` until `exitCode === 0`.

## Metric Caveats (Be Transparent)

- `estVramBytes` is a **static texture & geometry VRAM estimate** (RGBA8 + full mipmaps for PNG/JPG/WebP; block-accurate mip sum for KTX2) assuming non-icon textures in `dist/` are loaded together. It does **not** measure live device runtime peak VRAM (excludes dynamic RenderTargets, MSAA/post-processing FBOs, shadow maps, and runtime allocations).
- `estTransferBaselineMs` is a **pure network transfer baseline** and excludes JS/Wasm instantiation and GPU shader compilation.
