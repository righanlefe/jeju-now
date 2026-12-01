// 콘텐츠는 모두 src/data/*.json 에 있고, /admin(관리자 화면)에서 고칩니다.
import site from '../data/site.json';
import festivals from '../data/festivals.json';
import spots from '../data/spots.json';
import foods from '../data/foods.json';
import months from '../data/months.json';
import checklist from '../data/checklist.json';

// 일정 만들기 장소: src/content/places/*.json (관리자 화면에서 장소 하나당 파일 하나)
export function allPlaces() {
  const files = import.meta.glob('../content/places/*.json', { eager: true, import: 'default' });
  return Object.values(files).sort((a, b) => a.region.localeCompare(b.region, 'ko') || a.name.localeCompare(b.name, 'ko'));
}

function placeList() {
  const files = import.meta.glob('../content/places/*.json', { eager: true, import: 'default' });
  return Object.values(files)
    .filter((p) => p.active !== false)                          // '숨기기'한 장소는 빼고
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name, 'ko'));
}

export const data = {
  site,
  festivals: festivals.items,
  spots: spots.items,
  foods: foods.items,
  months: months.items,
  checklist: checklist.items,
  places: placeList(),
};

// 빌드 시점(KST)의 계절 — 스크립트가 꺼진 화면과 검색엔진용 기본값
// 데이터의 '/img/…' 경로에 사이트 하위 경로를 붙임
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const asset = (p) => (p && p.startsWith('/') ? BASE + p : p);
export const link = (p) => BASE + p;

export function seasonOf(m) {
  return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 10 ? '가을' : '겨울';
}
export function kstMonth() {
  return new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;
}
