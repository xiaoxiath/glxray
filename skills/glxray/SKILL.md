---
name: glxray
description: Static asset & GPU VRAM regression gate for WebGL, Three.js, Babylon.js, and H5/Web game builds. Run after building dist/ to catch oversized textures, uncompressed GLB meshes/animations, and PR asset regressions without a headless browser.
---

# glxray — Static WebGL / Web Game Build Audit

Run `glxray` after `npm run build` when a Three.js, React Three Fiber, Babylon.js, PixiJS, Phaser, or HTML5/WebGL project bundles local 3D models, textures, or audio under `dist/`.

## Command

```bash
npx glxray ./dist --preset mobile-ios --source-root public --json
```

Presets:
- `mobile-ios` (default): community heuristic (180 MB warn / 256 MB fail static VRAM, <=2048px textures)
- `youtube-playables`: YouTube Playables limits (<30 MiB initial load to `gameReady`, <=30 MB single file)
- `crazygames-mobile`: CrazyGames mobile homepage limits (<=20 MB initial, <=1,500 files)
- `poki`: Poki loading targets (~5-8 MB initial)
- `playable-ad`: strict ad-network ceiling (<=5 MB, <=128 MB heuristic VRAM)

## Safe Workflow for Coding Agents

1. **Treat `glxray` as a static asset regression & bloat detector — NOT a blind score to game.**
   - Do **not** blindly downscale hero textures or delete lazy-loaded levels just to force `exitCode === 0`.
   - For multi-level or lazy-loaded apps, configure `scenes` + `entryScene` in `glxray.config.json` so initial-load budgets evaluate the active boot scene rather than the entire `dist/` directory.
2. **Edit source assets (e.g. `public/`), never `dist/`.**
   - Pass `--source-root public` (or set `sourceRoot` in `glxray.config.json`) so commands reference source files.
   - Rebuild and re-run `glxray --compare base.json --json` to confirm real deltas.
3. **Check `prerequisites[]` before executing commands.**
   - `GLB_OPTIMIZE_PIPELINE` emits one merged, non-conflicting command chain using `--slots` (`uastc` for normal/metallicRoughness/occlusion/alpha; `etc1s` for opaque baseColor/emissive).
   - KTX2 steps require `KTX-Software` (`toktx`) installed locally AND `KTX2Loader` configured in your runtime; Meshopt steps require `MeshoptDecoder`. If unavailable in your sandbox, resize/resample/meshopt first or report the missing tool rather than silently shipping broken models.
4. **Inspect `unparsedAssets[]` and `remoteAssets` too.**
   - Static scanning cannot measure runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, procedural geometry draw calls, or remote CDN assets. Pair `glxray` with runtime checks (`renderer.info` / browser profiling) for live frame budgets.
