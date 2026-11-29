# Travel Calc Hub — V2.1 패치 지시서 (잔여 결함 수정)

> 이 문서는 Antigravity(또는 다른 코딩 에이전트)가 **읽고 그대로 작업**할 수 있도록 쓴 V2.1 패치 지시서입니다.
> - 저장소: `bbangsang-app/travel-calc-hub` (브랜치 `main`)
> - 기준 커밋: **`b710c82`** (`chore: link and i18n audit scripts`)
> - 작성 기준일: **2026-11-30** (KST)
> - 근거: V2 빌드·UI·i18n 정밀 검수 결과(같은 커밋 실측) — 빌드·링크·i18n·가이드 감사 4종은 이미 통과 상태이며, **이 문서는 그 위에 남은 잔여 결함만 고친다.**
> - `docs/ANTIGRAVITY_PROMPT.md`, `docs/ANTIGRAVITY_V2_PROMPT.md`는 **이력 보존용으로 그대로 둔다.** 내용이 충돌하면 이 문서가 우선한다.
> - 이 문서에 없는 파일을 새로 만들거나, 이 문서에 있는 파일을 지우지 않는다.
> - **이 문서 파일 자체는 수정하지 않는다.**

---

## 0. 한눈에 보기

| # | 심각도 | 무엇을 | 파일 | 완료 기준(요약) |
| --- | --- | --- | --- | --- |
| **P-1** | 필수 / 중 | FX 계산기 **모바일 카드**가 서로 다른 인출 금액을 같은 줄에서 비교해 "ATM이 더 싸다"로 오해되는 문제 | `src/scripts/fx-dcc-atm.ts`, `src/pages/tools/fx-dcc-atm.astro`, `src/pages/en/tools/fx-dcc-atm.astro` | 모바일에서 비교 기준 금액이 명시되고, ATM 카드에 "별도 인출 기준 · 최저 비교 제외" 안내가 보인다 |
| **P-2** | 필수 / 중 | 영문 FX 금액의 `$` + `USD` 중복, 소수 자릿수 0/1/2 혼재 | `src/scripts/fx-dcc-atm.ts`, `src/lib/format.ts` (+ 같은 패턴 정리: `src/i18n/categories.ts`, `src/content/guides/en/*.md`) | 영문 금액이 전부 `$1,234.56` 형식(소수 2자리 고정), `$… USD` 0건 |
| **P-3** | 권장 / 하 | 유럽 가이드 링크 오연결, `/en/about/` 한국어 출처 13건, `/en/tools/` 한국어 카드 라벨, 오탈자, 스크롤 표 키보드 접근, 44px 미만 터치 타깃 | 아래 각 항목 | 각 항목 수용 기준 통과, axe `scrollable-region-focusable` 0건 |
| **P-4** | 필수 | 검증 게이트 4종 통과 후 커밋·푸시 | — | `build`·`check:links`·`check:i18n`·`check:guides` 전부 OK, `origin/main` 반영 |

**이번 패치에서 하지 않는 것**은 §6에 모아 두었다. 범위를 넘는 리팩터링·디자인 개편은 하지 않는다.

---

## 1. 절대 규칙

1. **정적 사이트만.** 서버 런타임·DB·로그인·API 라우트를 새로 만들지 않는다.
2. **공개 저장소다.** 전화번호, 개인 이메일, 계정, 토큰, 실제 AdSense 게시자 ID(`ca-pub-` 뒤가 0이 아닌 값), 실제 `ads.txt` 내용을 **절대 넣지 않는다.** 기존 플레이스홀더(`example.com`, `hello@example.com`, `ca-pub-0000000000000000`)를 유지한다.
3. **새 의존성 금지.** `package.json`의 `dependencies`/`devDependencies`를 바꾸지 않는다. 표준 `Intl`로 해결한다.
4. **URL을 죽이지 않는다.** 기존 경로·앵커(`/tools/duty-free/#refund` 별칭 등)는 유지한다. 이번 패치는 링크 **문구·대상**만 손대고 라우트는 건드리지 않는다.
5. **수치는 `src/data/` 원칙 유지.** 이번 패치는 표시 형식·문구·접근성만 고친다. 세율·수수료 값은 바꾸지 않는다.
6. **모바일 우선.** 기준 뷰포트 360px, 확인 뷰포트 320/390/1280px. 가로 스크롤(`scrollWidth > innerWidth`)이 새로 생기면 실패다.
7. **한국어 문장은 `word-break: keep-all` 전제로 쓴다.** 어절 중간에서 끊기는 문구를 새로 만들지 않는다.
8. **커밋은 영어 conventional commit.** 기존 로그(`fix:`, `style:`, `content:`, `chore:`) 스타일. `node_modules/`, `dist/`, `.astro/`, `.env*`는 커밋 금지(이미 `.gitignore`에 있음).
9. **각 커밋은 독립적으로 `npm run build` 통과 상태여야 한다.** 빌드가 깨진 채로 다음 커밋을 쌓지 않는다.

