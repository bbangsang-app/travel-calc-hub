# Travel Calc Hub — V2 개편 지시서 (2차)

> 이 문서는 Antigravity(또는 다른 코딩 에이전트)가 **읽고 그대로 작업**할 수 있도록 쓴 2차 개편 지시서입니다.
> - 저장소: `bbangsang-app/travel-calc-hub` (브랜치 `main`)
> - 기준 커밋: `ce280f5` (docs: deployment and dns guide)
> - 작성 기준일: **2026-11-29** (KST)
> - 1차 지시서 `docs/ANTIGRAVITY_PROMPT.md`는 **이력 보존용으로 그대로 둔다.** 내용이 충돌하면 이 문서가 우선한다.
> - 이 문서 하나로 작업이 끝나야 한다. 여기 없는 파일을 새로 만들거나, 여기 있는 파일을 지우지 않는다. (단, 이 문서가 명시한 신규 파일은 예외)

---

## 0. 한눈에 보기

이번 개편은 **네 덩어리**다. 순서대로 진행하고, 덩어리마다 커밋을 남긴다.

| 구분 | 무엇을 | 왜 | 완료 기준(요약) |
| --- | --- | --- | --- |
| **A. 사실·날짜 정정** | 날짜 1년 오류, 일본 면세 2026-11-01 신제도, 이온은행 ATM 880엔(2026-12-16), 간이세율·예상세액 조회 | 지금 사이트는 **폐지된 제도**를 안내하고 있고, 모든 페이지가 "기준일 2025-11-29"로 1년 전이다. 이 상태로 색인되면 신뢰가 바로 깎인다 | 8편+신규 가이드·계산기·데이터 상수에 신제도가 반영되고, 남은 `2025-11-29`가 0건 |
| **B. 모바일 UI 결함 5개** | 표 잘림, 결과가 화면 밖, 탭 잘림, 한글 중간 줄바꿈, CTA 중복·작은 터치 영역 | 390px 실측에서 **답(총액)이 화면 밖**에 있다. 모바일 유입이 대부분인 주제다 | 320/390px에서 가로 스크롤 0, 첫 화면에서 결과 확인 가능, 탭 3개 전부 보임 |
| **C. i18n + 한·영** | Astro i18n, `/en/` 트리, 번역 딕셔너리, hreflang/canonical, 글로벌 킬러 3종 영문 | 한국어 단일로는 검색 수요가 막힌다. 일본·중국 결제 정보는 영어 수요가 더 크다 | `/en/` 13~15페이지, hreflang 전 페이지, 404 0건 |
| **D. 빌드·검증** | build 0 error, 링크 검사, 개인정보·실제 `ca-pub` 미포함, 푸시 | 공개 저장소·공개 사이트 | 아래 §8 게이트 전부 통과 후 `git push origin main` |

**최종 산출물**: 약 42페이지(한국어 27 + 영어 15), 계산기 5종(`japan-tax-refund`, `china-payment-fee`, `fx-dcc-atm`, `duty-free-800`, `customs-150`), 가이드 한국어 9편 + 영어 3편, 그리고 이 문서가 정의한 검사 스크립트 2개.

---

## 1. 절대 규칙

1. **정적 사이트만.** 서버 런타임·DB·로그인·API 라우트·SSR 없음. 계산은 전부 브라우저에서.
2. **공개 저장소다.** 전화번호, 개인 이메일, 계정, 토큰, 실제 AdSense 게시자 ID(`ca-pub-` 뒤가 0이 아닌 값), 실제 `ads.txt` 내용, 분석 도구 ID를 **절대 넣지 않는다.** 플레이스홀더만 유지한다.
3. **수치는 `src/data/`에 모은다.** 세율·한도·수수료는 상수 파일에 두고, 각 항목에 `source`(URL)와 `checkedAt`(날짜)을 함께 기록한다. JSX/마크다운 본문에 숫자를 복붙하지 않는다.
4. **모바일 우선.** 기준 뷰포트 360px. 터치 타깃 최소 44px. 라이트 톤 유지.
5. **법적·제도 수치는 단정하지 않는다.** "일반적으로", "기준일 2026-11-29", "최종 확인은 공식 출처" 문구를 유지하고, **확인하지 않은 수수료를 대표값처럼 쓰지 않는다.**
6. **날짜는 사실이다.** 확인일(`dataCheckedAt`, `checkedAt`, `publishedAt`, `updatedAt`)은 오늘 기준으로 고치고, **역사적 사실 날짜는 건드리지 않는다** (§3-A1).
7. **번역은 기계 번역 붙여넣기 금지.** 영어 페이지는 영어권 사용자가 읽는 문장으로 새로 쓴다(§5-C6).
8. **기존 URL을 죽이지 않는다.** `/tools/duty-free/`는 허브 페이지로 남긴다(§4-B3). 404를 새로 만들지 않는다.
9. **커밋은 영어 conventional commit.** 기존 로그(`feat:`, `docs:`, `perf:`, `content:`) 스타일을 따른다. `node_modules/`, `dist/`, `.astro/`, `.env*`는 커밋 금지.
10. **이 문서 파일 자체는 수정하지 않는다.**

---

## 2. 작업 순서와 커밋 단위

아래 순서가 곧 커밋 순서다. 각 단계 끝에서 `npm run build`를 통과시킨 뒤 커밋한다.

| # | 커밋 메시지(예) | 내용 |
| --- | --- | --- |
| 1 | `fix: correct checked dates to 2026-11-29` | A-1 |
| 2 | `fix: japan tax refund scheme from 2026-11-01` | A-2 (가이드 2편 재작성 + 데이터) |
| 3 | `feat: add aeon atm fee and fx cost model` | A-3 (데이터 + 계산기 기반) |
| 4 | `fix: customs simplified tariff guidance` | A-4 |
| 5 | `feat: split duty-free calculators into routes` | B3 + B1 + B2 (계산기 3종 분리와 함께) |
| 6 | `style: mobile comparison cards and sticky result` | B1·B2 마무리 |
| 7 | `style: korean line breaks and pretendard font` | B4 |
| 8 | `style: guide card cta and touch targets` | B5 |
| 9 | `feat: i18n scaffold with en routes` | C1~C4 |
| 10 | `content: english guides and tool copy` | C5~C6 |
| 11 | `chore: link and i18n audit scripts` | D |

> 5번이 가장 크다. **탭 3개를 먼저 URL로 분리한 뒤** UI를 손대야 재작업이 없다.
> 각 커밋은 독립적으로 빌드가 통과해야 한다. 중간 커밋에서 빌드가 깨지는 상태로 넘어가지 않는다.

---

## 3. A. 긴급 사실·날짜 정정

### A-1. 날짜 1년 오류 일괄 정정 (`2025-11-29` → `2026-11-29`)

**증상**: `site.dataCheckedAt`이 `2025-11-29`라서 모든 페이지 상단 배지와 푸터에 "기준일 2025-11-29"가 뜨고, 가이드 8편의 `publishedAt`도 `2025-11-29`라 "작성일 2025년 11월 29일"로 표시된다. 오늘(2026-11-29) 기준으로 정확히 **1년 전**이다.

**정정 대상(확인된 위치)**

| 파일 | 현재 | 조치 |
| --- | --- | --- |
| `src/config/site.ts` | `dataCheckedAt: '2025-11-29'` | `'2026-11-29'` |
| `src/data/sources.ts` | `checkedAt: '2025-11-29'` × 7 | `'2026-11-29'` (A-2~A-4에서 출처를 추가·교체하는 항목은 그 날짜로) |
| `src/content/guides/*.md` (8편) | `publishedAt: 2025-11-29` | `publishedAt: 2026-11-29` |
| 가이드 본문 하단 "기준일: 2025-11-29" 8곳 | 각 문서 마지막 "참고한 기준" 블록 | `2026-11-29` |
| `src/content/guides/china-alipay-wechat-fee.md` | "기준일 2025-11-29 확인, 2026-12-31까지 안내" | 앞 날짜만 정정 |
| `src/content/guides/china-payment-setup.md` | "## 2. 참고 결제 한도 비교 (기준일 2025-11-29)" | 정정 |
| `src/content/guides/tax-refund-basics.md` | "(기준일 2025-11-29, 일부 품목 경감세율 제외)" | 정정 |

**건드리면 안 되는 날짜(역사적 사실)**

- `korea-customs-800.md`: "2025-03-21부터 병수 제한 폐지" → **그대로 둔다.**
- `src/data/customs.ts`의 주석 `2025-03-21 병수 제한(2병) 폐지` → 그대로.
- 간이세율 관련 "2019-02-12 삭제" 등 법령 개정 이력 → 그대로.
- `docs/ANTIGRAVITY_PROMPT.md` 안의 `2025-11-29` → **그대로 둔다**(1차 이력 문서).

**작업 방법**

```bash
grep -rn "2025-11-29" src/ public/ README.md scripts/ astro.config.mjs
# 위 목록에 해당하는 것만 수정. 남은 것이 0건이 되는지 다시 grep.
```

**추가로 손볼 곳**

- `src/content/guides/*.md`에서 **이번에 내용을 다시 쓰는 2편**(`japan-tax-free.md`, `tax-refund-basics.md`)은 `updatedAt: 2026-11-29`를 새로 넣는다.
- `README.md`의 "언어: 한국어 단일" 문구는 C에서 "한국어 + 영어(/en/)"로 고친다.

**수용 기준**

```bash
grep -rn "2025-11-29" src/ | grep -v "docs/" | wc -l   # 0
```
그리고 빌드 산출물에서 `2025년 11월` 문자열이 0건.

---

### A-2. 일본 면세 제도 — 2026-11-01 시행 "리펀드 방식"으로 전면 교체

**지금 사이트의 문제**: `japan-tax-free.md`는 "매장에서 바로 10% 빼준다 / 소모품은 밀봉 봉투라 뜯으면 안 된다 / 소모품 상한 50만 엔"을 안내한다. **2026-11-01 구매분부터 셋 다 틀렸다.** 매장 즉시 면세는 폐지됐고, 밀봉 의무와 50만 엔 상한도 폐지됐다.

