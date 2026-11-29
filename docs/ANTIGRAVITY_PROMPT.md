# Travel Calc Hub — 구축 지시서

> 이 문서는 Antigravity(또는 다른 코딩 에이전트)가 **읽고 바로 작업을 시작**할 수 있도록 쓴 지시서입니다.
> 저장소: `bbangsang-app/travel-calc-hub` · 작성 기준일: 2025-11-29 · 언어: 한국어 단일

---

## 0. 한 줄 목표

한국어 사용자를 위한 **해외여행 · 해외직구 · 면세/택스프리 가이드 + 즉시 계산기 허브**를 Astro 정적 사이트로 구축하고, Cloudflare Pages에 배포한 뒤 가비아 서브도메인을 연결한다. 처음부터 SEO와 AdSense 수익화가 가능한 구조를 갖춘다.

완료 시점에 다음이 성립해야 한다.

- `npm install && npm run build`가 오류 없이 끝나고 `dist/`에 정적 파일이 생성된다.
- 마크다운 파일 하나를 `src/content/guides/`에 추가하면 코드 수정 없이 목록·상세·사이트맵에 반영된다.
- `/tools/china-payment-fee/`, `/tools/duty-free/` 두 계산기가 모바일에서 즉시 동작한다.
- 모든 페이지에 고유 title/description, canonical, OpenGraph, JSON-LD가 있다.
- `dist/sitemap-index.xml`, `dist/robots.txt`, `public/ads.txt` 자리가 존재한다.
- Cloudflare Pages 배포 설정과 가비아 CNAME 절차가 README 수준으로 문서화되어 있다.

---

## 1. 절대 규칙 (어기면 작업 중단하고 되돌릴 것)

1. **정적 사이트만.** 서버 런타임, DB, 로그인, API 라우트, SSR 없음. 계산은 전부 브라우저에서.
2. **개인정보·비밀값 커밋 금지.** 공개 저장소다. 전화번호, 개인 이메일, 계정, 토큰, 실제 AdSense 게시자 ID, 실제 `ads.txt` 내용 금지. 플레이스홀더만 둔다.
3. **수치를 코드에 흩뿌리지 말 것.** 수수료율·면세한도·VAT율은 `src/data/`에 상수로 모으고, 각 항목에 `source`(URL)와 `checkedAt`(날짜)을 함께 기록한다.
4. **모바일 우선.** 기준 뷰포트 360px. 터치 타깃 최소 44px. 라이트 톤.
5. **콘텐츠 확장은 파일 추가로만.** 새 글은 `src/content/guides/*.md` 추가로 끝나야 한다.
6. **모든 UI 문구는 한국어.** 금액 표기는 `Intl.NumberFormat('ko-KR')`.
7. **법적 수치는 단정하지 말 것.** "일반적으로", "기준일 2025-11-29" 같은 기준 시점을 화면에 표시하고, 최종 확인은 공식 출처로 안내하는 문구를 넣는다.

---

## 2. 기술 스택

| 항목 | 선택 | 비고 |
| --- | --- | --- |
| 프레임워크 | **Astro 5.x** (권장) | 정적 빌드, 콘텐츠 컬렉션 내장, JS 최소화 |
| 대안 | Next.js 15 App Router + `output: 'export'` | 산출물 `out/`. Cloudflare 설정의 출력 경로만 바꾼다 |
| 스타일 | **Tailwind CSS 4** (`@tailwindcss/vite`) | 디자인 토큰은 CSS 변수 + Tailwind theme |
| 언어 | TypeScript strict | `astro/tsconfigs/strict` |
| 사이트맵 | `@astrojs/sitemap` | `site` 설정 필수 |
| MDX (선택) | `@astrojs/mdx` | 표·컴포넌트가 필요 없는 글은 `.md`로 |
| 아이콘 | 인라인 SVG | 아이콘 라이브러리 패키지 추가 금지 |
| 계산기 로직 | 바닐라 TS 모듈 + `<script>` | React/Preact 런타임 싣지 않는다 |
| 폰트 | 시스템 스택 + Pretendard(선택, CDN 1개) | `font-display: swap` |

> Next.js를 고른 경우에도 3~14장의 구조·스키마·계산 스펙은 그대로 적용한다. 라우트 파일 위치만 `app/...`으로 바꾼다.

---

## 3. 초기화

```bash
# 저장소 루트에서
npm create astro@latest . -- --template minimal --typescript strict --no-git --install
npx astro add sitemap mdx tailwind --yes
npm run build   # 여기서 한 번 통과시킨 뒤 커밋
```

- 프롬프트가 뜨면 기본값(현재 디렉터리, 의존성 설치, git 초기화 안 함)을 선택한다.
- `astro add tailwind`가 Astro 5에서는 Tailwind 4 + Vite 플러그인으로 설치된다. `tailwind.config.mjs`가 생기지 않아도 정상이며, 토큰은 `src/styles/global.css`의 `@theme`에서 정의한다.
- 첫 커밋: `chore: scaffold astro project`

