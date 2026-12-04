# HANDOFF — d612.space "Projection Room" (인수인계 문서)

> 어느 Claude 세션이든 이 문서 하나로 프로젝트를 이어받을 수 있게 쓴 문서입니다.
> 작성: 2026-12-04, 직전 작업 세션 기준. 이후 바뀐 것은 `git log`로 확인하세요 (이 문서는 마지막 커밋 `5a33fda` 시점의 상태).
> 사용자 운영 가이드(사진 올리는 법 등)는 `README.md` (한국어). 이 문서는 **개발자/세션용**입니다.

---

## 0. 한눈에 보기

| 항목 | 내용 |
|---|---|
| 무엇 | Doohee Lee(조지아 거주 사진가)의 포트폴리오 **d612.space** |
| 현재 상태 | **새 디자인 "Projection Room"이 라이브** (2026-12-04 병합·배포 완료). 어두운 영사실 컨셉의 시네마틱 사이트 |
| 스택 | **Vite 8 + vanilla TypeScript** (프레임워크 없음), 정적 빌드 → GitHub → Vercel 자동 배포 |
| 이전 사이트 | Astro 5 밝은 회색 디자인. 코드 전체가 git 태그 **`legacy-v1`** (GitHub에도 있음) |
| 콘텐츠 | `src/content/**` (md + 가공된 JPEG). **관리자 GUI(`scripts/admin.mjs`)가 편집** — 이 흐름은 병합 전과 동일 |
| 호스팅 | Vercel 프로젝트 `d612`, Framework Preset = **Other**, Node 24.x, production = `main`, 다른 브랜치 push는 Preview 자동 생성 (Deployment Protection 로그인 보호 켜짐) |
| 레포 | https://github.com/RangeAreaScent/photography-website (public) |
| 로컬 경로 | `/Users/ryan/Projects/Photography website` ← **폴더 이름에 공백이 있음** (버그의 원인이었음, §10) |
| 사용자 최우선 가치 | **안정성**, 그리고 **언제든 레거시로 돌아올 수 있을 것** |

**아직 미검증(중요):** ① 실제 Safari 데스크톱/iOS에서의 Drift 음악·전체화면 ② 실기기 휴대폰 ③ 병합 후 **관리자 Publish를 실제 `main`에서 처음 돌려보기** (일회용 복제본에서는 통과). §12 참고.

---

## 1. 지금 바로 하는 법

```bash
cd "/Users/ryan/Projects/Photography website"
npm install                 # 처음/의존성 변경 후 (Node >= 20.19)
npm run dev                 # http://localhost:4321  (strictPort: 포트가 차 있으면 실패하도록 의도)
npm run build               # prebuild(prepare-photos → prepare-site) → vite build → postbuild
npm run preview             # 빌드 결과 미리보기 (4321)
npm run admin               # 관리자 GUI http://localhost:4322 (스크립트 무변경)
```
- 사용자는 Finder에서 `start.command`(dev, 4321 열기) / `admin.command`(admin, 4322)를 더블클릭해 씁니다. 둘 다 **수정하지 않았고 그대로 동작**합니다.
- `npm run dev` 중에 `src/content`가 바뀌면(관리자/Finder) 자동으로 `prepare-site`를 다시 돌리고 페이지를 새로고침합니다 (`vite.config.ts`의 `watch-content` 플러그인).

### 절대 규칙 (사고 방지)
1. **포트 4321/4322를 비우려고 프로세스를 죽이지 말 것** (`pkill`, `kill $(lsof ...)` 금지). 그건 사용자의 실제 개발/관리자 서버입니다. 테스트는 다른 포트(4400대)에서, 내가 띄운 PID만 종료.
2. **`git push`는 사용자의 명시적 승인 후에만.** push to `main` = **라이브 배포**입니다. 지금까지 모든 push는 승인을 받고 했습니다 (미리보기 브랜치 push → 태그 push → main 병합 → 버그 수정 push 각각).
3. 관리자 **Publish는 현재 체크아웃된 브랜치를 `git add -A → commit → git push`** 합니다. 항상 `main`에서 쓰세요. 다른 브랜치를 체크아웃한 채 Publish하면 사진이 그 브랜치로만 올라가 라이브에 반영되지 않습니다.
4. `Temp/` (untracked, 사용자의 임시 폴더)는 건드리지 말 것. `git add -A`를 자기 손으로 치지 말고 파일을 지정해서 add 하세요.
5. 관리자 흐름을 테스트할 때는 **원격을 제거한 일회용 `git clone`에서, 다른 포트로** (§9.4).
6. 커밋 메시지 끝에 `Co-Authored-By: Claude …` 줄. 사용자 이메일을 `-c user.email=…`로 넘기지 말 것 (프라이버시 훅이 막음).

---

## 2. 프로젝트 역사 (타임라인)