> 아래 파일:행 번호는 기준 커밋 `b710c82` 시점의 값이다. 작업 중 줄이 밀리면 **문자열로 찾아** 고친다(각 항목에 검색 문자열을 함께 적었다).

---

## 2. 작업 순서와 커밋 단위

| # | 커밋 메시지(예) | 내용 |
| --- | --- | --- |
| 1 | `fix: fx mobile card comparison basis for atm` | P-1 |
| 2 | `fix: unify english currency formatting in fx calculator` | P-2 |
| 3 | `fix: eu guide refund link, en sources, en tool labels` | P-3-1 ~ P-3-4 |
| 4 | `fix: keyboard access for scrollable tables and touch targets` | P-3-5, P-3-6 |
| 5 | `docs: note v2.1 verification` (선택) | README/문서에 손댈 것이 없으면 생략 |

---

## 3. P-1. FX 계산기 모바일 카드 — 비교 기준 불일치 (필수 / 중)

### 3.1 증상 (재현 절차)

1. `/tools/fx-dcc-atm/` (또는 `/en/tools/fx-dcc-atm/`)를 390px 폭으로 연다.
2. 결제 금액은 기본 `10,000`엔, **ATM 인출 금액을 `5,000`엔**으로 바꾼다.
3. 배너는 `가장 유리한 결제: 현지 통화 카드 결제 (95,950원)`인데, 바로 아래 **모바일 ATM 카드의 총액이 55,860원**으로 더 싸 보인다. 두 숫자는 **서로 다른 인출 금액의 총액**이다.

원인은 판정 로직이 아니라 **표시**다.

- 최저 판정은 정상적으로 ATM을 제외한다: `src/scripts/fx-dcc-atm.ts` — `const sameBaseMethods = rawMethods.filter((m) => m.key !== 'atm');`, `bestMethod`도 `m.key !== 'atm'`만 비교.
- 데스크톱 표는 ATM 행의 "최저 대비" 칸을 `별도 인출 기준`으로 처리한다: `src/scripts/fx-dcc-atm.ts:341` — `: m.key === 'atm' ? '별도 인출 기준' : …`
- 그런데 **모바일 카드 렌더에는 이 문구가 없다**: `src/scripts/fx-dcc-atm.ts:302~330`의 `cardsEl.innerHTML` 블록 — ATM도 다른 수단과 똑같이 `총 수수료 …`만 붙는다.
- 카드 목록 위에 "무엇을 기준으로 비교하는지" 알려 주는 줄도 없다: `src/pages/tools/fx-dcc-atm.astro`의 `<ul id="fx-cards" …>`, `src/pages/en/tools/fx-dcc-atm.astro`의 같은 요소.

### 3.2 수정 방향 (권장안 그대로 구현)

세 가지를 한 세트로 넣는다. **한국어·영문 페이지 모두** 적용된다(스크립트가 `isEn`으로 분기하므로 스크립트 한 곳 + 두 페이지의 빈 요소만 손대면 된다).

**(1) 카드 목록 위에 "비교 기준" 줄 추가**

`src/pages/tools/fx-dcc-atm.astro` — `<ul id="fx-cards" …>` **바로 위**에:

```html
<p id="fx-cards-basis" class="text-xs font-medium text-sub sm:hidden"></p>
```

`src/pages/en/tools/fx-dcc-atm.astro` — 같은 위치에 같은 요소(문구는 스크립트가 채우므로 비워 둔다).

**(2) 스크립트에서 기준 문구·ATM 안내 문구 생성**

`src/scripts/fx-dcc-atm.ts`:

- 상단 요소 조회부(`const mobileLabelEl = …` 근처)에 추가:

```ts
const cardsBasisEl = document.getElementById('fx-cards-basis');
```

- 무효 입력 분기(`if (cardsEl) cardsEl.innerHTML = '';` 근처)에 `if (cardsBasisEl) cardsBasisEl.textContent = '';` 추가.
- `cardsEl.innerHTML` 블록 직전에 문구를 만든다. `currency`, `meta`, `amountLocal`, `atmAmountLocal`, `atmCount`는 이 시점에 모두 스코프에 있다.

