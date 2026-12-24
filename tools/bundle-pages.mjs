/* Bundle each page's own contiguous runs of same-origin CSS and JS into one
   file per run, so a page asks for a handful of files instead of dozens.

   Why contiguous runs and not "all the scripts on the page": an inline script
   between two files depends on the first and may be depended on by the second.
   Merging across it would move code past the inline script and change what runs
   when. A run is the largest group that can be concatenated without moving
   anything relative to anything else.

   The sources stay in the repo and stay the thing you edit: every bundle is
   generated, carries the list of files it was built from, and is rebuilt with
     node tools/bundle-pages.mjs index.html library.html ...
   CSS url() references are rewritten to stay correct from the bundle's folder.

   Usage: node tools/bundle-pages.mjs <page.html> [...] [--check]
*/
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
/* terser and clean-css are dev-time only: they run here, on the generated
   bundle, never on the source file you edit. Install them with
   `npm i -D terser clean-css` before rebuilding minified bundles. */
let terser = null;
let CleanCSS = null;
try { terser = require('terser'); } catch (e) {}
try { CleanCSS = require('clean-css'); } catch (e) {}

const args = process.argv.slice(2);
const check = args.includes('--check');
const wantMin = !args.includes('--no-min');
const pages = args.filter((a) => !a.startsWith('--'));
const OUT_DIR = 'assets/bundle';
const root = process.cwd();

function isLocal(u) {
  return u && !/^([a-z]+:)?\/\//i.test(u) && !u.startsWith('data:') && !u.startsWith('#');
}
function readLocal(u) {
  const clean = u.split('?')[0].split('#')[0];
  const p = path.join(root, decodeURI(clean));
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
}
/* A file that reads document.currentScript.src is asking "where am I?", almost
   always to load a sibling asset. Inside a bundle that answer is the bundle's
   own URL, in a different folder, so those files stay on their own tag. */
function selfAware(src) {
  return /document\.currentScript/.test(src || '');
}
function cssUrlFix(css, fromFile, toDir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
    if (!isLocal(ref) || ref.startsWith('/')) return m;
    const abs = path.join(path.dirname(fromFile), ref.split('?')[0]);
    let rel = path.relative(toDir, abs).split(path.sep).join('/');
    return `url(${q}${rel}${q})`;
  });
}

for (const page of pages) {
  const file = path.join(root, page);
  let html = fs.readFileSync(file, 'utf8');
  const base = path.basename(page, '.html');
  const made = [];

  /* --- CSS runs --- */
  const cssTag = /<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi;
  const cssTags = [...html.matchAll(cssTag)];
  const cssRuns = [];
  let run = [];
  let lastEnd = -2;
  for (const m of cssTags) {
    const href = (m[0].match(/href=["']([^"']+)["']/) || [])[1];
    const media = (m[0].match(/media=["']([^"']+)["']/) || [])[1];
    const between = html.slice(lastEnd < 0 ? 0 : lastEnd, m.index);
    const contiguous = run.length === 0 || !/<(link|style|script)\b/i.test(between);
    const mergeable = isLocal(href) && !media && readLocal(href) != null;
    if (contiguous && mergeable) { run.push({ tag: m[0], href }); }
    else {
      if (run.length > 1) cssRuns.push(run);
      run = mergeable ? [{ tag: m[0], href }] : [];
    }
    lastEnd = m.index + m[0].length;
  }
  if (run.length > 1) cssRuns.push(run);

  /* --- JS runs (classic, same-origin, no inline script between them) --- */
  const jsTag = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*><\/script>/gi;
  const jsTags = [...html.matchAll(jsTag)];
  const jsRuns = [];
  run = [];
  lastEnd = -2;
  for (const m of jsTags) {
    const tag = m[0];
    const src = m[1];
    const isModule = /type=["']module["']/i.test(tag);
    const isDefer = /\bdefer\b/i.test(tag);
    const isAsync = /\basync\b/i.test(tag);
    const between = html.slice(lastEnd < 0 ? 0 : lastEnd, m.index);
    const contiguous = run.length === 0 || !/<script\b/i.test(between);
    const sameKind = run.length === 0 || (run[0].defer === isDefer && run[0].async === isAsync);
    const body = readLocal(src);
    const mergeable = isLocal(src) && !isModule && !isAsync && body != null && !selfAware(body) && !/^\s*(import|export)\s/m.test(body);
    if (contiguous && sameKind && mergeable) run.push({ tag, src, defer: isDefer, async: isAsync });
    else {
      if (run.length > 1) jsRuns.push(run);
      run = mergeable ? [{ tag, src, defer: isDefer, async: isAsync }] : [];
    }
    lastEnd = m.index + m[0].length;
  }
  if (run.length > 1) jsRuns.push(run);

  const plan = { page, cssRuns: cssRuns.map((r) => r.map((x) => x.href)), jsRuns: jsRuns.map((r) => r.map((x) => x.src)) };
  if (check) { console.log(JSON.stringify(plan, null, 1)); continue; }

  let n = 0;
  for (const r of cssRuns) {
    const outName = `${base}.${++n}.css`;
    const outPath = path.join(root, OUT_DIR, outName);
    const body = r.map((x) => {
      const src = readLocal(x.href);
      return `/* ==== ${x.href} ==== */\n` + cssUrlFix(src, path.join(root, x.href.split('?')[0]), path.join(root, OUT_DIR));
    }).join('\n');
    let out = body;
    if (wantMin && CleanCSS) out = new CleanCSS({ level: 1, rebase: false }).minify(body).styles || body;
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `/* generated by tools/bundle-pages.mjs from: ${r.map((x) => x.href).join(', ')} */\n${out}\n`);
    made.push(outPath);
    const first = r[0].tag;
    const newTag = `<link rel="stylesheet" href="${OUT_DIR}/${outName}">`;
    html = html.replace(first, newTag);
    for (const x of r.slice(1)) html = html.replace(x.tag, '');
  }
  n = 0;
  for (const r of jsRuns) {
    const outName = `${base}.${++n}.js`;
    const outPath = path.join(root, OUT_DIR, outName);
    let body = r.map((x) => `/* ==== ${x.src} ==== */\n` + readLocal(x.src)).join('\n;\n');
    if (wantMin && terser) {
      /* mangle/compress locals only: the page's inline onclick="startGame()"
         handlers call these files' top-level names, so top-level identifiers
         must survive minification */
      const out = await terser.minify(body, {
        compress: { toplevel: false, passes: 1 },
        mangle: { toplevel: false },
        format: { comments: false },
      });
      if (out && out.code) body = out.code;
    }
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `/* generated by tools/bundle-pages.mjs from: ${r.map((x) => x.src).join(', ')} */\n${body}\n`);
    made.push(outPath);
    const attrs = r[0].defer ? ' defer' : '';
    const newTag = `<script src="${OUT_DIR}/${outName}"${attrs}></script>`;
    html = html.replace(r[0].tag, newTag);
    for (const x of r.slice(1)) html = html.replace(x.tag, '');
  }
  fs.writeFileSync(file, html);
  console.log(page, '->', plan.cssRuns.length, 'css runs,', plan.jsRuns.length, 'js runs;', made.length, 'files written');
}