1. **발단**: 스케줄 작업(`~/.claude/scheduled-tasks/dual-site-prototype/SKILL.md`)이 "기존 사이트와 완전히 다른 감성의 **dual 프로토타입**을 새 폴더에 만들어 사용자가 localhost에서 느껴보게 하라"는 지시로 시작. 기존 레포는 **읽기 전용**, 새 폴더 `/Users/ryan/Projects/photography-dual`(별도 git repo, 원격 없음)에서 제작.
2. **컨셉 결정**: "The Projection Room" — 사진을 광원으로 다루는 어두운 영사실. 상세는 §5. (기존: 밝은 `#EAEEEE`, 좌측 사이드바, 작은 Instrument Sans + EB Garamond → 전부 폐기.)
3. 프로토타입 완성 후 사용자 반응: "너무 마음에 든다" → **다듬기/기능 추가 후 병합**, 단 항상 레거시 복귀 가능해야 함.
4. 반복 개선 (사용자 피드백 순서대로):
   - **Works 목차** (`/works`): 처음엔 무조건 첫 시리즈부터 시작 → 시리즈를 고르는 타이포 목차 추가 (미려하게). 처음엔 호버 시 사진 미리보기를 넣었으나 "사진은 안 보여줘도 됨" → 글자 목차만.
   - **확대 화면(lightbox)**: "Close가 너무 강조됨, 테두리도 → 미니멀하게"; "다음 장으로 넘길 때 진입 전환이 다시 보임" → 넘길 때는 전체 페이지 전환을 쓰지 않고 현재 사진 위에 다음 사진을 크로스페이드 (§6.4). 이어서 "넘길 때 사진이 위아래로 꿈틀" → 원인 찾아 해결 (§6.4, §11).
   - **Drift 전환**: WebGL로 "빛으로 녹는" 효과를 만들었으나 "사진이 타는 느낌" → 은은한 대안들을 여러 개 만들어 비교 (mist, lids, lids-down, ripple, pan, dissolve, burn) → 사용자가 **`dissolve`(클래식 크로스 디졸브)를 기본, `mist`는 보조**로 결정, 나머지 **전부 삭제**.
   - Drift 줌 끊김: "첫 사진은 줌인, 다음 사진은 갑자기 원래 크기에서 시작" → **핑퐁 줌(이전 크기에서 이어서 반대 방향)** (§6.6).
   - Drift 컨트롤: 자동재생 간격 설정(8/12/20초) + 재생/일시정지 · `8s` · `Esc` 원형 버튼, **세로로, 사진을 가리지 않게** 우측 하단 여백.
   - Drift 음악 규칙, Drift 진입 시 전체화면 (§6.6, §7).
5. **병합 준비** (사용자 승인): 기존 레포에 `legacy-v1` 태그 → `projection-room` 브랜치(별도 git worktree) → 실제 콘텐츠 파이프라인에 포팅 → 관리자 호환 확인(일회용 복제본 드라이런) → 본 세션(📷 Photography site)에 Vercel 설정 문의 → push → Vercel Preview 확인 → 태그 push → **main 병합·push**.
6. 병합 직전/직후 발견·수정한 버그 2건 (§11): 폴더명 공백 버그(`62adc4d`), Safari에서 Drift 음악이 안 켜지는 버그(`5a33fda`).

---

## 3. 사용자 선호 / 작업 방식 (이어받는 세션이 꼭 지킬 것)

- **언어**: 사용자는 한국어 화자. 대화·보고는 **한국어**, 사이트 카피(UI 텍스트)는 영어. (전역 CLAUDE.md: 용어 정의는 영어 등 — 이 프로젝트 작업엔 해당 없음.)
- **안정성 > 새 기능.** "복잡성을 늘리고 안정성을 늘리는 일만 되면 하지 말고 안정성 위주 아이디어를 달라"고 한 적이 있음. 새로운 것을 넣을 때 위험/난이도를 솔직히 먼저 말하기.
- **미니멀, 절제**: 눈에 띄는 UI는 싫어함 (Close 버튼, 테두리). 사진이 항상 주인공, **절대 사진을 가리지 말 것**.
- **클래식 취향**: 전환 효과는 화려한 것보다 **고전적 디졸브**를 택함.
- **검증 안 한 것을 했다고 말하지 말 것.** 모션은 정지 스크린샷으로만 확인 가능한 경우가 많음 → "움직임은 직접 보셔야 한다"고 명시. 미검증 항목은 반드시 보고에 적기.
- **큰 일은 계획·승인**: push, 병합, 삭제는 매번 물어보고 진행. 사용자가 "해"라고 하면 그때 실행.
- 코딩 지침(프로젝트 상위 `CLAUDE.md`): 가정을 명시, 단순하게, 변경은 외과적으로, 검증 가능한 목표.

---

## 4. 아키텍처

### 4.1 파일 지도
```
index.html                 HTML 셸: skip link, 앰비언트(#ambient), grain, 헤더(.chrome.top), <main id="view">,
                           푸터(.chrome.bottom: 카운터 + 사운드 버튼), <audio id="bgm">, 커서(#cursor).
                           <!--meta--> 자리에 vite 플러그인이 title/OG를 주입.
vite.config.ts             dev 서버 4321 strictPort, preview 4321, 두 플러그인:
                             site-html     : index.html에 홈 메타 + 히어로 이미지 preload(data-hero) 주입
                             watch-content : dev 중 src/content 변경 → prepare-site 재실행 → full-reload
src/main.ts                라우터 + 진입점 (History API, View Transitions, 링크 가로채기)
src/style.css              디자인 토큰 + 모든 화면 스타일 (347줄)
src/util.ts                data.json import, picture() 헬퍼(AVIF/WebP srcset), MONTHS, shuffle, all()
src/chrome.ts              앰비언트 빛(setAmbient), 큰 카운터(setCounter), 스크린리더 상태(say)
src/audio.ts               <audio> 하나 + Web Audio 분석기, 페이드/덕킹, play/pause, startForDrift
src/cursor.ts              커스텀 커서 (fine pointer 전용)
src/gl.ts                  Drift의 WebGL 전환 (dissolve 기본 / mist), 핑퐁 줌
src/views/home.ts          /
src/views/contents.ts      /works (시리즈 목차)
src/views/works.ts         /works/<slug> (가로 릴 + lightbox)
src/views/monthly.ts       /monthly, /monthly/<id>
src/views/drift.ts         /drift
src/views/about.ts         /about
src/views/notfound.ts      404
scripts/prepare-photos.mjs   originals/ → src/content/ (긴 쪽 3000px JPEG q90, EXIF/GPS 제거)  ← 기존, 무변경
scripts/prepare-site.mjs     src/content → public/img, public/og, src/data.json  ← 신규 (§4.3)
scripts/site-meta.mjs        경로별 title/description/OG. Node 스크립트와 앱이 같이 import (불일치 방지)
scripts/postbuild.mjs        경로별 HTML, sitemap, 404.html
scripts/admin.mjs, admin-ui/ 관리자 GUI  ← 기존, 무변경
scripts/write-monthly-redirect.mjs  관리자 Publish가 호출하는 호환용 shim (§9.2)
public/                     robots, manifest, 아이콘, audio/sakartvelo.mp3  (+ 자동 생성 img/, og/ — gitignore)
vercel.json                 { buildCommand: "npm run build", outputDirectory: "dist" }
```