#### 사실 카드 (이 표를 기준으로 쓰고, 문장은 새로 쓴다)

| 항목 | 2026-10-31까지(구제도) | **2026-11-01 구매분부터(신제도)** |
| --- | --- | --- |
| 결제 | 매장에서 세금 제외 가격으로 결제(즉시 면세) | **세금 포함 가격으로 결제**하고, 출국 시 환급 |
| 면세 성립 시점 | 매장 판매 시점 | **출국 시 세관의 반출 확인 이후** |
| 세관 확인 | 사실상 불필요 | **필수.** 공항·항만의 면세수속 단말(키오스크)에 여권 제시, 또는 일부 공항에서 Visit Japan Web 온라인 수속 |
| 확인 기한 | — | 구매일부터 **90일 이내** 출국 |
| 판정 | — | 단말 화면에 **GREEN(검사 불필요) / RED(세관 대면 검사)** |
| 위탁 수하물 | — | **반드시 수하물 위탁 전에** 세관 확인 완료. 부친 뒤에는 확인 불가, 되돌려 받을 수도 없음 |
| 소모품 특수 밀봉 | 의무 | **폐지** |
| 소모품 1인 1점포 1일 50만 엔 상한 | 있음 | **폐지** |
| 일반물품/소모품 구분 | 구분, 합산 시 소모품 규정 적용 | **구분 폐지** — 한 매장에서 산 물건을 합쳐 5,000엔 기준 판정 |
| 최소 구매액 | 같은 매장·같은 날 세전 5,000엔 | **유지** (같은 매장·같은 날 세전 5,000엔 이상) |
| 환급 | 매장에서 즉시 | 매장 또는 환급 대행사가 지급. **현금(엔화)·카드·QR·계좌이체 등 방식은 매장·대행사별로 다름** |
| 반출 조건 | 반출 | 유지 — 구매 물품을 **본인이 직접 소지**해 출국, 일부라도 현지에서 사용·소비하면 환급 불가 |
| 영수증 단위 | — | 세관 확인은 **영수증 1건 단위.** 그 안의 물건 하나라도 없으면 **그 영수증 전체 환급 불가** |
| 벌칙 | — | 정당한 사유 없이 반출하지 않으면 추징 + 1년 이하 징역 또는 50만 엔 이하 벌금(보도 기준) |

**출국 당일 순서(이걸 그림처럼 보여 줘라. 사용자가 가장 많이 틀리는 부분이다)**

```
① 공항 도착
② (체크인 전) 세관 키오스크 또는 Visit Japan Web으로 세관 확인
   → GREEN: 끝 / RED: 세관 창구에서 물품 제시
③ 항공사 체크인·수하물 위탁
④ 보안검색·출국심사
⑤ 환급 수령(공항 카운터 현금 / 매장·대행사 카드·QR)
```

- 온라인 수속(Visit Japan Web)은 **단기체류·외교·공용 체류자**만 가능하고, **일본인은 불가**. 사용 공항은 나리타·하네다·간사이·중부·후쿠오카·신치토세·나하이며, 공항 내 **세관 전용 Wi-Fi에 연결한 상태**에서만 된다.
- 국내선 경유 후 출국이면 **최종 출국 공항**에서 수속한다.
- 항공편에 늦을까 봐 수속을 중도 포기하면 "세관 확인을 받은 것"이 아니다. 항공사·세관 보상 없음 → **공항에 여유 있게 도착**하라고 안내.
- 출국심사 후 면세점(보딩 후 구역)은 이미 면세 가격 판매라 수속 불필요.

#### 실제 여행객 페인 포인트 (이 4개를 반드시 본문에 넣는다)

1. **환급 통화·수수료 손실**: 공항 카운터 현금 환급은 **엔화로만** 되는 곳이 있고, 원화로 바꾸면 환전 스프레드가 한 번 더 붙는다. 카드·QR 환급은 나중에 입금되며 전산 반영에 시간이 걸릴 수 있다. 매장·대행사가 **상품가의 1.5% + 환급액의 4.25%**처럼 수수료를 떼는 사례가 있다(특정 몰 공지 기준, **일반화 금지**). 실환급률은 10%가 아니라 **7~8%대**로 떨어진다.
2. **위탁 수하물 순서**: 면세품을 캐리어에 넣고 먼저 체크인하면, RED 판정 시 현품을 못 보여 줘 환급이 날아간다. **"짐 부치기 전에 세관 확인"** 한 줄을 굵게.
3. **현지 사용 금지**: 밀봉은 폐지됐지만 **먹거나 쓰면 환급 불가**. 같은 영수증의 과자 하나만 먹어도 그 영수증 전체가 무효.
4. **영수증 묶음 관리**: 여러 매장에서 사면 영수증이 여러 장 → 각각 확인. 한 장이라도 물건이 빠지면 그 장 전체 무효. 물건은 다 들고 다니되, 확인 후에는 위탁 수하물에 넣어도 된다.

#### 반영 위치

| 대상 | 조치 |
| --- | --- |
| `src/content/guides/japan-tax-free.md` | **전면 재작성.** 제목을 "일본 택스프리 2026년 11월 신제도 — 공항에서 환급받는 방법" 계열로. 위 사실 카드 + 순서 + 페인 포인트 4개 + FAQ 5개(최소 구매액, 밀봉, 현지 사용, 위탁 순서, 환급 시점/수수료) |
| `src/content/guides/tax-refund-basics.md` | 일반 택스프리 개념 글은 유지하되, **"매장 즉시 면세"를 기본값으로 설명한 문단을 국가별로 갈라 쓴다**: 유럽=출국장 세관 도장·환급, 일본=2026-11부터 리펀드 방식, 그 외 국가=매장·공항 혼재. 일본 예시는 새 제도로 교체 |
| `src/data/tax-refund.ts` | `JP` 메타에 `refundScheme: 'refund-at-departure'`, `since: '2026-11-01'`, `minPurchaseJpy: 5000`, `claimDeadlineDays: 90` 추가. `DEFAULT_FEE`(VAT의 30%)는 **유럽형 대행 수수료 기본값**으로만 쓰고, 일본 기본값은 별도 `JP_REFUND_DEFAULTS = { feePercentOfPrice: 0, fixedFeeJpy: 0 }`로 분리 |
| `src/data/sources.ts` | `japanTaxRefund`(관광청), `japanCustomsRefund`(세관), `japanAirportKiosk`(간사이/중부 예시) 출처 추가, `checkedAt: '2026-11-29'` |
| 신규 계산기 | `/tools/japan-tax-refund/` (§6-1). 기존 `duty-free.astro` 탭3 로직을 옮겨 확장 |
| 기존 링크 | `/tools/duty-free/#refund` → `/tools/japan-tax-refund/` 로 일괄 교체(`grep -rn "#refund"`) |
| 홈/목록 카피 | "일본 11/1 신제도" 배지 추가 |

#### 문구 예시 (이 톤으로 쓴다)

> **짐을 부치기 전에 세관 확인부터.** 일본을 나갈 때는 체크인 전에 공항의 면세수속 단말(또는 Visit Japan Web)에서 여권을 스캔해야 합니다. 수하물을 위탁한 뒤에는 확인을 받을 수 없고, 이미 부친 짐을 되돌려 받을 수도 없습니다.

> **환급액은 10%가 아닙니다.** 매장·대행사 수수료와 환전 손실을 빼면 실제로 돌려받는 금액은 결제액의 7~8%대인 경우가 많습니다. 계산기에서 수수료율을 직접 넣어 확인하세요.

---

### A-3. 이온은행(AEON) ATM — 2026-12-16부터 해외 발급 카드 출금 880엔

**사실 카드**

| 항목 | 내용 |
| --- | --- |
| 시행일 | **2026-12-16** (그 이전 이용분은 종전과 동일) |
| 대상 카드 | 일본 **외에서 발급된** Visa · Mastercard · UnionPay |
| 금액 | 출금 **1건당 880엔**(세금 포함, 일본 엔) |
| 부과 방식 | 출금 금액에 **추가로** 부과. 카드 발급사(한국 카드사) 수수료와 **별개** |
| 1회 출금 한도 | 50,000엔 (기존과 동일) → 100,000엔은 2회 = **1,760엔** |
| 종전 | Visa·Mastercard는 이온은행 자체 부과 없음, UnionPay는 1건 75엔 |
| 이번 공지 제외 | JCB · Discover (공지에 없음 → 단정하지 말고 "공지 기준 미포함"으로 표기) |
| 실효 수수료율 | 10,000엔 인출 시 8.8%, 5,000엔 인출 시 17.6% |
| 대안 | 세븐은행(세븐일레븐) ATM, 유초은행(우체국) ATM 등. 단, 이들도 기기 이용료가 붙을 수 있으니 **화면에 뜨는 금액 확인** 안내 |

**반영 위치**

| 대상 | 조치 |
| --- | --- |
| `src/data/` 신규 `atm-fees.ts`(또는 `fx.ts`) | `AEON_ATM: { feeJpy: 880, since: '2026-12-16', brands: ['visa','mastercard','unionpay'], perWithdrawalLimitJpy: 50000, previousUnionpayJpy: 75, source, checkedAt }`. **880을 여러 파일에 복붙하지 않는다** |
| `/tools/fx-dcc-atm/` 계산기 | ATM 수수료 기본값 880엔(날짜 조건 표기), 인출 횟수 입력, 실효 수수료율 출력 (§6-3) |
| 신규 가이드 `fx-dcc-atm-fees.md` | "일본 ATM 수수료 880엔 시대" 섹션 + DCC + 트래블카드 총비용 비교. 영어판 `en/fx-dcc-atm-fees.md` |
| 기존 가이드 | `tax-refund-basics.md`의 "환급 수수료" 문단과 별개로, **현금 인출 비용**은 FX 가이드로 연결 |
| 표기 원칙 | "2026-12-16부터" 조건을 **항상 날짜와 함께** 노출. 날짜 없이 "이온 ATM은 880엔"이라고 쓰지 않는다 |

---

