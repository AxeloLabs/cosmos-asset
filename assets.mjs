#!/usr/bin/env node
// cosmos-asset is the source of truth of every logo and favicon of the monorepo-root axelo--cosmos-v4, ranged
// `<logo>/<usage>/<file>`. A repo next to this one that needs a logo holds a copy in a folder named `assets`, under the
// same path and the same name. No logo of a design system or of Axelo lives here: they are in `ds-asset` (axelo--ds)
// and in `axelo-asset` (axelo--erp-v4).
//
//   node assets.mjs check   fails when a copy differs from this folder or is missing in it, or when index.html is stale
//   node assets.mjs sync    writes this folder over the copies that differ, then writes index.html
//
// A copy is a real file, not a link: git keeps no hard link, and GitHub shows a symbolic link as a path.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
// The repos of cosmos stand next to the main checkout of this one: a worktree of cosmos-asset reads them there.
const checkout = dirname(
  execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: root, encoding: 'utf8' }).trim(),
);
const monorepo = dirname(checkout);
const mode = process.argv[2];
if (!['check', 'sync'].includes(mode)) {
  console.error('usage: node assets.mjs check|sync');
  process.exit(2);
}

const COPIES = 'assets';
const INDEX = 'index.html';
const IMAGE = /\.(svg|png|ico|webp|gif|jpe?g)$/i;

/** The files of a repo that git tracks or would track: the ignored folders (node_modules, 9-generated) stay out. */
const filesOf = (repo) =>
  execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: repo,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  })
    .split('\0')
    .filter((file) => file && existsSync(join(repo, file)));

/** The images of this folder, by their path in it. */
const sources = filesOf(root)
  .filter((file) => IMAGE.test(file))
  .sort();
const atRoot = new Set(sources);
const groups = new Set(sources.map((path) => path.split('/')[0]));

/** The repos next to this one. */
const repos = readdirSync(monorepo, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== basename(checkout))
  .map((entry) => entry.name)
  .filter((name) => existsSync(join(monorepo, name, '.git')))
  .sort();

/** The copies: what follows the last folder `assets` of a path, when it starts with a group of this folder. */
const copies = repos.flatMap((repo) =>
  filesOf(join(monorepo, repo)).flatMap((file) => {
    const at = `/${file}`.lastIndexOf(`/${COPIES}/`);
    const path = at >= 0 ? file.slice(at + COPIES.length + 1) : '';
    const module = at > 0 ? `${repo}/${file.slice(0, at - 1)}` : repo;
    return groups.has(path.split('/')[0]) ? [{ file: join(monorepo, repo, file), name: `${repo}/${file}`, module, path }] : [];
  }),
);

const errors = [];
let written = 0;
for (const copy of copies) {
  if (!atRoot.has(copy.path)) errors.push(`${copy.name}: no ${copy.path} in cosmos-asset`);
  else if (!readFileSync(copy.file).equals(readFileSync(join(root, copy.path)))) {
    if (mode === 'sync') {
      copyFileSync(join(root, copy.path), copy.file);
      written += 1;
    } else errors.push(`${copy.name}: differs from cosmos-asset/${copy.path}`);
  }
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The page that shows every image of this folder, group by group, with the modules that hold a copy of it. */
function indexPage() {
  const users = new Map();
  for (const copy of copies) users.set(copy.path, [...(users.get(copy.path) ?? []), copy.module]);
  const byGroup = new Map();
  for (const path of sources) byGroup.set(dirname(path), [...(byGroup.get(dirname(path)) ?? []), path]);
  const sections = [...byGroup].map(([group, paths]) => {
    const items = paths.map((path) => {
      const modules = users.get(path) ?? [];
      const title = modules.length ? modules.join('\n') : 'no copy';
      const count = `${modules.length} ${modules.length === 1 ? 'copy' : 'copies'}`;
      return `<a href="${escape(path)}" title="${escape(title)}"><img src="${escape(path)}" alt="" loading="lazy"><span>${escape(path.slice(group.length + 1))}</span><small>${count}</small></a>`;
    });
    return `<h2>${escape(group)}/ <small>${paths.length}</small></h2>\n<div class="row">${items.join('')}</div>`;
  });
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>cosmos-asset</title>
<style>
body{font:14px system-ui,sans-serif;margin:24px;background:#808391;color:#fff}
h2{margin:28px 0 8px;font-size:16px}
small{opacity:.7;font-weight:400}
.row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px;padding:16px;border-radius:8px;background:#fff;color:#0a0b13}
a{display:flex;flex-direction:column;align-items:center;gap:4px;color:inherit;text-decoration:none;font-size:11px;padding:4px;border-radius:6px}
a:hover{outline:1px solid #888}
img{max-width:192px;max-height:128px}
</style>
<h1>cosmos-asset</h1>
<p>The source of truth of every logo and favicon of axelo--cosmos-v4. Written by <code>node assets.mjs sync</code>: an image shows at its own size, 192 x 128 pixels at most, with the number of modules that hold a copy of it (their names on hover).</p>
${sections.join('\n')}
</html>
`;
}

const page = indexPage();
const index = join(root, INDEX);
if (!existsSync(index) || readFileSync(index, 'utf8') !== page) {
  if (mode === 'sync') {
    writeFileSync(index, page);
    written += 1;
  } else errors.push(`${INDEX}: stale, run node assets.mjs sync`);
}

for (const error of errors) console.error(error);
console.log(
  `cosmos-asset: ${sources.length} images, ${copies.length} copies in ${new Set(copies.map((copy) => copy.module)).size} modules of ${repos.length} repos` +
    (mode === 'sync' ? `, ${written} written` : '') +
    (errors.length ? `, ${errors.length} errors` : ''),
);
process.exit(errors.length ? 1 : 0);
