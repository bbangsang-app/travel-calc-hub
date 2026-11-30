# Travel Calc Hub — V2.2 패치 지시서 (검수 후 잔여 결함 3건)

> 이 문서는 Antigravity(또는 다른 코딩 에이전트)가 **읽고 그대로 작업**할 수 있도록 쓴 V2.2 패치 지시서입니다.
> - 저장소: `bbangsang-app/travel-calc-hub` (브랜치 `main`)
> - 기준 커밋: **`18e7c35`** (`fix: keyboard access for scrollable tables and touch targets`) — 이 커밋에서 작업 트리는 clean
> - 작성 기준일: **2026-11-30** (KST)
> - 근거: V2.1 정밀 검수 결과(2026-11-30, 같은 커밋 실측) **§8 새로 발견한 문제 8-1 · 8-2 · 8-3**
> - V2.1 패치(`3439ec9` → `f1b041f` → `22df94b` → `18e7c35`)로 빌드·4종 게이트·접근성 검사는 모두 통과한 상태입니다. **이 문서는 그 위에 남은 3건만 고친다.**
> - `docs/ANTIGRAVITY_PROMPT.md`, `docs/ANTIGRAVITY_V2_PROMPT.md`, `docs/ANTIGRAVITY_V2_1_PATCH.md`는 **이력 보존용으로 그대로 둔다.** 내용이 충돌하면 이 문서가 우선한다.
> - 이 문서에 없는 파일을 새로 만들거나, 이 문서에 있는 파일을 지우지 않는다.
> - **이 문서 파일 자체는 수정하지 않는다.**

---

## 0. 한눈에 보기

| # | 심각도 | 무엇을 | 파일 | 완료 기준(요약) |
| --- | --- | --- | --- | --- |
| **P-1** | 중 / 핵심 버그 | FX 계산기에서 **현지 통화를 엔(JPY)이 아닌 통화**로 바꿔도 일본 이온은행 기기 수수료 `880`이 그 통화 단위(`880위안`, `880달러`)로 계산돼 실효 수수료가 `880%`로 왜곡 | `src/scripts/fx-dcc-atm.ts`, `src/pages/tools/fx-dcc-atm.astro`, `src/pages/en/tools/fx-dcc-atm.astro` | `880`은 **JPY에서만** 적용·표시되고, 다른 통화에서는 기기 수수료 기본값 `0` + 직접 입력 안내로 전환. KO/EN 동일 |
| **P-2** | 하 | 모바일 FX 카드 ATM 제외 안내의 한국어 조사 오류(`10,000엔와`, `300위안와`) | `src/scripts/fx-dcc-atm.ts:315` | 어떤 통화를 넣어도 어색하지 않은 문장(`… 대비 다른 …`) |
| **P-3** | 하 | 영문 페이지 빵부스러기의 스크린리더용 `aria-label`이 `현재 위치`(한국어)로 출력 — `/en/` 8페이지 | `src/components/pages/*.astro` 6개 호출부, `scripts/check-i18n.mjs` | `/en/` 전 페이지 `<main>` 안 한글 0자, `aria-label="Breadcrumb"`, `check:i18n`이 `/en/` 전체를 검사 |
| **검증** | 필수 | 5종 게이트 통과 후 커밋·푸시 | — | `build`·`check:links`·`check:i18n`·`check:guides`·`tsc --noEmit` 전부 통과, `origin/main` 반영 |

**이번 패치에서 하지 않는 것**은 §6에 모아 두었다. 범위를 넘는 리팩터링·디자인 개편은 하지 않는다.

---

## 1. 절대 규칙

1. **정적 사이트만.** 서버 런타임·DB·로그인·API 라우트를 새로 만들지 않는다.
2. **공개 저장소다.** 전화번호, 개인 이메일, 계정, 토큰, 실제 AdSense 게시자 ID(`ca-pub-` 뒤가 0이 아닌 값), 실제 `ads.txt` 내용을 **절대 넣지 않는다.** 기존 플레이스홀더(`example.com`, `hello@example.com`, `ca-pub-0000000000000000`)를 유지한다.
3. **새 의존성 금지.** `package.json`의 `dependencies`/`devDependencies`를 바꾸지 않는다. `scripts` 항목도 그대로 둔다.
4. **URL을 죽이지 않는다.** 기존 경로·앵커를 유지한다. 이번 패치는 라우트를 건드리지 않는다.
5. **수치는 `src/data/` 원칙 유지.** 세율·수수료 **값**(`AEON_ATM.feeJpy = 880` 등)은 바꾸지 않는다. 이번 패치는 **그 값이 어느 통화에서 유효한지**만 고친다.
6. **모바일 우선.** 기준 뷰포트 360px, 확인 뷰포트 320/390/1280px. 가로 스크롤(`scrollWidth > innerWidth`)이 새로 생기면 실패다.
7. **한국어 문장은 `word-break: keep-all` 전제로 쓴다.** 어절 중간에서 끊기는 문구를 새로 만들지 않는다.
8. **커밋은 영어 conventional commit.** 기존 로그(`fix:`, `docs:`) 스타일. `node_modules/`, `dist/`, `.astro/`, `.env*`는 커밋 금지(이미 `.gitignore`에 있음).
9. **각 커밋은 독립적으로 `npm run build` 통과 상태여야 한다.** 빌드가 깨진 채로 다음 커밋을 쌓지 않는다.