### A-4. `customs-150` — 품목별 간이세율 안내 + 관세청 예상세액 조회 보완

**현재 문제**: 계산기 프리셋이 `의류 (13%)`, `신발 (13%)`, `가방 (8%)`, `시계 (8%)`로 되어 있는데, 이는 **기본관세율**이다. 사용자는 이것을 "간이세율"로 오해한다. 실제로 **간이세율은 의류·신발 18%, 그 밖의 물품 15%**이고, 여행자 휴대품·국제우편(수입신고 제외)에 적용된다. 두 제도가 다르다는 것을 화면에서 갈라 줘야 한다.

**간이세율표 (관세법 시행령 별표 2)**

| 품명 | 간이세율 |
| --- | --- |
| 투전기·오락용 사행기구 등 오락용품 | 47% |
| 보석·진주·귀금속 제품 | 721,200원 + (4,808,000원 초과분의 45%) |
| 고급 시계, 고급 가방 | 288,450원 + (1,923,000원 초과분의 45%) |
| 모피의류 및 모피제품 | 19% |
| 가죽·섬유 의류, 방직용 섬유 제품, 신발류 | **18%** |
| 녹용 | 21% |
| 그 밖의 물품(전자제품·화장품·보통 가방 등) | **15%** |

- 간이세율은 **관세·개별소비세·부가가치세를 한 번에** 매기는 단일 세율이다. 적용되면 부가세를 따로 더하지 않는다.
- **적용 제외**: 주류·담배, 1개(1조) 과세가격 1,000만 원 초과, 상업용으로 인정되는 수량, 관세율 0%·감면 물품, 화주가 세목별 계산을 요청한 경우.
- **해외직구(목록통관 초과)**는 간이세율이 아니라 **기본관세율 + 부가세 10%**로 계산하는 것이 원칙이다(현재 계산기 방식이 맞다). 따라서 계산기에는 "이 계산기는 직구 통관(관세+부가세) 기준이고, 여행자 휴대품·우편물은 간이세율이 적용될 수 있다"는 **비교 박스**를 넣는다.

**보완할 UI·문구**

1. 프리셋 라벨을 `의류 (기본관세 13%)`처럼 **"기본관세"임을 명시**한다.
2. 결과 아래에 접이식(`<details>`) **"간이세율로 계산하면?"** 블록: 입력한 과세가격에 18%/15%를 곱한 금액을 보여 주고, "여행자 휴대품·국제우편은 이 방식으로 한 번에 과세될 수 있습니다" 설명.
3. **관세청 「해외직구물품 예상세액 조회」** 안내 링크: `https://www.customs.go.kr/kcs/ad/tax/BuyTaxCalculation.do` (물품가격 150달러 환산액, 품목·세율종류·총과세가격 입력 → 예상세액). "세관의 품목분류(HS)와 통관 시점 환율에 따라 달라진다"는 단서 필수.
4. **1만 원 미만 미징수**: 세관장이 징수할 세액이 10,000원 미만이면 징수하지 않는다(관세법 제40조). 결과가 이 구간이면 "실제로는 고지되지 않을 수 있음" 안내.
5. **합산과세**: 같은 날 같은 판매자, 하나의 운송장 분할 반입 시 합산. 계산기는 1건 기준임을 명시.
6. **목록통관 배제 품목**(식품·건강기능식품·의약품·기능성 화장품·검역 대상·전파인증 대상 등)은 금액과 무관하게 수입신고 → 미국 200달러 특례도 적용 안 됨. 현재 FAQ에 있으면 유지, 없으면 추가.
7. `apple`/`의류` 등 프리셋에 **화장품 6.5%, 향수 6.5%, 완구 8%, 손목시계 8%** 등 실제 적용세율을 보강(모두 기본관세율 기준, FTA 세율은 더 낮을 수 있음 명시).

**데이터 파일**: `src/data/customs.ts`에 `SIMPLIFIED_RATES` 상수(위 표)와 `customsLookupUrl`을 추가하고, `sources.ts`의 `koreaCustomsTaxCalc` URL을 위 주소로 맞춘다.

---

## 4. B. 모바일 UI·UX — 5개 결함 수정

> 기준: `docs`와 함께 전달된 UI 점검 리포트(2026-11-29, `ce280f5` 실측). 숫자는 그 리포트의 실측값이다. **수정 후 같은 조건(390×844, DPR 2 / 320×700)에서 다시 재서 수치로 확인한다.**

### B-1. 모바일에서 비교표의 총액·절감액이 화면 밖 → 카드형 요약으로 전환

**실측 문제**: 중국 결제 계산기 표가 `min-w-[600px]`인데 컨테이너는 **312px**. 열 좌표상 `수수료`는 절반만, **`총액`(468~544px)·`절감액`(544~639px)은 화면 밖**이다. 가로 스크롤 힌트도 없다. 가이드 본문 표도 623px/358px로 3번째 열부터 잘린다.

**수정 사양**

1. **640px 미만: 표를 숨기고 카드 스택을 렌더한다.**

```html
<!-- 표는 데스크톱 전용 -->
<div class="hidden overflow-x-auto rounded-xl border border-border sm:block">
  <table class="w-full min-w-[600px] ...">...</table>
</div>

<!-- 모바일 카드 스택 -->
<ul id="comparison-cards" class="space-y-3 sm:hidden" aria-label="결제 수단별 총액 비교"></ul>
```

2. 카드 1장의 구조(스크립트에서 생성):

```
┌─────────────────────────────────────────┐
│ B. 한국발행 유니온페이        [수수료 0원] │  ← 수단 · 배지
│ 118,170원                               │  ← 총액(20px, bold, tabular-nums)
│ 수수료 0원 · A 대비 3,510원 절감          │  ← 보조 줄(13px, 회색)
└─────────────────────────────────────────┘
```
   - 최저가 카드: `border-2 border-success` 대신 **1px 테두리 + "최저" 배지 + 배경 틴트**로 과한 강조를 피한다.
   - 카드 전체를 `<li>`로, 각 카드 최소 높이 72px, 내부 여백 16px.
   - 숫자는 `font-variant-numeric: tabular-nums`.
   - 생년월일 등 원화 환산액·플랫폼 수수료·카드 수수료 상세는 카드 안 `<details>`로 접지 말고, **한 줄 요약 + 필요 시 펼침**(`<details class="mt-2">수수료 상세`)으로 둔다.

3. 렌더링 위치: `src/scripts/china-payment-fee.ts`의 `render()`에서 `tbodyEl` 채우는 곳 옆에 `cardsEl`도 채운다. **같은 `options` 배열을 두 번 그리는 것**이므로 계산 로직은 건드리지 않는다.

4. 새 계산기 3종(일본 리펀드·FX·면세/직구)도 **처음부터 같은 패턴**으로 만든다. 표는 데스크톱, 카드는 모바일. 표·카드 어느 쪽에도 정보 누락이 없어야 한다(총액·수수료·절감액 3요소).

5. **가이드 본문 표**(`global.css`의 `.guide-prose table`): `overflow-x-auto` 래퍼 + 우측 스크롤 그림자(`background: linear-gradient(...)` 또는 `mask-image`)를 넣고, 표 상단에 작은 캡션 "좌우로 넘겨 보세요"를 **표가 실제로 넘칠 때만** 보이게 한다.

**수용 기준**
- 320/390px에서 `document.documentElement.scrollWidth === viewport` (가로 스크롤 0)
- 모바일에서 **총액과 절감액이 스크롤 없이** 보인다
- 데스크톱(1280px)에서는 기존 표가 그대로 보인다

---

### B-2. 결과가 첫 화면 밖(1.33화면) → 결과 우선 + 모바일 하단 스티키 요약

**실측 문제**: 390×844에서 결과 영역이 **1,122px**(뷰포트의 1.33배). 입력 카드 시작이 427px(50%), 첫 입력창 562px. 면세 계산기는 첫 입력창이 651px. 상단 "기준일 배지 + 참고 문구 + 3줄 설명"이 입력을 밀어낸다.

**수정 사양**

1. **헤더 압축(모바일 전용)** — `src/layouts/ToolLayout.astro`
   - 기준일 배지를 브레드크럼과 **같은 줄 오른쪽**으로 옮긴다(`flex items-center justify-between`, 모바일에서만).
   - h1: `text-[clamp(1.5rem,5vw,2.25rem)]` (하한 28→24px).
   - 설명문: 모바일에서 `line-clamp-2`, "더 보기" 없이 2줄로 자르고 전체 설명은 본문 첫 문단/상세에 둔다.
   - `h1` 위 여백 `mt-3 → mt-2`, 헤더 전체 세로 여백 `py-3 → py-2`(모바일).
   - 목표: **첫 입력창 y ≤ 430px**.

2. **모바일 하단 스티키 요약 바** — 계산기 3종 공통 컴포넌트 `src/components/MobileResultBar.astro`
```html
<div class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
  <div class="flex items-center justify-between gap-3">
    <div class="min-w-0">
      <p class="truncate text-xs text-sub" id="mobile-bar-label">최저 B · 유니온페이</p>
      <p class="text-lg font-bold tabular-nums text-text" id="mobile-bar-value">118,170원</p>
    </div>
    <a href="#calc-results" class="inline-flex min-h-[44px] shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white">결과 보기</a>
  </div>
</div>
```
   - 계산 스크립트가 `mobile-bar-label` / `mobile-bar-value`를 갱신한다(계산 함수에서 반환한 `bestOption` 사용).
   - **본문 가림 방지**: 모바일에서 `<main>` 또는 body에 `pb-24` 상당의 여백을 준다(`md:pb-0`). 푸터까지 스크롤했을 때 바가 푸터 문구를 덮지 않아야 한다.
   - **스크린리더**: 값이 매 입력마다 갱신되면 소음이 된다. 바의 값 영역은 `aria-hidden="true"`로 두고, 결과 카드에만 `aria-live="polite"`를 유지한다.
   - 무효 입력 상태에서는 바를 "입력을 확인해 주세요"로 바꾸고 숫자를 남기지 않는다.