### 4.2 라우터 (`src/main.ts`)
- 단일 페이지 셸 + History API. 헤더/푸터/`<audio>`/앰비언트는 뷰 밖에 있어 **페이지를 옮겨도 음악이 끊기지 않음**.
- 경로: `/`, `/works`(목차), `/works/<md파일명 slug>`, `/monthly`, `/monthly/<md파일명>`(해당 달로 스크롤), `/drift`, `/about`, 그 외는 `NOT_FOUND='/__404__'` 뷰.
- 각 뷰는 `(el) => cleanup | void` 형태. `render()`가 이전 뷰 cleanup → 비우기 → `setCounter(null)/setAmbient(null)` → `body[data-route]` 설정(`home|contents|works|monthly|drift|about|notfound`) → mount.
- 이동은 `document.startViewTransition`(reduced-motion이면 생략). 링크는 `a[data-link]`로 가로챔. `data-enter` 링크(홈의 "Enter the room")는 클릭 시 음악 시작.
- **Drift로 가는 링크 클릭 시** 클릭 핸들러 안에서 즉시 `startForDrift()`(음악)와 `enterDriftFullscreen()`을 호출 (Safari는 클릭 호출 스택 안에서만 허용 — §11).
- 정적 호스팅이므로 `postbuild`가 경로마다 실제 `index.html`을 만들어 둠 (직접 접속/공유/크롤러용). 앱이 로드되면 라우터가 이어받음.

### 4.3 콘텐츠 → 사이트 데이터 흐름
```
originals/ ──prepare-photos──▶ src/content/ ──prepare-site──▶ public/img/*.avif|webp, public/og/*.jpg, src/data.json ──vite build──▶ dist/
(로컬, git 제외)                (git 포함)                      (전부 자동 생성, git 제외)
```
- `prepare-site.mjs`:
  - works: md 파일명이 slug (옛 URL·관리자와 동일). `photos[].src`는 md 기준 상대경로. 사진마다 **파일 내용 sha1 앞 8자리**를 id에 넣음 → 사진이 바뀌면 새 파일, 안 쓰는 생성 파일은 마지막에 자동 prune (오래된 캐시 서빙 방지).
  - 사진마다 AVIF+WebP **3단계 크기**(긴 변 900/1800/2800), 24px 흐림 WebP를 data URI(`glow`)로 인라인 (앰비언트 광원용), 1200×630 `cover` 크롭 OG 이미지.
  - 깨진/없는 사진·잘못된 md는 **경고(`[site]`)만 내고 건너뜀** (빌드를 멈추지 않음).
  - monthly: md 파일명이 id. 본문은 빈 줄 기준 문단 배열(`note`). `caption` → `title`.
  - `src/assets/doohee.webp` → About 이미지(`about-<hash>-640|1100.webp`)와 OG.
  - 사진의 `title`/`caption`(관리자에서 입력)은 alt와 lightbox 하단 문구로 사용.
- `data.json` 형태(요약):
  ```jsonc
  { "works":  [{ "slug","title","year","order","intro?", "photos":[{ "id","w","h","ratio","sizes":[{"w"}],"glow","og","title?","caption?","series","year" }] }],
    "monthly":[{ "id","date","month","year","title","note":["문단",...], "photo":{...같은 형태} }],   // 최신순
    "about": { "id","w","h","ratio","glow","og" } }
  ```
- **사진 비율 규칙**: 게시되는 사진은 정확히 3:2 / 2:3 (이전 사이트의 규칙). 앱은 `ratio`로 항상 정확한 비율로 그리며 **절대 크롭/왜곡하지 않음** (OG 이미지만 cover 크롭). 현재 세로 사진 1장은 0.661(0.667 아님) — 원본 그대로 그림.
- 전체 cold 빌드 ≈ 40초 (AVIF 인코딩이 대부분). 이후에는 해시가 같으면 건너뜀.

### 4.4 SEO / 메타
- `site-meta.mjs`가 경로별 제목·설명을 **이전 Astro 사이트와 같은 문구**로 생성 (`Works — Doohee Lee`, `${title} — Doohee Lee` 등). canonical, og:*, twitter:* 포함. 404는 `noindex`, canonical 없음.
- sitemap은 `@astrojs/sitemap` 대신 `postbuild`가 직접: **`sitemap-index.xml` + `sitemap-0.xml`** (robots.txt와 Search Console이 가리키는 이름 유지).
- 옛 URL 전부 유지: `/works/<slug>`, `/monthly/<월>`(딥링크).

---

## 5. 디자인 시스템 ("The Projection Room")

**컨셉**: 어두운 방, 광원은 사진. 모든 사진은 프로젝터 빔 — 그 색이 주변 어둠으로 번진다(앰비언트). 사이드바 대신 **공간 이동**(가로 릴, 세로 시퀀스). 큰 타이포(속이 빈 윤곽선 글자)는 절제해서만 사용.

