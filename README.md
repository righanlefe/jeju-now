# 지금제주 (jejugo.net 랜딩)

두 페이지로 된 제주 여행 정보 사이트입니다.

- `/` **지금 제주**: 다가오는 축제, 이번 주 리포트, 이 계절 가볼 곳·먹거리, 시즌 일정
- `/trip/` **내 여행**: 날짜 → 그달 제주·축제 → 컨셉 → 날짜별 지역 → 장소 담기로 하루 5곳 일정 만들기, 공유 링크, 검수 신청 연결, 준비 체크리스트
- `/admin/` **관리자 화면**: 코딩 없이 내용 수정 (Sveltia CMS)

Astro(정적 사이트) + GitHub Pages(호스팅, GitHub Actions로 자동 배포) + Supabase(검수 신청 저장) 구성입니다.

주소: https://righanlefe.github.io/jeju-now/ · 관리자: https://righanlefe.github.io/jeju-now/admin/

## 폴더 구조

```
src/data/          ← 모든 콘텐츠 (관리자 화면이 이 파일들을 고침)
  festivals.json     축제
  places.json        일정 만들기 장소 (지역·컨셉·좋은 달·머무는 시간·좌표)
  spots.json         계절별 가볼 곳
  foods.json         계절별 먹거리
  months.json        월별 캘린더·평년 기온
  checklist.json     여행 준비 체크리스트
  site.json          첫 화면, 이번 주 리포트, 시즌 일정, 부릉제주 배너, 링크, 사진 출처
public/img/        ← 사진 (관리자 화면에서 올리면 여기 저장, WebP로 자동 변환)
public/admin/      ← 관리자 화면 설정 (config.yml)
src/pages/         ← index.astro(지금 제주), trip.astro(내 여행)
src/scripts/app.js ← 날짜 계산(축제 D-day, 계절, 내 여행), 날씨(Open-Meteo), 검수 신청 저장(Supabase)
src/scripts/planner.js ← 일정 만들기(추천 순서, 동선 정렬, 이동 시간 어림, 공유 링크)
supabase/          ← review_requests 테이블 SQL (방문자는 쓰기만 가능)
.github/workflows/deploy.yml ← main에 올라오면 빌드·배포, 매일 0시(KST) 다시 빌드
```

## 내 컴퓨터에서 보기

```bash
npm install
npm run dev        # http://localhost:4321
```

주소는 http://localhost:4321/jeju-now/ 입니다(하위 경로 포함).

## 배포 (GitHub Pages)

`main` 브랜치에 커밋되면(관리자 화면에서 저장할 때 포함) GitHub Actions가 2~3분 안에 빌드해서 배포합니다.
진행 상황은 저장소의 **Actions** 탭에서 볼 수 있습니다.

### 검수 신청 저장 켜기 (Supabase)

1. Supabase SQL Editor에서 `supabase/review_requests.sql` 실행
2. 저장소 Settings → Secrets and variables → Actions → **Variables** 탭에 추가
   - `PUBLIC_SUPABASE_URL` = `https://<프로젝트>.supabase.co`
   - `PUBLIC_SUPABASE_ANON_KEY` = Supabase → Settings → API의 **anon public** 키 (공개해도 되는 키. service_role 키는 절대 넣지 마세요)
3. Actions 탭 → Deploy to GitHub Pages → **Run workflow**

설정 전에는 신청 버튼을 누르면 카카오톡 채널로 안내합니다. 신청 내역은 Supabase 대시보드 → Table Editor → review_requests에서 봅니다.

### 도메인 연결 (예: now.jejugo.net)

1. Cloudflare DNS에 `CNAME now → righanlefe.github.io` 추가 (프록시 끔, 회색 구름)
2. 저장소 Settings → Pages → Custom domain에 `now.jejugo.net` 입력, Enforce HTTPS 체크
3. Variables에 `SITE_URL` = `https://now.jejugo.net`, `BASE_PATH` = `/` 추가 후 Run workflow