---

## 4. 디렉터리 구조

```
/
├─ README.md
├─ docs/ANTIGRAVITY_PROMPT.md
├─ public/
│  ├─ ads.txt
│  ├─ robots.txt
│  ├─ favicon.svg
│  └─ og/
│     ├─ default.png            # 1200×630
│     ├─ china-payment-fee.png
│     └─ duty-free.png
├─ src/
│  ├─ config/site.ts            # 이름·도메인·설명·AdSense·연락 이메일 플레이스홀더
│  ├─ data/
│  │  ├─ payment-fees.ts        # 중국 결제 수수료
│  │  ├─ customs.ts             # 입국 면세·직구 통관
│  │  ├─ tax-refund.ts          # 국가별 VAT율
│  │  └─ sources.ts             # 출처 URL + 확인일 모음
│  ├─ content.config.ts
│  ├─ content/guides/*.md
│  ├─ components/
│  │  ├─ SiteHeader.astro
│  │  ├─ SiteFooter.astro
│  │  ├─ GuideCard.astro
│  │  ├─ CalculatorCard.astro
│  │  ├─ Breadcrumbs.astro
│  │  ├─ AdSlot.astro
│  │  ├─ FaqList.astro
│  │  ├─ RelatedLinks.astro
│  │  └─ NumberField.astro      # label + 단위 + 도움말
│  ├─ layouts/
│  │  ├─ BaseLayout.astro       # head/SEO/광고 로더/헤더·푸터
│  │  ├─ GuideLayout.astro
│  │  └─ ToolLayout.astro
│  ├─ pages/
│  │  ├─ index.astro
│  │  ├─ guides/index.astro
│  │  ├─ guides/[...slug].astro
│  │  ├─ guides/category/[category].astro
│  │  ├─ tools/index.astro
│  │  ├─ tools/china-payment-fee.astro
│  │  ├─ tools/duty-free.astro
│  │  ├─ about.astro
│  │  ├─ privacy.astro
│  │  ├─ contact.astro
│  │  └─ 404.astro
│  ├─ scripts/                  # 계산기 TS 모듈 (브라우저에서만 import)
│  │  ├─ china-payment-fee.ts
│  │  └─ duty-free.ts
│  ├─ lib/
│  │  ├─ format.ts              # 원화·달러·퍼센트 포맷
│  │  └─ seo.ts                 # title/description/JSON-LD 빌더
│  └─ styles/global.css
├─ astro.config.mjs
└─ package.json
```

---

## 5. 사이트 설정 단일 소스 — `src/config/site.ts`

```ts
export const site = {
  name: 'Travel Calc Hub',
  // TODO(배포): 가비아 서브도메인 확정 후 교체. 예: 'https://calc.example.co.kr'
  url: 'https://example.com',
  lang: 'ko',
  description: '해외여행·해외직구·면세/택스프리 금액을 바로 계산하는 가이드 허브',
  // TODO(배포): 운영 연락처. 개인 메일 대신 도메인 메일로.
  contactEmail: 'hello@example.com',
  adsense: {
    enabled: false,                          // 승인 전 false → 광고 렌더 안 함
    client: 'ca-pub-0000000000000000',       // TODO: 승인 후 교체
    slots: {
      guideTop: '0000000000',
      guideMid: '0000000000',
      toolTop: '0000000000',
      toolMid: '0000000000',
      bottom: '0000000000',
    },
  },
  dataCheckedAt: '2025-11-29',
} as const;
```

`astro.config.mjs`의 `site`는 이 값을 import 해서 쓴다. 도메인이 바뀌면 이 파일 한 곳만 고친다.

---

## 6. 콘텐츠 컬렉션

### 6.1 `src/content.config.ts`

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(60),
    description: z.string().max(140),          // meta description 겸 카드 요약
    category: z.enum(['결제', '면세', '직구', '택스프리', '여행준비']),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    keywords: z.array(z.string()).default([]),
    relatedTools: z.array(z.enum(['china-payment-fee', 'duty-free'])).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { guides };
```

### 6.2 작성 규칙

- 파일명 = slug. 예: `src/content/guides/japan-tax-free.md` → `/guides/japan-tax-free/`
- `draft: true`는 프로덕션 빌드에서 목록·사이트맵·라우트에서 제외.
- 본문 구조: `##` 소제목 3개 이상, 마지막에 `## 자주 묻는 질문`(frontmatter `faq`와 동일 내용을 렌더) + `## 참고한 기준`(기준일·출처 링크).
- 본문 첫 300자 안에 관련 계산기로 가는 **문맥 링크 1개 이상**을 넣는다. (예: "실제 수수료는 [중국 결제 수수료 계산기](/tools/china-payment-fee/)에서 금액을 넣어 확인하세요.")
- 글 길이 하한 1,200자(공백 제외). AdSense 심사에서 얇은 콘텐츠로 보이지 않게 하기 위함.