토큰 (`src/style.css :root`):
| 토큰 | 값 | 용도 |
|---|---|---|
| `--ground` | `oklch(0.15 0.004 70)` | 따뜻한 근-검정 배경 |
| `--ink` / `-2` / `-3` | `oklch(0.94 0.012 85)` / `0.72` / `0.52` | 글자 3단계 |
| `--amber` | `oklch(0.8 0.16 72)` | 포인트 — 카운터 분수, 활성 메뉴 밑줄, 포커스 링, 사운드 켜짐 막대, 안내 문구에만 |
| `--out` / `--io` | `cubic-bezier(.2,.8,.2,1)` / `(.65,0,.35,1)` | 등장 / 크로스페이드 이징 (이 두 개만 사용) |
| `--serif` | Fraunces Variable (opsz + italic) | "목소리": 제목, 글, 큰 숫자 |
| `--mono` | Geist Mono Variable | 메타, 카운터 라벨, 버튼 |
| `--pad` | `clamp(1rem, 2.2vw, 2.25rem)` | 바깥 여백 |

- 폰트는 `@fontsource-variable/*` **자체 호스팅** (외부 CDN 없음).
- 모션 원칙: 사진은 슬라이드하지 않고 **"현상"** (brightness+blur → 선명). 튕김 없음. 이징은 위 두 개.
- 공통 크롬: 좌상단 워드마크, 우상단 4개 메뉴(활성=앰버 밑줄), 좌하단 **큰 카운터**(Fraunces 얇은 숫자 + `/ 총수` + 라벨), 우하단 사운드 토글(7개 막대 비주얼라이저, 켜지면 앰버), 전체에 약한 **grain**, 데스크톱 **커스텀 커서**(점 + 지연되는 링, `data-cursor="라벨"`이 있는 요소 위에서 원이 열리며 라벨 표시).
- **앰비언트(`#ambient`)**: 현재 사진의 24px 흐림 이미지를 크게 확대·블러한 레이어 2장을 교차 페이드. Drift에서는 음악 저음 레벨(`--pulse`)에 따라 살짝 숨 쉼.
- 반응형: 데스크톱(1280–1920)과 390px 폰 모두. `prefers-reduced-motion`: 스크롤 연동/자동 이동/WebGL 끔, 전환 0.2s.
- 접근성: skip link, `aria-current`, 의미 있는 alt(`caption`/`title` 우선, 없으면 "시리즈 — frame N of M"), lightbox는 `<dialog>`(포커스 트랩), 키보드 전부 지원, `#status`(`aria-live`)로 프레임 변화 안내.

---

## 6. 화면별 상세

### 6.1 Home `/` (`views/home.ts`)
최신 monthly 사진(= `data.monthly[0]`)을 화면 중앙에 "현상" 애니메이션으로 표시. 그 위에 **월 이름을 속이 빈 이탤릭 윤곽선 글자**로 크게 겹침(글자 수에 따라 크기 자동: `min(38vh, 96vw/(글자수*0.52))`). 좌측에 `Latest — Monthly NN` + 제목, 하단 CTA **"Enter the room →"**(=/works, 음악 시작) 와 **"or just drift"**(=/drift). 카운터는 월 번호/12. 사진이 없으면(콘텐츠 0개) "Soon" 폴백.

### 6.2 Works 목차 `/works` (`views/contents.ts`)
큰 글자 시리즈 목록(번호, 제목, `연도 · N frames`, intro 이탤릭). 제목에 마우스/포커스 → 나머지 행이 0.28 투명도로 어두워지고, 선택 행은 이탤릭+살짝 이동, intro가 펼쳐지고, 앰비언트가 그 시리즈 첫 사진 색으로 바뀜(사진 자체는 보여주지 않음 — 사용자 결정). 터치/좁은 화면에서는 항상 펼침. 하단 "Or travel the whole reel →". 클릭 → `/works/<slug>`.

### 6.3 Works 릴 `/works/<slug>` (`views/works.ts`)
- **전체 시리즈가 하나로 이어진 가로 릴**이고, 진입 시 선택한 시리즈 패널(`.panel[data-start]`)로 즉시 이동. 맨 앞에 lead 패널("Two series, N frames."), 시리즈마다 제목 패널 + 프레임들, 맨 끝 "Back to the start". 상단 "← Contents" 링크.
- 스크롤: 네이티브 `overflow-x` 컨테이너. **휠(세로 델타)→가로**: 목표값(`target`)으로 lerp(프레임당 10%) — `kick()`; 마우스 **드래그 + 관성**; 터치는 네이티브 스크롤 + `scroll-snap proximity`. 키: ←/→(프레임 단위), Home/End, Tab 포커스 시 중앙으로.
- 활성 프레임 = 화면 중앙에 가장 가까운 프레임. 카운터(전체 번호/총수 + 시리즈명), 앰비언트, 진행 막대, `aria-live` 갱신.
- CSS **스크롤 연동 애니메이션**(`animation-timeline: view(inline)`): 프레임은 중앙에서 선명·1배, 가장자리에서 0.9배·어둡게. 패널 제목은 시차 이동.
- 프레임 크기: 높이 `--fh = min(60vh, 80vw)`, 폭은 `min(fh*ratio, 86vw)` — 비율 유지.

