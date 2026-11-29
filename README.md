# Travel Calc Hub

해외여행 · 해외직구 · 면세/택스프리를 다루는 **가이드 + 웹 계산기 허브**입니다.
글을 읽다가 바로 계산기로 넘어가 숫자를 확인하고, 다시 관련 가이드로 이어지는 정적 사이트 구조로 구축되어 있습니다.

- 언어: 한국어 단일
- 대상: 해외여행을 준비하는 개인, 해외직구 이용자, 면세·택스프리 환급을 계산하려는 사람
- 수익 모델: Google AdSense (`src/config/site.ts`의 `adsense.enabled`로 제어)

## 구현된 기능 및 라우트

| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 허브 | `/` | 대표 계산기 2종, 주제별 카테고리 칩, 최신 가이드 6개, 기준일 안내 |
| 가이드 목록 | `/guides/`, `/guides/category/[category]/` | 마크다운 컬렉션 기반 자동 목록 및 카테고리 필터 |
| 가이드 상세 | `/guides/[slug]/` | 접이식 목차, 본문, FAQ, 관련 계산기 카드, 관련 가이드 3개 |
| 계산기 A | `/tools/china-payment-fee/` | 알리페이·위챗페이 200위안 기준 3% 수수료, 유니온페이·분할·현금 비교 |
| 계산기 B | `/tools/duty-free/` | 3탭 계산기: ① 입국 면세 800달러 ② 해외직구 150·200달러 ③ 택스프리 환급 |
| 운영/법적 페이지 | `/about/`, `/privacy/`, `/contact/`, `/404` | 데이터 출처·기준일, 비수집/AdSense 쿠키 고지, 이메일 문의 |

## 기술 스택

- **Astro 5+ / 7** (정적 빌드, `dist/` 산출)
- **Tailwind CSS 4** (`@tailwindcss/vite`, 디자인 토큰은 `src/styles/global.css`)
- **TypeScript strict** (`astro/tsconfigs/strict`, 계산 로직은 바닐라 TS 모듈)
- **SEO**: `@astrojs/sitemap`, `src/pages/robots.txt.ts`, `BaseLayout` 내 canonical / OpenGraph / Twitter / JSON-LD (`WebSite`, `Organization`, `Article`, `WebApplication`, `FAQPage`, `BreadcrumbList`)

## 로컬 실행

```bash
npm install
npm run dev          # http://localhost:4321
npm run check:guides # 가이드 문맥 링크·본문 길이 점검
npm run build        # 정적 산출물 → dist/
npm run preview      # 빌드 결과 미리보기
```

## 새 가이드 추가 방법

`src/content/guides/` 폴더에 `.md` 파일을 추가하면 코드 수정 없이 목록·카테고리·상세 페이지·사이트맵에 자동 반영됩니다.

- 필수 frontmatter: `title`(60자 이내), `description`(140자 이내), `category`(`결제` | `면세` | `직구` | `택스프리` | `여행준비`), `publishedAt`, `relatedTools`, `faq`
- 본문 첫 300자 안에 관련 계산기 문맥 링크(`/tools/...`)를 1개 이상 포함하는 것을 권장합니다.

## Cloudflare Pages 배포

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → `bbangsang-app/travel-calc-hub` 선택
2. 빌드 설정
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - 환경 변수: `NODE_VERSION = 22`
3. 첫 배포 후 `https://travel-calc-hub.pages.dev` 접속 및 정상 동작 확인
4. **Custom domains → Set up a custom domain**에 연결할 서브도메인 입력 (예: `calc.example.co.kr`)
5. 안내되는 CNAME 대상(`travel-calc-hub.pages.dev`) 확인 후 아래 DNS 설정 진행

## 가비아 서브도메인 CNAME 연결

1. **가비아 → My가비아 → 도메인 관리 → DNS 관리**에서 해당 도메인 선택
2. **레코드 추가**
   - 타입: `CNAME`
   - 호스트: 서브도메인 이름 (예: `calc`)
   - 값/위치: `travel-calc-hub.pages.dev`
   - TTL: `3600`
3. 기존에 같은 호스트의 A/CNAME 레코드가 있다면 먼저 삭제합니다.
4. DNS 전파 및 Cloudflare Pages의 HTTPS 인증서 `Active` 전환 후, `src/config/site.ts`의 `url`을 실제 도메인으로 변경하고 다시 커밋·배포합니다.

## 공개 저장소 주의

이 저장소는 **공개**입니다. 전화번호, 개인 이메일, 계정 토큰, 실제 AdSense 게시자 ID 및 `public/ads.txt` 실내용을 커밋하지 마세요. 설정값은 `src/config/site.ts`의 플레이스홀더로 관리합니다.