### 6.3 frontmatter 예시

```md
---
title: "중국 알리페이·위챗페이 수수료, 200위안 기준으로 계산하기"
description: "200위안 이하는 무료, 넘으면 결제금액 전체에 3%. 분할 결제와 유니온페이 카드로 얼마나 아끼는지 예시로 정리했습니다."
category: "결제"
publishedAt: 2025-11-29
keywords: ["알리페이 수수료", "위챗페이 3%", "중국 여행 결제"]
relatedTools: ["china-payment-fee"]
faq:
  - q: "200위안을 넘으면 초과분에만 3%가 붙나요?"
    a: "아니요. 결제 한 건 금액 전체에 3%가 붙습니다."
---
```

### 6.4 초기 시드 가이드 (8개, 위 스키마로 작성)

| slug | 제목 | 카테고리 | 연결 계산기 | 핵심 키워드 |
| --- | --- | --- | --- | --- |
| `china-alipay-wechat-fee` | 중국 여행 알리페이·위챗페이 수수료 총정리 | 결제 | china-payment-fee | 알리페이 수수료, 위챗페이 3%, 200위안 |
| `china-payment-setup` | 외국인 알리페이·위챗페이 등록과 결제 한도 | 결제 | china-payment-fee | 알리페이 등록, 위챗페이 여권인증, 결제한도 |
| `korea-customs-800` | 입국 면세한도 800달러, 주류·담배·향수 계산법 | 면세 | duty-free | 면세한도 800달러, 주류 2리터, 자진신고 감면 |
| `overseas-direct-purchase-150` | 해외직구 150달러 목록통관과 합산과세 | 직구 | duty-free | 목록통관 150달러, 미국 200달러, 합산과세 |
| `tax-refund-basics` | 해외 택스프리 환급, 얼마나 돌려받나 | 택스프리 | duty-free | 택스프리 계산, VAT 환급, 환급 수수료 |
| `japan-tax-free` | 일본 택스프리 10% 환급 실전 절차 | 택스프리 | duty-free | 일본 택스리펀, 소비세 10%, 공항 환급 |
| `eu-tax-refund` | 유럽 국가별 VAT율과 택스프리 환급액 | 택스프리 | duty-free | 유럽 택스프리, 프랑스 20%, 이탈리아 22% |
| `duty-free-vs-tax-free` | 면세점과 사후면세점(택스프리)은 무엇이 다른가 | 면세 | duty-free | 면세점 차이, 사후면세점, 공항 면세점 |

---

## 7. 라우트와 페이지 요구사항

| 경로 | 파일 | 반드시 포함할 것 |
| --- | --- | --- |
| `/` | `index.astro` | H1 + 한 줄 소개, **대표 계산기 카드 2개 최상단**, 카테고리 칩, 최신 가이드 6개, 사이트 신뢰 블록(데이터 기준일) |
| `/guides/` | `guides/index.astro` | 전체 글 목록, 카테고리 필터(정적 링크), 최신순 |
| `/guides/[slug]/` | `guides/[...slug].astro` | GuideLayout: 목차(모바일 접이식), 본문, FAQ, 관련 계산기 카드, 관련 글 3개, 기준일·출처 |
| `/guides/category/[category]/` | 동일 | 카테고리별 목록 + 카테고리 설명 3문장 이상 |
| `/tools/` | `tools/index.astro` | 계산기 2개 카드, 각 카드에 "무엇을 알 수 있나" 3줄 |
| `/tools/china-payment-fee/` | `...astro` | 계산기 + 해설 800자 이상 + FAQ 3개 + 관련 가이드 2개 |
| `/tools/duty-free/` | `...astro` | 3탭 계산기 + 탭별 해설 + FAQ 3개 + 관련 가이드 3개 |
| `/about/` | `about.astro` | 사이트 목적, 데이터 출처 정책, 기준일, 운영 방식 |
| `/privacy/` | `privacy.astro` | 수집 정보 없음, 쿠키·제3자 광고(Google AdSense) 고지, 문의처 |
| `/contact/` | `contact.astro` | 문의 방법(이메일 링크만), 오류 신고 안내. 폼은 두지 않는다 |
| `/404` | `404.astro` | 홈·계산기·가이드 링크 |

- 헤더 내비게이션: 가이드 / 계산기 / 소개. 모바일은 햄버거 없이 가로 스크롤 탭으로 처리(JS 없이).
- 푸터: 개인정보처리방침 · 문의 · 데이터 기준일 · "본 사이트의 계산 결과는 참고용입니다" 문구.

---

## 8. 내부 링크 허브 규칙

검색 유입 → 가이드 → 계산기 → 다른 가이드로 이어지는 순환을 만든다. 구현 시 아래를 컴포넌트 레벨에서 강제한다.