## 관리자 화면 (/admin) 켜기

로그인 방법은 둘 중 하나입니다.

   **A. 토큰으로 로그인 (설정 5분, 혼자 관리할 때)**
   GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token
   → Repository access: 이 저장소만 → Permissions: **Contents: Read and write** → 만들기.
   `https://righanlefe.github.io/jeju-now/admin/` 에서 "Sign In with Token"을 누르고 붙여 넣습니다. 토큰은 그 브라우저에만 저장됩니다.

   **B. "GitHub로 로그인" 버튼 (여러 사람이 관리할 때)**
   [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) 워커를 Cloudflare(jejugo.net과 같은 계정)에 배포하고 GitHub OAuth App을 만든 뒤,
   `config.yml`의 `base_url`에 워커 주소를 넣습니다. 함께 관리할 사람은 저장소 Collaborator로 초대합니다.

휴대폰 브라우저에서도 열립니다.

## 운영 루틴 → 관리자 화면 메뉴

| 언제 | 할 일 | 메뉴 |
|---|---|---|
| 매주 | 이번 주 리포트 사진·글 교체 | 첫 화면·리포트·일정·링크 → 이번 주 리포트 |
| 매월 말 | 다음 달 축제 확인. 날짜가 발표되면 "올해 확정 시작일/종료일" 입력, 마지막 확인일 갱신 | 축제 |
| 시즌 전환 (3·6·9·11월 초) | 첫 화면 사진·카피·키워드, 시즌 추천 일정, 부릉제주 배너 교체 | 첫 화면·리포트·일정·링크 |
| 시즌 전환 | 가볼 곳·먹거리에 새 장소 추가하고 "보여 줄 계절" 체크 | 가볼 곳 / 먹거리 |
| 시즌 전환 · 매달 | 일정 만들기 장소의 "좋은 달"·주의 메모 점검, 폐업·휴장 반영, 새 장소 추가 | 일정 만들기 장소 |
| 사진을 새로 쓸 때 | 직접 찍은 사진이 아니면 출처 추가 | 첫 화면·리포트·일정·링크 → 사진 출처 |

자동으로 처리되는 것: 축제 "진행 중/D-day/예정" 표시와 끝난 축제 숨김, 계절에 맞는 가볼 곳·먹거리 선택(빌드 후 계절이 바뀌어도 방문 시점 기준), 날씨.

## 알아 둘 점

- 일정 만들기의 이동 시간은 직선거리 × 1.4 ÷ 시속 40km로 어림한 값입니다. 섬(우도·가파도·마라도·비양도)은 배 시간이 빠져 있어 "반나절"로 표시합니다.
- 날씨는 Open-Meteo(무료, 키 없음) 예보를 브라우저에서 받아 3시간 보관합니다. 받지 못하면 날씨 바만 숨겨집니다.
- 장소 `id`는 공유 링크에 들어가므로 한 번 정하면 바꾸지 마세요. 장소를 지우면 그 장소가 담긴 옛 공유 링크에서는 빠진 채로 열립니다.
- 장소 좌표는 초안 값이라 수십 m 어긋날 수 있습니다. 동선 계산용이라 큰 문제는 없지만, 지도를 붙이는 2단계 전에 한 번 확인해 주세요.

- 축제 "예정"은 해마다 열리던 시기(`start`/`end`, 월-일)로 계산합니다. 확정 날짜를 넣으면 그 날짜가 우선합니다.
- `months.json`의 평년 기온은 참고값입니다. 기상청 평년값(1991–2020, 제주시)으로 한 번 맞춰 주세요.
- 현재 사진은 위키미디어 공용의 자유 라이선스(CC BY·BY-SA)·공공누리 사진이고 출처가 `site.json`에 있습니다. 직접 찍은 사진으로 바꾸면 해당 출처는 지워도 됩니다.
- 신청 데이터는 6개월 보관이 원칙입니다. SQL 파일 끝의 pg_cron 예시로 자동 삭제할 수 있습니다.
