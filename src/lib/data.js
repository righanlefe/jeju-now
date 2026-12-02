// 콘텐츠는 /admin(관리자 화면)에서 고칩니다. 고치는 주기별로 파일이 나뉘어 있어요.
//   매주   src/data/report.json            이번 주 리포트
//   매월   src/content/festivals/*.json     축제 (하나당 파일 하나)
//          src/content/months/01~12.json    월별 꽃·제철 먹거리·평년 기온
//   계절   src/content/seasons/*.json       봄·여름·가을·겨울 첫 화면·추천 일정·가볼 곳·먹거리·버스투어
//                                           → 날짜에 맞는 계절이 자동으로 보임 (매일 0시 다시 빌드)
//   수시   src/content/places/*.json        관광지·식당·카페 (내 여행 일정 만들기)
//   설정   src/data/site.json, checklist.json
import site from '../data/site.json';
import report from '../data/report.json';
import checklist from '../data/checklist.json';

const load = (files) => Object.values(files);
const seasonFiles = load(import.meta.glob('../content/seasons/*.json', { eager: true, import: 'default' }));
const monthFiles = load(import.meta.glob('../content/months/*.json', { eager: true, import: 'default' })).sort((a, b) => a.month - b.month);
const festivalFiles = load(import.meta.glob('../content/festivals/*.json', { eager: true, import: 'default' }))
  .filter((f) => f.active !== false)
  .sort((a, b) => a.start.localeCompare(b.start));
const placeFiles = load(import.meta.glob('../content/places/*.json', { eager: true, import: 'default' }));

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
  festivals: festivalFiles,
  months: monthFiles,
  checklist: checklist.items,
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