1. `GuideLayout`은 frontmatter `relatedTools`를 읽어 본문 하단에 계산기 카드를 자동 렌더한다.
2. `ToolLayout`은 해당 계산기에 연결된 가이드를 `category` 기준 2~3개 자동 선택해 하단에 렌더한다.
3. 앵커 텍스트는 "여기", "클릭"이 아니라 목적어를 포함한다. (예: "입국 면세한도 계산하기")
4. 브레드크럼: 홈 › 계산기 › 중국 결제 수수료. 모든 하위 페이지에 적용하고 `BreadcrumbList` JSON-LD를 함께 출력한다.
5. 내부 링크에 `target="_blank"` 금지. 외부 출처 링크만 새 창 + `rel="noopener noreferrer nofollow"`.

---

## 9. 계산기 A — 중국 결제 수수료 비교 (`/tools/china-payment-fee/`)

### 9.1 목적

중국에서 물건값을 결제할 때 **수단별로 실제로 얼마가 더 나가는지** 원화로 비교하고, 200위안 기준을 활용해 아낄 수 있는 금액을 보여준다.

### 9.2 규칙 데이터 (`src/data/payment-fees.ts`)

```ts
export const PAYMENT = {
  freeLimitCny: 200,          // 건당 이 금액 이하 수수료 없음
  feeRate: 0.03,              // 초과 시 결제금액 전체에 3%
  unionpayKrPromo: {          // 한국 발행 유니온페이 카드 — 알리페이/위챗 등록 시 3% 면제
    waived: true,
    until: '2026-12-31',
    source: 'https://m.unionpayintl.com/...',
  },
  cardLimits: {               // 참고용, 앱 화면 우선
    wechatBasic: { perTx: 3000, perYear: 15000 },
    wechatVerified: { perTx: 35000, perYear: 350000 },
    alipayIntl: { perTxUsd: 5000, perYearUsd: 50000 },
  },
} as const;
```

### 9.3 입력

| 필드 | 기본값 | 설명 |
| --- | --- | --- |
| 결제 금액 (위안 CNY) | 300 | 1건 기준. 0보다 커야 함 |
| 환율 (원/위안) | 195 | 직접 수정 가능. 실시간 API 호출 금지, "기준일 환율로 직접 입력" 안내 |
| 카드 해외이용 수수료율 (%) | 1.0 | 카드사별 상이. 국제브랜드 수수료 포함 값으로 안내 |
| 현금 환전 스프레드 (%) | 1.5 | 현금 시나리오용 |

입력은 `inputmode="decimal"`, 숫자 외 문자는 즉시 제거, 결과는 입력 즉시 갱신(디바운스 불필요).

### 9.4 계산식 (그대로 구현)

```
feeCny     = amountCny > 200 ? amountCny * 0.03 : 0
feeKrw     = feeCny * rate
cardFeeKrw = amountCny * rate * cardRate/100

A 해외카드(비자/마스터)  = amountCny*rate + feeKrw + cardFeeKrw
B 한국발행 유니온페이    = amountCny*rate + cardFeeKrw          (프로모션 기간)
                          + feeKrw                            (프로모션 종료 후)
C 200위안 이하 N회 분할  = amountCny*rate + cardFeeKrw          (N = ceil(amountCny/200))
D 현금 환전              = amountCny*rate * (1 + spread/100)
E 직접 입력              = amountCny*rate + 사용자 입력 수수료액
```

### 9.5 출력

1. **결론 배너**: "이번 1,200위안 결제는 B(한국발행 유니온페이)가 A보다 7,020원 저렴합니다." 가장 낮은 수단을 최상단에 강조. (1,200위안 × 3% = 36위안 × 195원 = 7,020원)
2. **비교 표**: 수단 / 원화 환산액 / 수수료(중국 결제 수수료 + 카드 수수료 분리 표시) / 총액 / A 대비 절감액. 모바일에서 가로 스크롤, 첫 열 고정.
3. **200위안 게이지**: 입력 금액이 기준선 대비 어디에 있는지 막대 하나로 표시. 초과 시 "3%가 붙는 구간" 라벨.
4. **분할 안내**: 200위안 초과일 때 "200위안씩 N회로 나누면 X원 아낄 수 있습니다(가맹점 협조 필요)."
5. **주의 문구**: "앱 화면과 카드사 정책에 따라 실제 청구액이 다를 수 있습니다. 기준일 2025-11-29."

### 9.6 UX·카피 규칙

- 계산 버튼 없이 실시간 갱신. 결과 영역에 `aria-live="polite"`.
- 금액은 `1,234,567원` 형식. 위안은 `300위안`.
- "수수료 0원"은 초록 배지, 3% 구간은 주황 배지로 구분.
- 표 아래에 "왜 200위안을 넘으면 전체에 3%가 붙나요?" 접이식 설명(정적 `<details>`).

---

## 10. 계산기 B — 면세한도 · 해외직구 · 택스프리 (`/tools/duty-free/`)