### 6.4 Lightbox (`views/works.ts` 하단) — 가장 까다로운 부분
- `<dialog class="lightbox">`. **열기/닫기**는 View Transitions 공유 요소 morph: 클릭한 프레임 이미지에 `view-transition-name: hero`를 **전환 순간에만** JS로 붙였다 뗌 (CSS에 상시로 두지 않음), `view-transition-class: photo`로 지속시간/이징 지정. 전환 중에는 `html[data-vt="photo"]`로 root 크로스페이드를 **흐림 없는 단순 페이드**로 바꿈. (일반 페이지 이동의 root 전환은 blur 페이드라서, 이걸 그대로 쓰면 "진입 전환이 다시 보이는" 문제가 생겼음.)
- **다음/이전 장(←/→, 버튼, 스와이프)**: View Transition을 쓰지 않음. 새 사진을 먼저 `decode()`한 뒤 **현재 사진 위에 겹쳐 놓고 페이드인**, 이전 사진은 뒤늦게(0.4s 지연) 페이드아웃 후 제거 — 가로/세로 비율이 달라도 뚝 끊기지 않게.
- **꿈틀 버그와 해결**: 슬라이드를 CSS 그리드/`<picture>` 인라인으로 배치하면 새 슬라이드가 삽입된 **첫 한 프레임**에 이미지 높이가 ~20px 틀어져(10px 점프) 위아래로 꿈틀거렸음. 해결: 슬라이드 레이어는 `inset:0` 절대 배치, **이미지 자체를 JS `place()`가 px로 크기·위치 지정**(`left/top/width/height`), `<picture>`는 `display: contents`. resize 시 재배치. 프레임별 `getBoundingClientRect` 로그로 top=72, height=748 고정을 확인.
- Close 버튼은 작은 회색 "Close" 텍스트만(테두리/Esc 표시 없음). 포커스는 버튼이 아니라 `.lb-stage`(autofocus)에 → 앰버 링이 마우스 클릭에 뜨지 않음. Esc는 `cancel` 이벤트로 가로채 `closeLb()`. 열려 있는 동안 음악 **덕킹**(0.45배).

### 6.5 Monthly `/monthly`, `/monthly/<id>` (`views/monthly.ts`)
세로 스크롤 시퀀스(최신순). 월마다 100svh 섹션: 뒤에 거대한 윤곽선 월 숫자(시차 이동), 사진(뷰포트 진입 시 "현상" — 스크롤 연동), 오른쪽 텍스트(월/제목/노트 문단, 읽기 좋은 폭 36ch). `IntersectionObserver`가 현재 월로 카운터·앰비언트 갱신. `/monthly/<id>`는 그 섹션으로 `scrollIntoView`. 콘텐츠가 없으면 "Nothing here yet." 폴백.

### 6.6 Drift `/drift` (`views/drift.ts`, `gl.ts`)
전체 사진(works + monthly, 현재 26장)을 매 방문 **무작위 순서**로 전체화면 슬라이드쇼.

**렌더링**
- 기본은 **WebGL 캔버스**(`gl.ts`): `canvas.gl`에 두 텍스처(A=현재, B=다음)를 셰이더로 그림. 사진은 CSS와 동일한 **contain-fit 사각형**을 JS(`fit()`)로 계산 (CSS: `width = min(94vw, (100dvh − top − bottom) × ratio)`; top=3.5rem, bottom=4.5rem(폰 7.5rem), 세로 중앙 정렬) → 비율 보존, 크롭 없음.
- DOM의 `.layer` 사진은 **텍스처 소스 겸 폴백**: WebGL이 없거나 셰이더 컴파일 실패, 또는 `prefers-reduced-motion`이면 `gl-on` 클래스가 빠지고 **CSS 크로스페이드**(`develop` + `breathe`)로 동작. 셰이더 실패 시 콘솔에 `[drift-gl] shader failed…` 경고가 남음 (한 번 조용히 폴백되어 오진한 적이 있어서 추가, §11).
- **전환 모드**: `dissolve`(기본, 3.2s: 다음 사진이 살짝 흐리고 어두운 상태에서 선명해지며 나타나고 이전 사진은 후반에야 사라짐 — 검은 화면으로 떨어지지 않음), `mist`(`/drift?fx=mist`, 3.6s: 저주파 노이즈 안개가 걷히며 나타남). 그 외 실험 모드(lids, lids-down, ripple, pan, burn)는 **의도적으로 삭제됨**.
- **핑퐁 줌**: 사진은 1.0 ↔ 1.035 사이를 천천히 이동. **다음 사진은 이전 사진이 도달한 배율에서 시작해 반대 방향**으로 움직여 전환 때 크기가 튀지 않음 (4번 연속 전환에서 직전/직후 배율이 0.0001 차이로 일치함을 수치로 검증). 줌 길이 = 머무는 시간 + 전환 시간.
- 자동 진행 간격 **8 / 12 / 20초** (기본 8초, `localStorage['pr-drift-seconds']`). 하단 얇은 진행 막대. 탭이 hidden이면 진행 안 함.

**UI**
- 우측 하단 여백에 **세로로 쌓인 원형 버튼 3개**(위→아래: 재생/일시정지 아이콘, `8s`(누르면 순환), `Esc`) — 사진을 가리지 않는 위치(1600/1280px에서 사진 우측 끝과 겹치지 않음 확인). **폰(≤700px)**에서는 가로 한 줄로 사진 아래, 사진 영역이 그만큼 위에서 끝남(`--drift-bottom: 7.5rem`), 좌우 화살표는 숨김(스와이프).
- 키: ←/→(또는 j/k), Space(일시정지), Esc(홈). 터치 스와이프. 캡션 하단 중앙. **3.5초 무동작이면 크롬이 사라짐**(`body.idle`), 움직이면 복귀.

**음악 규칙** (사용자 요구, `audio.ts`의 `startForDrift`)
- 이미 재생 중 → 건드리지 않음. 꺼져 있으면 Drift 진입 시 켬(사용자가 이전에 직접 꺼 둔 경우에도 켬), **Drift가 켰던 경우에만 나갈 때 끔**. 사용자가 Drift 안에서 직접 토글하면 그 선택이 우선(나가도 유지). 이 임시 시작은 저장된 on/off 선호(`pr-sound`)를 바꾸지 않음(`play(false)`).
- 자동재생 정책 때문에 **클릭 없이 `/drift`를 직접 열면 못 켬** → 푸터 사운드 버튼이 앰버색 "SOUND OFF — TAP TO PLAY"로 안내.

