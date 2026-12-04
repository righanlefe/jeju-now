// 콘텐츠는 /admin(관리자 화면)에서 고칩니다. 고치는 주기별로 파일이 나뉘어 있어요.
//   매주   src/data/report.json            이번 주 리포트
//   매월   src/content/festivals/*.json     축제 (하나당 파일 하나)
//          src/content/months/01~12.json    월별 꽃·제철 먹거리·평년 기온
//   계절   src/content/picks/*.json         계절별 가볼 곳·먹거리·추천 일정 (자주 고침)
//          src/content/seasons/*.json       계절별 첫 화면 사진·카피·버스투어 배너·해당 달
//                                           → 날짜에 맞는 계절이 자동으로 보임 (매일 0시 다시 빌드)
//   수시   src/content/places/*.json        관광지·식당·카페 (내 여행 일정 만들기)
//          src/data/hot.json                요즘 핫플 목록 (내 여행 '요즘 핫플' 컨셉)
//   설정   src/data/site.json, checklist.json
import site from '../data/site.json';
import report from '../data/report.json';
import checklist from '../data/checklist.json';
import visitjeju from '../data/visitjeju.json';
import hot from '../data/hot.json';            // 요즘 핫플 (내 여행 컨셉)   // 매일 비짓제주에서 받아 오는 축제 (scripts/sync-visitjeju.mjs)

const load = (files) => Object.values(files);
// 계절 화면 = 시즌 설정(seasons) + 계절 추천(picks: 가볼 곳·먹거리·추천 일정). 같은 계절 이름으로 합침
const base = (path) => path.split('/').pop().replace('.json', '');
const pickFiles = Object.fromEntries(Object.entries(import.meta.glob('../content/picks/*.json', { eager: true, import: 'default' })).map(([k, v]) => [base(k), v]));
const withAlt = (xs) => (xs || []).filter((x) => x && x.name).map((x) => ({ ...x, image_alt: x.image_alt || x.name }));
const seasonFiles = Object.entries(import.meta.glob('../content/seasons/*.json', { eager: true, import: 'default' })).map(([k, s]) => {
  const p = pickFiles[base(k)] || {};                         // 같은 파일 이름 (winter.json ↔ winter.json)
  const plan = p.plan || { title: '', lead: '', days: [] };
  return {
    ...s, spots: withAlt(p.spots), foods: withAlt(p.foods), food_note: p.food_note || '',
    plan: { ...plan, days: (plan.days || []).map((d) => ({ ...d, stops: (d.stops || []).filter((x) => x.place) })) },
  };
});
const monthFiles = load(import.meta.glob('../content/months/*.json', { eager: true, import: 'default' })).sort((a, b) => a.month - b.month);
const festivalFiles = load(import.meta.glob('../content/festivals/*.json', { eager: true, import: 'default' }))
  .filter((f) => f.active !== false)
  .sort((a, b) => a.start.localeCompare(b.start));
const placeFiles = load(import.meta.glob('../content/places/*.json', { eager: true, import: 'default' }));

// 축제 = 관리자 화면의 대표 축제 + 비짓제주 자동 동기화
//  · 대표 축제: 관리자가 확정 날짜를 안 넣었으면 비짓제주에서 찾은 올해 날짜를 씀 (관리자 입력이 우선)
//  · 자동 추가: 대표 축제가 아닌데 관광객이 관심 가질 만한 축제 (한 번만 열리는 것으로 다룸)
function mergeFestivals() {
  const m = visitjeju.matched || {};
  const L = visitjeju.last || {};
  const md = (s) => `${Number(s.slice(5, 7))}.${Number(s.slice(8))}`;
  const lastText = (x) => `${x.start.slice(0, 4)}년 ${md(x.start)}${x.end && x.end !== x.start ? `–${x.start.slice(5, 7) === x.end.slice(5, 7) ? Number(x.end.slice(8)) : md(x.end)}` : ''}`;
  const curated = festivalFiles.map((f0) => {
    let f = L[f0.id] ? { ...f0, last: lastText(L[f0.id]) } : f0;            // 작년 개최: 비짓제주 지난 회차
    // 사진: ① 이번 회차 비짓제주 포스터(날짜가 맞음) ② 관리자 사진 ③ 지난 회차 포스터('2026년 포스터'로 표시)
    //       '내 사진 고정'을 켜면 늘 관리자 사진
    if (!(f.keep_image && f.image)) {
      if (m[f.id]?.image) f = { ...f, image: m[f.id].image, image_alt: `${f.name} 포스터`, photo_credit: '비짓제주' };
      else if (!f.image && L[f.id]?.image) f = { ...f, image: L[f.id].image, image_alt: `${f.name} 지난 회차 포스터`, photo_credit: `${L[f.id].start.slice(0, 4)}년 포스터 · 비짓제주` };
    }
    return m[f.id] && !f.confirmed_start
      ? { ...f, confirmed_start: m[f.id].start, confirmed_end: m[f.id].end, url: f.url || m[f.id].url, auto: true }
      : f;
  });
  const extras = (visitjeju.extras || []).map((x) => ({
    id: `vj-${x.contentsid}`, name: x.name, start: x.start.slice(5), end: x.end.slice(5),
    when: `${Number(x.start.slice(5, 7))}월`, place: x.place, line: x.line,
    confirmed_start: x.start, confirmed_end: x.end, url: x.url, image: x.image || '', image_alt: `${x.name} 사진`, photo_credit: x.image ? '비짓제주' : '', tag: '', once: true, source: 'visitjeju',
  }));
  return [...curated, ...extras];
}

// 관리용 (확인 현황 페이지): 숨긴 장소까지 전부
export function allPlaces() {
  return placeFiles.slice().sort((a, b) => a.region.localeCompare(b.region, 'ko') || a.name.localeCompare(b.name, 'ko'));
}

export function seasonOf(m) {
  return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 10 ? '가을' : '겨울';
}
export function kstMonth() {
  return new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;
}
// 계절 화면: 이번 달이 들어 있는 계절 (관리자 화면의 '해당 달'로 정함)
export function seasonFor(m = kstMonth()) {
  return seasonFiles.find((s) => (s.months || []).includes(m)) || seasonFiles.find((s) => s.season === seasonOf(m));
}

export const data = {
  site,
  report,
  seasons: seasonFiles,
  festivals: mergeFestivals(),
  visitjeju,
  months: monthFiles,
  checklist: checklist.items,
  hot: (hot.items || []).filter((h) => h && h.place),
  places: placeFiles
    .filter((p) => p.active !== false)                          // '숨기기'한 장소는 빼고
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name, 'ko')),
  // 브라우저 스크립트가 계절이 바뀌었을 때 다시 그리는 데 쓰는 목록
  spots: seasonFiles.flatMap((s) => (s.spots || []).map((x) => ({ ...x, seasons: [s.season] }))),
  foods: seasonFiles.flatMap((s) => (s.foods || []).map((x) => ({ ...x, seasons: [s.season] }))),
};

// 데이터의 '/img/…' 경로에 사이트 하위 경로를 붙임
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const asset = (p) => (p && p.startsWith('/') ? BASE + p : p);
export const link = (p) => BASE + p;