3개 탭을 한 페이지에 두고, 탭 전환은 바닐라 JS(URL 해시 `#customs`, `#direct`, `#refund` 반영). 탭별로 해설과 FAQ를 각각 둔다.

### 10.1 탭 1 — 입국 휴대품 면세 (`#customs`)

**규칙 (`src/data/customs.ts`)**

```ts
export const CUSTOMS = {
  basicUsd: 800,               // 여행자 1인 기본 면세 (해외+국내면세점 구매 합산)
  alcohol: { maxL: 2, maxUsd: 400 },   // 2025-03-21 병수 제한(2병) 폐지 → 용량·금액만
  tobaccoCigarettes: 200,
  perfumeMl: 100,
  agriLimitKrw: 100000,        // 농림축수산물·한약재 전체 취득가격
  selfReport: { discountRate: 0.30, maxKrw: 200000 },  // 자진신고 감면
  penaltyRate: 0.40,           // 미신고 적발 가산세(2년 내 3회부터 60%)
} as const;
```

**입력**: 물품 합계(USD), 주류 금액(USD)·용량(L), 담배 갑수(1갑=20개비), 향수(ml), 자진신고 여부.

**출력**
- 기본 면세: 여유액 `800 - 물품합계`. 초과 시 "초과 X달러".
- 별도 면세 판정: 주류(2L·400불 동시 충족 → 면세 / 하나라도 초과 → 해당 주류 전체 과세), 담배 200개비, 향수 100ml. 19세 미만 주류·담배 면세 없음 안내.
- 초과 시 예상 세액: `과세가격 × (관세율 + 10% 부가세 + 주류·담배 개별세)`는 품목별로 달라지므로 **간이 추정**임을 명시. 관세율 입력 필드(기본 13%)와 "정확한 금액은 관세청 해외직구 예상세액 조회에서 확인" 링크.
- 자진신고 체크 시 `세액 × 30%(최대 20만원)` 감면 반영, 미신고 적발 시 가산세 40% 경고 표시.

### 10.2 탭 2 — 해외직구 통관/과세 (`#direct`)

**규칙**

```ts
export const DIRECT = {
  listClearanceUsd: 150,
  listClearanceUsUsd: 200,     // 미국 발송 물품
  vatRate: 0.10,
  // 물품가격 기준: 국제운송료·보험료 제외.
  // 150달러 초과 시 과세가격은 운임·보험료 포함 총액.
} as const;
```

**입력**: 물품가격(USD), 발송국(미국 여부 체크), 국제운송료(USD, 선택), 관세율(%, 기본 13% · 프리셋: 의류 13 / 신발 13 / 가방 8 / 시계 8 / 직접 입력).

**출력**
- 목록통관 판정: 기준선(150 또는 200) 이하 → "관세·부가세 없음(목록통관)". 
- 초과 → 과세가격 `(물품가격 + 운임)`, 관세 `과세가격 × 관세율`, 부가세 `(과세가격 + 관세) × 10%`, 합계.
- 경고: 목록통관 배제 품목(식품·건강기능식품·화장품·주류·담배 등)은 금액과 무관하게 수입신고 대상.
- 합산과세 안내: 같은 판매자에게 같은 날 주문해 같은 날 반입되면 합산될 수 있음.

### 10.3 탭 3 — 해외 택스프리 환급 (`#refund`)

**규칙 (`src/data/tax-refund.ts`)**

```ts
export const VAT = {
  JP: { label: '일본', rate: 0.10 },
  FR: { label: '프랑스', rate: 0.20 },
  DE: { label: '독일', rate: 0.19 },
  IT: { label: '이탈리아', rate: 0.22 },
  ES: { label: '스페인', rate: 0.21 },
  GB: { label: '영국', rate: 0.20 },
  SG: { label: '싱가포르', rate: 0.09 },
  TH: { label: '태국', rate: 0.07 },
  AU: { label: '호주', rate: 0.10 },
} as const;
export const DEFAULT_FEE = 0.30;   // 환급 대행 수수료 — VAT의 약 30%(업체별 상이)
```

**입력**: 구매액(현지 통화), 국가 선택, 환급 수수료율(기본 30%, 슬라이더 10~60%).

**출력**
- 포함 세액 `구매액 × VAT/(1+VAT)`
- 예상 환급액 `포함 세액 × (1 - 수수료율)`
- 실질 할인율 `환급액 / 구매액 × 100` (%)
- 안내: 국가·사업자별 최소 구매금액과 환급 한도가 다르며, 환급은 출국 시 반출이 조건. 한국 입국 면세한도(800달러)와는 별개 제도.

### 10.4 탭 공통

- 탭 상단에 "기준일 2025-11-29 · 참고용" 고정 배지.
- 결과 카드에 `role="status"`, 숫자 변경 시 부드러운 강조(200ms, `prefers-reduced-motion` 존중).
- 모든 탭 아래 800자 이상 해설(제도 설명 + 계산 예시 2개 + 주의점)과 FAQ 3개.