3. **결과 카드 위치**: `slot="calculator"` 안에서 **입력 카드 → 결과 카드** 순서는 유지하되(입력이 먼저여야 자연스럽다), 결과 카드 상단의 `결론 배너`를 카드 맨 위에 고정하고 `scroll-margin-top: 80px`을 준다.

4. **무효 입력 처리(같이 고친다)**: 현재 `opacity-50`만 주고 이전 숫자가 남는다 → 결과를 `—`로 비우거나 "입력을 확인해 주세요"로 대체. (`ui-review` 5-4)

**수용 기준**
- 390×844에서 첫 입력창 y ≤ 450px
- 값을 바꾸면 **스크롤 없이** 하단 바에서 최저안 총액이 바뀌는 것이 보인다
- 320px에서 바가 가로로 넘치지 않는다
- Lighthouse 모바일 A11y ≥ 95

---

### B-3. 면세 계산기 탭이 모바일에서 잘림 → 3개 계산기를 URL로 분리

**실측 문제**: 탭 합계 폭 **472px / 가용 356px**. 390px에서 3번째 탭이 "3. 해"에서 잘리고, 320px에서는 1.5개만 보인다. **세 번째 계산기의 존재 자체를 모른다.**

**수정 사양**

1. **URL 분리(최종 라우트)**

| 계산기 | 한국어 | 영어 |
| --- | --- | --- |
| 일본 택스프리 리펀드 | `/tools/japan-tax-refund/` | `/en/tools/japan-tax-refund/` |
| 한국 입국 면세 800달러 | `/tools/duty-free-800/` | — (한국어 전용) |
| 한국 해외직구 관부가세 | `/tools/customs-150/` | — (한국어 전용) |
| 중국 결제 수수료 | `/tools/china-payment-fee/` | `/en/tools/china-payment-fee/` |
| 해외결제·DCC·ATM | `/tools/fx-dcc-atm/` | `/en/tools/fx-dcc-atm/` |

2. **기존 `/tools/duty-free/`는 삭제하지 않고 허브로 재활용**한다. 3개 카드 + 짧은 설명. 앵커 호환을 위해 카드에 `id="duty-free-800"`, `id="customs-150"`, `id="japan-tax-refund"`를 달고, 기존 `#refund` 앵커가 오는 경우를 위해 `id="refund"`를 택스프리 카드에 별칭으로 둔다(같은 id 중복 금지 → `#refund`는 택스프리 카드 wrapper에 부여).
   - 이유: 외부·내부에 이미 `/tools/duty-free/` 링크가 있고, 301 리다이렉트만으로는 `#refund` 앵커를 살릴 수 없다. 허브가 404보다 낫다.

3. **상단 3~5개 도구 내비게이션** — 새 컴포넌트 `src/components/ToolTabs.astro`
```html
<nav aria-label="계산기 선택" class="flex gap-1 rounded-2xl border border-border bg-surface p-1">
  {tools.map(t => (
    <a href={t.href} aria-current={t.active ? 'page' : undefined}
       class="flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-2 text-center text-[13px] font-semibold leading-tight ...">
      {t.label}
    </a>
  ))}
</nav>
```
   - **`flex-1` 3등분**, 라벨은 모바일에서 짧게: `택스프리` / `면세 800` / `직구 150`. 접근성 이름은 `aria-label`로 풀네임 유지.
   - 3개 모두 **한 화면에** 보여야 한다(스크롤 없음). 라벨이 넘치면 `text-[12px]`까지 허용, 그라데이션 페이드 금지(잘린 인상).
   - 데스크톱은 같은 컴포넌트를 `sm:text-sm`로 키워 쓴다.
   - 중국/FX 계산기는 이 내비에 넣지 않는다(성격이 다름). 대신 각 페이지 하단 `RelatedLinks`와 `/tools/` 허브에서 연결.

4. **내부 링크 전수 교체**
```bash
grep -rn "/tools/duty-free" src/ | grep -v "tools/duty-free.astro"
```
   - `data/tools.ts`의 `duty-free` 항목을 **5개 ToolId**로 재편: `japan-tax-refund | china-payment-fee | fx-dcc-atm | duty-free-800 | customs-150`. `TOOLS`/`TOOL_LIST`, `ToolId` 타입, `ToolLayout`의 `relatedTools` 필터, `content.config.ts`의 `relatedTools` enum을 함께 고친다.
   - `src/pages/tools/duty-free.astro`의 3탭 마크업·`src/scripts/duty-free.ts`를 **분해**해 각 페이지로 옮긴다. 탭 전환 JS는 삭제(더 이상 탭이 없다).

5. **라우트별 메타데이터**: 각 계산기 페이지는 자체 title/description/canonical/JSON-LD(`WebApplication` + `FAQPage` + `BreadcrumbList`)를 가진다. 브레드크럼: 홈 › 계산기 › (면세 허브) › 도구명.

**수용 기준**
- 320px에서 도구 내비 3개가 **전부** 보이고 가로 스크롤 없음
- `/tools/duty-free/` 200, 3개 카드 정상, `#refund` 접근 시 택스프리 카드로 이동
- 5개 계산기 모두 자체 URL로 200, 내부 링크 404 0건
- 탭 전환용 JS가 남아 있지 않음(`duty-free.ts` 삭제 또는 대체)

---

### B-4. 한국어 단어 중간 줄바꿈 + Pretendard 실제 적용

**실측 문제**: `body`가 `word-break: normal`이라 한글 음절 단위로 끊긴다 — h1 "…면세 계산 / 기 허브", 320px "…택 / 스프리 계산기", 카드 "분할 결 / 제", 표 셀 "비자·마스 / 터". 가장 눈에 띄는 "덜 다듬어진" 인상.

**수정 사양** — `src/styles/global.css`

```css
@layer base {
  html {
    word-break: keep-all;        /* 한글: 어절 단위로 끊기 */
    overflow-wrap: anywhere;     /* 긴 영문·URL·숫자는 넘칠 때만 강제 */
    line-break: strict;          /* 금칙 처리(숫자·단위) */
  }
  /* 일본어·중국어는 keep-all이 오히려 넘침을 만든다 → 언어별 예외 */
  html:lang(ja), html:lang(zh) {
    word-break: normal;
    overflow-wrap: anywhere;
    line-break: strict;
  }
  h1, h2, h3 { text-wrap: balance; }
  p, li { text-wrap: pretty; }
  .tabular-nums, table, .price { font-variant-numeric: tabular-nums; }
}
```

- `overflow-wrap: anywhere`만 쓰면 한글도 아무 데서나 끊긴다. **`word-break: keep-all`이 먼저**다.
- 금액·퍼센트가 줄 끝에서 쪼개지지 않게 `.nowrap-num { white-space: nowrap; }` 유틸을 두고, 결과 숫자에 적용.
- `text-wrap: balance`는 제목 3~4줄에서만 효과가 있고 그 이상은 무시된다. h1·h2에만.

**Pretendard 실제 로드**

현재 `font-family`에 `'Pretendard Variable'`이 **1순위로 적혀 있지만 로드되지 않아** 실제로는 시스템 폰트로 렌더된다(그래서 대체 폰트 메트릭 차이로 줄바꿈이 더 어색하다).

- 권장: **자체 호스팅 + 서브셋**. `public/fonts/PretendardVariable.subset.woff2`(한글 2,350자 + 라틴) 1개, 약 300~500KB.
- 차선: CDN 1개(`cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/...dynamic-subset.min.css`) + `preconnect`.
- `@font-face`에 `font-display: swap`, `font-weight: 45 920`, `unicode-range` 지정.
- `<head>`에서 폰트 CSS만 `preload`(woff2 파일 preload는 과하다). Lighthouse LCP 악화 금지: 폰트 로드 실패 시 시스템 폰트로 자연 폴백.
- 로고·숫자에 별도 폰트 추가 금지(요청 3개 이내 유지).

**수용 기준**
- 320px에서 h1·카드 설명·표 셀에 **음절 단위 줄바꿈 0건**(스크린샷 육안 + `getClientRects` 확인)
- `document.fonts.check('16px Pretendard')` → `true` (빌드 프리뷰에서)
- CLS < 0.1

---

### B-5. 가이드 카드 CTA 중복 제거 + 터치 영역 + 브레드크럼 말줄임

**실측 문제**
- 카드마다 제목(2~3줄) 아래에 **같은 제목 + "읽기 →"**가 다시 2줄 → 목록 8장에서 소음·세로 길이 증가.
- 터치 타깃: 목차 링크 높이 **14px**, 푸터 링크 폭 26px, 카테고리 칩 24px.
- 브레드크럼 마지막 항목이 글 제목 전체라 두 줄이 되고 "›"만 앞에 남음.
- `<details>` 요약 "펼쳐보기"가 "펼쳐보/기"로 쪼개짐.

**수정 사양**

1. `src/components/GuideCard.astro`
   - CTA 문구를 **`자세히 보기 →`(EN: `Read more →`)**로 통일. 제목 반복 금지.
   - 카드 전체를 클릭 가능하게: `<article class="group relative ...">` + 제목 링크에 `after:absolute after:inset-0 after:content-['']`. CTA는 시각 요소로만(`aria-hidden="true"`) 두고 포커스는 제목 링크가 받는다.
   - 카드 최소 높이 통일(`min-h-[168px]`), 설명 `line-clamp-2` 유지.

2. `src/layouts/GuideLayout.astro` 목차
   - 각 항목 `min-h-[44px] flex items-center`, 좌우 패딩 8px, 활성 항목 `border-l-2 border-primary`.
   - 긴 제목은 `line-clamp-2`.

3. `src/components/SiteFooter.astro`
   - 링크 `min-h-[44px] inline-flex items-center`, `gap-x-5 → gap-x-4`, 모바일에서 2열 그리드 고려.

4. 카테고리 칩(`guide` 목록·상세): `min-h-[44px]` + `px-3` (시각적으로는 36px 높이처럼 보여도 터치 영역 44px 확보 — `py` 대신 `min-h` + `items-center`).