```ts
const unitLabel = isEn ? ` ${currency}` : meta.unitLabel;
const amountText = `${formatNumber(amountLocal, 0, isEn ? 'en' : 'ko')}${unitLabel}`;
const atmAmountText = `${formatNumber(atmAmountLocal, 0, isEn ? 'en' : 'ko')}${unitLabel}`;
const sameBase = atmAmountLocal === amountLocal;

if (cardsBasisEl) {
  cardsBasisEl.textContent = isEn
    ? `Comparison basis: card payment of ${amountText} · ATM totals below use a separate withdrawal amount`
    : `비교 기준: 결제 금액 ${amountText} · ATM은 별도 인출 금액 기준`;
}

const atmBasisNote = isEn
  ? `ATM withdrawal of ${atmAmountText} × ${atmCount} — ${sameBase ? 'the same amount as the card payment above, but withdrawal fees are included' : `a different amount from the ${amountText} payment above`}; excluded from the “lowest” comparison.`
  : `ATM ${atmAmountText} 인출 × ${atmCount}회 — ${sameBase ? '결제 금액과 같은 금액이지만 인출 수수료가 포함돼' : `결제 금액 ${amountText}와 다른 인출 금액이라`} ‘최저’ 비교에서 제외됩니다.`;
```

> 조사(은/는, 와/과)가 변수 뒤에 붙는 문구는 만들지 않는다. 금액 표기가 `엔`·`위안`·`달러`로 바뀌면 조사도 바뀌어 어색해진다. 위처럼 **변수 뒤에 조사가 오지 않는 문장**으로 쓴다.

> 금액이 우연히 같을 때(`sameBase`) "다른 금액"이라고 단정하지 않도록 분기한다. ATM은 인출 수수료가 섞여 있어 어느 경우든 최저 비교에서는 빠진다.

**(3) ATM 카드에만 안내 줄 삽입 + 총액 앞에 기준 금액 표기**

`src/scripts/fx-dcc-atm.ts`의 카드 `<li>` 템플릿(`return \`<li class="min-h-[72px] …`)에서:

- 총액 `<p class="mt-1.5 text-xl font-bold tabular-nums text-text">${formatTarget(m.totalKrw)}</p>` **위**에 ATM일 때만 인출 기준 금액을 작게 붙인다.
- 카드 하단(기존 `${m.subLabel} · ${diffText}` 줄 아래)에 ATM일 때만 안내 줄을 붙인다.

```ts
const atmTotalLabel = m.key === 'atm'
  ? `<p class="mt-1 text-[11px] font-medium text-sub">${atmAmountText} ${isEn ? 'withdrawal' : '인출'} × ${atmCount}</p>`
  : '';
const atmNote = m.key === 'atm'
  ? `<p class="mt-1.5 rounded-lg bg-surface px-2 py-1.5 text-[11px] font-medium leading-snug text-sub">${atmBasisNote}</p>`
  : '';
```

카드 마크업은 다음 순서가 되도록 한다(기존 클래스·구조 유지, 위 두 조각만 삽입):

```html
<li class="min-h-[72px] rounded-2xl border p-4 …">
  <div class="flex items-start justify-between gap-2">…라벨 · 배지…</div>
  ${atmTotalLabel}
  <p class="mt-1.5 text-xl font-bold tabular-nums text-text">${formatTarget(m.totalKrw)}</p>
  <p class="mt-1 text-[13px] text-sub">${m.subLabel} · ${diffText}</p>
  ${atmNote}
</li>
```

**(4) 데스크톱 표와 문구 맞추기 (선택이지만 권장)**

데스크톱 표와 모바일 카드의 설명이 같은 말이 되도록, 표의 ATM 칸 문구를 통일한다.

- KO: `별도 인출 기준` → `별도 인출 기준 · 최저 비교 제외`
- EN: `Withdrawal` → `Separate withdrawal`

`src/scripts/fx-dcc-atm.ts:341` 부근, 두 문자열만 교체한다(컬럼 폭이 좁아지지 않게 `whitespace-nowrap`은 넣지 않는다).

### 3.3 수용 기준 (P-1)

- [ ] 390px, 결제 10,000엔 / ATM 5,000엔: 카드 목록 **위**에 `비교 기준: 결제 금액 10,000엔 …` 줄이 보이고, ATM 카드에 `ATM 5,000엔 인출 × 1회 — 결제 금액 10,000엔와 다른 인출 금액이라 ‘최저’ 비교에서 제외됩니다.` 안내가 보인다.
- [ ] 같은 조건에서 ATM 카드 총액 위에 `5,000엔 인출 × 1` 작은 줄이 있다.
- [ ] 결제 10,000엔 / ATM 10,000엔으로 맞추면 "같은 금액이지만 인출 수수료가 포함돼" 분기 문구가 나온다(다른 금액이라고 잘못 쓰지 않는다).
- [ ] `/en/tools/fx-dcc-atm/`도 동일하게 영문 문구로 동작하고, `<main>` 안에 한글이 없다(`npm run check:i18n` 통과).
- [ ] 320/390px에서 `document.documentElement.scrollWidth === window.innerWidth`.
- [ ] 데스크톱 1280px 표 레이아웃이 깨지지 않고, 표의 ATM 행 안내 문구가 모바일과 같은 의미다.
- [ ] 무효 입력(금액 0) 시 기준 줄이 빈 문자열이 된다.

---

