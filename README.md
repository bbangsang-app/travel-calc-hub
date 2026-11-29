# Travel Calc Hub

해외여행 · 해외직구 · 면세/택스프리를 다루는 **가이드 + 웹 계산기 허브**입니다.
글을 읽다가 바로 계산기로 넘어가 숫자를 확인하고, 다시 관련 가이드로 이어지는 구조를 목표로 합니다.

- 언어: 한국어 단일
- 대상: 해외여행을 준비하는 개인, 해외직구 이용자, 면세·택스프리 환급을 계산하려는 사람
- 수익 모델: Google AdSense (본문형 광고)

## 무엇을 만드나

| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 가이드 | `/guides/...` | 마크다운 파일 추가만으로 늘어나는 콘텐츠. 여행 준비, 결제 수수료, 면세한도, 직구 통관, 택스프리 절차 |
| 계산기 | `/tools/...` | ① 중국 결제 수수료 비교 ② 면세한도 · 해외직구 · 택스프리 계산기 (초기 2종) |
| 허브 | `/` | 대표 계산기 카드 + 최신 가이드 + 카테고리 |
| 운영 | `/about`, `/privacy`, `/contact` | AdSense 심사에 필요한 기본 페이지 |

가이드와 계산기는 서로 문맥 링크로 연결합니다. 계산기 단독 페이지가 얇은 콘텐츠가 되지 않도록, 계산기마다 해설과 FAQ를 함께 둡니다.

## 기술 스택

- **Astro 5** (정적 빌드) — 대안: Next.js 정적 내보내기(`output: 'export'` → `out/`)
- **Tailwind CSS 4** — 모바일 가독성 최우선, 라이트 톤
- **TypeScript** strict, 계산 로직은 프레임워크 없는 바닐라 TS 모듈
- 콘텐츠: `src/content/guides/` 아래 `.md` / `.mdx` 컬렉션
- SEO: 페이지별 meta · OpenGraph · JSON-LD, 자동 `sitemap.xml`, `robots.txt`, `public/ads.txt` 자리
- 배포: **Cloudflare Pages** (빌드 `npm run build`, 출력 `dist`) + **가비아 서브도메인 CNAME** 연결
- 서버 런타임 · DB · 로그인 없음. 모든 계산은 브라우저에서 수행하고 입력값을 전송·저장하지 않습니다.

## 시작하기

이 저장소에는 아직 코드가 없습니다. 아래 지시서를 **Antigravity에 그대로 전달**하면 프로젝트 스캐폴딩부터 배포 준비까지 진행할 수 있게 작성되어 있습니다.

```
docs/ANTIGRAVITY_PROMPT.md
```

안티그래비티에서 이 저장소를 clone 한 뒤, 위 파일을 열어 읽게 하거나 내용을 복사해 붙여넣으세요.
지시서에는 스택, 폴더·라우트 구조, 콘텐츠 컬렉션 스키마, 두 계산기의 입력·공식·출력, SEO/애드센스 요구사항, Cloudflare Pages·가비아 연결 절차, 완료 기준(Definition of Done)이 들어 있습니다.

### 로컬 실행 (구축 후)

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 정적 산출물 → dist/
npm run preview  # 빌드 결과 확인
```

## 목표 구조 (구축 후)

```
/
├─ README.md
├─ docs/
│  └─ ANTIGRAVITY_PROMPT.md      # 구축 지시서
├─ public/
│  ├─ ads.txt                    # 애드센스 승인 후 채움 (현재 주석 자리)
│  ├─ robots.txt
│  └─ og/                        # OG 이미지
├─ src/
│  ├─ config/site.ts             # 사이트 이름·도메인·애드센스 ID 단일 소스
│  ├─ data/                      # 수수료율·면세한도 등 수치 + 출처·확인일
│  ├─ content/guides/            # 마크다운만 추가하면 자동 빌드
│  ├─ components/                # AdSlot, CalculatorCard, GuideCard, ...
│  ├─ layouts/                   # BaseLayout, GuideLayout, ToolLayout
│  ├─ pages/
│  │  ├─ index.astro
│  │  ├─ guides/[...]
│  │  ├─ tools/[...]
│  │  └─ about · privacy · contact
│  └─ styles/
└─ astro.config.mjs
```

## 배포 요약

1. Cloudflare Pages 프로젝트 생성 → 저장소 연결, 빌드 명령 `npm run build`, 출력 디렉터리 `dist`
2. 배포 후 `https://<프로젝트>.pages.dev` 확인
3. Cloudflare Pages > Custom domains 에 서브도메인 추가
4. 가비아 DNS 관리에서 `CNAME` 레코드 추가 (호스트 = 서브도메인, 값 = `<프로젝트>.pages.dev`)
5. HTTPS 인증서 발급·도메인 활성화 확인

자세한 절차와 주의사항은 `docs/ANTIGRAVITY_PROMPT.md` 15장을 참고하세요.

## 공개 저장소 주의

이 저장소는 **공개**입니다. 전화번호, 이메일 주소, 계정 비밀번호, API 키, 실제 AdSense 게시자 ID 등 개인정보·비밀값을 커밋하지 마세요. 설정값은 `src/config/site.ts`의 플레이스홀더로만 두고, 실제 값은 배포 환경에서 채웁니다.