5. `src/components/Breadcrumbs.astro`
   - 마지막 항목: `max-w-[14rem] truncate` (모바일), `sm:max-w-none`.
   - 3단계 이상이면 중간 항목을 `hidden sm:inline-flex`로 접어 마지막 2단계만 노출.
   - `›` 구분자는 `shrink-0`.

6. `<details>` 요약 라벨: `shrink-0 whitespace-nowrap` + 텍스트 대신 셰브론 SVG(`aria-hidden`)로 교체. "펼쳐보기"는 `sr-only`로만 유지.

**수용 기준**
- 가이드 목록 카드에 제목이 **한 번만** 나온다
- 목차·푸터·칩의 클릭 영역 높이 ≥ 44px (실측)
- 390px에서 브레드크럼 1줄, "›"만 남는 줄 없음

### B-6. (선택) 같이 고치면 좋은 작은 것들

우선순위 낮음. A~C를 다 끝낸 뒤 시간이 남으면:
- 숫자 입력 blur 시 천 단위 콤마(`30,000`), `inputmode="numeric"` 유지.
- `input` 요소에 `aria-describedby`로 단위·도움말 연결.
- 결과 카드 2px primary 테두리 → 1px, 배너만 강조.
- 광고 자리: `PUBLIC_ADS_PREVIEW=true`일 때 250~280px 플레이스홀더 렌더(승인 후 레이아웃 점프 방지). **프로덕션 빌드에서는 기존처럼 `null`.**
- 입력 카드 3열 그리드의 빈 칸 정리(주요 3 + 보조 2 그룹).

---

## 5. C. 다국어(i18n) — 한국어 `/` + 영어 `/en/`

### C-1. Astro i18n 설정과 디렉터리

`astro.config.mjs`

```js
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { site } from './src/config/site';

export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    routing: { prefixDefaultLocale: false }, // ko: / , en: /en/
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith('/404/') && !page.endsWith('/404.html'),
      i18n: {
        defaultLocale: 'ko',
        locales: { ko: 'ko-KR', en: 'en' },
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
```

신규 디렉터리

```
src/i18n/
├─ config.ts        # LOCALES, DEFAULT_LOCALE, LOCALE_LABELS, isLocale()
├─ ui.ts            # 화면 문구 딕셔너리 (ko/en)
├─ routes.ts        # localizePath(), KO_ONLY_PATHS, alternateLinks()
└─ categories.ts    # 카테고리 키 → 로케일별 라벨·슬러그

src/pages/en/       # 영어 페이지 트리 (얇은 래퍼)
src/content/guides/en/  # 영어 가이드 마크다운
```

**딕셔너리 형태**(키는 `도메인.요소`, 값은 문장):

```ts
// src/i18n/ui.ts
export const ui = {
  ko: {
    'nav.guides': '가이드',
    'nav.tools': '계산기',
    'nav.about': '소개',
    'nav.lang.switch': 'English',
    'common.checkedAt': '기준일',
    'common.referenceOnly': '참고용',
    'common.updated': '최종 수정',
    'common.readMore': '자세히 보기',
    'common.scrollHint': '좌우로 넘겨 보세요',
    'tool.best': '최저',
    'tool.total': '총액',
    'tool.savings': '절감액',
    'tool.fee': '수수료',
    'tool.viewResult': '결과 보기',
    'tool.invalidInput': '입력을 확인해 주세요',
    'disclaimer.calc': '계산 결과는 참고용이며 실제 청구액과 다를 수 있습니다.',
    // ... 페이지별 키
  },
  en: {
    'nav.guides': 'Guides',
    'nav.tools': 'Calculators',
    'nav.about': 'About',
    'nav.lang.switch': '한국어',
    'common.checkedAt': 'Rates checked',
    'common.referenceOnly': 'Reference only',
    'common.updated': 'Updated',
    'common.readMore': 'Read more',
    'common.scrollHint': 'Scroll horizontally',
    'tool.best': 'Lowest',
    'tool.total': 'Total',
    'tool.savings': 'Saved',
    'tool.fee': 'Fees',
    'tool.viewResult': 'See result',
    'tool.invalidInput': 'Check your input',
    'disclaimer.calc': 'Estimates only; your actual charge may differ.',
  },
} as const;

export type UiKey = keyof typeof ui.ko;
```

- `t(locale, key)` + 페이지에서 `const t = useT(Astro.currentLocale)` 헬퍼.
- **문구는 코드에 인라인으로 남기지 않는다.** 새 문구를 넣을 때 ko/en 둘 다 추가하고, en이 비면 빌드 실패(타입이 잡아 준다: `Record<UiKey, string>`).

**라우팅 헬퍼**

```ts
// src/i18n/routes.ts
export const KO_ONLY_PATHS = ['/tools/duty-free-800/', '/tools/customs-150/'];

export function localizePath(path: string, locale: 'ko' | 'en'): string {
  if (locale === 'ko') return path;
  if (KO_ONLY_PATHS.includes(path)) return '/en/';   // 한국어 전용 → 영어 홈
  return path === '/' ? '/en/' : `/en${path}`;
}
```

### C-2. 콘텐츠 모델 — 컬렉션 2개 + `translationKey`

**현재 스키마의 문제**: `category`가 한국어 enum(`'결제' | '면세' | ...`), `relatedTools`가 2개 enum. i18n과 계산기 5종 분리를 못 받는다.

`src/content.config.ts`를 이렇게 바꾼다.

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const guideSchema = z.object({
  title: z.string().max(60),
  description: z.string().max(160),
  category: z.enum(['payment', 'duty-free', 'direct', 'tax-refund', 'prep']),
  locale: z.enum(['ko', 'en']),
  translationKey: z.string(),          // ko/en 짝을 잇는 키 (예: 'japan-tax-free')
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  keywords: z.array(z.string()).default([]),
  relatedTools: z.array(z.enum([
    'japan-tax-refund', 'china-payment-fee', 'fx-dcc-atm', 'duty-free-800', 'customs-150',
  ])).default([]),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  draft: z.boolean().default(false),
});

export const collections = {
  guides: defineCollection({
    loader: glob({ pattern: '*.{md,mdx}', base: './src/content/guides' }),
    schema: guideSchema,
  }),
  guidesEn: defineCollection({
    loader: glob({ pattern: 'en/*.{md,mdx}', base: './src/content/guides' }),
    schema: guideSchema,
  }),
};
```

- 기존 8편 프런트매터: `category`를 키로 바꾸고(`결제→payment`, `면세→duty-free`, `직구→direct`, `택스프리→tax-refund`, `여행준비→prep`), `locale: ko`, `translationKey`(파일명 기반) 추가.
- `description` 상한을 140→160자로 올린다(한국어 140자는 영어 160자보다 정보량이 적다). **기존 8편이 140자를 넘지 않으면 그대로 둬도 된다.**
- `src/lib/guides.ts`: `getPublishedGuides(locale)`로 분기. 정렬·draft 제외 로직은 공통.
- `src/data/categories.ts` + `src/i18n/categories.ts`: 키 → `{ ko: '결제', en: 'Payments', slug: 'payment' }`. **슬러그는 두 언어 공통**으로 두어 `/guides/category/payment/`와 `/en/guides/category/payment/`가 대응된다.

### C-3. 페이지 트리(얇은 래퍼 패턴)

계산기·가이드 본문을 **공용 컴포넌트**로 뽑고, 페이지 파일은 로케일만 넘기는 래퍼로 만든다. 이렇게 해야 `ja`/`zh` 추가가 파일 복사 없이 가능하다.

```
src/components/pages/
├─ JapanTaxRefundPage.astro     (props: { locale })
├─ ChinaPaymentFeePage.astro
├─ FxDccAtmPage.astro
├─ DutyFree800Page.astro
├─ Customs150Page.astro
├─ ToolsIndexPage.astro
└─ GuideIndexPage.astro …

src/pages/tools/japan-tax-refund.astro      → <JapanTaxRefundPage locale="ko" />
src/pages/en/tools/japan-tax-refund.astro   → <JapanTaxRefundPage locale="en" />
```

**최종 URL 목록**

| 한국어 | 영어 | 비고 |
| --- | --- | --- |
| `/` | `/en/` | 홈 |
| `/guides/` | `/en/guides/` | 가이드 목록 |
| `/guides/{slug}/` (9편) | `/en/guides/{slug}/` (3편) | 상세 |
| `/guides/category/{key}/` (5) | `/en/guides/category/{key}/` (3) | 카테고리 |
| `/tools/` | `/en/tools/` | 계산기 허브 |
| `/tools/japan-tax-refund/` | `/en/tools/japan-tax-refund/` | 글로벌 1 |
| `/tools/china-payment-fee/` | `/en/tools/china-payment-fee/` | 글로벌 2 |
| `/tools/fx-dcc-atm/` | `/en/tools/fx-dcc-atm/` | 글로벌 3 |
| `/tools/duty-free-800/` | — | 한국 입국 면세 |
| `/tools/customs-150/` | — | 한국 해외직구 |
| `/tools/duty-free/` | — | 구 3탭 → 허브(유지) |
| `/about/`, `/privacy/`, `/contact/` | `/en/about/`, `/en/privacy/`, `/en/contact/` | 법적·운영 |
| `/404` | 공용 | |

- 영어 `privacy`/`contact`는 **간단해도 실제 내용**을 쓴다(빈 페이지·"coming soon" 금지). AdSense 심사에도 필요하다.
- `robots.txt`, `sitemap-index.xml`은 공용. `robots.txt.ts`의 sitemap URL 유지.
- `/en/`에서 한국어 전용 계산기를 링크할 때는 "Korean-only tool" 배지 + `/tools/...`로 이동한다는 안내.

### C-4. SEO — hreflang · canonical · sitemap · JSON-LD

1. **canonical**: 각 페이지 자기 자신, 절대 URL, trailing slash 유지.
   `https://example.com/en/tools/fx-dcc-atm/` (도메인은 여전히 플레이스홀더 — **실제 도메인을 넣지 말 것**, 배포 단계에서 교체).