## 4. P-2. 영문 FX 통화 표기 통일 (필수 / 중)

### 4.1 증상

`/en/tools/fx-dcc-atm/`에서 같은 성격의 금액이 제각각으로 찍힌다.

- `$67.67 USD`, `$340.9 USD` — 기호(`$`)와 코드(`USD`)가 중복된다.
- `$67 USD` — 소수 0자리. 같은 화면에 1자리(`340.9`), 2자리(`67.67`)가 섞인다.
- 한국어 페이지는 `95,950원`으로 일관되므로, 영문만 규칙이 없다.

원인:

- `src/scripts/fx-dcc-atm.ts:161` — `isEn ? \`$${formatNumber(val, 2, 'en')} USD\` : formatKrw(val)`
  (`formatNumber`의 두 번째 인자는 **최대** 자릿수라 0/1자리로 잘린다.)
- `src/lib/format.ts:30~33` — `formatUsd()`의 영문 분기 `\`$${decimalFormatterEn.format(amount)} USD\``
- `src/scripts/fx-dcc-atm.ts:267` — `Base value ${formatTarget(...)}` → `Base value $67 USD`가 된다.
- 같은 패턴이 문구·가이드에도 있다: `src/i18n/categories.ts:63`(`$150 USD`, `$200 USD`), `src/content/guides/en/japan-tax-refund.md:66,68,70`, `src/content/guides/en/china-payment-fees.md:25,30`, `src/content/guides/en/fx-dcc-atm-fees.md:35,36,45`.

### 4.2 규칙 (하나만 쓴다)

| 상황 | 표기 |
| --- | --- |
| 영문 화면의 달러 금액 | **`$1,234.56`** — 기호 + 천 단위 쉼표 + **소수 2자리 고정**, `USD`를 뒤에 붙이지 않는다 |
| 본문에서 어림값 | `~$200` (소수 없이, `~` 유지) |
| 환율 표기 | `150 JPY/USD`, `7.14 CNY/USD` — **그대로 둔다**(통화 코드가 분모·분자라 중복이 아니다) |
| 표 헤더·입력 단위 | `Base USD`, `unit="USD"` — 그대로 둔다 |
| 한국어 화면 | `95,950원`, `67.67달러` — **바꾸지 않는다** |

> 즉 "기호와 코드를 동시에 쓰지 않는다"가 규칙이고, **코드만 쓰는 표기(`USD 1,234.56`, `1,234.56 USD`)로 통일하는 안은 쓰지 않는다.** 기존 화면·가이드가 `$`를 기준으로 쓰고 있어 변경 범위가 작다.

### 4.3 수정

**(1) `src/lib/format.ts`** — 영문 달러용 포매터를 하나 두고 `formatUsd()`가 그것을 쓰게 한다.

```ts
const usdFormatterEn = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(amount: number, locale: Locale = 'ko'): string {
  if (locale === 'en') return usdFormatterEn.format(amount);
  return `${decimalFormatterKo.format(amount)}달러`;
}
```

같은 파일에서 영문 스크립트가 재사용할 수 있도록 export도 함께 연다:

```ts
export function formatUsdEn(amount: number): string {
  return usdFormatterEn.format(amount);
}
```

**(2) `src/scripts/fx-dcc-atm.ts`** — `formatTarget`을 교체한다.

```ts
import { formatKrw, formatNumber, formatPercent, formatUsdEn } from '../lib/format';
…
const formatTarget = (val: number): string => (isEn ? formatUsdEn(val) : formatKrw(val));
```

결과: `$67.67` / `$340.90` / `$67.00`. `Base value $67.00 · Fees $1.03` 형태가 된다.

**(3) 같은 패턴 정리(권장, 이왕 고칠 때)** — 아래 명령으로 남은 것을 확인하고 `~$X USD` → `~$X`, `$X USD` → `$X`로 바꾼다. **환율 표기(`JPY/USD`)는 건드리지 않는다.**

```bash
grep -rn '\$[0-9][0-9,.]* *USD' src/
```

- `src/i18n/categories.ts:63`: `$150 USD` → `$150`, `$200 USD from the US` → `$200 from the US`
- `src/content/guides/en/japan-tax-refund.md`: `~$200 USD` → `~$200`, `~$18.18 USD` → `~$18.18`, `~$15.08 USD` → `~$15.08`
- `src/content/guides/en/china-payment-fees.md`: `~$28 USD` → `~$28`, `~$42 USD` → `~$42`, `~$1.25 USD` → `~$1.25`
- `src/content/guides/en/fx-dcc-atm-fees.md`: `~$67 USD` → `~$67`, `~$333 USD` → `~$333`, `~$66.67 USD` → `~$66.67`, `$71.00 USD` → `$71.00`, `$4.33 USD` → `$4.33` (이 문서는 "`$71.00` on the screen" 같은 **화면 표시 인용**이므로 소수 2자리를 유지한다)

