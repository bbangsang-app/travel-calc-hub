import fs from 'node:fs';
import path from 'node:path';

const guidesDir = path.resolve('src/content/guides');
const files = fs.readdirSync(guidesDir).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));

let hasWarning = false;

for (const file of files) {
  const fullPath = path.join(guidesDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    console.warn(`[WARN] ${file}: frontmatter가 없습니다.`);
    hasWarning = true;
    continue;
  }

  const body = match[2].trim();
  const intro = body.slice(0, 300);
  if (!intro.includes('/tools/')) {
    console.warn(`[WARN] ${file}: 본문 첫 300자 안에 계산기 문맥 링크(/tools/...)가 없습니다.`);
    hasWarning = true;
  }

  const bodyWithoutSpaces = body.replace(/\s+/g, '');
  if (bodyWithoutSpaces.length < 1200) {
    console.warn(
      `[WARN] ${file}: 공백 제외 본문 길이가 ${bodyWithoutSpaces.length}자입니다 (권장 1,200자 이상).`,
    );
    hasWarning = true;
  }
}

if (!hasWarning) {
  console.log(`[OK] ${files.length}개 가이드 모두 문맥 링크 및 길이 기준을 통과했습니다.`);
}
