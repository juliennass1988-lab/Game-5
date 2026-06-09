#!/usr/bin/env node
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync, statSync, createReadStream, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const command = process.argv[2] ?? 'dev';
const root = process.cwd();
const dist = resolve(root, 'dist');

function walk(dir, cb) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) walk(file, cb);
    else cb(file);
  }
}

function patchImports(file) {
  let text = readFileSync(file, 'utf8');
  text = text.replace("import './styles.css';\n", '');
  text = text.replace(/(from\s+['"])(\.{1,2}\/[^'"]+)(['"])/g, (m, start, spec, end) => {
    if (/\.(js|css|json)$/.test(spec)) return m;
    return `${start}${spec}.js${end}`;
  });
  text = text.replace(/(import\(['"])(\.{1,2}\/[^'"]+)(['"]\))/g, (m, start, spec, end) => {
    if (/\.(js|css|json)$/.test(spec)) return m;
    return `${start}${spec}.js${end}`;
  });
  writeFileSync(file, text);
}

function build() {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, 'src'), { recursive: true });
  writeFileSync(join(dist, 'tsconfig.shim.json'), JSON.stringify({ extends: '../tsconfig.json', include: ['../src'], compilerOptions: { noEmit: false, outDir: './src', rootDir: '../src' } }));
  const tsc = spawnSync('tsc', ['--project', join(dist, 'tsconfig.shim.json')], { stdio: 'inherit' });
  if (tsc.status !== 0) process.exit(tsc.status ?? 1);
  walk(join(dist, 'src'), (file) => { if (extname(file) === '.js') patchImports(file); });
  copyFileSync(resolve(root, 'src/styles.css'), join(dist, 'src/styles.css'));
  const html = readFileSync(resolve(root, 'index.html'), 'utf8')
    .replace('<script type="module" src="/src/main.ts"></script>', '<link rel="stylesheet" href="/src/styles.css" /><script type="module" src="/src/main.js"></script>');
  writeFileSync(join(dist, 'index.html'), html);
  console.log('vite shim: built fallback dist/');
}

function serve() {
  build();
  const serveRoot = dist;
  const port = Number(process.env.PORT ?? 5173);
  const types = new Map([['.html', 'text/html'], ['.css', 'text/css'], ['.js', 'text/javascript'], ['.ts', 'text/javascript']]);
  createServer((request, response) => {
    const url = new URL(request.url ?? '/', `http://localhost:${port}`);
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = resolve(serveRoot, pathname.slice(1));
    if (!file.startsWith(serveRoot) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }
    response.setHeader('Content-Type', types.get(extname(file)) ?? 'application/octet-stream');
    if (extname(file) === '.ts') {
      response.end(readFileSync(file, 'utf8'));
      return;
    }
    createReadStream(file).pipe(response);
  }).listen(port, '0.0.0.0', () => console.log(`vite shim: dev server at http://localhost:${port}`));
}

if (command === 'build') build();
else serve();