2. **hreflang**: 모든 공용 페이지에 3줄.
```html
<link rel="alternate" hreflang="ko" href="https://example.com/tools/japan-tax-refund/" />
<link rel="alternate" hreflang="en" href="https://example.com/en/tools/japan-tax-refund/" />
<link rel="alternate" hreflang="x-default" href="https://example.com/tools/japan-tax-refund/" />
```
   - 한국어 전용 페이지: `ko` + `x-default`만.
   - 가이드: `translationKey`로 짝을 찾아 alternates 생성. 영어판이 없으면 ko만.
3. `BaseLayout`에 `alternates?: Array<{ hreflang: string; href: string }>` prop 추가, 없으면 `localizePath`로 자동 계산. `og:locale`(ko_KR/en_US) + `og:locale:alternate`.
4. **sitemap**: 위 i18n 옵션으로 두 언어 모두 포함. `/en/` 페이지가 빠지면 실패.
5. **JSON-LD**: `inLanguage`를 로케일 값으로. `Organization`/`WebSite`는 한국어·영어 각각의 `name`/`description` 사용. `Article`의 `headline`·`description`은 해당 로케일 값.
6. `src/lib/seo.ts`의 `buildTitle()`이 "| 해외여행·직구·면세 계산기 허브"를 **모든 페이지에 한국어로** 붙인다 → `buildTitle(pageTitle, locale)`로 바꾸고 영어 접미사는 `| Travel Calc Hub`. 영어 title은 60자 이내 유지.
7. `src/lib/format.ts`: `Intl.NumberFormat('ko-KR')` 하드코딩 → 로케일 인자(`ko-KR`/`en-US`). 통화 표기: ko는 `원/엔/위안/달러`, en은 `KRW/JPY/CNY/USD` 또는 `₩/¥` 기호. **숫자 포맷과 통화 기호를 분리**한다.

### C-5. 언어 전환기

`src/components/LanguageSwitcher.astro` — 헤더 오른쪽, 로고·내비와 같은 줄(모바일은 내비 아래 오른쪽).

```html
<a href={otherHref} hreflang={otherLocale} lang={otherLocale}
   class="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-sub hover:bg-surface"
   aria-label="Switch to English">
  <svg .../> EN
</a>
```

- 현재 페이지 기준 `alternateLinks(path)`로 상대 로케일 URL을 계산. 영어판이 없으면 `/en/`으로.
- 한국어 전용 페이지에는 제목 아래 작은 안내: `이 페이지는 한국어로만 제공됩니다. · English version not available` (영어 페이지에는 반대 문구).
- **쿠키·localStorage로 언어를 강제 전환하지 않는다**(검색엔진·공유 링크에 불리). URL이 진실이다.

### C-6. 영어 콘텐츠 요건 (글로벌 킬러 3종)

영어 페이지는 **한국어 페이지의 번역이 아니라 영어권 독자를 위한 글**이다.

| 페이지 | 요건 |
| --- | --- |
| `/en/tools/japan-tax-refund/` | 입력: 세금 포함 구매액(JPY), 세율 10/8, 환급 수수료(상품가 %, 환급액 %, 고정 엔), 환율(JPY→USD/EUR/KRW 선택). 출력: 소비세 상당액, 수수료, **net refund(JPY)**, 실환급률, "what you actually get back". 본문: 5,000엔 최소, 90일, 키오스크/VJW, **bags-before-customs** 경고, fees & currency loss, receipt-unit rule |
| `/en/tools/china-payment-fee/` | **계산기보다 "비교표 + 등록·오류 해결" 중심으로 리프레임**. 표: Alipay/WeChat international card(200 CNY 초과 3%), UnionPay, split payment, cash. 섹션: ① add a foreign card ② verify identity(passport) ③ why a payment fails(한도·차단·이름 불일치·SMS) ④ fees & refunds. 계산기는 보조 |
| `/en/tools/fx-dcc-atm/` | DCC(choose local currency), foreign transaction fee, ATM withdrawal cost incl. **AEON 880 JPY from 2026-12-16**, per-withdrawal cap 50,000 JPY, Seven Bank/Japan Post alternatives, break-even math |

영어 가이드 3편(`en/japan-tax-refund.md`, `en/china-payment-fees.md`, `en/fx-dcc-atm-fees.md`)

- 각 **700단어 이상**, H2 4~6개, FAQ 3~5개, 출처 링크(영문 공식 페이지 우선: Japan Customs English, AEON Bank English, 관세청 영문이 없으면 한국어 페이지 + "(in Korean)" 표기).
- 영어 예시 금액은 USD/EUR/JPY 기준으로 다시 계산해 넣는다(한국 원화 예시 복붙 금지).
- "This is a general reference, not tax or legal advice." 문장 유지.
- 내부 링크는 `/en/...`으로만. 한국어 전용 도구로 바로 보내지 않는다.

**한국어 전용 유지(영어판 없음)**: `duty-free-800`, `customs-150`. 영어 사용자에게는 "Korea-specific rules for residents" 안내만.

### C-7. `zh`, `ja` 확장 레시피 (문서에 남길 것)

`README.md`에 6줄로 적는다.

1. `src/i18n/config.ts`의 `LOCALES`에 `'ja'` 추가
2. `src/i18n/ui.ts`에 `ja: { ... }` 추가(타입이 누락 키를 잡아 준다)
3. `src/pages/ja/**` 래퍼 추가(`locale="ja"`)
4. `src/content/guides/ja/*.md` + 컬렉션 1개 추가
5. `astro.config.mjs`의 `locales`/sitemap `locales`에 추가
6. hreflang은 자동(코드 수정 불필요)

---

## 6. 계산기 3종 기능 스펙

> 공통: 모든 입력은 `inputmode="decimal"`, 빈 값·문자 입력 시 **결과를 비우고** 안내. 계산은 순수 함수(`src/scripts/*.ts` 또는 `src/lib/calc/*.ts`)로 분리해 **단위 테스트 가능**하게 만든다. 입력값은 저장·전송하지 않는다(문구 유지).

### 6-1. 일본 택스프리 리펀드 계산기 — `/tools/japan-tax-refund/`

**목적**: "이 물건을 사면 실제로 얼마를 돌려받나"를 2026-11-01 신제도 기준으로 보여 준다.

**입력**

| 필드 | 기본값 | 비고 |
| --- | --- | --- |
| 구매 금액(세금 포함, JPY) | 30,000 | 5,000엔 미만이면 "면세 대상 아님" 상태 |
| 소비세율 | 10% | 8%(식료품 등 경감) 선택 |
| 수수료 — 상품가의 % | 0 | 프리셋: 매장 직접 0 / 백화점 카운터 1.55 |
| 수수료 — 환급액의 % | 0 | 프리셋 예시 4.25(특정 몰 공지, 일반화 금지) |
| 고정 수수료(JPY) | 0 | |
| 환율(원/100엔) | 950 | 원화 환산 표시용. ko만 기본 노출 |
| 통화 표시 | KRW | en: USD/EUR/JPY 선택, 환율 직접 입력 |

**수식**
```
세금상당액 = 금액 × 세율 / (1 + 세율)
수수료 = 금액 × (상품가%) + 세금상당액 × (환급액%) + 고정수수료
실환급액 = max(0, 세금상당액 − 수수료)
실환급률 = 실환급액 / 금액
```

**출력(위→아래)**
1. 결론 배너: `실환급 2,262엔 (7.5%)` + "결제액 30,000엔 기준"
2. 3줄 분해: 세금상당액 2,727엔 / 수수료 −465엔 / 실환급 2,262엔
3. 원화 환산(ko): `약 21,489원` (환율 950원/100엔) + "엔화 현금을 원화로 다시 바꾸면 스프레드가 한 번 더 붙습니다"
4. 경고 카드(조건부): 수수료율 합계 > 20% → "수수료가 환급액의 20%를 넘습니다"
5. 절차 체크리스트 4단계(정적)

**엣지 케이스**
- 5,000엔 미만 → 계산 대신 "같은 매장·같은 날 5,000엔 이상이어야 면세 대상입니다"
- 90일 초과 출국 → "환급 대상이 아닙니다"
- 수수료가 세금상당액보다 큼 → 실환급 0 + "환급보다 수수료가 큽니다"
- 8% 경감세율 + 일반물품 혼합 → 계산기는 한 세율만 받는다는 단서

**테스트 예시(수용 기준에 포함)**
- 30,000엔·10%·수수료 0 → 2,727엔 (9.09%)
- 30,000엔·10%·상품가 1.55% → 2,262엔 (7.54%)
- 30,000엔·10%·1.5% + 4.25% → 2,161엔 (7.20%)
- 4,000엔 → 면세 대상 아님
- 5,500엔·8% → 세금 407엔

### 6-2. 중국 결제 수수료 — `/tools/china-payment-fee/`

- **계산 로직은 현재 것을 유지**(200위안 초과 시 전체 3%, A~E 5수단, 분할 결제).
- UI: §4-B1 카드 스택, §4-B2 스티키 바 적용.
- 페이지 성격 전환(특히 en): "계산기 + **비교표** + **등록/오류 해결**". 상단에 3줄 요약 — ① 200위안 이하 무료 ② 초과 시 전체 3% ③ 한국 발행 유니온페이 프로모션(~2026-12-31 확인분).
- 데이터: `payment-fees.ts`의 프로모션 종료일 `2026-12-31`을 화면에 "확인된 안내 기준"으로 표기하고, **지나면 자동으로 '종료' 표시**되게 `until` 비교 로직 추가(빌드 시점 날짜 비교).
- 오류 해결 섹션은 **확인된 원인만** 쓴다: 여권 실명인증 미완료, 해외카드 미지원 가맹점, 카드사 해외결제 차단, 이름 불일치. 불확실한 한도 수치는 "앱 화면 기준 확인" 문구와 함께.

### 6-3. 해외결제·DCC·ATM 총비용 — `/tools/fx-dcc-atm/` (신규)

**목적**: "현지에서 카드로 긁는 것 vs DCC로 원화 결제 vs ATM 인출 vs 현금 환전, 총비용이 얼마인가"를 한 화면에서.

**입력**