> 아래 파일:행 번호는 기준 커밋 `18e7c35` 시점의 값이다. 작업 중 줄이 밀리면 **문자열로 찾아** 고친다(각 항목에 검색 문자열을 함께 적었다).

---

## 2. 작업 순서와 커밋 단위

| # | 커밋 메시지(예) | 내용 |
| --- | --- | --- |
| 1 | `fix: apply aeon 880 atm fee only for jpy` | P-1 |
| 2 | `fix: rewrite atm exclusion sentence in fx mobile card` | P-2 |
| 3 | `fix: pass locale to breadcrumbs on english pages` | P-3 (컴포넌트 6곳 + `scripts/check-i18n.mjs`) |
| 4 | 게이트 5종 실행 후 `git push origin main` | §7 |

각 커밋 후 `npm run build`가 통과해야 한다. 세 커밋을 다 쌓은 뒤 마지막에 게이트 5종을 한 번 더 돌린다.

---

## 3. P-1. 일본 이온은행 기기 수수료 `880`이 다른 통화에 그대로 적용되는 문제 (중 / 핵심 버그)

### 3.1 증상 (재현 절차)

1. `/tools/fx-dcc-atm/` 를 320px 또는 390px 폭으로 연다.
2. **현지 통화**를 `중국 위안 (CNY)`로 바꾼다. 환율은 `195`, 결제 금액은 `300`, **ATM 총 인출 금액 `100`**, 인출 횟수 `1`.
3. 기대: ATM 기기 수수료가 위안 기준으로는 **0**(또는 사용자가 직접 입력한 값)이어야 한다.
   실제: ATM 카드 배지가 **`기기 880위안/회`**, 하단 ATM 실효 수수료율이 **`880.00%`**, ATM 총액 **191,100원**(= 19,500 + 171,600).
4. `/en/tools/fx-dcc-atm/` 에서 `USD`를 고르면 배지가 **`880 USD/tx`** 가 되고 총액이 같은 비율로 부풀려진다.
5. 같은 조작에서 **ATM 총 인출 금액이 `50,000`으로 남는다**(엔 기준 기본값). 위안 50,000은 9,750,000원이라 결과 전체가 의미를 잃는다.

이 도구는 이름부터 "일본 ATM" 기준이지만, 화면은 현지 통화를 5종(JPY·CNY·USD·EUR·THB)에서 고르게 하고 있어 **통화를 바꾼 사용자에게 명백히 틀린 금액과 수수료율이 보인다.**

### 3.2 원인 (파일:행)

| 위치 | 내용 |
| --- | --- |
| `src/data/atm-fees.ts:3~12` | `AEON_ATM.feeJpy = 880` — **엔화** 고정 수수료. 단위 정보가 이름(`Jpy`)에만 있다. |
| `src/data/atm-fees.ts:33` | `atmDeviceFeeJpy: AEON_ATM.feeJpy` — 숫자만 있고 어느 통화의 값인지 화면에서 구분되지 않는다. |
| `src/pages/tools/fx-dcc-atm.astro:125~131` | `id="fx-atm-device-fee"`, `value={FX_DEFAULTS.atmDeviceFeeJpy}` → 통화와 무관하게 입력칸에 `880`이 채워진다. |
| `src/pages/en/tools/fx-dcc-atm.astro:126~132` | 위와 동일(영문, `value={AEON_ATM.feeJpy}`). |
| `src/scripts/fx-dcc-atm.ts:62` | `const atmDeviceFeeKrw = input.atmCount * input.atmDeviceFeeLocal * homePer1;` — `atmDeviceFeeLocal`을 **선택한 통화 단위**로 해석한다. 정의 자체는 맞고, 입력값이 틀렸다. |
| `src/scripts/fx-dcc-atm.ts:118~119` | 배지 `기기 ${formatNumber(input.atmDeviceFeeLocal, 0)}${unit}/회` — `unit`이 `위안`/`달러`로 바뀌어 `880위안`이 된다. |
| `src/scripts/fx-dcc-atm.ts:385~399` | 통화 변경 핸들러가 **환율·결제 금액만** 갱신하고 ATM 설정(기기 수수료·인출 금액)은 그대로 둔다. |
| `src/pages/tools/fx-dcc-atm.astro:96~106` / EN `:97~107` | 프리셋 버튼 `data-atm-fee-preset`의 값 `880 / 0 / 110 / 220`은 **엔 단위**인데, 어떤 통화에서 눌러도 그 숫자가 현지 통화로 들어간다. 버튼 라벨도 `기기 880엔` / `ATM 880 JPY` 로 엔 기준이다. |