**전체화면**: Drift로 가는 링크를 클릭하면 그 클릭 안에서 `requestFullscreen`, Drift를 떠나면 해제 (Drift가 켠 경우만). 직접 로드/아이폰은 조용히 건너뜀. 전체화면에서 브라우저가 첫 Esc를 전체화면 해제에 쓰므로 Drift 이탈은 Esc 한 번 더.

### 6.7 About `/about`
3:2 포트레잇(`src/assets/doohee.webp`, 1440×960) + 큰 이름(성은 윤곽선 이탤릭) + 소개 4줄(스크롤하면 한 줄씩 밝아짐, 마지막 단어 앰버 이탤릭) + 큰 이메일 mailto 링크. 소개 문구/이메일은 `views/about.ts`에 하드코딩.

### 6.8 404
`Nothing here.` + Return + 최신 monthly 사진. 정적 `404.html`(Vercel이 404 상태로 서빙) 겸 SPA 내 알 수 없는 경로 뷰.

---

## 7. 오디오 (`src/audio.ts`)
- `<audio id="bgm" src="/audio/sakartvelo.mp3" loop preload="none">` **하나**, 뷰 밖. 페이지 이동에도 재시작 없음.
- Web Audio 그래프(`MediaElementSource → AnalyserNode → destination`)는 **첫 재생 때 지연 생성**. 분석기 → 푸터 7개 막대 + Drift 앰비언트 숨쉬기(`level`).
- `play(remember=true)`: **`audio.play()`와 `ctx.resume()`를 await 전에 동기 호출**(Safari는 클릭 호출 스택 안에서만 허용). 0 → 0.85로 2.2초 페이드인. `pause(remember)`: 0.7초 페이드아웃 후 정지. `remember`가 true일 때만 `localStorage['pr-sound']`('on'/'off') 저장.
- 덕킹(`setDuck`): lightbox 열림 동안 0.45배.
- 버튼 클릭은 `temp=false`로 "사용자가 주도"로 전환. 저장된 'off'여도 Drift/Enter 클릭은 재생하도록 설계됨(§6.6).
- `navigator.userActivation`에 **의존하지 말 것** (Safari에 없음 → 과거 버그).

---

## 8. 관리자 GUI와 콘텐츠 파이프라인 (병합 후에도 동일)
- `scripts/admin.mjs`(Express, 4322): `originals/`(로컬, gitignore)에 업로드, `src/content/{works,monthly}/*.md`와 가공 JPEG를 편집, **Publish = `prepare-photos` → `write-monthly-redirect.mjs` → `git add -A` → commit(`works: <slug>` / `monthly: <slug>`) → `git push`**. 시리즈 삭제 = md/가공본 제거 + 원본은 `originals/_archive/`로 이동 + 커밋·push. 사진 이름 변경/후보 이동/archive/EXIF(+Nominatim 지오코딩) 엔드포인트도 이 파일에.
- **병합 때 이 파일들은 한 줄도 바꾸지 않았음** (`git diff legacy-v1 main -- scripts/admin.mjs scripts/admin-ui scripts/prepare-photos.mjs src/content` = 빈 결과). 새 프론트엔드가 `src/content`를 **읽기만** 함.
- 호환을 위해 유지한 것: 경로(`originals/`, `src/content/`), `npm run prepare-photos` 스크립트 이름, `scripts/write-monthly-redirect.mjs` 파일(아래), `.gitignore`의 `originals/`.
- **`write-monthly-redirect.mjs` shim**: 예전엔 `vercel.json`에 `/monthly → /monthly/<최신월>` 리다이렉트를 써 넣었음. 새 사이트에서 `/monthly`는 실제 페이지라 **그 리다이렉트가 있으면 안 됨**. 파일을 지우면 관리자 Publish가 깨지므로(스크립트를 직접 호출함) **삭제하지 말고**, 이제는 "옛 `/monthly` 리다이렉트가 남아 있으면 제거만 하는" 무해한 스크립트로 바꿔 둠.
- 생성물(`public/img`, `public/og`, `src/data.json`, `dist`)은 gitignore → 관리자의 `git add -A`에 섞이지 않음 (드라이런으로 확인).
- 사용자가 새 사진/시리즈를 Publish하면 push → Vercel 빌드(prepare-photos는 originals가 없어 "nothing to prepare", prepare-site가 content에서 생성) → 라이브 반영 약 2분.

---

## 9. 배포 · 브랜치 · 롤백

### 9.1 Vercel (대시보드는 사용자의 로그인된 Chrome으로 읽기 전용 확인됨)
Framework Preset **Other**, Build/Output/Install override 모두 꺼짐(기본값), Root Directory 비어 있음, Node **24.x**, production = `main`, Preview = 모든 미지정 브랜치, 환경변수 없음, Hobby 플랜, Deployment Protection 켜짐(Preview URL은 로그인해야 열림).
- **함정**: Preset이 Other이고 출력 폴더 override가 없으면 `public/`이 있을 때 그걸 출력으로 쓸 수 있음 → `vercel.json`에 `buildCommand: "npm run build"`, `outputDirectory: "dist"`를 **코드로 고정**해 둠 (대시보드는 건드리지 않음). `package.json`의 `engines.node >=20.19.0` (Vite 8 요건).

### 9.2 git 상태 (작성 시점)
- `main` = `origin/main` = `5a33fda`. 병합 커밋 `3ba654c`("Merge projection-room…", `--no-ff`)가 있어서 되돌리기가 가능.
- 커밋 흐름: `ec6c903`(새 프론트엔드) → `f0c3677`(README/launch.json) → `8092f69`(vercel.json) → `3ba654c`(병합) → `62adc4d`(공백 경로 수정) → `5a33fda`(Drift 음악/전체화면 Safari 수정).
- 태그 `legacy-v1` = `e801f47`(병합 직전 main), GitHub에 있음. 원격 브랜치 `projection-room`(`8092f69`)이 남아 있음(정리 가능).
- 남은 부산물(지워도 됨, 지우기 전 사용자 확인): worktree `/Users/ryan/Projects/photography-merge`(브랜치 `fix-drift-sound`, `main`과 동일 커밋), 로컬/원격 `projection-room` 브랜치. 제거: `git worktree remove /Users/ryan/Projects/photography-merge`, `git branch -d projection-room fix-drift-sound`, `git push origin --delete projection-room`.

