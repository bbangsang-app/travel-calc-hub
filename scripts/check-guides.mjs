import fs from 'node:fs';
import path from 'node:path';

const guidesDir = path.resolve('src/content/guides');

function walkMd(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(walkMd(full));
    else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) results.push(full);
  }
  return results;
}

const files = walkMd(guidesDir);
let hasWarning = false;

for (const fullPath of files) {
  const rel = path.relative(guidesDir, fullPath);
  const isEn = rel.startsWith(`en${path.sep}`);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    console.warn(`[WARN] ${rel}: frontmatter missing.`);
    hasWarning = true;
    continue;
  }

  const body = match[2].trim();
  const intro = body.slice(0, 400);
  if (!intro.includes('/tools/')) {
    console.warn(`[WARN] ${rel}: missing contextual link (/tools/...) in intro.`);
    hasWarning = true;
  }

  if (isEn) {
    const words = body.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
    if (words < 700) {
      console.warn(`[WARN] ${rel}: English guide has ${words} words (target >= 700).`);
      hasWarning = true;
    }
  } else {
    const chars = body.replace(/\s+/g, '').length;
    if (chars < 1200) {
      console.warn(`[WARN] ${rel}: Korean guide has ${chars} chars (target >= 1200).`);
      hasWarning = true;
    }
  }
}

if (!hasWarning) {
  console.log(`[OK] ${files.length} guides passed contextual link and length checks.`);
}