### 3.3 수정 방향 (권장안 그대로 구현)

**원칙 한 줄: "880은 엔 단위 숫자다. 엔(JPY)을 골랐을 때만 880으로 시작하고, 다른 통화에서는 기기 수수료 기본값을 `0`(현지 무료 ATM 기준)으로 두고 사용자가 직접 입력하게 한다. 880 안내도 JPY일 때만 보인다."**

계산식(`calculateFxDccAtm`)은 **바꾸지 않는다.** `atmDeviceFeeLocal`을 "선택 통화 1단위 기준 기기 수수료"로 해석하는 현재 정의가 맞다. 잘못된 것은 **기본값·프리셋·표시**다.

---

**(1) 두 페이지의 마크업에 토글용 `id`를 붙인다**

`src/pages/tools/fx-dcc-atm.astro`:

| 위치 | 현재 | 수정 |
| --- | --- | --- |
| `:35~39` 상단 배지 `<span class="inline-flex items-center rounded-full bg-amber-100 …">이온 ATM 880엔 ({AEON_ATM.since}~)</span>` | id 없음 | `<span id="fx-aeon-badge" class="…">` (클래스 유지, `hidden` 토글 대상) |
| `:98` 프리셋 묶음 `<div class="flex flex-wrap gap-1.5">` | id 없음 | `<div id="fx-atm-presets" class="flex flex-wrap gap-1.5">` |
| `:187~190` 결과 아래 정적 안내 문단 `<p class="text-xs leading-relaxed text-sub">안내: 이온은행 880엔 수수료는 …</p>` | id 없음 | `<p id="fx-aeon-note" class="…">` (클래스 유지) |

같은 파일에서 `:187~190` 문단 **바로 아래**에 다른 통화용 문단을 하나 추가한다(스크립트가 `hidden`을 토글하므로 **정적 노드 2개**를 두고 문자열을 JS로 만들지 않는다):

```astro
<p
  id="fx-atm-generic-note"
  class="hidden text-xs leading-relaxed text-sub"
>
  안내: 일본 이온은행 880엔은 <strong>엔화</strong> 기준 기기 수수료입니다. 현지 통화를 엔(JPY)이 아닌 다른 통화로
  선택했다면, 이용할 ATM이 화면에 표시하는 기기 수수료를 <strong>현지 통화 단위</strong>로 직접 입력하세요.
  무료 ATM이면 0으로 두면 됩니다.
</p>
```

`src/pages/en/tools/fx-dcc-atm.astro`도 같은 위치(`:37` 배지, `:98` 프리셋 묶음, `:186~190` 안내 문단)에 같은 `id`를 붙이고, 영문 문단을 추가한다:

```astro
<p
  id="fx-atm-generic-note"
  class="hidden text-xs leading-relaxed text-sub"
>
  Note: AEON Bank’s 880 JPY is a <strong>yen-denominated</strong> ATM operator fee. With a currency other than JPY
  selected, enter the operator fee shown on the ATM you plan to use, <strong>in local currency</strong>.
  Leave it at 0 for fee-free ATMs.
</p>
```

> 두 페이지 모두 기존 `id="fx-aeon-note"` 문단의 문구·링크·`<strong>` 구조는 **그대로 둔다.**

---

**(2) 스크립트에서 통화에 따라 ATM 설정을 동기화한다**

`src/scripts/fx-dcc-atm.ts` — 요소 조회부(`const cardsEl = …` 근처)에 추가:

```ts
const aeonBadgeEl = document.getElementById('fx-aeon-badge');
const atmPresetsEl = document.getElementById('fx-atm-presets');
const aeonNoteEl = document.getElementById('fx-aeon-note');
const genericNoteEl = document.getElementById('fx-atm-generic-note');
const atmDeviceFeeHelpEl = document.getElementById('fx-atm-device-fee-help');
const atmAmountHelpEl = document.getElementById('fx-atm-amount-help');
```