### 4.4 수용 기준 (P-2)

- [ ] `grep -rn '\$[0-9][0-9,.]* *USD' src/` 결과 **0건**
- [ ] `grep -rn '\$[0-9][0-9,.]* *USD' dist/en/` 결과 **0건**
- [ ] `/en/tools/fx-dcc-atm/` 화면에서 금액이 전부 `$1,234.56` 형식(소수 2자리)이고 `USD`가 뒤에 붙지 않는다. 배너 보조줄은 `Base value $67.00 · Fees $1.03` 꼴.
- [ ] 한국어 `/tools/fx-dcc-atm/`의 `95,950원` 표기가 변하지 않았다.
- [ ] `npm run check:guides` 통과(영문 가이드 단어 수 700 이상 유지 — 문구만 줄였으므로 영향 없음).
- [ ] `npm run check:i18n` 통과(영문 계산기 `<main>` 한글 0).

---

## 5. P-3. 명백한 링크·오탈자·다국어·접근성 정리 (권장 / 하)

### P-3-1. 유럽 가이드의 계산기 링크가 일본 계산기로 연결

- 위치: `src/content/guides/eu-tax-refund.md:19`
  현재: `… 예상 실수령액은 [해외 택스프리 환급 계산기](/tools/duty-free/#refund)에서 국가를 선택해 바로 계산해 보세요.`
- 문제: `#refund` 별칭이 이제 **일본 택스프리 리펀드 계산기** 카드로 이동한다. 유럽 독자가 일본 계산기로 떨어진다.
- 유럽 VAT는 국가별 계산기가 없으므로, **계산기가 있다는 인상을 주지 않는 문장**으로 바꾼다. 인트로에 `/tools/` 링크가 남아야 `check:guides`의 문맥 링크 검사를 통과한다(첫 400자 안).

교체 문장(그대로 사용):

```md
유럽 여행은 부가가치세(VAT)율이 19~22%로 높아 택스프리 환급 금액이 여행 경비에서 큰 비중을 차지합니다. 유럽은 국가별 전용 계산기를 따로 제공하지 않으므로, 포함 세액과 대행 수수료를 반영한 계산식은 [택스프리 환급 기본 가이드](/guides/tax-refund-basics/)에서 확인하고, 일본처럼 계산기를 제공하는 국가는 [계산기 모음](/tools/)에서 바로 계산해 보세요.
```

- 수용 기준: `npm run check:links` 0 errors(내부 링크 1,052개 이상), 해당 문장에 `/tools/duty-free/#refund` 링크가 남아 있지 않음, `/en/guides/`에는 이 문서의 영문판이 없으므로 영문 수정 불필요.

### P-3-2. `/en/about/` 공식 출처 13건이 한국어 제목 + 날짜 줄바꿈

- 위치: `src/components/pages/AboutPage.astro:58~66` (영문 `Object.values(SOURCES).map(...)`, `src.label`을 그대로 출력. 한국어 분기는 `:85~`)
- 데이터: `src/data/sources.ts` (13개 항목, `label`만 한국어)

**(1) `src/data/sources.ts`에 `titleEn` 필드 추가**

```ts
export interface SourceEntry {
  id: string;
  label: string;      // 한국어 (기존 그대로)
  titleEn: string;    // 영문 (신규)
  url: string;
  checkedAt: string;
}
```

각 항목에 아래 표의 `titleEn`을 넣는다(문구 그대로, 기관명·문서명만 번역, **한글 병기하지 않는다**).

| id | titleEn |
| --- | --- |
| `wechat-fee` | WeChat Help Center — Overseas card payment fees |
| `unionpay-promo` | UnionPay International — Alipay/WeChat Pay fee waiver for Korea-issued cards |
| `korea-customs-traveler` | Korea Customs Service — Traveler duty-free allowance and voluntary declaration (in Korean) |
| `korea-customs-tax-calc` | Korea Customs Service — Estimated duty lookup for cross-border purchases (in Korean) |
| `korea-customs-direct` | Korea Customs Service — List clearance and combined assessment rules (in Korean) |
| `global-tax-free` | Global Tax Free — Post-purchase tax refund scheme |
| `nts-tax-free` | National Tax Service of Korea — Tax-free sales stores for foreign tourists (in Korean) |
| `japan-tax-refund` | Japan Tourism Agency — Consumption tax exemption and the refund method from 1 Nov 2026 |
| `japan-customs-refund` | Japan Customs — Tax refund procedure for foreign travelers |
| `japan-airport-kiosk` | Chubu Centrair International Airport — Tax refund procedure |
| `aeon-atm-en` | AEON Bank — Using ATMs with cards issued outside Japan |
| `aeon-atm-fee` | AEON Bank — Overseas-card ATM hours and fee details |
| `incheon-simplified-rate` | Incheon Airport Customs — Simplified tariff table for accompanied goods (in Korean) |

