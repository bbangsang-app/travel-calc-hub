import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');

function walkHtml(dir) {
  let res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) res = res.concat(walkHtml(full));
    else if (entry.name.endsWith('.html')) res.push(full);
  }
  return res;
}

function resolveDistTarget(cleanPath) {
  if (cleanPath === '/') return path.join(distDir, 'index.html');
  const stripped = cleanPath.replace(/^\/+/, '');
  const asIndex = path.join(distDir, stripped, 'index.html');
  if (fs.existsSync(asIndex)) return asIndex;
  const asDirect = path.join(distDir, stripped);
  if (fs.existsSync(asDirect) && fs.statSync(asDirect).isFile()) return asDirect;
  const asHtml = path.join(distDir, `${stripped}.html`);
  if (fs.existsSync(asHtml)) return asHtml;
  return null;
}

const htmlFiles = walkHtml(distDir);
const idCache = new Map();

function getIds(filePath) {
  if (idCache.has(filePath)) return idCache.get(filePath);
  const html = fs.readFileSync(filePath, 'utf8');
  const ids = new Set();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(m[1]);
  }
  idCache.set(filePath, ids);
  return ids;
}

let totalLinks = 0;
const errors = [];
const warnings = [];

for (const file of htmlFiles) {
  const relFile = path.relative(distDir, file);
  const html = fs.readFileSync(file, 'utf8');

  const refs = [
    ...Array.from(html.matchAll(/\bhref="([^"]+)"/g)).map((m) => m[1]),
    ...Array.from(html.matchAll(/\bsrc="([^"]+)"/g)).map((m) => m[1]),
  ];

  for (const ref of refs) {
    if (
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('//') ||
      ref.startsWith('mailto:') ||
      ref.startsWith('tel:') ||
      ref.startsWith('data:')
    ) {
      continue;
    }

    totalLinks++;

    if (ref.startsWith('#')) {
      const targetId = ref.slice(1);
      if (targetId && !getIds(file).has(targetId)) {
        errors.push(`${relFile}: missing local anchor #${targetId}`);
      }
      continue;
    }

    if (!ref.startsWith('/')) continue;

    const [pathPart, hashPart] = ref.split('#');
    const resolved = resolveDistTarget(pathPart);
    if (!resolved) {
      errors.push(`${relFile}: broken internal link "${ref}"`);
      continue;
    }

    if (!pathPart.endsWith('/') && !path.extname(pathPart)) {
      warnings.push(`${relFile}: internal link missing trailing slash "${ref}"`);
    }

    if (hashPart && !getIds(resolved).has(hashPart)) {
      errors.push(`${relFile}: missing anchor "#${hashPart}" in target "${pathPart}"`);
    }
  }
}

for (const w of warnings) {
  console.warn(`[WARN] ${w}`);
}

if (errors.length > 0) {
  for (const e of errors) console.error(`[ERR] ${e}`);
  process.exit(1);
}

console.log(`[OK] ${htmlFiles.length} pages, ${totalLinks} internal links verified (0 errors)`);