> `fx-atm-device-fee-help`·`fx-atm-amount-help`는 `src/components/NumberField.astro`가 `help` prop에 대해 `${id}-help` id로 렌더하는 요소다(컴포넌트는 수정하지 않는다).

`render` 정의 **앞**에 동기화 함수를 둔다:

```ts
const ATM_GENERIC_HELP = {
  ko: {
    device: '이용할 ATM의 기기 수수료(현지 통화). 무료 ATM이면 0',
    amount: '현지 ATM 1회 한도는 기기마다 다릅니다',
  },
  en: {
    device: 'Operator fee charged by your ATM (local currency); 0 for fee-free ATMs',
    amount: 'Per-withdrawal limits vary by ATM operator',
  },
} as const;

const syncAtmSettingsForCurrency = (currency: FxCurrencyCode) => {
  const meta = FX_CURRENCIES[currency];
  const isJpy = currency === 'JPY';
  const lang = isEn ? 'en' : 'ko';

  // 이온은행 880엔 안내는 JPY에서만 보인다
  aeonBadgeEl?.classList.toggle('hidden', !isJpy);
  atmPresetsEl?.classList.toggle('hidden', !isJpy);
  aeonNoteEl?.classList.toggle('hidden', !isJpy);
  genericNoteEl?.classList.toggle('hidden', isJpy);

  if (atmDeviceFeeHelpEl) {
    atmDeviceFeeHelpEl.textContent = isJpy
      ? isEn
        ? `AEON Bank ${AEON_ATM.feeJpy} JPY from ${AEON_ATM.since}`
        : `${AEON_ATM.since}부터 이온은행 ${AEON_ATM.feeJpy}엔`
      : ATM_GENERIC_HELP[lang].device;
  }
  if (atmAmountHelpEl) {
    atmAmountHelpEl.textContent = isJpy
      ? isEn
        ? `AEON per-withdrawal limit: ${formatNumber(AEON_ATM.perWithdrawalLimitJpy, 0, 'en')} JPY`
        : `이온은행 1회 한도 ${formatNumber(AEON_ATM.perWithdrawalLimitJpy, 0)}엔`
      : ATM_GENERIC_HELP[lang].amount;
  }

  // 기본값: JPY는 880엔·50,000엔, 그 외 통화는 0·통화별 기본 금액
  atmDeviceFeeEl!.value = isJpy ? String(AEON_ATM.feeJpy) : '0';
  atmAmountEl!.value = String(isJpy ? AEON_ATM.perWithdrawalLimitJpy : meta.defaultAmount);
};
```

통화 변경 핸들러(`currencyEl.addEventListener('change', …)`)에서 `amountEl.value = String(meta.defaultAmount);` **다음 줄**에 호출을 넣고, `render()`는 그대로 마지막에 둔다:

```ts
    amountEl.value = String(meta.defaultAmount);
    syncAtmSettingsForCurrency(cur);
    render();
  });
```

> `atmAmountEl`·`atmDeviceFeeEl`은 함수 위쪽의 null 검사에서 이미 보장되지만, TS가 좁히지 못하면 `!` 대신 지역 상수로 받아 쓴다. 새 `any` 캐스팅은 쓰지 않는다.

프리셋 클릭 핸들러(`root.querySelectorAll<HTMLButtonElement>('[data-atm-fee-preset]')`)에는 **JPY 가드**를 넣는다(버튼이 숨겨져 있어도 방어):

```ts
    btn.addEventListener('click', () => {
      if ((currencyEl.value as FxCurrencyCode) !== 'JPY') return;
      const v = btn.getAttribute('data-atm-fee-preset');
      if (v !== null) {
        atmDeviceFeeEl.value = v;
        render();
      }
    });
```

초기 상태는 JPY 기본값으로 이미 렌더되므로 `render()` 앞에 별도 호출은 필요 없다(첫 화면에서 배지·프리셋·이온 안내가 보이는 현재 동작 유지).

---

**(3) 기기 수수료가 0일 때 배지 문구를 정리한다**

`src/scripts/fx-dcc-atm.ts:118~119`(ATM 카드 배지) — `기기 0위안/회` 같은 어색한 표기를 없앤다. 문자열만 교체한다:

```ts
      badgeText: isEn
        ? input.atmDeviceFeeLocal > 0
          ? `${formatNumber(input.atmDeviceFeeLocal, 0, 'en')}${unit}/tx`
          : 'Operator fee: 0'
        : input.atmDeviceFeeLocal > 0
          ? `기기 ${formatNumber(input.atmDeviceFeeLocal, 0)}${unit}/회`
          : '기기 수수료 0',
```