---

## 11. SEO 요구사항

| 항목 | 규칙 |
| --- | --- |
| title | `페이지 제목 | Travel Calc Hub`, 60자 이내 |
| description | 120~140자, 페이지마다 고유. 계산기 페이지는 "무엇을 입력하면 무엇을 알 수 있는지" |
| canonical | `${site.url}${path}` 셀프 canonical (trailing slash 통일) |
| OpenGraph | `og:type`, `og:title`, `og:description`, `og:image`(1200×630), `og:locale=ko_KR` |
| Twitter | `summary_large_image` |
| JSON-LD | 홈: `WebSite` + `Organization`, 가이드: `Article` + `FAQPage` + `BreadcrumbList`, 계산기: `WebApplication`(`applicationCategory: FinanceApplication`, `offers: 무료`) + `FAQPage` + `BreadcrumbList` |
| sitemap | `@astrojs/sitemap`, `filter`로 draft·404 제외, `lastmod`에 `updatedAt` 반영 |
| robots.txt | `User-agent: *`, `Allow: /`, `Sitemap: ${site.url}/sitemap-index.xml` |
| 404 | `noindex` |
| 구조화 데이터 검증 | Rich Results Test에서 Article/FAQ/Breadcrumb 오류 0 |

- `BaseLayout`이 title/description/canonical/OG/JSON-LD를 props로 받아 한 번에 출력하도록 만든다. 페이지마다 head를 직접 쓰지 않는다.
- OG 이미지는 `public/og/` 정적 파일. 없으면 `default.png`로 폴백.

---

## 12. AdSense 요구사항

### 12.1 스크립트

`BaseLayout`의 `<head>`에 아래를 두되, `site.adsense.enabled`가 `false`면 렌더하지 않는다.

```astro
{site.adsense.enabled && (
  <>
    <script is:inline async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsense.client}`}
      crossorigin="anonymous"></script>
  </>
)}
```

### 12.2 AdSlot 컴포넌트

`<AdSlot slot="guideTop" />` 형태. 동작:

- `enabled === false`이면 개발용 점선 박스에 `AdSense 슬롯: guide-top` 라벨만 표시(프로덕션에서는 아무것도 렌더하지 않음).
- `enabled === true`이면 `<ins class="adsbygoogle" data-ad-client data-ad-slot data-ad-format="auto" data-full-width-responsive="true">` + `(adsbygoogle = window.adsbygoogle || []).push({})`.
- 자리 확보를 위해 최소 높이를 준다(모바일 250px, 데스크톱 280px). CLS 0 목표.
- 광고가 계산기 입력·결과를 덮지 않게 배치한다.

### 12.3 배치 규칙

| 페이지 | guideTop | guideMid | bottom |
| --- | --- | --- | --- |
| 가이드 | 도입 2~3문단 뒤 | 두 번째 `##` 섹션 뒤 | 관련 글 아래 |
| 계산기 | 입력 폼 아래(결과 카드 다음) | 해설 중간 | FAQ 위 |

- H1 바로 아래, 첫 문단 앞에는 넣지 않는다.
- 한 화면(모바일 1스크롤)에 광고 2개 이상 겹치지 않게 한다.
- 계산기 페이지는 계산 UI만으로 얇아 보이지 않도록 해설 800자 + FAQ를 필수로 둔다.

### 12.4 `public/ads.txt`

승인 전에는 **주석만** 둔다.

```
# Google AdSense — 승인 후 아래 줄의 주석을 제거하고 게시자 ID를 교체하세요.
# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
```

### 12.5 정책 메모

- 개인정보처리방침에 "쿠키 사용, Google을 포함한 제3자 광고 사업자의 광고 게재, 맞춤 광고"를 고지한다.
- `/privacy`에 광고 설정 변경 안내(Google 광고 설정 링크)를 포함한다.
- 저작권: 외부 이미지 무단 사용 금지. 이미지가 필요하면 직접 만든 SVG/도형 또는 라이선스 표기.

---

## 13. 디자인 · 접근성 · 성능

### 13.1 토큰

```css
@theme {
  --color-bg: #ffffff;
  --color-surface: #f7f8fa;
  --color-border: #e5e7eb;
  --color-text: #111827;
  --color-sub: #4b5563;
  --color-primary: #2563eb;
  --color-primary-weak: #eff6ff;
  --color-accent: #0ea5e9;
  --color-success: #059669;
  --color-warn: #d97706;
  --radius-card: 16px;
}
```

- 라이트 톤 단일 테마(다크 모드는 v2로 미룬다).
- 본문 17px / line-height 1.7, `max-width: 68ch`.
- H1 `clamp(1.75rem, 5vw, 2.25rem)`, H2 1.375rem.
- 카드: 흰 배경 + 1px 보더 + 아주 옅은 그림자. 결과 카드는 2px primary 보더.
- 표: `overflow-x: auto`, 첫 열 `sticky left-0 bg-white`, 셀 패딩 12px.

