import { build } from 'esbuild';

// Workspace packages export TypeScript source, so plain Node cannot load the
// compiled apps. Bundling each process entrypoint produces a self-contained
// ESM file that the container images run directly.
const entries = {
  api: 'apps/api/src/index.ts',
  worker: 'apps/worker/src/main.ts',
  web: 'apps/web/src/index.ts',
};

for (const [name, entry] of Object.entries(entries)) {
  await build({
    entryPoints: [entry],
    outfile: `dist/bundles/${name}.mjs`,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    sourcemap: true,
    external: ['pg-native'],
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  });
}
process.stdout.write(`bundled ${Object.keys(entries).join(', ')}\n`);
