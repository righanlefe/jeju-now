# 지금제주 (jejugo.net 랜딩)

두 페이지로 된 제주 여행 정보 사이트입니다.

- `/` **지금 제주**: 다가오는 축제, 이번 주 리포트, 이 계절 가볼 곳·먹거리, 시즌 일정
- `/trip/` **내 여행**: 날짜 → 그달 제주·축제 ① 날짜·비행기·숙소 → ② 날짜별 컨셉 고르고 "이 컨셉으로 일정 만들기" → ③ 만든 일정의 날짜별 지역을 지도로 확인·변경(바꾸면 그날 다시 채움) → ④ 하루씩 다듬기(구경 5곳 + 점심·식후 카페·저녁 칸) → ⑤ 완성, 공유 링크, 제주GO 검수로 연결(일정 자동 복사), 준비 체크리스트
- `/admin/` **관리자 화면**: 코딩 없이 내용 수정 (Sveltia CMS)

Astro(정적 사이트) + GitHub Pages(호스팅, GitHub Actions로 자동 배포) 구성입니다. 일정 검수는 제주GO(jejugo.net), 버스투어는 부릉제주 사이트로 연결합니다.

주소: https://righanlefe.github.io/jeju-now/ · 관리자: https://righanlefe.github.io/jeju-now/admin/

## 폴더 구조

```
src/data/          ← 모든 콘텐츠 (관리자 화면이 이 파일들을 고침)
  festivals.json     축제
                     kind: sight(구경할 곳) · meal(식사 지역 → 점심·저녁 칸) · cafe(카페 → 식후 카페 칸)
                     카페가 모인 곳(CAFE_ZONES, planner.js)에서 점심을 먹으면 15분 이내 카페를 식후 카페로 넣음
  spots.json         계절별 가볼 곳
  foods.json         계절별 먹거리
  months.json        월별 캘린더·평년 기온
  checklist.json     여행 준비 체크리스트 (when 조건: 일정에 특정 장소·배·오일장·'예약/휴관/입장료/물때' 메모·식사가 있을 때만 보임)
  site.json          첫 화면, 이번 주 리포트, 시즌 일정, 부릉제주 배너, 링크, 사진 출처
src/content/places/ ← 관광지·식당·카페 (장소 하나 = 파일 하나). 위치·주소·영업시간·관람료·구분·예약·실내·배·오일장·마지막 확인일
                     kind: sight(구경할 곳) · meal(식사 지역) · cafe(카페), active=false면 추천에서 숨김
public/img/        ← 사진 (관리자 화면에서 올리면 여기 저장, WebP로 자동 변환)
public/admin/      ← 관리자 화면 설정 (config.yml)
src/pages/         ← index.astro(지금 제주), trip.astro(내 여행)
src/scripts/app.js ← 날짜 계산(축제 D-day, 계절, 내 여행), 날씨(Open-Meteo)
src/scripts/planner.js ← 일정 만들기(추천 순서, 동선 정렬, 이동 시간 어림, 공유 링크)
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

### 연결되는 사이트

- 모든 "검수받기" 버튼 → 제주GO (`site.json`의 `links.jejugo`, 관리자 화면 "채널 링크"에서 수정)
- 부릉제주 배너 → 부릉제주 (`site.json`의 `bus.link`)
- 주소 끝의 `utm_source=jejunow`로 제주GO·부릉제주 쪽 GA4에서 이 사이트에서 넘어온 방문을 셀 수 있습니다.

### 도메인 연결 (예: now.jejugo.net)

1. Cloudflare DNS에 `CNAME now → righanlefe.github.io` 추가 (프록시 끔, 회색 구름)
2. 저장소 Settings → Pages → Custom domain에 `now.jejugo.net` 입력, Enforce HTTPS 체크
3. Variables에 `SITE_URL` = `https://now.jejugo.net`, `BASE_PATH` = `/` 추가 후 Run workflow

## 관광지 데이터 관리

- **추가·수정**: 관리자 화면 → **관광지·식당·카페**. 지역별·종류별로 묶어 보거나 이름으로 찾고, "새 장소"로 추가합니다.
- **폐업·공사**: 지우지 말고 "보이기"를 끄세요. 추천에서 빠지고, 예전 공유 링크는 깨지지 않습니다.
- **확인 현황**: https://righanlefe.github.io/jeju-now/check/ 에서 영업시간·관람료·주소·사진이 빠졌거나 6개월 넘게 확인하지 않은 곳을 빠진 게 많은 순으로 봅니다.
- **일정 계산에 쓰는 값**
  - 영업시간: 여는 시각 전에 도착하면 기다림을 넣고, 입장 마감을 넘기거나 쉬는 요일이면 경고하며 자동 채우기에서 뺍니다. 비어 있으면 제한 없음.
  - 관람료: 추천 카드에 보이고, 완성 일정에 어른 1인 예상 관람료 합계를 냅니다.
  - 예약 필요·쉬는 요일·관람료: 준비 체크리스트 항목이 켜집니다.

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