> `src/data/sources.ts`는 `as const satisfies Record<string, SourceEntry>`로 검사되므로 **13개 항목 모두**에 `titleEn`이 있어야 타입 에러가 없다(하나라도 빠지면 `astro check`/빌드 실패).

> `(in Korean)`은 **원문 페이지가 한국어만 제공되는 경우**에만 붙인다. 원문 제목을 괄호로 병기하는 방식은 쓰지 않는다(영문 독자가 읽을 수 없는 문자를 목록에 남기지 않는다).

**(2) `AboutPage.astro` 영문 분기**에서 `titleEn`을 쓰고, 날짜가 하이픈에서 끊기지 않게 한다.

```astro
<a href={src.url} target="_blank" rel="noopener noreferrer nofollow">
  {src.titleEn}
</a>{' '}
<span class="whitespace-nowrap text-xs text-sub">({src.checkedAt})</span>
```

- 한국어 분기는 `src.label`과 `(확인일: …)`을 그대로 두고, 날짜 span에 `whitespace-nowrap`만 추가한다.
- 수용 기준: `/en/about/`의 출처 목록 13줄이 모두 영문이고 `<main>` 안에 한글 0자, 390/320px에서 `(2026-11-29)`가 한 줄에 붙어 있다(줄바꿈 없음).

### P-3-3. `/en/tools/`의 한국어 전용 카드 라벨

- 위치: `src/components/pages/ToolsIndexPage.astro:58~72`
- 현재: 링크 라벨이 `입국 면세 800달러`, `해외직구 150달러` (한국어)
- 수정: 링크 라벨을 영문으로, 뒤에 `(in Korean)`을 붙여 "한국어로만 제공"임을 유지한다. 안내 문단의 취지("한국 거주자용 규칙")는 그대로 둔다.

```astro
<p class="mt-1">
  Calculators for Korea’s $800 inbound traveler allowance and $150/$200 direct-import customs clearance are available in Korean only:{' '}
  <a href="/tools/duty-free-800/" class="font-semibold text-primary hover:underline">
    Korea $800 allowance calculator
  </a>{' '}
  (in Korean) ·{' '}
  <a href="/tools/customs-150/" class="font-semibold text-primary hover:underline">
    $150 direct-import customs calculator
  </a>{' '}
  (in Korean)
</p>
```

- 수용 기준: `/en/tools/index.html`의 `<main>` 안에 한글 0자, 두 링크 모두 200 OK(`check:links`), 링크 텍스트가 영문.

### P-3-4. 가이드 오탈자

- 위치: `src/content/guides/japan-tax-free.md:52`
- `면세 판매가이므로` → **`면세 판매이므로`**
- 같은 오타가 다른 파일에 없는지 확인: `grep -rn "판매가이므로" src/` → 0건

### P-3-5. 스크롤 표 키보드 접근 (axe `scrollable-region-focusable`, serious)

- 대상: `/guides/japan-tax-free/`, `/en/guides/japan-tax-refund/`, `/tools/customs-150/`
- 원인: `src/styles/global.css:146~153`의 `.guide-prose table { display: block; overflow-x: auto; }` — 표 **자신**이 스크롤 컨테이너인데 `tabindex`가 없어 키보드로 가로 스크롤할 수 없다. 가이드 표는 `src/layouts/GuideLayout.astro:214~237`의 스크립트가 `.table-scroll-wrap`으로 감싸지만, 스크롤은 여전히 `table`에서 일어난다.

**(1) 가이드 표 — `src/layouts/GuideLayout.astro` 스크립트**

`wrap.appendChild(table);` 뒤에 표 자체에 포커스와 이름을 준다(표의 `role="table"` 의미는 유지하고 `role`을 덮어쓰지 않는다).

```ts
const tableLabel = document.documentElement.lang === 'en'
  ? 'Table — scroll horizontally'
  : '표 — 좌우로 스크롤';
table.setAttribute('tabindex', '0');
table.setAttribute('aria-label', tableLabel);
```

**(2) 정적 표 — `src/pages/tools/customs-150.astro:171`**

```html
<table tabindex="0" aria-label="간이세율 참고표 — 좌우로 스크롤">
```

**(3) 포커스 링 — `src/styles/global.css:69~78`의 선택자 목록에 표를 추가**

```css
a:focus-visible,
button:focus-visible,
input:focus-visible,
select:focus-visible,
summary:focus-visible,
[tabindex]:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
```

- 수용 기준: axe-core 4.10(WCAG 2.1 AA) 재스캔 시 위 3페이지에서 `scrollable-region-focusable` **0건**. axe를 돌릴 수 없으면 키보드만으로 확인: 페이지 로드 후 Tab으로 표에 포커스가 가고(포커스 링 보임) → 좌우 방향키로 표가 스크롤된다. 스크롤이 필요 없는 표(폭이 좁은 표)에도 `tabindex`가 붙지만 무해하다.
- 주의: `.table-scroll-wrap`의 힌트 문구(`좌우로 넘겨 보세요 →`)와 스크롤 로직은 그대로 둔다.