이때 `atmEffectiveFeePercent`가 `0.00%`로 나오고 `badgeTone`은 `neutral`이 된다(기존 로직 그대로, 손대지 않는다).

---

**(4) 하지 않는 것 (같은 파일 안에서도)**

- `calculateFxDccAtm`의 계산식·용어 정의(`atmDeviceFeeLocal` = 선택 통화 기준)를 바꾸지 않는다.
- `autoTrips` 계산(`:286~289`)은 이미 `currency === 'JPY'` 조건이 붙어 있다. 그대로 둔다.
- `src/data/atm-fees.ts`의 값(880·50,000·프리셋 배열)을 바꾸지 않는다.
- FAQ(`src/pages/*/tools/fx-dcc-atm.astro` 상단 `const faq`)·`<div slot="explanation">`·페이지 `title`/`description`은 **"일본 ATM" 도구의 정적 콘텐츠**다. 손대지 않는다(§6-1).

### 3.4 수용 기준 (P-1)

- [ ] 320/390px, `/tools/fx-dcc-atm/`에서 통화 `위안` 선택 → 기기 수수료 입력칸 값 `0`, ATM 카드 배지 `기기 수수료 0`, 실효 수수료 `0.00%`, ATM 총액 = 인출액 × 환율(수수료 0).
- [ ] 같은 화면에서 `880위안`, `880 달러`, `880 USD` 문자열이 **0건**. (검사: §7.2 #1)
- [ ] `위안`/`USD` 선택 시 상단 배지 `이온 ATM 880엔 …`이 **숨김**, 프리셋 버튼 줄 **숨김**, 결과 아래 안내가 **타 통화용 문단**(`fx-atm-generic-note`)으로 교체.
- [ ] 기기 수수료 입력칸 도움말이 타 통화에서 `이용할 ATM의 기기 수수료(현지 통화). 무료 ATM이면 0`, ATM 인출 금액 도움말이 `현지 ATM 1회 한도는 기기마다 다릅니다`로 바뀐다.
- [ ] 통화 변경 직후 ATM 총 인출 금액이 통화별 기본값이 된다 — JPY `50000`, CNY `500`, USD `100`, EUR `100`, THB `3000`.
- [ ] `엔(JPY)`으로 되돌리면 기기 수수료 `880`, 인출 금액 `50000`, 배지·프리셋·이온 안내 문단이 **모두 복원**된다.
- [ ] `/en/tools/fx-dcc-atm/`도 같은 동작이며 문구가 영문이다. `<main>` 안에 한글 0자(`check:i18n` 통과).
- [ ] 320/390px에서 `document.documentElement.scrollWidth === window.innerWidth`, 1280px 데스크톱 표 레이아웃 변화 없음, 프리셋 버튼 44px 유지.
- [ ] 기본 상태(JPY·10,000엔 결제·50,000엔 인출·880엔)의 계산 결과 숫자가 패치 전과 **동일**하다(회귀 없음).

---

## 4. P-2. 모바일 FX 카드 ATM 제외 안내의 한국어 조사 오류 (하)

### 4.1 증상

- `/tools/fx-dcc-atm/` 390px, 결제 `10,000엔` / ATM `5,000엔` →
  `ATM 5,000엔 인출 × 1회 — 결제 금액 10,000엔와 다른 인출 금액이라 ‘최저’ 비교에서 제외됩니다.`
- 통화를 위안으로 바꾸면 `… 결제 금액 300위안와 다른 …` 도 같이 어색해진다.
- 받침이 있는 `엔`·`위안` 뒤에는 `과`가 맞고, `와`는 `달러`처럼 받침이 없을 때만 맞는다. 금액 단위가 변수라 조사 하나로 맞출 수 없다.

### 4.2 수정 (문자열 1곳)

`src/scripts/fx-dcc-atm.ts:315` — 한국어 분기만 교체한다(영문 `:314`는 그대로).

| 현재 | 수정 후 |
| --- | --- |
| `` `결제 금액 ${amountText}와 다른 인출 금액이라` `` | `` `결제 금액 ${amountText} 대비 다른 인출 금액이라` `` |

결과 문장: `ATM 5,000엔 인출 × 1회 — 결제 금액 10,000엔 대비 다른 인출 금액이라 ‘최저’ 비교에서 제외됩니다.`

> 대안 문구(`결제 금액 ${amountText} 기준과는 다른 …`, `결제 금액(${amountText})과 다른 …`)도 뜻은 같지만, **위 한 가지로 통일한다.** 변수 뒤에 조사가 오는 문구를 다시 만들지 않는다.
> `sameBase`(금액이 같을 때) 분기 문구와 영문 문구는 손대지 않는다.

### 4.3 수용 기준 (P-2)

- [ ] 390px, 결제 `10,000엔` / ATM `5,000엔`: `결제 금액 10,000엔 대비 다른 인출 금액이라` 로 표시된다.
- [ ] 통화 `위안`, 결제 `300` / ATM `100`: `결제 금액 300위안 대비 다른 인출 금액이라` 로 표시된다.
- [ ] 결제 `10,000엔` / ATM `10,000엔`(같은 금액): 기존 `결제 금액과 같은 금액이지만 인출 수수료가 포함돼` 분기가 그대로 나온다.
- [ ] 영문 카드 문구(`a different amount from the … payment above`)가 변하지 않았다.
- [ ] `grep -rn '결제 금액 \${amountText}와' src/` → 0건.

---

## 5. P-3. 영문 페이지 빵부스러기 `aria-label` 한글 잔여 (하)

### 5.1 증상

- `src/components/Breadcrumbs.astro:14` 는 `locale === 'en' ? 'Breadcrumb' : '현재 위치'`로 정상 분기하지만, **`locale` prop을 넘기지 않는 호출부**가 있어 `/en/` 페이지에서 스크린리더가 한국어 `현재 위치`를 읽는다.
- 화면에 보이는 글자에는 한글이 없어 눈으로는 보이지 않는다. DOM(=`aria-label`)에만 남는다.

### 5.2 정확한 범위 (기준 커밋 `18e7c35` 빌드 실측)

`dist/en/**/index.html` 중 `<main>` 안에 한글이 남은 페이지는 **8개**이고, 원인은 전부 이 `aria-label` 하나다(각 4자).

| # | 페이지 | 호출부 |
| --- | --- | --- |
| 1 | `/en/about/` | `src/components/pages/AboutPage.astro:37` |
| 2 | `/en/contact/` | `src/components/pages/ContactPage.astro:36` |
| 3 | `/en/privacy/` | `src/components/pages/PrivacyPage.astro:36` |
| 4 | `/en/tools/` | `src/components/pages/ToolsIndexPage.astro:38` |
| 5 | `/en/guides/` | `src/components/pages/GuidesIndexPage.astro:39` |
| 6 | `/en/guides/category/payment/` | `src/components/pages/GuideCategoryPage.astro:39` |
| 7 | `/en/guides/category/prep/` | 〃 (같은 호출부) |
| 8 | `/en/guides/category/tax-refund/` | 〃 (같은 호출부) |

> 검수 리포트는 "9개"로 적었지만 **실제로는 8개**다(위 목록이 기준). `/en/guides/category/duty-free/`·`/en/guides/category/direct/` 는 영문 가이드가 없어 생성되지 않는다.

### 5.3 수정

**(1) 호출부 6곳에 `locale` prop 전달 (각 1줄)**

```astro
<Breadcrumbs items={breadcrumbs} locale={locale} />
```

대상(검색 문자열 `<Breadcrumbs items={breadcrumbs} />`):
`AboutPage.astro`, `ContactPage.astro`, `PrivacyPage.astro`, `ToolsIndexPage.astro`, `GuidesIndexPage.astro`, `GuideCategoryPage.astro` — 여섯 컴포넌트 모두 `const { locale } = Astro.props;`로 `locale`을 이미 받고 있으므로 새 prop 배선은 필요 없다.

> `src/pages/tools/duty-free.astro:43`의 호출부는 **손대지 않는다.** 이 페이지는 한국어 전용(`/en/` 라우트 없음)이고 `locale` 기본값 `'ko'`가 맞다. 수정 후 `grep -rn "<Breadcrumbs items={breadcrumbs} />" src/` 에 남는 것은 이 1건이어야 한다.

**(2) `check:i18n`이 `/en/` **전체**를 검사하게 넓힌다**

`scripts/check-i18n.mjs:60~73`의 5번 규칙은 지금 `/en/tools/*` 3개·`/en/guides/*` 3개만 본다. 그래서 위 8페이지의 한글이 게이트를 통과했다. 조건을 `/en/` 전체로 바꾼다.

| 현재 | 수정 후 |
| --- | --- |
| 6개 조건을 나열한 `if ( rel.startsWith('en/tools/japan-tax-refund') \|\| … ) {` 블록 | `if (rel.startsWith('en/')) {` |

- 검사 내용(`<main>` 안 `[가-힣]` 0자)과 오류 메시지는 그대로 둔다.
- 마지막 `console.log`의 성공 문구도 그대로 둔다(`[OK] i18n, canonical, hreflang, privacy, and English purity checks passed (…)`).
- 이 확장은 위 (1)을 먼저 적용한 뒤에 해야 통과한다.

### 5.4 수용 기준 (P-3)

- [ ] `grep -r 'aria-label="현재 위치"' dist/en | wc -l` → **0**
- [ ] `grep -rl 'aria-label="Breadcrumb"' dist/en | wc -l` → **8**
- [ ] `/en/` 전 페이지 `<main>` 안 한글 0자 — `python3` 확인(§7.2 #3)에서 8페이지 모두 `0`
- [ ] 한국어 페이지의 `aria-label="현재 위치"`는 그대로다(회귀 없음). `grep -rl 'aria-label="현재 위치"' dist --exclude-dir=en | wc -l` 값이 패치 전과 같다(기준 커밋 실측: **25**).
- [ ] `npm run check:i18n` 통과 — 확장된 규칙으로 `/en/` 전체 페이지의 `<main>` 한글 0자를 검사하는 상태에서 통과(요약 줄: `42 pages, 15 /en/ sitemap URLs`).

---

## 6. 이번 패치에서 하지 않는 것 (범위 고정)

1. **FX 페이지의 정적 "일본 ATM" 콘텐츠 유지** — `<div slot="explanation">`(이온은행 880엔 손익분기 설명), 상단 `faq` 3문항, `title`/`description`은 이 도구가 일본 ATM 전용이라는 페이지 정체성이다. **손대지 않는다.** 통화 선택에 따라 숨기지도 않는다(정적 SEO 콘텐츠).
2. **ATM 인출 횟수 도움말 `100,000엔 인출 시 2회`** — 엔 기준 예시 문구. 사소하고 오해가 없다. 그대로 둔다.
3. **검수 리포트 §8-3의 대안안 "통화가 JPY가 아니면 ATM 구역 전체 숨김"** — 채택하지 않는다. §3.3의 기본값·안내 전환이 이번 지시서의 방향이다.
4. **계산식·데이터 값 변경** — `src/data/atm-fees.ts`의 880·50,000·프리셋 배열, `calculateFxDccAtm`의 수식은 그대로 둔다.
5. **모바일 첫 입력창 y좌표, Pretendard 자체 호스팅, EN 리드 클램프, `Toggle` 라벨, 카테고리 칩 힌트, sitemap `ko-KR`, 배포 전 교체 항목(`example.com`, `hello@example.com`, `ads.txt`, `ca-pub`), 본문 인라인 링크 터치 타깃** — V2.1 지시서 §6과 동일하게 이번 범위가 아니다.
6. **ATM 총액 회색 처리·`참고` 라벨 같은 시각 개선** — V2.1 검수에서 "후속 개선 후보"로만 남긴 항목. 이번 패치 아님.

---

## 7. 검증 게이트와 푸시

### 7.1 필수 게이트 (전부 통과해야 커밋·푸시)

```bash
npm ci
NODE_OPTIONS="--max-old-space-size=1536" npm run build   # [build] 42 page(s) built … / Complete!
npm run check:links                                      # [OK] 42 pages, 1053 internal links verified (0 errors)
npm run check:i18n                                       # [OK] … (42 pages, 15 /en/ sitemap URLs)
npm run check:guides                                     # [OK] 12 guides passed contextual link and length checks.
npx tsc --noEmit                                         # 출력 없음, exit 0
```

- `ENOMEM`으로 빌드가 죽으면 코드 문제가 아니라 실행 환경 메모리 문제다. `--max-old-space-size=2048`로 올려 재실행한다(그래도 실패하면 그때 원인을 본다).
- 페이지 수(42)나 내부 링크 수(1053)가 줄었다면 라우트를 건드린 것이므로 되돌린다.
- `npm run check`(`astro check`)는 `typescript@^7.0.2` 고정 때문에 **이 환경에서 실행되지 않는다**(V2.1 검수와 동일). 대신 `npx tsc --noEmit`을 필수로 돌린다. `package.json`을 고치지 않는다.

### 7.2 이번 패치 전용 확인

```bash
# 1) 통화 단위가 붙은 880 표기 0건 (P-1)
grep -rn '880위안\|880 달러\|880 USD\|880유로\|880바트' src/ dist/ | wc -l          # 0

# 2) JPY 전용 가드가 두 페이지에 다 있는지 (P-1)
grep -c 'fx-aeon-badge\|fx-atm-generic-note\|fx-atm-presets' src/pages/tools/fx-dcc-atm.astro \
  src/pages/en/tools/fx-dcc-atm.astro                                             # 각 3 이상

# 3) /en/ 전 페이지 main 안 한글 0자 (P-3) — 8페이지 모두 0이어야 한다
python3 - <<'PY'
import re, pathlib
bad = 0
for p in sorted(pathlib.Path('dist/en').rglob('*.html')):
    s = p.read_text()
    m = re.search(r'<main.*?>(.*?)</main>', s, re.S)
    body = m.group(1) if m else s
    n = len(re.findall(r'[가-힣]', body))
    if n:
        bad += 1
        print('KO in <main>:', p, n)
print('en pages with Korean in <main>:', bad)   # 0
PY

# 4) 빵부스러기 라벨 (P-3)
grep -r 'aria-label="현재 위치"' dist/en | wc -l   # 0
grep -rl 'aria-label="Breadcrumb"' dist/en | wc -l # 8

# 5) 조사 오류 잔존 (P-2)
grep -rn '결제 금액 \${amountText}와' src/ | wc -l  # 0
```

브라우저 확인(가능하면):

- 390×844 / 320×700 — `/tools/fx-dcc-atm/`, `/en/tools/fx-dcc-atm/`:
  - 통화 `위안` 선택 → §3.4의 첫 4개 항목을 화면에서 확인(배지 `기기 수수료 0`, 실효 수수료 `0.00%`, 이온 배지·프리셋 숨김, 타 통화 안내 노출), 가로 스크롤 0.
  - `엔(JPY)` 복귀 → 880·50,000 복원.
  - 결제 `10,000엔` / ATM `5,000엔` → P-2 문장 확인.
- 1280×800 — FX 데스크톱 표 레이아웃 이상 없음.
- `/en/about/`, `/en/tools/`, `/en/guides/`, `/en/guides/category/payment/` — 개발자도구 Elements에서 빵부스러기 `aria-label="Breadcrumb"` 확인.

### 7.3 커밋·푸시

```bash
git status --short            # dist/·node_modules/가 섞이지 않았는지 확인
git add -A
git commit -m "fix: apply aeon 880 atm fee only for jpy"
# … P-2, P-3 커밋을 §2 단위로 쌓은 뒤
git push origin main
```

- 푸시 후 `git log --oneline -5`로 커밋 해시를 확인하고, `git ls-remote origin main`(또는 GitHub 커밋 페이지)으로 원격 반영을 확인한다.
- `.gitignore`(node_modules·dist·.astro·.env)는 그대로 둔다.

---

## 8. 보고 형식

작업이 끝나면 아래를 그대로 적어 보고한다.

1. 커밋 목록(해시 + 메시지)과 `git status` 결과(작업 트리 clean 여부), `git ls-remote origin main` 값
2. §7.1 다섯 명령의 실제 출력(마지막 요약 줄 / `tsc`는 exit code)
3. §7.2 확인 명령 5개의 실제 출력값
4. P-1 재현 시나리오(현지 통화 `위안`, 결제 300, ATM 100) 패치 전/후 화면 — 390px KO·EN 각 1장, 그리고 `엔(JPY)` 복귀 화면 1장
5. P-2 문장의 패치 후 실제 출력(엔·위안 두 경우)
6. P-3: `/en/` 8페이지의 `aria-label` 값과 `<main>` 한글 수
7. 이번 패치에서 **의도적으로 하지 않은 것**(§6)과, 작업 중 발견했지만 고치지 않은 문제가 있으면 그 위치

---

## 9. 참고: 이번 패치가 건드리는 파일 목록

```
src/scripts/fx-dcc-atm.ts                  P-1 (통화 동기화·배지), P-2 (조사)
src/pages/tools/fx-dcc-atm.astro           P-1 (id 부여 + 타 통화 안내 문단)
src/pages/en/tools/fx-dcc-atm.astro        P-1 (id 부여 + 타 통화 안내 문단)
src/components/pages/AboutPage.astro       P-3 (locale prop)
src/components/pages/ContactPage.astro     P-3 (locale prop)
src/components/pages/PrivacyPage.astro     P-3 (locale prop)
src/components/pages/ToolsIndexPage.astro  P-3 (locale prop)
src/components/pages/GuidesIndexPage.astro P-3 (locale prop)
src/components/pages/GuideCategoryPage.astro P-3 (locale prop)
scripts/check-i18n.mjs                     P-3 (검사 범위 /en/ 전체)
```

위 목록 밖의 파일은 수정하지 않는다. `src/components/Breadcrumbs.astro`, `src/components/NumberField.astro`, `src/data/atm-fees.ts`는 **읽기만** 한다(이미 올바르게 동작하거나, 값 변경이 이번 범위가 아니다).
