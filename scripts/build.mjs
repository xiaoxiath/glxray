import { build } from 'esbuild';
import { chmodSync, mkdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

const shared = {
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  sourcemap: false,
  logLevel: 'info',
};

// 1. CLI entry (externalizes lightweight runtime deps for fast npm install)
await build({
  ...shared,
  entryPoints: ['src/cli.ts'],
  outfile: 'dist/cli.mjs',
  external: ['image-size', 'ktx-parse', 'picocolors'],
  banner: {
    js: '#!/usr/bin/env node',
  },
});
chmodSync('dist/cli.mjs', 0o755);

// 2. Programmatic library entry
await build({
  ...shared,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.mjs',
  external: ['image-size', 'ktx-parse', 'picocolors'],
});

// 3. Self-contained GitHub Action bundle (zero runtime install needed in CI)
await build({
  ...shared,
  entryPoints: ['src/action.ts'],
  outfile: 'dist/action.mjs',
  minify: false,
});
