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

const htmlFiles = walkHtml(distDir);
const errors = [];

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file);
  const html = fs.readFileSync(file, 'utf8');

  // 1. Canonical count === 1
  const canonicals = Array.from(html.matchAll(/<link rel="canonical" href="([^"]+)"/g));
  if (canonicals.length !== 1) {
    errors.push(`${rel}: expected 1 canonical, found ${canonicals.length}`);
  }

  // 2. hreflang checks (skip 404.html)
  if (rel !== '404.html') {
    const hreflangs = Array.from(html.matchAll(/<link rel="alternate" hreflang="([^"]+)"/g)).map(
      (m) => m[1],
    );
    if (!hreflangs.includes('ko') || !hreflangs.includes('x-default')) {
      errors.push(`${rel}: missing ko or x-default hreflang`);
    }
  }

  // 3. No 2025-11-29 / 2025년 11월
  if (html.includes('2025-11-29') || html.includes('2025년 11월')) {
    errors.push(`${rel}: stale 2025-11-29 date found`);
  }

  // 4. No real ca-pub or personal email
  const caPubs = Array.from(html.matchAll(/ca-pub-([0-9]+)/g)).map((m) => m[1]);
  for (const id of caPubs) {
    if (id !== '0000000000000000') {
      errors.push(`${rel}: non-placeholder AdSense ID found: ca-pub-${id}`);
    }
  }
  const emails = Array.from(html.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)).map(
    (m) => m[1],
  );
  for (const domain of emails) {
    if (domain !== 'example.com') {
      errors.push(`${rel}: non-placeholder email domain found: ${domain}`);
    }
  }

  // 5. No Korean characters inside <main> of /en/ tools (3) and /en/ guides (3)
  if (
    rel.startsWith('en/tools/japan-tax-refund') ||
    rel.startsWith('en/tools/china-payment-fee') ||
    rel.startsWith('en/tools/fx-dcc-atm') ||
    rel.startsWith('en/guides/japan-tax-refund') ||
    rel.startsWith('en/guides/china-payment-fees') ||
    rel.startsWith('en/guides/fx-dcc-atm-fees')
  ) {
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
    const mainHtml = mainMatch ? mainMatch[1] : html;
    if (/[가-힣]/.test(mainHtml)) {
      errors.push(`${rel}: Korean characters found inside <main> of English page`);
    }
  }
}

// 6. Sitemap /en/ count >= 15
const sitemap = fs.readFileSync(path.join(distDir, 'sitemap-0.xml'), 'utf8');
const enUrls = Array.from(sitemap.matchAll(/<loc>[^<]*\/en\/[^<]*<\/loc>/g));
if (enUrls.length < 15) {
  errors.push(`sitemap-0.xml: expected >= 15 /en/ URLs, found ${enUrls.length}`);
}

if (errors.length > 0) {
  for (const e of errors) console.error(`[ERR] ${e}`);
  process.exit(1);
}

console.log(
  `[OK] i18n, canonical, hreflang, privacy, and English purity checks passed (${htmlFiles.length} pages, ${enUrls.length} /en/ sitemap URLs)`,
);