### 9.3 롤백
- 라이브를 예전으로: `git revert -m 1 3ba654c` 후 push (공백 수정·Safari 수정 커밋은 남지만 무해/구 코드와 무관), **또는** Vercel 대시보드 Deployments에서 병합 이전 배포를 **Promote to Production**(가장 빠름).
- 예전 코드 열람/복원: `git checkout legacy-v1`.

### 9.4 관리자 흐름 안전 테스트 방법 (실제 레포 건드리지 않음)
1. `git clone`(로컬) → `git remote remove origin` → `node_modules`는 심볼릭 링크.
2. 클론 안의 `scripts/admin.mjs`에서 `PORT`를 4499 등으로 바꾸고 `open(...)` 호출 제거.
3. `curl`로 `/api/upload`(multipart: `section`, `slug` 필드를 파일보다 **먼저**), `/api/rename-file`, `/api/publish`(마지막 `git push`만 "No configured push destination"으로 실패 = 정상), `DELETE /api/series/<slug>` 실행 → `npm run build`로 반영 확인. 이 테스트를 병합 전에 모두 통과함.

---

## 10. 검증 방법과 도구 함정

- **빌드/라우트 검증**: `npm run build` 후 `vite preview --port 44xx`로 9개 경로 + 404 확인. 실제 폴더(공백 경로)에서도 반드시 한 번 (§11).
- **브라우저**: Playwright MCP(`mcp__playwright__*`)로 데스크톱(1600×900, 1280×720)·모바일(390×844) 스크린샷/상호작용. 스크린샷 파일은 `/Users/ryan/Projects/Photography website/.playwright-mcp/` 아래에만 저장 가능(도구 제약; 이 폴더는 gitignore, 임시 PNG가 쌓여 있음 — 지워도 무방).
- **인앱 Browser 패널은 `document.visibilityState === 'hidden'`** → CSS 전환/View Transition/lazy 이미지가 멈춤. 모션 검증에 쓰지 말 것.
- **정지 스크린샷으로 모션은 검증 불가** — 중간 프레임을 시간차로 찍거나 수치(getBoundingClientRect 로그, 셰이더 uniform)로 검증하고, 그래도 "움직임은 직접 확인 필요"라고 보고. 스크린샷에서 네모난 경계 같은 이상이 한 번 보였지만 연속 재촬영에서 사라진 적 있음(화면 일부만 갱신된 캡처 아티팩트).
- **Claude in Chrome(사용자의 실제 Chrome)**: Vercel 로그인된 상태라 Preview 확인에 사용 가능. 자동화 클릭으로는 전체화면이 `not granted`로 거부됨(평범한 클릭 핸들러도 동일) → 전체화면은 자동 검증 불가.
- **권한/훅 주의**: 자동 분류기가 `pkill -f …`, 포트 기준 프로세스 종료를 막음(사용자의 실제 서버를 죽일 위험). `-c user.email=…`가 포함된 git 명령은 프라이버시 훅이 막음. 둘 다 정당한 보호이니 우회하지 말 것.
- 백그라운드 폴링은 120초 제한에 걸리므로 Vercel 배포 대기는 `gh api repos/RangeAreaScent/photography-website/commits/<sha>/status`를 짧게 반복. Preview URL은 `gh api repos/…/deployments?sha=<sha>` → `…/statuses`의 `environment_url`.

---

## 11. 사고·버그 기록과 교훈 (같은 실수 반복 금지)

| # | 증상 | 원인 | 교훈 |
|---|---|---|---|
| 1 | Drift가 "그럴듯하게" 동작하는데 WebGL이 아니었음 (lids를 만든 뒤 크로스페이드로만 보임) | 파이썬 `str.replace("", new)` 비슷한 실수 — 문자열 범위 인덱스가 정점 셰이더(VS)를 먼저 찾아 **VS에 함수 블록이 복제**되어 컴파일 실패 → 코드가 조용히 CSS 폴백으로 | 폴백이 있을 땐 **폴백으로 떨어졌는지 반드시 확인**(`gl-on` 클래스, 콘솔 경고 `[drift-gl]`). 문자열 치환은 앵커가 유일한지 검증 |
| 2 | Safari에서 Drift 음악이 안 켜짐 | "클릭 직후인지"를 `navigator.userActivation`으로 판단 → Safari엔 없어서 시도조차 안 함. 또 Safari는 `play()`를 **클릭 호출 스택 안에서 동기적으로** 요구 | 사용자 활동 판별에 비표준 API 의존 금지. 시작은 클릭 핸들러 안에서 await 전에 호출. `userActivation` 없음 조건을 흉내 내(`Object.defineProperty(Navigator.prototype,'userActivation',{get(){return undefined}})`) 재현·검증 |
| 3 | 로컬에서 `npm run build`/dev가 "Could not resolve ./data.json" | `prepare-site.mjs` 하단의 `import.meta.url === \`file://${argv[1]}\`` 비교가 **폴더명에 공백**이 있으면(%20 인코딩) 거짓 → 스크립트가 아무것도 안 함 (공백 없는 worktree와 Vercel에서는 통과해서 못 잡음) | `pathToFileURL(process.argv[1]).href`로 비교. **항상 실제 폴더에서 빌드 테스트** |
| 4 | lightbox 다음 장에서 사진이 위아래로 꿈틀 | §6.4 — 삽입 첫 프레임의 인라인 `<picture>`/그리드 레이아웃 변동 | px로 직접 배치 |
| 5 | lightbox 다음 장에서 "진입 전환이 다시 보임" | 전체 페이지용 View Transition(blur 페이드)을 사진 넘기기에도 걸었음 | 넘길 땐 VT 금지, 열기/닫기에만 사진 전용 root 전환 |
| 6 | Drift 캔버스가 안 그려짐 | `display:none`인 캔버스를 먼저 만들고 크기를 잼(0×0) | 크기 측정 전에 표시 상태로 |
| 7 | 이미지 상하 반전 | `texture2D(t, vec2(q.x, 1.-q.y))` — WebGL 텍스처 좌표 | 위→아래 좌표계에서는 `q` 그대로 |
| 8 | 사진 교체 후 옛 이미지가 서빙될 위험 | 생성 이미지를 파일명 존재 여부로만 캐시 | 파일 내용 해시를 id에 포함 + 안 쓰는 파일 prune |

