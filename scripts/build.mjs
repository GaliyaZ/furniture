/**
 * Сборка продакшен-версии в папку dist/:
 *  - CSS: postcss-import (склейка) → autoprefixer (префиксы по browserslist) → cssnano (минификация)
 *  - JS:  terser (минификация)
 *  - HTML: html-minifier-terser
 *  - остальные файлы (img, manifest, robots) копируются как есть
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import postcssImport from 'postcss-import';
import autoprefixer from 'autoprefixer';
import cssnano from 'cssnano';
import { minify as terser } from 'terser';
import { minify as htmlMinify } from 'html-minifier-terser';

const SRC = 'src';
const DIST = 'dist';

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

async function build() {
  await fs.rm(DIST, { recursive: true, force: true });
  await copyDir(SRC, DIST);

  // CSS
  const cssIn = path.join(SRC, 'css/main.css');
  const css = await fs.readFile(cssIn, 'utf8');
  const cssOut = await postcss([postcssImport(), autoprefixer(), cssnano({ preset: 'default' })])
    .process(css, { from: cssIn, to: path.join(DIST, 'css/main.css') });
  await fs.rm(path.join(DIST, 'css'), { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, 'css'), { recursive: true });
  await fs.writeFile(path.join(DIST, 'css/main.css'), cssOut.css);

  // JS
  const js = await fs.readFile(path.join(SRC, 'js/main.js'), 'utf8');
  const jsOut = await terser(js, { ecma: 2017, compress: true, mangle: true });
  await fs.writeFile(path.join(DIST, 'js/main.js'), jsOut.code);

  // HTML
  const html = await fs.readFile(path.join(SRC, 'index.html'), 'utf8');
  const htmlOut = await htmlMinify(html, {
    collapseWhitespace: true,
    removeComments: true,
    minifyCSS: true,
    minifyJS: true,
    keepClosingSlash: true
  });
  await fs.writeFile(path.join(DIST, 'index.html'), htmlOut);

  const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
  console.log(`✔ dist готов: html ${kb(htmlOut)}, css ${kb(cssOut.css)}, js ${kb(jsOut.code)}`);
}

build().catch((e) => { console.error(e); process.exit(1); });