| 필드 | 기본값 | 비고 |
| --- | --- | --- |
| 결제 금액(현지통화) | 10,000 JPY | 통화 선택: JPY/CNY/USD/EUR/THB |
| 기준 환율(원/100단위) | 950 (JPY) | 사용자가 카드사 고시 환율 입력 |
| DCC 제시 원화 금액 | 비움 | 가맹점이 원화로 결제하겠다고 제시한 금액 |
| 카드 해외이용 수수료(%) | 1.0 | 국제브랜드 포함 근사치, 사용자 수정 가능 |
| ATM 인출 금액(JPY) | 50,000 | 1회 한도 50,000엔 |
| ATM 인출 횟수 | 1 | 100,000엔이면 2회 |
| ATM 기기 수수료(JPY/회) | **880** | 2026-12-16 이후 이온은행 기준. 프리셋: 880 / 0 / 110 / 220 |
| 카드사 ATM 수수료(원/회) | 0 | 트래블카드 0, 일반카드 3,000원 등 |
| 현금 환전 스프레드(%) | 1.5 | 비교용 |

**수식**
```
기준 원화액 = 금액 × 환율 / 100
카드 결제 총액 = 기준 원화액 × (1 + 카드수수료%)
DCC 손실 = DCC 제시 원화 − 기준 원화액     (양수면 손실)
DCC 실효 마크업 = DCC 손실 / 기준 원화액
ATM 총비용 = 인출액×환율/100 + 인출횟수×(880 × 환율/100) + 인출횟수×카드사수수료
ATM 실효 수수료율 = ATM 총비용에서 차지하는 수수료 비중
현금 환전 비용 = 기준 원화액 × 스프레드%
```
- "1회 50,000엔 한도" 때문에 100,000엔은 **2회 = 1,760엔**임을 자동 계산해 보여 준다.
- 손익분기 문구: `880엔 ÷ 스프레드%` = "1회 58,000엔 이상 뽑아야 현금 환전보다 유리"(스프레드 1.5% 예시) — 계산값으로 출력.

**출력**
1. 4개 수단 카드 비교(카드 결제 / DCC 원화 결제 / ATM 인출 / 현금 환전) — 모바일 카드, 데스크톱 표
2. 최저 비용 배지 + 차액
3. 경고: `DCC를 선택하면 약 N원(＋M%) 더 냅니다. 결제 단말에서 **현지 통화**를 고르세요.`
4. 안내: 이온은행 880엔은 **2026-12-16부터**, JCB·Discover는 공지 미포함, 세븐은행·유초은행은 별도 확인

**테스트 예시**
- 10,000엔·환율 950·카드 1% → 95,950원
- DCC 제시 98,000원(실제 95,000원) → 손실 3,000원, 마크업 3.16%
- 50,000엔 1회 → ATM 수수료 880엔 = 8,360원, 인출 실효 수수료 1.76%
- 10,000엔 1회 → 880엔 = 8.8%

---

## 7. 파일 변경 맵

| 파일 | 작업 |
| --- | --- |
| `src/config/site.ts` | `dataCheckedAt` 정정, `tagline`/`description` 로케일 분리, `locales` 참조 |
| `src/data/sources.ts` | `checkedAt` 정정 + 일본·이온·간이세율 출처 추가 |
| `src/data/tax-refund.ts` | 일본 신제도 메타, 기본 수수료 분리 |
| `src/data/customs.ts` | `SIMPLIFIED_RATES`, 예상세액 조회 URL, 프리셋 라벨 |
| `src/data/payment-fees.ts` | 프로모션 종료 판정 로직 |
| `src/data/atm-fees.ts` **(신규)** | 이온은행 880엔, 한도, 대안 ATM |
| `src/data/tools.ts` | `ToolId` 5종, 메타·하이라이트·카테고리 키 |
| `src/content.config.ts` | 컬렉션 2개, 스키마(카테고리 키·locale·translationKey) |
| `src/content/guides/*.md` | 8편 프런트매터 + 날짜 + `japan-tax-free`·`tax-refund-basics` 재작성 |
| `src/content/guides/fx-dcc-atm-fees.md` **(신규)** | FX 가이드(한국어) |
| `src/content/guides/en/*.md` **(신규 3편)** | 일본·중국·FX 영어 가이드 |
| `src/pages/tools/duty-free.astro` | 3탭 제거 → **허브 페이지**로 축소 |
| `src/pages/tools/duty-free-800.astro` **(신규)** | 탭1 이동 |
| `src/pages/tools/customs-150.astro` **(신규)** | 탭2 이동 + 간이세율 보완 |
| `src/pages/tools/japan-tax-refund.astro` **(신규)** | 탭3 이동 + 신제도 계산기 |
| `src/pages/tools/fx-dcc-atm.astro` **(신규)** | 신규 계산기 |
| `src/pages/en/**` **(신규)** | 15페이지 래퍼 |
| `src/scripts/*` | 계산 로직 분리, 카드·스티키 바 렌더, `duty-free.ts` 제거 |
| `src/components/pages/*` **(신규)** | 페이지 본문 공용 컴포넌트 |
| `src/components/ToolTabs.astro` **(신규)** | 3개 도구 내비(`flex-1`) |
| `src/components/MobileResultBar.astro` **(신규)** | 하단 스티키 요약 |
| `src/components/LanguageSwitcher.astro` **(신규)** | KO/EN |
| `src/components/GuideCard.astro` | CTA·카드 전체 링크 |
| `src/components/Breadcrumbs.astro` | 말줄임·3단계 접기 |
| `src/components/SiteHeader.astro` | 언어 전환기, 내비 i18n |
| `src/components/SiteFooter.astro` | 터치 44px, 로케일 문구 |
| `src/layouts/BaseLayout.astro` | hreflang·canonical·og:locale·lang 속성 |
| `src/layouts/ToolLayout.astro` | 헤더 압축, 스티키 바 슬롯, 로케일 props |
| `src/layouts/GuideLayout.astro` | 목차 터치 영역 |
| `src/lib/seo.ts` | 로케일 title/JSON-LD, alternates 빌더 |
| `src/lib/format.ts` | 로케일·통화 포맷 |
| `src/lib/guides.ts` | 로케일별 조회, translationKey 페어 |
| `src/i18n/*` **(신규)** | config/ui/routes/categories |
| `src/styles/global.css` | 줄바꿈, 폰트, 표 스크롤 그림자, tabular-nums |
| `astro.config.mjs` | i18n, sitemap i18n |
| `scripts/check-guides.mjs` | `en/` 하위 재귀 탐색 |
| `scripts/check-links.mjs` **(신규)** | `dist/` 링크·canonical·hreflang 감사 |
| `README.md` | 언어·라우트·스크립트 갱신, zh/ja 확장 6단계 |
| `docs/ANTIGRAVITY_V2_PROMPT.md` | **수정 금지** |

---

## 8. 빌드·검증 (D)

### 8-1. 필수 명령

```bash
npm ci
npx astro check            # 타입 오류 0 (경고 0 목표)
npm run build              # 오류·경고 0
npm run check:guides
npm run check:links        # 신규
```

### 8-2. 게이트

| # | 게이트 | 판정 방법 |
| --- | --- | --- |
| 1 | 빌드 오류·경고 0 | `npm run build` exit 0, 출력에 `warn`·`error` 없음 |
| 2 | 내부 링크 404 0 | `check-links.mjs`: `dist/**/*.html`의 `href="/..."`를 파일 경로로 해석, 없으면 실패. `mailto:`/`tel:`/`#`/외부 http 제외 |
| 3 | canonical 1개·자기 참조 | 각 HTML에 `<link rel="canonical">` 정확히 1개, `site.url + path` |
| 4 | hreflang 정합 | 공용 페이지: ko/en/x-default 3개, 상호 참조. 한국어 전용: ko/x-default |
| 5 | sitemap 양언어 | `dist/sitemap-0.xml`에 `/en/` URL ≥ 15 |
| 6 | **개인정보·광고 ID** | `dist/`에서 `ca-pub-` 검색 결과 중 `0000000000000000` 플레이스홀더를 뺀 값 0건. `@`가 붙은 이메일이 `example.com` 외 0건. 전화번호 패턴 0건 |
| 7 | 날짜 | `grep -rn "2025-11-29" src/` → 0건(이력 문서 제외) |
| 8 | 가로 스크롤 | 320·390px에서 `documentElement.scrollWidth === viewport` |
| 9 | 결과 가시성 | 390px 첫 화면에서 하단 바에 최저 총액 표시 |
| 10 | 터치 타깃 | 목차/푸터/칩/탭 ≥ 44px (자동 측정 스크립트 권장) |
| 11 | 한글 줄바꿈 | 320px 스크린샷에서 "분할 결 / 제" 유형 0건 |
| 12 | 폰트 | `document.fonts.check('16px Pretendard') === true` |
| 13 | Lighthouse 모바일 | Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO = 100 |
| 14 | 영문 품질 | `/en/` 3개 계산기·3개 가이드에 한국어 문장 0건(`[가-힣]` grep) |

### 8-3. 검사 스크립트 요건 (`scripts/check-links.mjs`)

- 입력: `dist/` 디렉터리.
- `href`/`src` 수집 → 사이트 내부 경로만 검사(`/`로 시작, `//` 제외).
- `trailingSlash: 'always'` 전제: `/a/b/` → `dist/a/b/index.html`, `/a/b` → `dist/a/b/index.html` 또는 `dist/a/b.html`. **둘 다 허용하되 결과에 경고**.
- `id` 앵커 검증: 같은 페이지 내 `href="#x"`는 대상 `id` 존재 확인. 다른 페이지 `/a/#x`는 대상 파일에서 `id="x"` 확인.
- 실패 시 **파일·링크·사유**를 출력하고 exit 1. 성공 시 `[OK] N pages, M links`.
- `package.json`에 `"check:links": "node scripts/check-links.mjs"` 추가. `"check:i18n"`(canonical/hreflang)도 별도로 두면 좋다.

### 8-4. 스크린샷(보고에 첨부)

