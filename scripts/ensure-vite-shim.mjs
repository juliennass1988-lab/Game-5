import { mkdirSync, existsSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const binPath = resolve('node_modules/.bin/vite');
if (!existsSync(binPath)) {
  mkdirSync(dirname(binPath), { recursive: true });
  writeFileSync(binPath, '#!/usr/bin/env node\nimport "../../scripts/vite-shim.mjs";\n');
  chmodSync(binPath, 0o755);
}