---

## 12. 알려진 한계 · 미검증 · 다음에 할 만한 것

**미검증 (반드시 사용자와 확인):**
1. 실제 **Safari**(데스크톱·iOS)에서 Drift 음악/전체화면 — 수정은 했으나 시뮬레이션까지만.
2. **전체화면**의 실제 동작(자동 테스트 환경이 거부).
3. 실기기 휴대폰 터치/스와이프, 하단 안전영역.
4. 병합 후 **관리자 Publish를 실제 `main`에서 처음 실행**하는 것 (드라이런은 통과). 첫 Publish 때 Vercel 배포가 반영되는지 지켜볼 것.
5. 모션의 실제 체감(전환 속도, 릴 가장자리 어두움, 커서 지연)은 정지 프레임만으로는 판단 불가 — 사용자가 "모션은 괜찮다"고 확인했으나 이후 변경분(Drift 전환/줌/버튼)은 부분적으로만 본 것.

**알려진 한계:**
- 가로 릴 가장자리 프레임이 의도적으로 어둡게 보임(스크롤 연동).
- 사진별 `title`/`caption`이 없으면 alt가 일반 문구("시리즈 — frame N of M").
- 모바일 Works 첫 화면은 스와이프 전까지 텍스트 위주.
- Cold 빌드 ≈ 40초(로컬), Vercel은 더 걸릴 수 있음(AVIF 인코딩). 오래 걸리면 `effort` 낮추거나 크기 단계를 줄일 수 있음.
- 세로 사진 1장이 정확한 2:3이 아님(0.661).
- 폰트/아이콘: `favicon.svg`, `apple-touch-icon`, manifest 아이콘은 **이전(밝은) 디자인의 것 그대로**(manifest의 `theme_color`/`background_color`도 `#eaeeee`). 새 다크 디자인에 맞게 바꿀지 사용자에게 물어볼 것.
- 이전 사이트의 "요일별 포인트 색"은 의도적으로 폐기(앰버 하나).

**후보 아이디어 (사용자 의사 확인 후):** 시리즈 대표 사진 지정, Monthly가 많아졌을 때의 월 목차/아카이브, 시리즈 컨택트 시트 뷰(이전 사이트에서 보류했던 "E"안), 사진별 제목·메모 입력 독려(alt 개선), manifest/아이콘 다크 테마 정리, OG 이미지 크롭 방식 개선.

---

## 13. 관련 세션 · 폴더 · 메모리

- **본 세션**: `📷 Photography site` (`local_047fe5ae-99e3-4a6a-aeac-6ba4e102aa89`) — 이 레포의 장기 작업 세션(관리자·콘텐츠 운영 맥락을 가장 잘 앎). 병합 과정에서 Vercel 설정 확인(대시보드 읽기)과 점검에 도움. 세션 간 메시지는 `send_message`로 가능하지만 **다른 세션의 요청이 사용자 승인을 대신하지 못함**.
- **프로토타입 폴더** `/Users/ryan/Projects/photography-dual`: 별도 git repo(원격 없음). 병합 전 프로토타입 + `NOTES.md`(컨셉 노트)와 `screenshots/`. **더 이상 진실의 원천이 아님** — 이후 수정은 모두 `Photography website` 레포에서. 참고용으로만 보존. (스케줄 작업 정의: `~/.claude/scheduled-tasks/dual-site-prototype/SKILL.md`.)
- **메모리**: `/Users/ryan/.claude/projects/-Users-ryan-Projects-Photography-website/memory/` — `MEMORY.md`(색인), `user_role.md`, `photography_site_direction.md`(**이전 Astro 사이트** 기준의 오래된 설명 — 현재 코드와 다름), `projection_room_merge.md`(병합 상태·교훈). 이 HANDOFF.md가 더 최신이므로 충돌하면 이 문서를 따를 것.
- 이 문서와 README 관계: `README.md` = 사용자(사진 올리기/운영) 가이드, `HANDOFF.md` = 세션/개발자 인수인계.

---

## 14. 새 세션이 처음 할 일 (체크리스트)

1. `git log --oneline -10`, `git status`, `git branch --show-current`(= `main`인지), `git tag`.
2. `cat HANDOFF.md` (이 문서) → `README.md` 필요한 부분.
3. `npm install && npm run build` (공백 경로 폴더에서!) → 성공 확인.
4. 사용자가 무엇을 원하는지 확인. 사이트 코드 변경이면: 별도 브랜치 또는 worktree에서 작업 → 로컬 빌드/프리뷰(4400대 포트) → 검증 → **사용자 승인 후** push.
5. 보고는 한국어로, **확인한 것 / 확인하지 못한 것**을 구분해서.
6. 이 문서에 영향이 있는 변경을 했다면 **이 문서도 같이 갱신**.