### 13.2 접근성

- 모든 입력에 `<label for>`, 단위는 `aria-describedby`로 연결.
- 결과 영역 `aria-live="polite"`, 오류 메시지는 `role="alert"`.
- 키보드만으로 탭 전환·계산 가능. 포커스 링 2px primary.
- 색만으로 상태를 구분하지 않는다(배지 + 텍스트).
- 대비 4.5:1 이상.

### 13.3 성능

- 페이지당 JS 30KB gzip 이하(광고 제외).
- 폰트 1종, 외부 스크립트는 AdSense만.
- 이미지는 SVG 우선, 래스터는 `width/height` 명시 + `loading="lazy"`.
- 목표: Lighthouse 모바일 Performance ≥ 90, Accessibility ≥ 95, SEO 100, Best Practices ≥ 95.

---

## 14. Cloudflare Pages 배포

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → `bbangsang-app/travel-calc-hub` 선택.
2. 빌드 설정
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`  (Next.js 선택 시 `out`)
   - 환경 변수: `NODE_VERSION = 22`
3. 첫 배포 후 `https://travel-calc-hub.pages.dev` 접속 확인.
4. **Custom domains → Set up a custom domain** 에 서브도메인 입력 (예: `calc.<도메인>`).
5. Cloudflare가 안내하는 CNAME 대상 확인: `travel-calc-hub.pages.dev`.
6. 가비아 DNS 설정 (아래 15장) 후 인증서 발급·Active 상태 확인.
7. SPA fallback 불필요. `_redirects`는 404 커스텀만 기본 처리.

배포 후 확인 명령:

```bash
curl -I https://calc.<도메인>            # 200 + server: cloudflare
curl -s https://calc.<도메인>/sitemap-index.xml | head
curl -s https://calc.<도메인>/robots.txt
```

---

## 15. 가비아 서브도메인 CNAME 연결

1. **가비아 → My가비아 → 도메인 관리 → DNS 관리**에서 해당 도메인 선택.
2. **레코드 추가**
   | 타입 | 호스트 | 값/위치 | TTL |
   | --- | --- | --- | --- |
   | CNAME | `calc` | `travel-calc-hub.pages.dev` | 3600 |
3. 저장 후 전파 확인(수 분~수 시간):

```bash
npx dig +short calc.<도메인> CNAME
```

주의 사항

- **CNAME은 서브도메인에만** 쓸 수 있다. 루트(`<도메인>`)에는 A/AAAA 또는 별도 설정이 필요하다.
- 기존에 같은 호스트의 A/CNAME 레코드가 있으면 충돌한다. 먼저 삭제한다.
- 가비아 네임서버를 그대로 쓰는 경우 Cloudflare 프록시(주황 구름)는 사용할 수 없다. DNS만 CNAME으로 연결하고 Cloudflare Pages가 인증서를 발급받는 구성이면 충분하다.
- 서브도메인이 확정되면 `src/config/site.ts`의 `url`과 `astro.config.mjs`의 `site`를 실제 주소로 바꾸고 재배포한다(사이트맵·canonical·OG URL이 전부 이 값에서 나온다).
- Cloudflare Pages 커스텀 도메인은 DNS 검증 후 자동으로 HTTPS 인증서를 발급한다. 인증서가 `Active`가 되기 전에는 `https` 접속이 실패할 수 있다.

---

## 16. 완료 기준 (Definition of Done)

- [ ] `npm run build` 성공, 경고 0(치명적 경고 없음)
- [ ] `dist/`에 `sitemap-index.xml`, `robots.txt`, `ads.txt`, `404.html` 존재
- [ ] 360px / 768px / 1280px에서 레이아웃 깨짐 없음(가로 스크롤은 표에서만)
- [ ] 두 계산기 모두 값 입력 → 즉시 결과 갱신, 경계값(200위안, 800달러, 150/200달러)에서 판정이 정확
- [ ] 계산기 A: 300위안·환율 195원 입력 시 A안 수수료 = 1,755원(3% = 9위안 × 195원) 확인
- [ ] 계산기 B 탭 1: 800달러 정확히 → "면세", 801달러 → 초과 1달러 표시
- [ ] 모든 페이지 title·description 고유, canonical·OG·JSON-LD 존재
- [ ] 가이드 1개 추가 시 목록·상세·사이트맵에 자동 반영(코드 수정 0)
- [ ] 새 가이드에 문맥 링크 없으면 빌드 시 경고를 내는 검사 스크립트(선택이지만 권장)
- [ ] Lighthouse 모바일 기준 목표치 충족
- [ ] 애드센스 `enabled=false` 상태에서 광고 요청 0건
- [ ] 개인정보·실제 ID·키가 저장소에 없음(`git grep` 으로 확인)
- [ ] README에 로컬 실행·배포·도메인 연결 절차가 실제와 일치

---

## 17. 작업 순서와 커밋 단위

