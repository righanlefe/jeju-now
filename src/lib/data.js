// 콘텐츠는 모두 src/data/*.json 에 있고, /admin(관리자 화면)에서 고칩니다.
import site from '../data/site.json';
import festivals from '../data/festivals.json';
import spots from '../data/spots.json';
import foods from '../data/foods.json';
import months from '../data/months.json';
import checklist from '../data/checklist.json';
import places from '../data/places.json';

export const data = {
  site,
  festivals: festivals.items,
  spots: spots.items,
  foods: foods.items,
  months: months.items,
  checklist: checklist.items,
  places: places.items,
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