### P-3-6. 터치 타깃 44px 미만 보강

| 요소 | 현재 | 파일 |
| --- | --- | --- |
| 금액·수수료 프리셋 버튼 | `min-h-[36px]` | `src/pages/tools/japan-tax-refund.astro:107,116,125` |
| 〃 | 〃 | `src/pages/tools/china-payment-fee.astro:43` |
| 〃 | 〃 | `src/pages/tools/fx-dcc-atm.astro:102` |
| 〃 | 〃 | `src/pages/tools/customs-150.astro:76` |
| 〃 (영문) | 〃 | `src/pages/en/tools/japan-tax-refund.astro:118,127,136` |
| 〃 (영문) | 〃 | `src/pages/en/tools/china-payment-fee.astro:52` |
| 〃 (영문) | 〃 | `src/pages/en/tools/fx-dcc-atm.astro:103` |
| `수수료 상세 보기` / `Fee breakdown` summary | 높이 16px | `src/scripts/china-payment-fee.ts:335` (카드 5장에 각각 생성) |

**(1) 프리셋 버튼** — 11곳 모두 `min-h-[36px]` → `min-h-[44px]`. 나머지 클래스(`rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold …`)는 유지한다. 필요하면 `px-3`으로 살짝 넓혀 글자가 답답하지 않게 한다.

```bash
grep -rn 'min-h-\[36px\]' src/   # 수정 후 0건
```

**(2) 중국 카드의 수수료 상세 summary** — `src/scripts/china-payment-fee.ts:334~337`

```ts
<details class="mt-2 text-xs text-sub">
  <summary class="flex min-h-[44px] cursor-pointer items-center font-medium hover:text-primary sm:min-h-0">${isEn ? 'Fee breakdown' : '수수료 상세 보기'}</summary>
  …
</details>
```

- 데스크톱(`sm:` 이상)은 기존처럼 촘촘하게 두고, 터치 환경에서만 44px을 확보한다(기존 `customs-150`·`china-payment-fee` page-level summary가 쓰는 `min-h-[44px] … sm:min-h-0` 패턴과 동일).
- 수용 기준: 390px에서 프리셋 버튼·summary의 `getBoundingClientRect().height >= 44`. 320/390px 가로 스크롤 0. 데스크톱 1280px 레이아웃 변화 없음(카드 높이 1~2px 차이는 허용).
- **본문 인라인 링크(`관세청 예상세액 조회` 등)는 건드리지 않는다.** 문장 속 링크를 44px로 만들면 줄 간격이 깨진다(§6 참고).

---

## 6. 이번 패치에서 하지 않는 것 (범위 고정)

아래는 검수에서 "하(下)"로 분류됐지만 **이번 지시서의 범위가 아니다.** 손대지 않는다.

1. **모바일 첫 입력창 y좌표 목표(≤450px) 미달** — 헤더·설명 압축은 여러 페이지의 레이아웃을 동시에 흔들어 회귀 위험이 크다. 별도 지시서로 다룬다.
2. **Pretendard 자체 호스팅 단일 서브셋** — 폰트 파이프라인 교체 작업. 이번 패치 아님.
3. **EN 일본 계산기 리드 2줄 클램프에서 단어 중간 잘림** — `line-clamp` 문구 조정은 별건.
4. **영문 가이드 목차 토글 라벨 `Toggle`** — 사소한 카피. 원하면 P-3-3 커밋에 섞지 말고 별도 커밋으로.
5. **카테고리 칩 줄 스크롤 힌트** — UI 추가. 별건.
6. **sitemap `xhtml:link`의 `ko-KR` 표기** — 유효한 값이라 그대로 둔다.
7. **배포 전 교체 항목(`example.com`, `hello@example.com`, `ads.txt`, `ca-pub`)** — **소유자 작업**이다. 이 저장소에는 플레이스홀더만 남긴다.
8. **본문 인라인 링크 터치 타깃** — 문장 흐름을 깨므로 제외(§P-3-6 참고).

---

## 7. P-4. 검증 게이트와 푸시

### 7.1 필수 게이트 (전부 통과해야 커밋)

```bash
npm ci
NODE_OPTIONS=--max-old-space-size=2048 npm run build   # [build] 42 page(s) built … Complete!
npm run check:links                                    # [OK] 42 pages, 1052+ internal links verified (0 errors)
npm run check:i18n                                     # [OK] … (42 pages, 15 /en/ sitemap URLs)
npm run check:guides                                   # [OK] 12 guides passed …
```