390×844, 320×700 두 폭에서:
1. `/tools/china-payment-fee/` — 카드 스택 + 스티키 바 + 첫 화면
2. `/tools/japan-tax-refund/` — 결과 배너 + 원화 환산
3. `/tools/fx-dcc-atm/` — 4수단 비교 카드
4. `/tools/duty-free/` — 허브 + `flex-1` 내비(다른 두 페이지에서)
5. `/guides/` — 카드 CTA
6. `/guides/japan-tax-free/` — 브레드크럼 + 표
7. `/en/` — 홈, `/en/tools/fx-dcc-atm/` — 영어 계산기

파일명: `v2-{page}-{width}.png`. 저장소에는 커밋하지 않고(공개 저장소) 작업 결과 보고에 경로만 적는다.

---

## 9. 커밋·푸시·보고

1. `main`에서 작업. force push 금지.
2. 커밋은 §2 순서대로. 각 커밋 본문에 **무엇을 왜** 한 줄.
3. 마지막에:
```bash
git status                     # 클린
git push origin main
git log --oneline -12          # 커밋 목록 확인
```
4. 푸시 후 원격 반영 확인: `git ls-remote origin main` 값이 로컬 `HEAD`와 같은지.

**보고에 포함할 것**

- 커밋 해시 목록(§2 표 기준)과 푸시 결과
- `npm run build` 출력 요약: 페이지 수(한/영 각각), 오류·경고 0
- `check-links` 결과: 페이지 수, 링크 수, 404 0
- §8-2 게이트 14개 표: 통과/미통과 + 근거(수치·스크린샷 경로)
- 계산기 검증 예시(§6 테스트 케이스) 실제 출력값
- **남은 리스크**: 확인하지 못한 수치, 공식 출처가 없는 항목(예: 특정 몰 수수료율), 배포 전 교체해야 할 값(`site.url`, `contactEmail`, AdSense ID)
- 건드리지 않은 것: `docs/ANTIGRAVITY_PROMPT.md`, `public/ads.txt` 플레이스홀더

---

## 부록 A. 출처 (2026-11-29 확인)

**공식 우선. 보도는 예시·맥락으로만 쓰고, 수수료율을 일반화하지 않는다.**

| # | 자료 | URL | 용도 |
| --- | --- | --- | --- |
| 1 | 관광청 소비세면세점 사이트 — 여행자 특설(리펀드 방식) | https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00021.html | 제도·절차·90일·5,000엔·수하물 순서 |
| 2 | 일본 세관 — 외국인 여행자 면세 제도 | https://www.customs.go.jp/kaigairyoko/taxrefund/jpn.htm | 리펀드 전환, 키오스크·VJW |
| 3 | 관광청 FAQ — 반환 | https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00051.html | 환급 시점·방법은 매장별 |
| 4 | 간사이국제공항 면세 수속 안내(PDF, 한국어) | https://www.customs.go.jp/osaka/images/kix_tax%20refund_kr.pdf | 키오스크/VJW, 위탁 전 수속 |
| 5 | 중부국제공항 센트레아 — 세금 환급 절차 | https://www.centrair.jp/ko/taxrefund/index.html | 절차 순서, 현금 환급 엔화만 |
| 6 | JNTO 한국어 안내 | https://www.japan.travel/ko/kr/topic/2026nyeon-11weol-1ilbuteo-sobise-myeonse-jedoga-byeongyeongdoebnida/ | 개요 |
| 7 | AEON Bank — 해외 발급 카드 ATM | https://www.aeonbank.co.jp/atm/en/page02/ | 2026-12-16, 880엔, 50,000엔 |
| 8 | AEON Bank — 이용 시간·수수료 | https://www.aeonbank.co.jp/atm/card/securities-credit/oversea/fee/ | 880엔 세금 포함, 카드사 수수료 별도 |
| 9 | 관세청 — 해외직구물품 예상세액 조회 | https://www.customs.go.kr/kcs/ad/tax/BuyTaxCalculation.do | 계산기 안내 링크 |
| 10 | 인천공항본부세관 — 간이세율표 | https://www2.customs.go.kr/incheon_airport/cm/cntnts/cntntsView.do?cntntsId=6920 | 간이세율 표 |
| 11 | 관세법 시행령 [별표 2] 간이세율 | https://www.law.go.kr/ (법령정보센터 검색: 관세법 시행령 별표 2) | 법적 근거 |
| 12 | 매일신문 2026-10-12 | https://www.imaeil.com/page/view/2026101215575618170 | 50만 엔·밀봉 폐지, 순서, 벌칙(보도) |
| 13 | 파이낸셜뉴스 2026-11-11 | https://www.fnnews.com/news/202611110610255303 | 현장 주의(영수증 단위·VJW 반영 지연) |
| 14 | kpinews 2026-11-11 | https://www.kpinews.kr/newsView/1065591830269070 | 880엔 영향·대안 ATM(보도) |

> 보도(12~14)의 수치·사례는 **"보도 기준"**으로만 표기하고, 공식 페이지에서 확인되지 않은 수수료율(예: 1.5%+4.25%)은 **"특정 매장 공지 사례"**로 쓴다.

## 부록 B. 용어집 (KO ↔ EN)

| 한국어 | English | 주의 |
| --- | --- | --- |
| 면세점(관세 면제) | duty-free shop | 입국 면세·면세점 |
| 택스프리(부가세 환급) | tax-free / tax refund | 둘을 섞지 않는다 |
| 소비세 | consumption tax | 일본 10%/8% |
| 택스프리 환급 | tax refund | "환급" |
| 리펀드 방식 | refund-on-departure scheme | 일본 신제도 |
| 세관 확인 | customs confirmation | "세관 도장" 아님 |
| 면세수속 단말 | customs kiosk | |
| 방문일본웹 | Visit Japan Web | 고유명사 유지 |
| 여행자 휴대품 | traveler's accompanied baggage / personal effects | |
| 간이세율 | simplified tariff rate | 기본관세율과 구분 |
| 기본관세율 | base tariff rate | |
| 과세가격 | dutiable value | |
| 부가가치세 | VAT | |
| 개별소비세 | individual consumption tax | |
| 목록통관 | list clearance (de minimis) | |
| 합산과세 | aggregated assessment | |
| 자진신고 | voluntary declaration | |
| 해외이용 수수료 | foreign transaction fee | |
| DCC(원화 결제) | dynamic currency conversion (DCC) | |
| 트래블카드 | multi-currency travel card | |
| ATM 인출 | ATM withdrawal | |
| 실환급률 | effective refund rate | |

## 부록 C. 하지 말 것 (Do-not)

1. **"매장에서 바로 10% 빼준다"**고 쓰지 않는다. 일본은 2026-11-01부터 세금 포함 결제 → 출국 후 환급이다.
2. **"소모품은 밀봉 봉투라 뜯으면 안 된다"**고 쓰지 않는다. 밀봉 의무는 폐지됐다. 대신 **"현지에서 먹거나 쓰면 환급 불가"**.
3. **"소모품 50만 엔 상한"**을 현재 제도로 쓰지 않는다. 폐지.
4. **환급 수수료를 하나의 대표값으로 단정하지 않는다.** 매장·대행사별로 다르고, 공식 페이지는 "매장에 문의"라고만 안내한다.
5. **"공항 어디서나 현금으로 원화 환급"**이라고 쓰지 않는다. 엔화만 되는 곳이 있고, 카드·QR은 사후 입금이다.
6. **"이온 ATM은 무료"**라고 쓰지 않는다. 2026-12-16부터 880엔. 날짜 조건 없이 쓰지 않는다.
7. **간이세율과 기본관세율을 섞지 않는다.** 의류 13%는 기본관세율, 간이세율은 18%.
8. **`relatedTools`/`category`에 한국어 문자열을 다시 넣지 않는다.** 키를 쓴다.
9. **번역기를 돌린 영어 문장을 붙여넣지 않는다.** 영어 페이지에 한국어가 남으면 게이트 14에서 실패한다.
10. **실제 도메인·이메일·`ca-pub`·`ads.txt` 내용을 넣지 않는다.** 배포 단계에서 사용자가 교체한다.
11. **`docs/ANTIGRAVITY_PROMPT.md`를 수정하지 않는다.**
12. **기존 URL을 404로 만들지 않는다.** `/tools/duty-free/`는 허브로 유지.

---

## 부록 D. 작업 완료 체크리스트 (복사해서 PR 본문에 붙여라)

```
[ ] A-1 날짜: src/ 내 2025-11-29 0건, 빌드 산출물 "2025년 11월" 0건
[ ] A-2 일본: japan-tax-free.md 재작성(신제도·순서·페인포인트 4), tax-refund-basics.md 국가별 분리,
    tax-refund.ts JP 메타, #refund 링크 교체
[ ] A-3 이온: atm-fees.ts 상수, FX 계산기 기본 880엔(2026-12-16 조건 표기), FX 가이드
[ ] A-4 간이세율: SIMPLIFIED_RATES, "기본관세" 라벨, details 비교, 예상세액 조회 링크, 1만원 미만 안내
[ ] B-1 모바일 카드 스택: 320/390 총액·절감액 보임, 가로 스크롤 0
[ ] B-2 헤더 압축 + 스티키 바: 첫 입력창 ≤450px, 바가 푸터 안 가림, 무효 입력 시 숫자 제거
[ ] B-3 URL 분리: 5개 계산기 200, /tools/duty-free/ 허브 200, 내비 3개 전부 보임, 404 0
[ ] B-4 keep-all + Pretendard: 음절 줄바꿈 0, document.fonts.check true
[ ] B-5 카드 CTA "자세히 보기 →", 터치 ≥44px, 브레드크럼 1줄
[ ] C-1 i18n config + src/i18n 4파일
[ ] C-2 스키마: category 키, locale, translationKey, 컬렉션 2개
[ ] C-3 /en/ 14페이지, 얇은 래퍼 구조
[ ] C-4 hreflang/canonical/og:locale/sitemap/JSON-LD inLanguage
[ ] C-5 언어 전환기 + 한국어 전용 안내
[ ] C-6 영어 가이드 3편 + 계산기 3종 영문 카피(한국어 0건)
[ ] D build 0/0, check:links 0 404, 게이트 14개, 스크린샷 13장, push 완료
```
