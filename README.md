# Travel Calc Hub

해외여행 · 해외직구 · 면세/택스프리를 다루는 **가이드 + 웹 계산기 허브**입니다.
글을 읽다가 바로 계산기로 넘어가 숫자를 확인하고, 다시 관련 가이드로 이어지는 정적 사이트 구조로 구축되어 있습니다.

- 언어: **한국어 (`/`) + 영어 (`/en/`)**
- 대상: 해외여행자, 일본/중국 여행객, 해외직구 이용자, 면세·택스프리 환급 계산이 필요한 사람
- 수익 모델: Google AdSense (`src/config/site.ts`의 `adsense.enabled`로 제어)

## 구현된 기능 및 라우트

| 구분 | 한국어 경로 | 영어 경로 | 내용 |
| --- | --- | --- | --- |
| 허브 | `/` | `/en/` | 대표 계산기, 주제별 카테고리, 최신 가이드, 기준일 안내 |
| 일본 택스프리 | `/tools/japan-tax-refund/` | `/en/tools/japan-tax-refund/` | 2026-11-01 리펀드 신제도 실환급액 · 실환급률 |
| 중국 결제 수수료 | `/tools/china-payment-fee/` | `/en/tools/china-payment-fee/` | 알리페이·위챗페이 200위안 기준 3% 비교 + 등록·오류 해결 |
| 해외결제·DCC·ATM | `/tools/fx-dcc-atm/` | `/en/tools/fx-dcc-atm/` | 카드·DCC·이온은행 ATM 880엔(2026-12-16~)·환전 비교 |
| 한국 입국 면세 | `/tools/duty-free-800/` | — (한국어 전용) | 기본 800달러 + 주류(2L·400달러)·담배·향수 + 자진신고 30% |
| 한국 해외직구 | `/tools/customs-150/` | — (한국어 전용) | 목록통관 150·200달러 + 기본관세/간이세율 비교 + 관세청 조회 |
| 면세·직구 허브 | `/tools/duty-free/` | — | 구 3탭 URL 호환 허브 (`#refund`, `#customs`, `#direct`) |
| 가이드 | `/guides/...` (9편) | `/en/guides/...` (3편) | 마크다운 컬렉션 기반 목록·카테고리·상세 |
| 운영/법적 페이지 | `/about/`, `/privacy/`, `/contact/`, `/404` | `/en/about/`, `/en/privacy/`, `/en/contact/` | 데이터 출처·기준일, 비수집/AdSense 쿠키 고지, 이메일 문의 |

## 기술 스택

- **Astro 7** (`i18n` 내장, 정적 빌드 `dist/`)
- **Tailwind CSS 4** (`@tailwindcss/vite`, 디자인 토큰은 `src/styles/global.css`)
- **TypeScript strict** (`astro/tsconfigs/strict`, 계산 로직은 바닐라 TS 모듈)
- **SEO**: `@astrojs/sitemap` (한/영 i18n), `hreflang`, `canonical`, OpenGraph, JSON-LD

## 로컬 실행 및 검증

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # 정적 산출물 → dist/
npm run check:guides # 가이드 문맥 링크·분량 점검
npm run check:links  # dist/ 내부 링크 및 앵커 404 점검
npm run check:i18n   # canonical, hreflang, sitemap, 영문 순수도, 개인정보 점검
npm run preview      # 빌드 결과 미리보기
```

## 새 언어(`ja`, `zh` 등) 확장 레시피

1. `src/i18n/config.ts`의 `LOCALES`에 `'ja'` 추가
2. `src/i18n/ui.ts`에 `ja: { ... }` 추가 (타입이 누락 키를 자동 검사)
3. `src/pages/ja/**` 래퍼 추가 (`locale="ja"`)
4. `src/content/guides/ja/*.md` 및 `src/content.config.ts` 컬렉션 추가
5. `astro.config.mjs`의 `i18n.locales` 및 `sitemap.i18n.locales`에 추가
6. `hreflang` 및 라우팅 헬퍼는 자동 연동

## Cloudflare Pages 배포 & 가비아 CNAME 연결

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → `bbangsang-app/travel-calc-hub` 선택 (`npm run build`, 출력 `dist`, `NODE_VERSION = 22`)
2. 가비아 **DNS 관리**에서 서브도메인 `CNAME` 레코드 추가 (`calc` → `travel-calc-hub.pages.dev`, TTL `3600`)
3. 도메인 활성화 후 `src/config/site.ts`의 `url`과 `contactEmail`을 실제 값으로 교체하고 재배포합니다.

## 공개 저장소 주의

이 저장소는 **공개**입니다. 전화번호, 개인 이메일, 계정 토큰, 실제 AdSense 게시자 ID(`ca-pub-...`) 및 `public/ads.txt` 실내용을 커밋하지 마세요.