- 빌드가 `ENOMEM`으로 죽으면 코드 문제가 아니라 실행 환경 메모리 문제다. 위처럼 `NODE_OPTIONS`로 힙을 올려 재실행한다(힙을 올려도 실패하면 그때 원인을 본다).
- 페이지 수(42)나 내부 링크 수가 줄었다면 라우트를 건드린 것이므로 되돌린다.

### 7.2 이번 패치 전용 확인

```bash
# 1) 영문 $ + USD 중복 0건
grep -rn '\$[0-9][0-9,.]* *USD' src/ dist/en/ | wc -l          # 0
# 2) 36px 프리셋 0건
grep -rn 'min-h-\[36px\]' src/ | wc -l                          # 0
# 3) 2025-11-29 잔존 0건 (기존 게이트 유지 확인)
grep -rn "2025-11-29" src/ | grep -v "check-i18n.mjs" | wc -l   # 0
# 4) 영문 페이지 main 안 한글 0자
python3 - <<'PY'
import re, pathlib
for p in ['dist/en/about/index.html', 'dist/en/tools/index.html']:
    s = pathlib.Path(p).read_text()
    main = re.search(r'<main.*?>(.*?)</main>', s, re.S)
    print(p, len(re.findall(r'[가-힣]', main.group(1) if main else s)))
PY
```

브라우저 확인(가능하면):

- 390×844 / 320×700: `/tools/fx-dcc-atm/`, `/en/tools/fx-dcc-atm/`, `/tools/china-payment-fee/`, `/guides/japan-tax-free/`, `/en/guides/japan-tax-refund/`, `/tools/customs-150/` — 가로 스크롤 0, P-1·P-2·P-3-5·P-3-6 수용 기준 충족.
- 1280×800: FX 데스크톱 표·프리셋 레이아웃 이상 없음.
- axe-core 4.10(WCAG 2.1 A/AA) 스캔: 이전에 serious 1건이던 3페이지에서 0건.

### 7.3 커밋·푸시

```bash
git add -A
git commit -m "fix: fx mobile comparison basis and english currency format"   # 실제로는 §2 단위로 나눠 커밋
git push origin main
```

- `.gitignore`(node_modules·dist·.astro·.env)는 그대로 둔다. `git add -A` 후 `git status`로 `dist/`가 섞이지 않았는지 확인한다.
- 푸시 후 `git log --oneline -5`로 커밋 해시를 확인하고, 원격 반영 여부를 `git ls-remote origin main`(또는 GitHub 커밋 페이지)으로 확인한다.

---

## 8. 보고 형식

작업이 끝나면 아래를 그대로 적어 보고한다.

1. 커밋 목록(해시 + 메시지)과 `git status` 결과(작업 트리 clean 여부)
2. §7.1 네 명령의 실제 출력(마지막 요약 줄)
3. §7.2 확인 명령 4개의 실제 출력값
4. P-1 재현 시나리오(10,000엔 결제 / 5,000엔 ATM)의 스크린샷 경로 — 390px KO·EN 각 1장
5. axe 재스캔 결과(도구를 못 돌리면 그 사실과 키보드 확인 결과)
6. 이번 패치에서 **의도적으로 하지 않은 것**(§6)과, 작업 중 발견했지만 고치지 않은 문제가 있으면 그 위치

---

## 9. 참고: 이번 패치가 건드리는 파일 목록

```
src/scripts/fx-dcc-atm.ts                  P-1, P-2
src/pages/tools/fx-dcc-atm.astro           P-1 (비교 기준 줄 추가), P-3-6
src/pages/en/tools/fx-dcc-atm.astro        P-1, P-3-6
src/lib/format.ts                          P-2
src/i18n/categories.ts                     P-2 (같은 패턴)
src/content/guides/en/japan-tax-refund.md  P-2 (같은 패턴)
src/content/guides/en/china-payment-fees.md P-2 (같은 패턴)
src/content/guides/en/fx-dcc-atm-fees.md   P-2 (같은 패턴)
src/content/guides/eu-tax-refund.md        P-3-1
src/data/sources.ts                        P-3-2
src/components/pages/AboutPage.astro       P-3-2
src/components/pages/ToolsIndexPage.astro  P-3-3
src/content/guides/japan-tax-free.md       P-3-4
src/layouts/GuideLayout.astro              P-3-5
src/pages/tools/customs-150.astro          P-3-5, P-3-6
src/styles/global.css                      P-3-5 (포커스 링)
src/scripts/china-payment-fee.ts           P-3-6
src/pages/tools/japan-tax-refund.astro     P-3-6
src/pages/tools/china-payment-fee.astro    P-3-6
src/pages/en/tools/japan-tax-refund.astro  P-3-6
src/pages/en/tools/china-payment-fee.astro P-3-6
```

위 목록 밖의 파일은 수정하지 않는다. (단, `package.json`의 `scripts`는 그대로 두고 새 검사 스크립트도 추가하지 않는다.)