| # | 작업 | 커밋 |
| --- | --- | --- |
| 1 | Astro 스캐폴드 + Tailwind + sitemap, 빌드 통과 | `chore: scaffold astro project` |
| 2 | `site.ts`, 토큰, BaseLayout, 헤더·푸터, 404 | `feat: base layout and design tokens` |
| 3 | 콘텐츠 컬렉션 스키마 + 시드 가이드 3개 + 목록·상세 라우트 | `feat: guide collection and routes` |
| 4 | 계산기 A (데이터·로직·UI·해설) | `feat: china payment fee calculator` |
| 5 | 계산기 B 3탭 | `feat: duty-free and tax-refund calculator` |
| 6 | 시드 가이드 나머지 5개 | `content: seed guides` |
| 7 | SEO(JSON-LD·OG·sitemap·robots) + AdSlot + ads.txt 자리 | `feat: seo and adsense scaffolding` |
| 8 | about·privacy·contact | `feat: legal and info pages` |
| 9 | 접근성·성능 점검, Lighthouse 수정 | `perf: accessibility and lighthouse fixes` |
| 10 | 배포 문서(README 갱신) | `docs: deployment and dns guide` |

각 단계마다 `npm run build`를 통과시킨 뒤 커밋한다. 한 커밋이 20개 파일을 넘으면 쪼갠다.

---

## 18. 수치 · 법규 기준표 (2025-11-29 확인)

계산기 기본값은 아래 값을 쓰고, 화면과 `src/data/`에 기준일을 함께 남긴다. 구현 전에 각 출처를 다시 열어 최신인지 확인하고, 바뀌었으면 값과 날짜를 갱신한다.

| 항목 | 값 | 출처 |
| --- | --- | --- |
| 알리페이·위챗페이 해외카드 수수료 | 건당 200위안 이하 0%, 초과 시 **결제금액 전체** 3% | WeChat 고객센터 / China Daily(2025-02-25) — https://cs.help.wechat.com/hc/ko-kr/articles/11975770896271 |
| 한국 발행 유니온페이 카드 | 알리페이·위챗 등록 시 3% **면제 프로모션**, ~2026-12-31 | UnionPay International 이벤트 페이지 — https://m.unionpayintl.com/cardholderServ/serviceCenter/wap/merchant/900530376767?type=1 |
| 해외카드 결제 한도(참고) | 위챗 기본 건당 3,000위안·연 15,000위안 / 여권 인증 시 건당 35,000위안·연 350,000위안. 알리페이는 앱 화면 우선 | 앱 내 고지(변동 가능) |
| 여행자 기본 면세 | 미화 800달러 (해외+국내 면세점 구매 합산, 자가사용·선물용) | 관세법 시행규칙 제48조 |
| 주류 별도 면세 | 2리터 이하 **그리고** 400달러 이하 (2025-03-21 병수 제한 폐지) | 관세청 유권해석 2025-05-21 |
| 담배·향수 | 궐련 200개비, 향수 100ml | 관세법 시행규칙 제48조 |
| 농림축수산물·한약재 | 전체 취득가격 10만원 이내(+중량 제한) | 관세청 |
| 자진신고 감면 | 납부세액의 30%, 20만원 한도 | 인천공항세관 안내(2025-08) |
| 미신고 적발 가산세 | 세액의 40% (2년 내 3회부터 60%) | 인천공항세관 안내(2025-08) |
| 해외직구 목록통관 | 물품가격 150달러 이하(미국 발송 200달러 이하), 운임·보험료 제외 | 관세청 / 소비자24 FAQ(2025-11-21) |
| 직구 과세 시 | 과세가격 = 물품가격 + 운임 + 보험료, 관세 + 부가세 10% | 관세청 |
| 택스리펀 최소 구매 | 1만 5천원 이상(2024~) | 국세청 제도 / 글로벌텍스프리 |
| 즉시환급 한도 | 1건 100만원 미만, 1인당 500만원 | 글로벌텍스프리 |
| 부가세율·환급 수수료 | VAT 10%, 환급 수수료는 VAT의 약 30% | 글로벌텍스프리 IR 자료 |

---

## 19. 하지 말 것

- 실시간 환율·유가 API 호출, 외부 데이터 fetch로 페이지 렌더 의존 (정적 사이트 유지)
- 애드센스 광고를 계산기 버튼·입력 위에 겹쳐 배치
- `localStorage`에 사용자 금액 저장(개인정보 최소화 원칙), 쿠키는 광고 스크립트 외 사용 금지
- 실제 게시자 ID·`ads.txt` 내용·연락처 커밋
- 계산 결과를 "확정 세액"으로 단정하는 문구, "100% 환급" 같은 보장 표현
- 무단 이미지·타사 로고 사용, 타 사이트 문장 복사
- `node_modules`, `dist`, `.astro` 커밋 (`.gitignore`로 제외)
- 계산기 페이지에 계산 UI만 두고 해설 없이 배포
