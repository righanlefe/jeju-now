// 내 여행 일정 만들기
// 1) 날짜·비행기·박마다 숙소 → 2) 누구와·속도·날짜별 컨셉 → 3) 추천 일정(전체 보기) → 4) 하루씩 다듬기
// 하루 = 구경할 곳(속도에 따라 3~5곳) + 점심 · 카페 · 저녁 칸
// 장소 데이터: src/content/places/*.json — kind: sight(구경) | meal(식사 지역) | cafe(카페)
//
// 추천 순서
//  ① 날짜별 지역: 섬을 7개 지역으로 나누고, 전날 숙소 → 그날 지역 → 그날 숙소 이동이 짧고
//     그날 컨셉·동행에 맞는 곳이 많은 지역을 고른다 (모든 날을 함께 따져 가장 좋은 조합)
//  ② 구경할 곳: 점수 높은 곳부터 하나씩 넣어 보며, 영업시간·입장 마감·배 시간을 지키는
//     가장 짧은 순서(전부 따져 봄)로 정렬한다. 시간이 안 맞으면 넣지 않는다.
//  ③ 점심: 시간표에서 점심때가 되는 자리(앞 장소와 뒤 장소 사이)에서 가장 덜 돌아가는 식당가
//     → 카페는 점심 15분 안 → 저녁(마지막 장소 근처 또는 숙소 근처)

// 여행자가 알아보기 쉽게 방향으로 나눈 6개 지역 + 두 지역을 함께 보는 묶음(서부·동부)
export const AREAS = [
  { name: '제주시', short: '공항·구도심·이호', desc: '공항·구도심·이호·도두·한라수목원', lat: 33.490, lng: 126.520 },
  { name: '서북부', short: '애월·한림·협재', desc: '애월·곽지·협재·한림·새별오름', lat: 33.420, lng: 126.300 },
  { name: '서남부', short: '안덕·대정·모슬포', desc: '오설록·카멜리아힐·산방산·모슬포·가파도·마라도', lat: 33.260, lng: 126.290 },
  { name: '남부', short: '중문·서귀포', desc: '중문·천지연·외돌개·이중섭거리·1100고지', lat: 33.250, lng: 126.500 },
  { name: '동남부', short: '남원·표선·성산', desc: '쇠소깍·위미·표선·가시리·성읍·성산일출봉·섭지코지', lat: 33.380, lng: 126.830 },
  { name: '동북부', short: '조천·구좌·우도', desc: '함덕·김녕·월정·세화·비자림·오름·우도', lat: 33.510, lng: 126.770 },
];
const avg = (xs, k) => xs.reduce((t, x) => t + x[k], 0) / xs.length;
const group = (name, short, members) => { const ms = AREAS.filter((a) => members.includes(a.name)); return { name, short, members, desc: ms.map((a) => a.short).join(' + '), lat: avg(ms, 'lat'), lng: avg(ms, 'lng') }; };
export const AREA_GROUPS = [
  group('서부', '서북부+서남부', ['서북부', '서남부']),
  group('동부', '동북부+동남부', ['동북부', '동남부']),
];
// 지역 고르기 순서 (묶음은 그 지역들 바로 뒤)
export const REGION_OPTIONS = ['제주시', '서북부', '서남부', '서부', '남부', '동남부', '동북부', '동부'];
export const REGIONS = AREAS;   // 예전 이름 (다른 파일 호환)
// 컨셉: '요즘 핫플'은 관리자 화면의 요즘 핫플 목록(src/data/hot.json)에 든 곳
export const CONCEPTS = [
  { name: '요즘 핫플', desc: '요즘 많이 찾는 곳' },
  { name: '꽃', desc: '계절 꽃·정원' },
  { name: '바다', desc: '해변·해안 풍경' },
  { name: '오름·숲', desc: '오름·숲길·폭포·한라산' },
  { name: '야외 액티비티', desc: '승마·카트·해양 체험·유람선' },
  { name: '실내 체험', desc: '전시·박물관·실내 관광지' },
  { name: '먹거리', desc: '제철 음식·시장 먹거리' },
  { name: '카페', desc: '점심 뒤 근처 카페' },
];
const NOT_SIGHT = ['먹거리', '카페'];   // 구경할 곳을 거르는 컨셉이 아님
// 예전 컨셉 이름 → 새 이름 (저장된 일정·공유 링크)
const OLD_CONCEPTS = { '꽃·풍경': ['꽃', '바다', '오름·숲'], '액티비티': ['야외 액티비티', '실내 체험'] };
export const WHO = [
  { key: '', name: '친구·혼자' },
  { key: '연인', name: '연인' },
  { key: '아이', name: '아이와' },
  { key: '부모님', name: '부모님과' },
];
export const PACES = {
  // 9시 출발 기준 곳 수. 늦게 나서면 남은 시간만큼 줄어듦 (capOf)
  relaxed: { name: '여유롭게', desc: '하루 3곳 · 카페는 1시간 쉬어 가기', max: 3, start: 540, end: 1080, rest: true },
  normal: { name: '보통', desc: '하루 4곳', max: 4, start: 540, end: 1140 },
  full: { name: '알차게', desc: '하루 5곳', max: 5, start: 540, end: 1170 },
};
export const STAYS = [
  { key: '', name: '아직 안 정했어요' },
  { key: 'jeju', name: '제주시내·공항 (제주시)', lat: 33.4996, lng: 126.5312 },
  { key: 'aewol', name: '애월 (서북부)', lat: 33.4630, lng: 126.3200 },
  { key: 'hallim', name: '협재·한림 (서북부)', lat: 33.3940, lng: 126.2500 },
  { key: 'daejeong', name: '안덕·대정·모슬포 (서남부)', lat: 33.2450, lng: 126.3000 },
  { key: 'jungmun', name: '중문 (남부)', lat: 33.2500, lng: 126.4120 },
  { key: 'seogwipo', name: '서귀포 시내 (남부)', lat: 33.2500, lng: 126.5600 },
  { key: 'pyoseon', name: '남원·표선 (동남부)', lat: 33.3000, lng: 126.7500 },
  { key: 'seongsan', name: '성산 (동남부)', lat: 33.4600, lng: 126.9200 },
  { key: 'gujwa', name: '구좌·세화 (동북부)', lat: 33.5250, lng: 126.8500 },
  { key: 'hamdeok', name: '함덕·조천 (동북부)', lat: 33.5400, lng: 126.6700 },
];
// 카페가 모여 있는 곳 (반경 3km): 점심을 이 근처에서 먹으면 카페를 붙인다
export const CAFE_ZONES = [
  { name: '도두·이호', lat: 33.505, lng: 126.462 },
  { name: '함덕', lat: 33.543, lng: 126.669 },
  { name: '김녕·월정', lat: 33.556, lng: 126.785 },
  { name: '세화', lat: 33.525, lng: 126.860 },
  { name: '애월', lat: 33.463, lng: 126.310 },
  { name: '협재·금능', lat: 33.393, lng: 126.240 },
  { name: '중문·대포', lat: 33.245, lng: 126.420 },
  { name: '서귀포 원도심', lat: 33.248, lng: 126.563 },
];
export const MAX_PER_DAY = 6;
const AIRPORT = { lat: 33.5066, lng: 126.4929, name: '제주공항' };
const LUNCH_AT = 11 * 60;        // 아침이 이르거나 없으면 11시~12시 점심
const LUNCH_LATE = 13 * 60;      // 아침이 9시 이후면 13시~14시 점심
const LATE_BF = 9 * 60;
const HOTEL_BF_FROM = 7 * 60, HOTEL_BF_TO = 9 * 60 + 30;   // 숙소 조식 시간대
const CAFE_AT = 14 * 60 + 30;    // 점심 없이 카페만 있으면 오후에
const DINNER_AT = 17 * 60 + 30;
const MEAL_MIN = 60;
const LONG_STAY = 150;           // 섬·등산처럼 반나절 (하루 한 곳만)
const CAFE_REACH = 15;           // 카페는 점심 15분 안
const NEAR_AREA = 30;            // 그날 지역 밖이어도 지역 중심에서 30분 안이면 후보
const LUNCH_REACH = 30;          // 점심: 앞 장소에서 30분 안
const LUNCH_DETOUR = 30;         //       동선에서 30분 넘게 더 돌지 않게
const DINNER_REACH = 30;         // 저녁: 마지막 장소에서 30분 안 (관광지 근처)
const HOME_REACH = 20;           //       또는 숙소에서 20분 안 (숙소 근처)
const MAX_LEG = 50;              // 하루 안 구경할 곳 사이 한 번 이동 최대
const SLOTS = { breakfast: '아침', lunch: '점심', cafe: '카페', dinner: '저녁' };
const BREAKFAST_MIN = 40;
const BREAKFAST_REACH = 20;      // 아침: 숙소에서 20분 안 또는 첫 관광지 가는 길 (덜 돌아가는 20분 안)
const RENT_PICKUP = 60;          // 렌터카 받기 (셔틀·수속) 약 1시간
const RENT_RETURN = 30;          // 렌터카 반납·공항 셔틀 약 30분
const AIRPORT_BEFORE = 60;       // 비행기 1시간 전까지 공항
const CHECKIN_MIN = 20;          // 낮에 체크인: 짐 풀고 나오기
const CHECKIN_TIMES = Array.from({ length: 17 }, (_, k) => `${String(14 + (k >> 1)).padStart(2, '0')}:${k % 2 ? '30' : '00'}`);   // 14:00~22:00
const CHECKOUT_DEFAULT = '10:00';   // 체크아웃 = 그날 숙소를 나서는 시각
const CHECKOUT_TIMES = Array.from({ length: 11 }, (_, k) => `${String(7 + (k >> 1)).padStart(2, '0')}:${k % 2 ? '30' : '00'}`);   // 07:00~12:00
const LABELS = { breakfast: '아침', lunch: '점심', cafe: '카페', dinner: '저녁', checkin: '체크인' };
// 하루 곳 수는 무게로 셈: 30분 이하 짧은 곳은 반 곳, 2시간 이상은 한 곳 반
const countOf = (ids, byId) => ids.reduce((t, id) => t + (byId[id]?.stay >= 150 ? 2 : 1), 0);   // 섬·한라산 같은 반나절 코스는 2곳으로

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const kindOf = (p) => p.kind || 'sight';
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const openAt = (p) => (p.hours?.open ? toMin(p.hours.open) : null);
const lastIn = (p) => (p.hours?.last_entry ? toMin(p.hours.last_entry) : p.hours?.close ? toMin(p.hours.close) - Math.min(p.stay || 30, 30) : null);
export const closedOn = (p, date) => !!(date && p.hours?.closed_days?.includes(WD[new Date(date).getUTCDay()]));
const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
export function hoursText(p) {
  const h = p.hours || {};
  const parts = [];
  if (h.open && h.close) parts.push(`${h.open}–${h.close}${h.last_entry ? ` (입장 ${h.last_entry}까지)` : ''}`);
  if (h.closed_days?.length) parts.push(`${h.closed_days.join('·')} 휴무`);
  if (h.note) parts.push(h.note);
  return parts.join(' · ');
}
export function feeText(p) {
  const f = p.fee || {};
  if (f.free) return '무료';
  const parts = [];
  if (f.adult != null && f.adult !== '') parts.push(`어른 ${won(f.adult)}`);
  if (f.child != null && f.child !== '') parts.push(`어린이 ${won(f.child)}`);
  if (f.note) parts.push(f.note);
  return parts.length ? `관람료 ${parts.join(' · ')}` : '';
}
const kmBetween = (a, b) => {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
export const cafeZone = (p) => (p ? CAFE_ZONES.find((z) => kmBetween(z, p) <= 3)?.name || '' : '');
// 직선거리 × 1.4(도로 우회) ÷ 시속 40km, 5분 단위
export function travelMin(a, b) {
  if (!a || !b) return 0;
  return Math.max(5, Math.round((kmBetween(a, b) * 1.4 / 40) * 60 / 5) * 5);
}
// 지역: 관리자 화면에서 정했으면 그 지역, 아니면 좌표로 가장 가까운 지역
const AREA_BY = Object.fromEntries(AREAS.map((a) => [a.name, a]));
const REGION_BY = Object.fromEntries([...AREAS, ...AREA_GROUPS].map((a) => [a.name, a]));
const membersOf = (r) => REGION_BY[r]?.members || [r];
export const regionLabel = (r) => (REGION_BY[r] ? `${r} · ${REGION_BY[r].short}` : r);
export const areaOf = (p) => (AREA_BY[p.area] ? p.area : AREAS.reduce((w, a) => (kmBetween(a, p) < kmBetween(w, p) ? a : w), AREAS[0]).name);

// 가까운 곳부터 차례로 (예전 공유 링크 정렬용)
export function routeOrder(items, start) {
  if (items.length < 2) return items.slice();
  const left = items.slice(), out = [];
  let cur = start;
  if (!cur) { cur = left.reduce((w, p) => (p.lng < w.lng ? p : w), left[0]); out.push(cur); left.splice(left.indexOf(cur), 1); }
  while (left.length) {
    let best = 0;
    left.forEach((p, i) => { if (travelMin(cur, p) < travelMin(cur, left[best])) best = i; });
    cur = left.splice(best, 1)[0]; out.push(cur);
  }
  return out;
}
function permutations(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  a.forEach((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).forEach((r) => out.push([x, ...r])));
  return out;
}
// '다른 추천 보기'용: 같은 조건에서도 조금씩 다르게 (seed 0이면 늘 같은 결과)
const jitter = (seed, key) => {
  if (!seed) return 0;
  let h = 2166136261;
  for (const c of `${seed}:${key}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000 * 2.5;
};

export function createPlanner({ places: allPlaces, hot = [], popular = null, el, getContext, store, asset = (p) => p, tripUrl, onChange = () => {}, kakao = null }) {
  const places = allPlaces.filter((p) => p.active !== false);         // '숨기기'한 장소는 추천하지 않음
  const byId = Object.fromEntries(allPlaces.map((p) => [p.id, p]));   // 옛 공유 링크에 든 숨긴 장소도 읽을 수는 있게
  const AREA = Object.fromEntries(allPlaces.map((p) => [p.id, areaOf(p)]));
  const HOT = new Map(hot.filter((h) => h?.place).map((h) => [h.place, h.note || '']));
  // 인기 관광지 (데이터랩 내국인 관심 관광지, 달마다 순위). 우리 장소면 그 장소의 순위로도 씀
  const POP = popular?.months || {};
  const POP_RANK = Object.fromEntries(Object.entries(POP).map(([m, xs]) => [m, Object.fromEntries(xs.filter((x) => x.place).map((x) => [x.place, x.rank]))]));
  const POP_BOLD = 15, POP_NAMED = 40;   // 1~15위: 지도에 굵은 이름 · 16~40위: 확대하면 이름 · 그 아래: 점
  const conceptsOf = (p) => [...(HOT.has(p.id) ? ['요즘 핫플'] : []), ...(p.concepts || [])];
  const inRegion = (id, r) => membersOf(r).includes(AREA[id]);
  // 지역(묶음이면 가장 가까운 쪽) 중심에서 걸리는 시간
  const awayFrom = (r, p) => Math.min(...membersOf(r).map((a) => travelMin(AREA_BY[a] || REGION_BY[r], p)));
  const fresh = () => ({ concepts: [], region: '', lockRegion: false, ids: [], lunch: '', cafe: '', dinner: '', lunchShop: '', cafeShop: '', dinnerShop: '', start: '', breakfast: '', breakfastShop: '', lunchAt: null, cafeAt: null, cafeFirst: false, fix: {} });
  const okConcepts = (c) => (Array.isArray(c) ? [...new Set(c.flatMap((x) => OLD_CONCEPTS[x] || [x]))].filter((x) => CONCEPTS.some((y) => y.name === x)) : []);
  // 숙소 출발 시각: 30분 단위 7:00~14:00, '' = 9시
  const START_TIMES = Array.from({ length: 15 }, (_, k) => `${String(7 + (k >> 1)).padStart(2, '0')}:${k % 2 ? '30' : '00'}`);
  const okStart = (t) => (START_TIMES.includes(t) && t !== '09:00' ? t : '');
  // 점심·카페 자리를 직접 옮겼으면: 앞에 오는 구경할 곳 수 (null = 알아서)
  const okPin = (v) => (Number.isInteger(v) && v >= 0 && v <= MAX_PER_DAY ? v : null);
  const okPins = (d) => ({ lunchAt: okPin(d?.lunchAt), cafeAt: okPin(d?.cafeAt), cafeFirst: !!d?.cafeFirst });
  // 시간 고정: { 관광지 id 또는 'breakfast'|'lunch'|'cafe'|'dinner': 'HH:MM' } (공연·예약처럼 시각이 정해진 곳)
  const okFix = (f) => Object.fromEntries(Object.entries(f && typeof f === 'object' ? f : {})
    .filter(([k, v]) => typeof k === 'string' && k.length <= 60 && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) && toMin(v) >= 6 * 60).slice(0, 8));
  // 일정 줄(day.ids)에 들어가는 곳: 구경할 곳 + 더 넣은 카페(두 번째 카페부터)
  const STOP_KINDS = ['sight', 'cafe'];
  const okXshop = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => typeof v === 'string' && v && k.length <= 60).map(([k, v]) => [k, v.slice(0, 60)]).slice(0, 8));
  const isXcafe = (id) => !!byId[id] && kindOf(byId[id]) === 'cafe';
  const MAX_CAFES = 10;   // 카페 투어: 하루에 더 넣을 수 있는 카페 수 (관광지 수와 따로)
  const nSights = (d) => d.ids.filter((id) => !isXcafe(id)).length;
  // 같은 카페 거리 안의 가게도 따로따로 넣을 수 있게 가게마다 일정용 장소를 만듦
  function shopStop(did, name) {
    const d = byId[did];
    if (!d || !name) return null;
    const id = `s:${did}#${name}`;
    if (byId[id]) return byId[id];
    const sh = shopsOf(did).find((x) => x.name === name);
    const p = { ...d, id, name: `${name} (${d.name})`, shop: name, base: did, shops: [], text: sh?.text || d.text || '' };
    byId[id] = p; AREA[id] = AREA[did];
    return p;
  }
  const okStopId = (x) => (typeof x !== 'string' ? '' : x.startsWith('s:') ? (shopStop(...x.slice(2).split('#'))?.id || '') : x);
  const okSlot = (id, kind) => (byId[id] && kindOf(byId[id]) === kind ? id : '');
  // 식당가(점심·저녁)·카페 거리 안에서 고른 실제 가게: 그 동네에 있는 가게 이름만
  const shopsOf = (id) => (byId[id]?.shops || []).filter((x) => x && x.name);
  function fixShops(d) { ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((k) => { if (!shopsOf(d[k]).some((x) => x.name === d[k + 'Shop'])) d[k + 'Shop'] = ''; }); }
  const saved = store.get('jeju-plan') || {};
  // 숙소를 이름으로 찾아 고른 곳 (카카오맵): { 'h:<id>': { key, name, lat, lng, addr, url } }
  const okStayExt = (o) => Object.fromEntries(Object.values(o && typeof o === 'object' ? o : {}).filter((x) => x && /^h:\w+$/.test(x.key) && x.name && Number.isFinite(+x.lat) && Number.isFinite(+x.lng) && +x.lat > 33 && +x.lat < 33.7 && +x.lng > 126 && +x.lng < 127.1)
    .slice(0, 12).map((x) => [x.key, { key: x.key, name: String(x.name).slice(0, 60), lat: +x.lat, lng: +x.lng, addr: String(x.addr || '').slice(0, 120), url: String(x.url || '').slice(0, 200) }]));
  let stayExt = okStayExt(saved.stayExt);
  const okStay = (k) => (STAYS.some((s) => s.key === k) || stayExt[k] ? k : '');
  let state = Object.assign({ days: [], active: 0, nDays: 3, showAll: false, indoor: false, cafeAfter: true, cafe: false, must: [], ext: [], rent: true, breakfast: true, stays: [], checkin: [], checkout: [], arrive: '09:00', depart: '19:00', who: '', pace: 'normal', seed: 0, made: false }, saved);
  state.stayExt = stayExt;
  if (!Array.isArray(state.stays)) state.stays = [];
  if (saved.stay && !state.stays.length) state.stays = Array(6).fill(okStay(saved.stay));      // 예전 저장값(숙소 하나)
  state.stays = state.stays.map(okStay);
  // 밤마다 체크인 희망 시각('' = 일정 마치고)·체크아웃 시각
  const okIn = (t) => (CHECKIN_TIMES.includes(t) ? t : '');
  const okOut = (t) => (CHECKOUT_TIMES.includes(t) ? t : CHECKOUT_DEFAULT);
  state.checkin = (Array.isArray(state.checkin) ? state.checkin : []).map(okIn);
  state.checkout = (Array.isArray(state.checkout) ? state.checkout : []).map(okOut);
  state.hotelbf = (Array.isArray(state.hotelbf) ? state.hotelbf : []).map((x) => (x ? 1 : 0));   // k박 숙소에 조식이 있으면 k+1일차 아침은 숙소에서
  // ── 꼭 가고 싶은 곳 ──
  // { key, id, name, lat, lng, kind: sight|meal|cafe, shop?, addr?, url? }
  // 우리 장소는 id 그대로, 식당가 안 가게는 식당가 id + 가게 이름,
  // 카카오 검색 결과는 'k:카카오id'로 임시 장소를 만들어 일정 계산에 그대로 씀 (추천 목록에는 안 나옴)
  const MUST_MAX = 20;
  const EMPTY_HOURS = { open: '', close: '', last_entry: '', closed_days: [], note: '' };
  function extPlace(m) {
    if (byId[m.id]) return byId[m.id];
    const p = { id: m.id, name: m.name, kind: m.kind, lat: m.lat, lng: m.lng, stay: m.kind === 'sight' ? 60 : m.kind === 'cafe' ? 40 : 60,
      hours: EMPTY_HOURS, fee: { free: false, adult: null, child: null, note: '' }, address: m.addr || '', url: m.url || '', ext: true,
      concepts: [], months: [], good_for: [], market_days: [], text: m.cat || '' };
    byId[p.id] = p; AREA[p.id] = areaOf(p);
    return p;
  }
  const okItems = (a, max) => (Array.isArray(a) ? a : [])
    .filter((m) => m && m.key && m.id && m.name && Number.isFinite(+m.lat) && Number.isFinite(+m.lng) && ['sight', 'meal', 'cafe'].includes(m.kind) && (byId[m.id] || /^k:t?\d+$/.test(m.id)))
    .map((m) => ({ key: String(m.key), id: String(m.id), name: String(m.name), lat: +m.lat, lng: +m.lng, kind: m.kind, ...(m.shop ? { shop: String(m.shop) } : {}), ...(m.addr ? { addr: String(m.addr) } : {}), ...(m.url ? { url: String(m.url) } : {}), ...(m.cat ? { cat: String(m.cat) } : {}) }))
    .filter((m, k, a) => a.findIndex((x) => x.key === m.key) === k).slice(0, max);
  const okMust = (a) => okItems(a, MUST_MAX);
  // 다듬기에서 검색해 넣은 카카오 장소 (일정 칸이 'k:…' id를 가리킴)
  const okExt = (a) => okItems(a, 80).filter((m) => m.id.startsWith('k:'));
  function useExt(it) {
    if (!it?.id?.startsWith('k:')) return it && byId[it.id];
    const m = okExt([it])[0];
    if (!m) return null;
    if (!state.ext.some((x) => x.key === m.key)) state.ext = [...state.ext, m];
    return extPlace(m);
  }
  state.must = okMust(state.must);
  state.must.forEach(extPlace);
  state.ext = okExt(state.ext);
  state.ext.forEach(extPlace);
  state.cafe = !!state.cafe;
  if (!PACES[state.pace]) state.pace = 'normal';
  if (!WHO.some((w) => w.key === state.who)) state.who = '';
  state.days = (state.days || []).map((d) => ({
    concepts: okConcepts(d.concepts).length ? okConcepts(d.concepts) : okConcepts(state.concepts),
    region: REGION_BY[d.region] ? d.region : '', lockRegion: !!d.lockRegion && !!REGION_BY[d.region],
    ids: (d.ids || []).map(okStopId).filter((id) => byId[id] && STOP_KINDS.includes(kindOf(byId[id]))), xshop: okXshop(d.xshop),
    lunch: okSlot(d.lunch, 'meal'), cafe: okSlot(d.cafe, 'cafe'), dinner: okSlot(d.dinner, 'meal'),
    lunchShop: d.lunchShop || '', cafeShop: d.cafeShop || '', dinnerShop: d.dinnerShop || '', start: okStart(d.start),
    breakfast: okSlot(d.breakfast, 'meal'), breakfastShop: d.breakfastShop || '', ...okPins(d), fix: okFix(d.fix),
  }));
  state.days.forEach((d) => { if (!d.region && d.ids.length) d.region = AREA[d.ids[0]]; });   // 예전 4개 지역 이름 → 새 지역
  state.days.forEach((d) => fixShops(d));
  let fixOpen = '';
  let cafeAdd = false;
  let routeCheck = false;   // 다듬기에서 순서·장소를 직접 바꾼 뒤: 동선이 꼬였으면 '가장 짧은 순서로' 안내   // 먹을 곳 > 카페: 고르면 첫 카페를 바꾸지 않고 하나 더 넣기
  // 다듬기 '바꾸기'에서 이름으로 찾기
  const dsw = { q: '', res: null, busy: false, seq: 0, items: new Map(), for: '' };   // 다듬기에서 시간 고정 칸을 연 곳 (관광지 id 또는 식사 칸)
  let undo = null, swapOpen = '', dirty = false, lastRecDay = -1, reroll = [], areaNote = null, sideTab = 'rec';   // areaNote: 지역을 바꾼 뒤 꼭 가고 싶은 곳 안내 {k, html}
  const mealFocus = () => (SLOTS[state.mealFocus] ? state.mealFocus : 'lunch');
  // 오른쪽에 가게를 보여 줄 동네: 그 칸에 고른 곳, 없으면 가장 덜 돌아가는 곳
  const shownDistrict = (k, i, ctx, day) => day[k] || slotOptions(k, i, ctx, day, 1)[0]?.p.id || '';
  const save = () => store.set('jeju-plan', state);
  const pace = () => PACES[state.pace] || PACES.normal;
  // 카페: 여유롭게는 늘 넣고 1시간 쉬어 감
  const cafeOn = () => state.cafe;   // '점심 뒤 카페도 추천'을 고른 경우 (꼭 가고 싶은 카페는 그날 칸에 바로 들어감)
  const cafeStay = (p) => Math.max(p?.stay || 40, pace().rest ? 60 : 0);
  const stayPt = (k) => STAYS.find((s) => s.key === state.stays[k] && s.lat) || state.stayExt[state.stays[k]] || null;
  const fit = (p, m) => !p.months?.length || p.months.includes(m);
  const anyPlan = () => state.days.some((d) => d.ids.length || d.breakfast || d.lunch || d.cafe || d.dinner);

  function ensureDays(n) {
    while (state.days.length < n) state.days.push(fresh());
    if (state.days.length > n) state.days.length = n;
    if (state.active >= n) state.active = 0;
    while (state.stays.length < Math.max(0, n - 1)) state.stays.push(state.stays.at(-1) || '');
    while (state.checkin.length < state.stays.length) state.checkin.push('');
    while (state.checkout.length < state.stays.length) state.checkout.push(CHECKOUT_DEFAULT);
    while (state.hotelbf.length < state.stays.length) state.hotelbf.push(0);
  }

  // ── 하루의 시작·끝 ──
  // 가게를 골랐으면 '가게 (동네)'로 보여 줌 (위치·시간 계산은 동네 기준)
  const withShop = (p, shop) => (p && shop ? { ...p, name: `${shop} (${p.name})`, shop } : p);
  const pickupMin = () => (state.rent ? RENT_PICKUP : 30);
  // 숙소를 옮기는 날: i일차 밤 숙소에 처음 드는 날이면 체크인, 전날 숙소를 떠나는 날이면 체크아웃 (연박이면 없음)
  const sameStay = (a, b) => !!state.stays[a] && state.stays[a] === state.stays[b];
  const checkinOf = (i, n) => (i < n - 1 && stayPt(i) && !(i > 0 && sameStay(i, i - 1)) ? { at: state.checkin[i] ? toMin(state.checkin[i]) : null, p: stayPt(i) } : null);
  const checkoutOf = (i, n) => (i > 0 && stayPt(i - 1) && (i === n - 1 || !sameStay(i, i - 1)) ? toMin(state.checkout[i - 1] || CHECKOUT_DEFAULT) : null);
  const hasHotelBf = (i) => i > 0 && !!state.stays[i - 1] && !!state.hotelbf[i - 1];
  function hotelBf(i, b, day) {
    if (!hasHotelBf(i) || b.first || !b.from || day.breakfast) return null;
    const at = Math.min(HOTEL_BF_TO, Math.max(HOTEL_BF_FROM, Math.floor((b.start - 60) / 10) * 10));
    return b.start - at >= 30 ? at : null;   // 7시 반 전에 나서면 조식 없이
  }
  function bounds(i, n) {
    const P = pace(), first = i === 0, last = i === n - 1;
    const start = first ? toMin(state.arrive) + pickupMin() : state.days[i]?.start ? toMin(state.days[i].start) : P.start;   // 첫날은 도착 후 렌터카 받기(1시간)·짐 찾기(30분), 그 뒤는 숙소 출발 시각
    const end = last ? toMin(state.depart) - AIRPORT_BEFORE - (state.rent ? RENT_RETURN : 0) : P.end;   // 마지막 날: 비행기 1시간 전 공항, 렌터카면 반납 30분 더 일찍
    const from = first ? AIRPORT : stayPt(i - 1);
    const to = last ? AIRPORT : stayPt(i);
    // 그날 갈 곳 수: 9시~하루 끝 기준 곳 수를 실제로 쓸 수 있는 시간에 비례해 (보통 기준 10시 반까지는 그대로, 11시·13시 출발이면 3곳)
    const out = first ? null : checkoutOf(i, n);
    const st = out != null ? out : start;       // 체크아웃하는 날은 체크아웃 시각에 숙소를 나섬 (연박한 다음 날은 고른 출발 시각)
    const cap = Math.max(0, Math.min(P.max, Math.floor(P.max * (end - st) / (P.end - P.start) + 0.6)));
    return { start: st, end, from, to, first, last, cap, checkin: checkinOf(i, n), checkout: out };
  }

  // ── 시간표: 구경할 곳 사이에 점심 → 카페, 마지막에 저녁 ──
  // 점심·카페가 '*'이면 자리만 잡아 둔 것 (앞 장소에서 그대로 먹는다고 보고 시간만 계산)
  function timeline(i, n, day = state.days[i]) {
    const b = bounds(i, n);
    const rows = [];
    let t = b.start, prev = b.from;
    let lunchDone = !day.lunch, cafeDone = !day.cafe;
    const fx = day.fix || {}, fixAt = (tok) => (fx[tok] ? toMin(fx[tok]) : null);
    const fixL = !!day.lunch && fixAt('lunch') != null, fixC = !!day.cafe && fixAt('cafe') != null;
    const pinL = !!day.lunch && day.lunchAt != null && !fixL, pinC = !!day.cafe && day.cafeAt != null && !fixC;
    const getP = (id, kind) => (id === '*' ? { ...(prev || REGION_BY[day.region] || AIRPORT), id: '*', name: '', stay: kind === 'cafe' ? cafeStay() : kind === 'breakfast' ? BREAKFAST_MIN : MEAL_MIN, hours: {}, placeholder: kind === 'cafe' ? 5 : 15 } : withShop(byId[id], day[kind + 'Shop']));
    const visit = (p, kind, extra = false) => {
      const move = p.placeholder ? p.placeholder : !prev ? 0 : travelMin(prev, p);
      let arrive = t + move, wait = 0, hold = 0, miss = 0;
      const fixed = kind === 'checkin' ? null : fixAt(kind === 'sight' || extra ? p.id : kind);
      if (fixed != null) { if (arrive < fixed) { hold = fixed - arrive; arrive = fixed; } else miss = arrive - fixed; }   // 고정 시각까지 기다림 (늦으면 miss)
      else if (kind === 'dinner') arrive = Math.max(arrive, DINNER_AT);
      else if (kind === 'lunch') arrive = Math.max(arrive, pinL ? Math.min(11 * 60, lunchFrom) : lunchFrom);
      if (kind === 'checkin') arrive = Math.max(arrive, b.checkin.at);   // 점심은 11:30부터 (직접 옮겼으면 11시부터)
      const op = openAt(p);
      if (op != null && arrive < op) { wait = op - arrive; arrive = op; }   // 문 열 때까지 기다림
      const li = lastIn(p);
      const late = li != null && arrive > li;
      const stay = kind === 'sight' ? p.stay : kind === 'checkin' ? CHECKIN_MIN : kind === 'cafe' ? cafeStay(p) : kind === 'breakfast' ? BREAKFAST_MIN : MEAL_MIN;
      rows.push({ p, kind, move, arrive, leave: arrive + stay, wait, late, hold, miss, fixed, extra });
      t = rows.at(-1).leave; prev = p;
    };
    const doLunch = () => { visit(getP(day.lunch, 'lunch'), 'lunch'); lunchDone = true; if (!cafeDone && !pinC && !fixC) { visit(getP(day.cafe, 'cafe'), 'cafe'); cafeDone = true; } };
    const doCafe = () => { visit(getP(day.cafe, 'cafe'), 'cafe'); cafeDone = true; };
    // 체크인 희망 시각이 지나면 그 자리에서 숙소에 들러 짐을 풂 (점심·카페 다음)
    let inDone = !b.checkin || b.checkin.at == null;
    const checkin = () => { if (!inDone && lunchDone && cafeDone && t + travelMin(prev, b.checkin.p) >= b.checkin.at - 30) {   // 30분 안쪽이면 희망 시각까지 기다렸다 체크인
       visit({ ...b.checkin.p, id: '@stay', stay: CHECKIN_MIN, hours: {} }, 'checkin'); inDone = true; } };
    // 알아서: 11:30이 지난 첫 자리에 점심 → 바로 카페
    const slots = () => {
      if (!lunchDone && !pinL && !fixL && t >= lunchFrom - 30) doLunch();   // 점심 시간대 30분 전부터는 다음 곳 대신 점심 (잠깐 기다려도 시간대 안에)
      if (lunchDone && !cafeDone && !pinC && !fixC && !day.lunch && t >= CAFE_AT) doCafe();
    };
    // 시간을 고정한 점심·카페: 다음 곳을 들렀다 가면 고정 시각에 늦으면 지금 감 (일찍 도착하면 기다림)
    const due = (next) => {
      [['lunch', fixL, () => lunchDone, doLunch], ['cafe', fixC, () => cafeDone, doCafe]].forEach(([kind, on, done, go]) => {
        if (!on || done()) return;
        const m = getP(day[kind], kind), est = t + (prev ? travelMin(prev, next) : 0) + next.stay + travelMin(next, m);
        if (est > fixAt(kind) + 10) go();
      });
    };
    // 직접 옮긴 자리: k번째 구경할 곳 앞
    const pinned = (k, len) => {
      const toks = [];
      if (pinL && !lunchDone && Math.min(day.lunchAt, len) === k) toks.push('lunch');
      if (pinC && !cafeDone && Math.min(day.cafeAt, len) === k) toks.push('cafe');
      if (day.cafeFirst) toks.reverse();
      toks.forEach((x) => (x === 'lunch' ? lunchDone || doLunch() : cafeDone || doCafe()));
    };
    // 점심 시간대: 아침(숙소 조식 또는 체크아웃 뒤 바깥 아침)이 9시 전이거나 없으면 11시~, 9시 이후면 13시~
    const hbf = hotelBf(i, b, day);
    let lunchFrom = LUNCH_AT;
    if (day.breakfast) visit(getP(day.breakfast, 'breakfast'), 'breakfast');
    const bfAt = day.breakfast ? rows[0].arrive : hbf;
    if (bfAt != null && bfAt >= LATE_BF) lunchFrom = LUNCH_LATE;
    const len = day.ids.length;
    day.ids.forEach((id, k) => { pinned(k, len); due(byId[id]); slots(); checkin(); if (isXcafe(id)) visit(withShop(byId[id], day.xshop?.[id]), 'cafe', true); else visit(byId[id], 'sight'); });
    pinned(len, len);
    slots();
    if (!lunchDone) doLunch();
    if (!cafeDone) doCafe();
    checkin();
    if (day.dinner) visit(withShop(byId[day.dinner], day.dinnerShop), 'dinner');
    const home = b.to && prev ? (prev.id === '@stay' ? 0 : travelMin(prev, b.to)) : 0;
    return { rows, b, hotelBf: hbf, lunchFrom, finish: t + home, home, checkedIn: rows.some((r) => r.kind === 'checkin'), drive: rows.reduce((s, r) => s + r.move, 0) + home };
  }
  // 점심·카페·구경할 곳의 순서 (아침·저녁 빼고, 일정에 보이는 그대로)
  const seqOf = (tl) => tl.rows.filter((r) => r.kind === 'sight' || r.kind === 'lunch' || r.kind === 'cafe').map((r) => (r.kind === 'sight' || r.extra ? r.p.id : r.kind));
  // 순서를 바꾼 뒤 저장: 점심·카페가 움직였으면 그 자리를 고정
  function applySeq(day, seq, pin) {
    day.ids = seq.filter((x) => x !== 'lunch' && x !== 'cafe');
    if (!pin) return;
    const at = (x) => seq.slice(0, seq.indexOf(x)).filter((y) => y !== 'lunch' && y !== 'cafe').length;
    day.lunchAt = seq.includes('lunch') ? at('lunch') : null;
    day.cafeAt = seq.includes('cafe') ? at('cafe') : null;
    day.cafeFirst = seq.includes('lunch') && seq.includes('cafe') && seq.indexOf('cafe') < seq.indexOf('lunch');
  }
  // 시간이 맞는가: 입장 마감·긴 대기·배 시간·점심 너무 늦음·하루 끝
  function feasible(tl) {
    const sights = tl.rows.filter((r) => r.kind === 'sight');
    if (sights.some((r) => r.late || r.wait > 30 || (r.p.ferry && r.arrive > 12 * 60))) return false;
    const lunch = tl.rows.find((r) => r.kind === 'lunch');
    if (lunch && lunch.fixed == null && lunch.arrive > Math.max(14 * 60, tl.lunchFrom + 90)) return false;   // 늦은 점심(13시~)은 14시 반까지
    if (tl.rows.some((r) => r.miss > 10)) return false;   // 고정 시각에 늦음
    const endRow = tl.rows.filter((r) => r.kind !== 'dinner').at(-1);
    if (!endRow) return true;
    return endRow.leave + (tl.b.last ? travelMin(endRow.p, AIRPORT) : 0) <= tl.b.end;
  }
  // 정한 곳들을 시간이 맞는 가장 짧은 순서로 (5곳까지 모든 순서를 따져 봄)
  function bestOrder(i, n, day, ids) {
    const lists = ids.length <= 6 ? permutations(ids) : [routeOrder(ids.map((id) => byId[id]), bounds(i, n).from).map((p) => p.id)];
    let best = null;
    for (const order of lists) {
      const tl = timeline(i, n, { ...day, ids: order });
      if (!feasible(tl)) continue;
      const score = tl.drive + tl.rows.reduce((x, r) => x + 0.3 * r.hold + (r.extra && r.arrive < 11 * 60 ? 40 : 0), 0);   // 고정 시각까지 오래 비는 순서, 이른 아침 카페는 덜
      if (!best || score < best.score) best = { ids: order, drive: tl.drive, score };
    }
    return best;
  }

  // 가장 덜 늦는 순서 (시간 고정 때문에 맞는 순서가 없을 때): 늦는 시간 × 5 + 운전
  function leastLate(i, n, day, ids) {
    if (ids.length > 6) return null;
    let best = null;
    for (const order of permutations(ids)) {
      const tl = timeline(i, n, { ...day, ids: order });
      const score = tl.rows.reduce((x, r) => x + r.miss * 5 + r.hold * 0.3, 0) + tl.drive;
      if (!best || score < best.score) best = { ids: order, score };
    }
    return best;
  }
  const rowName = (r) => (r.kind === 'sight' ? r.p.name : `${LABELS[r.kind]}(${r.p.name || '식당'})`);
  const rowJ = (r, a, b) => (r.kind === 'sight' ? josa(r.p.name, a, b) : `${rowName(r)}${josa(LABELS[r.kind], a, b).slice(LABELS[r.kind].length)}`);
  // 시간 고정 안내: 늦는 곳, 오래 비는 시간, 고정 때문에 꼬인 동선 → 다른 날로 옮기거나 바꾸라고
  function fixAdvice(i, n, tl) {
    const day = state.days[i], fx = day.fix || {};
    if (!Object.keys(fx).length) return [];
    const out = [], fixedRows = tl.rows.filter((r) => r.fixed != null);
    if (!fixedRows.length) return [];
    // 이동이 가장 긴 고정 안 한 곳 = 꼬이는 부분
    const worst = tl.rows.filter((r) => r.fixed == null && r.kind === 'sight').sort((a, b) => b.move - a.move)[0];
    fixedRows.filter((r) => r.miss > 10).forEach((r) => {
      const before = tl.rows.slice(0, tl.rows.indexOf(r)).filter((x) => x.kind === 'sight' && x.fixed == null);
      const cut = before.sort((a, b) => b.move + b.leave - b.arrive - (a.move + a.leave - a.arrive))[0];
      out.push(`${rowJ(r, '을', '를')} ${hhmm(r.fixed)}에 고정했는데 ${hhmm(r.arrive)}에 도착해요(${r.miss}분 늦음). '가장 짧은 순서로'를 눌러 보고, 그래도 늦으면 ${cut ? `그 앞의 ${josa(cut.p.name, '을', '를')} 다른 날로 옮기거나 빼 주세요` : '고정 시각을 늦추거나 다른 날로 옮겨 주세요'}.`);
    });
    fixedRows.filter((r) => r.hold >= 60).forEach((r) => out.push(`${rowName(r)} 고정 시각(${hhmm(r.fixed)})까지 ${r.hold}분이 비어요. 근처 관광지를 하나 더 넣거나 '가장 짧은 순서로'를 눌러 보세요.`));
    // 고정 시각은 지켰지만 그 때문에 다른 곳의 시간(입장 마감·배 시간·문 여는 시각)이 안 맞음
    if (!out.length && !feasible(tl)) {
      const bad = tl.rows.filter((r) => r.fixed == null && r.kind === 'sight' && (r.late || r.wait > 30 || (r.p.ferry && r.arrive > 12 * 60)));
      if (bad.length) out.push(`고정한 시각에 맞추면 ${bad.map((r) => r.p.name).join('·')}의 시간이 맞지 않아요. ${josa(bad[0].p.name, '을', '를')} 다른 날로 옮기거나 다른 관광지로 바꿔 보세요.`);
    }
    // 고정이 없을 때보다 운전이 많이 늘면 동선이 꼬인 것
    if (!out.length && day.ids.length >= 2 && worst) {
      const free = bestOrder(i, n, { ...day, fix: {} }, day.ids);
      const extra = free ? tl.drive - timeline(i, n, { ...day, fix: {}, ids: free.ids }).drive : 0;
      if (extra >= 40 || worst.move > 60) {
        const prevRow = tl.rows[tl.rows.indexOf(worst) - 1];
        out.push(`시간 고정 때문에 동선이 꼬여요${extra >= 40 ? `(고정이 없을 때보다 운전 약 ${extra}분 더)` : ''}. ${prevRow ? `${prevRow.p.name || LABELS[prevRow.kind]} → ` : ''}${worst.p.name} 이동이 약 ${worst.move}분이에요. ${josa(worst.p.name, '을', '를')} 다른 날로 옮기거나 ${fixedRows[0].p.name || '고정한 곳'} 근처 관광지로 바꿔 보세요.`);
      }
    }
    return out;
  }
  function warnings(i, n, tl, ctx) {
    const d = state.days[i], out = [];
    const date = ctx.days[i]?.date;
    tl.rows.forEach((r) => {
      if (closedOn(r.p, date)) out.push(`${josa(r.p.name, '은', '는')} ${WD[new Date(date).getUTCDay()]}요일 휴무예요. 다른 날로 옮기거나 빼 주세요.`);
      if (r.late) out.push(`${r.p.name} 입장 마감(${r.p.hours.last_entry || r.p.hours.close})이 지나서 도착해요. 순서를 앞으로 옮겨 보세요.`);
      if (r.wait >= 30) out.push(`${josa(r.p.name, '은', '는')} ${r.p.hours.open}에 문을 열어요. ${r.wait}분 기다려야 해서 순서를 바꾸면 좋아요.`);
      const morning = r === tl.rows[0] || (tl.rows[0].kind === 'breakfast' && r === tl.rows[1]);   // 숙소(아침 먹은 곳) → 첫 장소
      if (r.kind === 'checkin' && r.move > 45) out.push(`체크인하러 숙소까지 차로 약 ${r.move}분 돌아가요. 묵는 곳의 체크인을 '일정 마치고'로 바꾸면 동선이 짧아져요.`);
      else if (r.move > 60 && !(r.kind === 'dinner' && tl.b.to && !tl.b.last && travelMin(r.p, tl.b.to) <= 20)) out.push(morning && tl.b.from && !tl.b.first ? `숙소${tl.rows[0].kind === 'breakfast' && r !== tl.rows[0] ? '(아침 먹은 곳)' : ''}에서 ${r.p.name}까지 차로 약 ${r.move}분이에요. 조금 일찍 출발하면 좋아요.` : `${r.p.name}까지 이동이 약 ${r.move}분이에요. 먼 곳은 다른 날로 나누면 좋아요.`);
      if (r.p.ferry && r.kind === 'sight' && r.arrive > 12 * 60) out.push(`${josa(r.p.name, '은', '는')} 배 시간 때문에 오전에 가는 게 좋아요.`);
      if (date && r.p.market_days?.length) {
        const dd = new Date(date).getUTCDate();
        if (!r.p.market_days.includes(dd % 10)) out.push(`${josa(r.p.name, '은', '는')} ${dd}일에 열리지 않아요 (끝자리 ${r.p.market_days.join('·')}일만).`);
      }
      if (r.p.market_days?.length && r.kind === 'dinner') out.push(`${josa(r.p.name, '은', '는')} 오후에 문을 닫는 곳이 많아요. 점심으로 옮겨 보세요.`);
      if ((state.who === '아이' || state.who === '부모님') && r.p.walk === 'hard') out.push(`${josa(r.p.name, '은', '는')} 오르막·계단이 많아요. ${state.who === '아이' ? '아이' : '부모님'}와 함께라면 무리일 수 있어요.`);
    });
    out.push(...fixAdvice(i, n, tl));
    if (d.ids.filter((id) => byId[id].stay >= LONG_STAY).length > 1) out.push('반나절 걸리는 곳(섬·등산)이 두 곳이에요. 하루에 한 곳만 넣는 게 좋아요.');
    const sights = tl.rows.filter((r) => r.kind !== 'dinner');
    const endAt = sights.length ? sights.at(-1).leave : tl.b.start;
    if (tl.b.last && sights.length && endAt + travelMin(sights.at(-1).p, AIRPORT) > tl.b.end) out.push(`출발 비행기(${state.depart})에 빠듯해요. 한 곳을 빼거나 공항 가까운 곳으로 바꿔 보세요.`);
    else if (!tl.b.last && endAt > tl.b.end + 30) out.push(`마지막 일정이 ${hhmm(endAt)}에 끝나요. 한 곳을 빼거나 다른 날로 옮겨 보세요.`);
    return out;
  }

  // ── 구경할 곳 점수 ──
  function baseScore(p, ctx, i, day) {
    let s = p.months?.length && p.months.includes(ctx.month) ? 3 : 1;
    s += 2 * conceptsOf(p).filter((c) => day.concepts.includes(c)).length;
    if (HOT.has(p.id)) s += 1;
    const pr = POP_RANK[ctx.month]?.[p.id];
    if (pr) s += pr <= POP_BOLD ? 1.5 : pr <= POP_NAMED ? 0.75 : 0.3;
    if (state.who && (p.good_for || []).includes(state.who)) s += 2;
    if (state.who === '연인' && cafeZone(p)) s += 0.5;
    if (state.indoor && p.indoor) s += 2;
    // 잠깐 들르는 곳보다 머물 만한 곳을 조금 위로. 단 '알차게'는 여러 곳을 보도록 오래 머무는 곳(80분+)을 조금 아래로
    s += state.pace === 'full' ? ((p.stay || 30) >= 80 ? -0.6 : 0.3) : Math.min(p.stay || 30, 90) / 90;
    return s + jitter(state.seed, `${i}:${p.id}`);
  }
  const usedIds = (except = -1) => new Set(state.days.flatMap((d, k) => (k === except ? [] : [...d.ids, d.breakfast, d.lunch, d.cafe, d.dinner])).filter(Boolean));
  // 그날 갈 수 있는 곳 (컨셉·동행·실내·휴무·제철)
  function eligible(p, ctx, i, day, loose = false) {
    if (kindOf(p) !== 'sight' || !fit(p, ctx.month) || closedOn(p, ctx.days[i]?.date)) return false;
    if (state.indoor && !p.indoor) return false;
    if ((state.who === '아이' || state.who === '부모님') && p.walk === 'hard') return false;
    const cs = day.concepts.filter((c) => !NOT_SIGHT.includes(c));
    return loose || state.indoor || !cs.length || conceptsOf(p).some((c) => cs.includes(c));
  }
  // 추천 목록: 그날 지역(+30분 안의 가까운 곳), 지역 중심에서 멀수록 뒤로
  function candidates(ctx, i, day, all = false, loose = false) {
    const used = usedIds();
    const c = REGION_BY[day.region];
    return places
      .filter((p) => eligible(p, ctx, i, day, loose))
      .map((p) => {
        const away = c ? awayFrom(day.region, p) : 0;
        const inArea = !c || inRegion(p.id, day.region);
        return { p, s: baseScore(p, ctx, i, day) - away / 20 - (inArea ? 0 : 1.5), used: used.has(p.id), inArea, near: inArea || away <= NEAR_AREA };
      })
      .filter((x) => all || x.near)
      .sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name, 'ko'));
  }

  // ── 점심·카페·저녁 후보: 그 칸이 놓일 자리(앞 장소와 뒤 장소 사이)에서 가장 덜 돌아가는 순 ──
  function slotPlace(kind, i, n, day) {
    const test = { ...day, [kind]: '*' };
    if (kind === 'breakfast') {                   // 아침: 숙소(첫날은 공항) → 첫 장소 사이
      const tl = timeline(i, n, { ...day, breakfast: '' });
      return { prev: tl.b.from || REGION_BY[day.region], next: tl.rows[0]?.p || REGION_BY[day.region] || tl.b.to };
    }
    if (kind === 'cafe' && day.lunch) {           // 카페: 점심 바로 뒤
      const tl = timeline(i, n, test);
      const k = tl.rows.findIndex((r) => r.kind === 'cafe');
      const nx = tl.rows.slice(k + 1).find((r) => r.kind === 'sight')?.p || tl.b.to;
      return { prev: byId[day.lunch], next: nx };
    }
    if (kind === 'dinner') {
      const tl = timeline(i, n, { ...day, dinner: '' });
      return { prev: tl.rows.at(-1)?.p || tl.b.from, next: tl.b.to };
    }
    const tl = timeline(i, n, test);
    const k = tl.rows.findIndex((r) => r.kind === kind);
    const prev = tl.rows.slice(0, k).filter((r) => !r.p.placeholder).at(-1)?.p || tl.b.from || REGION_BY[day.region];
    const next = tl.rows.slice(k + 1).find((r) => !r.p.placeholder && r.kind === 'sight')?.p || tl.b.to;
    return { prev, next };
  }
  // 실제로 들를 만한 거리만: 점심은 앞 장소에서 30분·덜 돌아가는 30분 안, 카페는 15분 안,
  // 저녁은 관광지 근처(마지막 장소 30분 안) 또는 숙소 근처(숙소 20분 안)
  function slotOptions(kind, i, ctx, day, limit = 4, relax = 1) {
    const n = ctx.days.length, { prev, next } = slotPlace(kind, i, n, day);
    const b = bounds(i, n), home = kind === 'dinner' && !b.last ? b.to : null;
    const date = ctx.days[i]?.date;
    const open = (p) => !p.market_days?.length || !date || p.market_days.includes(new Date(date).getUTCDate() % 10);
    const used = new Set(({ breakfast: ['lunch'], lunch: ['breakfast', 'cafe', 'dinner'], cafe: ['lunch', 'dinner'], dinner: ['lunch', 'cafe'] }[kind] || []).map((k) => day[k]).filter(Boolean));   // 아침·저녁은 같은 동네(숙소 근처)여도 됨   // 식당가·카페 거리는 다른 날 또 가도 됨
    const want = kind === 'cafe' ? 'cafe' : 'meal';
    const detour = (p) => (prev ? travelMin(prev, p) : 0) + (next ? travelMin(p, next) : 0) - (prev && next ? travelMin(prev, next) : 0);
    const reach = (x) => (kind === 'cafe' ? x.m <= CAFE_REACH * relax && x.d <= CAFE_REACH * relax
      : kind === 'lunch' ? x.m <= LUNCH_REACH * relax && x.d <= LUNCH_DETOUR * relax
      : kind === 'breakfast' ? x.m <= BREAKFAST_REACH * relax || (x.n <= BREAKFAST_REACH * relax && x.d <= BREAKFAST_REACH * relax)
      : (x.m <= DINNER_REACH * relax && x.d <= LUNCH_DETOUR * relax) || (x.h != null && x.h <= HOME_REACH * relax));
    return places
      .filter((p) => kindOf(p) === want && fit(p, ctx.month) && open(p) && !closedOn(p, date) && (!used.has(p.id) || day[kind] === p.id))
      .filter((p) => !((kind === 'dinner' || kind === 'breakfast') && p.market_days?.length))
      // 섬 안 식당은 그날 그 섬에 갈 때만 (점심), 저녁·카페는 섬 밖에서
      .filter((p) => !p.ferry || (kind === 'lunch' && day.ids.some((id) => byId[id].ferry && kmBetween(byId[id], p) < 3)))
      .map((p) => { const h = home ? travelMin(p, home) : null; return { p, m: prev ? travelMin(prev, p) : 0, n: next ? travelMin(p, next) : 0, d: detour(p), h, nearHome: h != null && h <= HOME_REACH && !(prev && travelMin(prev, p) <= h) }; })
      .filter((x) => reach(x) || day[kind] === x.p.id)
      .sort((a, b) => a.d - b.d || a.m - b.m)
      .slice(0, limit);
  }


  // ── 하루 자동으로 채우기 ──
  // keep: 이미 담은 곳은 두고 빈자리만 채움 ('자동으로 채우기' 버튼)
  function fillDay(i, ctx, keep = true, seed = null) {
    const n = ctx.days.length, day = state.days[i], b = bounds(i, n), P = pace();
    if (!keep) Object.assign(day, { ids: [], lunch: '', cafe: '', dinner: '', breakfast: '', breakfastShop: '', lunchAt: null, cafeAt: null, cafeFirst: false, fix: {} });
    if (seed) Object.assign(day, seed);   // 꼭 가고 싶은 곳 (planAll이 날짜를 정해 줌)
    const wantLunch = b.start <= 13 * 60 + 30 && b.end > 12 * 60 + 30;    // 점심때가 일정 안에 있을 때만 (1시 반 출발까지는 나가서 점심)
    const wantBreakfast = state.breakfast && !hasHotelBf(i) && b.start <= 10 * 60 + 30 && b.end > b.start + 180;   // 체크아웃(숙소 출발) 뒤 바깥에서 아침 · 숙소 조식이 있는 날은 빼고 · 10시 반 넘어 나서면 브런치 대신 점심
    const cap = b.cap;
    const load = (ids) => countOf(ids, byId);
    const used = usedIds(i);
    // 꼭 가고 싶은 곳: 다른 날에 들어갈 곳은 이날 추천에서 빼고, 이날 것은 빼지 않음
    const mustIds = new Set(state.must.map((m) => m.id));
    mustIds.forEach((id) => { if (!day.ids.includes(id)) used.add(id); });
    // 1차: 그날 지역(+30분 안) · 컨셉에 맞는 곳 → 2차: 지역 중심 45분 안, 컨셉 상관없이 (갈 곳이 모자랄 때)
    const c = REGION_BY[day.region];
    const tier1 = candidates(ctx, i, day);
    const tier2 = candidates(ctx, i, day, true, true).filter((x) => !c || awayFrom(day.region, x.p) <= 40).map((x) => ({ ...x, s: x.s - 3, loose: true }));
    const score = Object.fromEntries([...tier2, ...tier1].map((x) => [x.p.id, x.s]));
    mustIds.forEach((id) => { score[id] = 1e3; });
    const probe = (ids) => ({ ...day, ids, breakfast: day.breakfast || (wantBreakfast ? '*' : ''), lunch: day.lunch || (wantLunch ? '*' : ''), cafe: day.cafe || (wantLunch && cafeOn(day) ? '*' : '') });
    let drive = timeline(i, n, probe([])).drive;
    // 낮 체크인 뒤처럼 숙소를 거쳐 가는 곳도 한 번 이동이 60분을 넘지 않게 (아침 첫 이동은 빼고)
    const farLeg = (ids) => b.checkin?.at != null && timeline(i, n, probe(ids)).rows.some((r, k) => r.kind === 'sight' && k > 1 && r.move > 60);
    if (day.ids.length) { const o = bestOrder(i, n, probe(day.ids), day.ids); if (o) { day.ids = o.ids; drive = o.drive; } }
    // 속도별 곳 수만큼 (여유롭게 3 · 보통 4 · 알차게 5, 늦게 나서면 줄어듦). 시간이 남아도 더 넣지 않음
    const want = () => day.ids.length < MAX_PER_DAY && load(day.ids) < cap;
    for (const tier of [tier1, tier2]) {
      for (const { p, loose } of tier) {
        if (!want()) break;
        if (used.has(p.id) || day.ids.includes(p.id)) continue;
        // 2차 후보는 곳 수가 모자랄 때만, 이미 담은 곳에서 20분 안인 곳만 (멀리 끌려가지 않게)
        if (loose && day.ids.length && !day.ids.some((id) => travelMin(byId[id], p) <= 25)) continue;
        if (load([...day.ids, p.id]) > cap) continue;
        if (p.stay >= LONG_STAY && day.ids.some((id) => byId[id].stay >= LONG_STAY)) continue;
        if (p.stay >= LONG_STAY && b.last) continue;            // 비행기 타는 날은 섬·등산 같은 반나절 코스 빼기 (점심·다른 곳이 밀려남)
        const o = bestOrder(i, n, probe([...day.ids, p.id]), [...day.ids, p.id]);
        // 한 곳 때문에 30분 넘게 더 돌지 않게 (곳 수가 모자라면 45분까지)
        // 구경할 곳 사이 한 번 이동이 50분을 넘지 않게 (서부·동부 전체처럼 넓은 지역에서 섬을 가로지르지 않게)
        if (o && (o.ids.some((id, k) => k && travelMin(byId[o.ids[k - 1]], byId[id]) > MAX_LEG) || farLeg(o.ids))) continue;
        if (o && (o.drive - drive <= 45 || !day.ids.length)) { day.ids = o.ids; drive = o.drive; }
      }
    }
    // 3차: 그래도 곳 수가 모자라면 (가까운 곳을 다른 날에 다 쓴 경우) 지금 동선에서 35분 안의 곳을 가까운 순으로
    for (let g = 0; g < 4 && want(); g++) {
      const pts = day.ids.length ? day.ids.map((id) => byId[id]) : [b.from || REGION_BY[day.region]].filter(Boolean);
      const near = places
        .filter((p) => !used.has(p.id) && !day.ids.includes(p.id) && p.stay < LONG_STAY && load([...day.ids, p.id]) <= cap && eligible(p, ctx, i, day, true))
        .map((p) => ({ p, m: Math.min(...pts.map((q) => travelMin(q, p))) }))
        .filter((x) => x.m <= 35)
        .sort((a, c) => a.m - c.m || (score[c.p.id] ?? 0) - (score[a.p.id] ?? 0));
      let added = false;
      for (const { p } of near) {
        const o = bestOrder(i, n, probe([...day.ids, p.id]), [...day.ids, p.id]);
        if (!o || o.ids.some((id, k) => k && travelMin(byId[o.ids[k - 1]], byId[id]) > MAX_LEG) || farLeg(o.ids) || o.drive - drive > 60) continue;
        day.ids = o.ids; drive = o.drive; added = true; break;
      }
      if (!added) break;
    }
    // 멀리 있는 꼭 가고 싶은 곳이 혼자 떨어져 있으면 (그곳 하나만 보고 돌아오지 않게) 그 근처 20분 안의 곳을 함께 넣음
    // 곳 수가 찼으면 꼭 가고 싶은 곳이 아닌 점수 낮은 곳과 바꿈
    const lonely = () => day.ids.filter((id) => mustIds.has(id) && byId[id] && (!c || awayFrom(day.region, byId[id]) > 35) && !day.ids.some((o) => o !== id && travelMin(byId[o], byId[id]) <= 25));
    for (const id of lonely()) {
      const m = byId[id];
      const near = places
        .filter((p) => !used.has(p.id) && !day.ids.includes(p.id) && p.stay < LONG_STAY && travelMin(m, p) <= 20 && eligible(p, ctx, i, day, true))
        .sort((a, b) => baseScore(b, ctx, i, day) - baseScore(a, ctx, i, day) || travelMin(m, a) - travelMin(m, b));
      for (const p of near.slice(0, 5)) {
        let base = day.ids;
        if (!want() || load([...day.ids, p.id]) > cap) {
          const pool = day.ids.filter((x) => !mustIds.has(x) && travelMin(byId[x], m) > 25);
          if (!pool.length) break;
          const worst = pool.reduce((w, x) => ((score[x] ?? 0) < (score[w] ?? 0) ? x : w), pool[0]);
          base = day.ids.filter((x) => x !== worst);
        }
        const o = bestOrder(i, n, probe([...base, p.id]), [...base, p.id]);
        if (o && !o.ids.some((x, k) => k && travelMin(byId[o.ids[k - 1]], byId[x]) > MAX_LEG)) { day.ids = o.ids; drive = o.drive; break; }
      }
    }
    // 점심 → 카페 → 저녁 (마지막 날은 저녁 먹고도 비행기 시간이 넉넉할 때만)
    const island = false;   // 섬에 가는 날도 점심을 넣음 (섬 안 식당 칸: 우도·비양도·가파도·마라도)
    const tryMeals = () => {
      if (wantLunch && !island && !day.lunch && day.ids.length) {
        const ok = (x) => feasible(timeline(i, n, { ...day, lunch: x.p.id, breakfast: day.breakfast || (wantBreakfast ? '*' : ''), cafe: day.cafe || (cafeOn(day) ? '*' : '') }));
        // 30분 안에 없으면 (한라산·외곽 오름 뒤 등) 45분 안에서라도 — 점심을 거르지 않게
        const opt = slotOptions('lunch', i, ctx, day, 6).find(ok) || slotOptions('lunch', i, ctx, day, 6, 1.5).find(ok);
        if (opt) day.lunch = opt.p.id;
      }
      if (cafeOn(day) && day.lunch && !day.cafe) {
        const ok = (x) => feasible(timeline(i, n, { ...day, breakfast: day.breakfast || (wantBreakfast ? '*' : ''), cafe: x.p.id }));
        let opt = slotOptions('cafe', i, ctx, day, 4).find((x) => x.m <= CAFE_REACH && x.d <= CAFE_REACH && ok(x));
        // 카페를 고른 날은 가까운 곳이 없으면 조금 더 넓게
        if (!opt) opt = slotOptions('cafe', i, ctx, day, 6, 1.6).find((x) => x.m + x.d <= 45 && ok(x));
        if (opt) day.cafe = opt.p.id;
      }
    };
    const dropWorst = () => {   // 꼭 가고 싶은 곳은 빼지 않음 (뺄 곳이 없으면 false)
      const pool = day.ids.filter((id) => !mustIds.has(id));
      if (!pool.length) return false;
      const worst = pool.reduce((w, id) => ((score[id] ?? 0) < (score[w] ?? 0) ? id : w), pool[0]);
      day.ids = day.ids.filter((x) => x !== worst);
      const o = bestOrder(i, n, probe(day.ids), day.ids); if (o) day.ids = o.ids;
      return true;
    };
    const tryBreakfast = () => {
      if (!wantBreakfast || day.breakfast) return;
      const opt = slotOptions('breakfast', i, ctx, day, 6).find((x) => feasible(timeline(i, n, { ...probe(day.ids), breakfast: x.p.id })));
      if (opt) day.breakfast = opt.p.id;
    };
    tryMeals();
    // 점심이 안 들어가면 한 곳씩 빼면서 다시 (점심이 구경 한 곳보다 중요)
    for (let k = 0; k < 2 && wantLunch && !island && !day.lunch && day.ids.length > 2; k++) { dropWorst(); tryMeals(); }
    // 그래도 시간이 넘치면 점수 낮은 곳부터 뺌
    tryBreakfast();   // 점심을 먼저 정하고 (아침은 점심과 다른 동네로)
    { const o = bestOrder(i, n, day, day.ids); if (o) day.ids = o.ids; }   // 아침·점심이 실제 가게로 정해졌으니 순서를 다시 (시간이 맞는 가장 짧은 순서)
    while (day.ids.length > 1 && !feasible(timeline(i, n))) if (!dropWorst()) break;
    // 마지막 날: 공항에 비행기 1시간 전쯤 닿도록. 1시간 넘게 남으면 공항 가는 길 카페 → 가까운 곳을 두 곳까지 더
    if (b.last && day.ids.length) {
      const gap = () => b.end - timeline(i, n).finish;
      const fits = (d) => feasible(timeline(i, n, d)) && timeline(i, n, d).finish <= b.end;
      if (!day.cafe && gap() >= 90) {
        const opt = slotOptions('cafe', i, ctx, day, 6, 2).find((x) => fits({ ...day, cafe: x.p.id }));
        if (opt) day.cafe = opt.p.id;
      }
      for (let g = 0; g < 2 && day.ids.length < MAX_PER_DAY && gap() >= 60; g++) {
        const pts = [...day.ids.map((id) => byId[id]), AIRPORT];
        const near = places
          .filter((p) => !used.has(p.id) && !day.ids.includes(p.id) && p.stay < LONG_STAY && !p.ferry && eligible(p, ctx, i, day, true))
          .map((p) => ({ p, m: Math.min(...pts.map((q) => travelMin(q, p))) }))
          .filter((x) => x.m <= 25)
          .sort((a, c) => a.m - c.m || (score[c.p.id] ?? 0) - (score[a.p.id] ?? 0));
        const hit = near.map(({ p }) => bestOrder(i, n, day, [...day.ids, p.id]))
          .find((o) => o && !o.ids.some((id, k) => k && travelMin(byId[o.ids[k - 1]], byId[id]) > MAX_LEG) && fits({ ...day, ids: o.ids }));
        if (!hit) break;
        day.ids = hit.ids;
      }
    }
    if (!day.dinner && b.start <= 19 * 60 && (!b.last || b.end >= DINNER_AT + MEAL_MIN)) {
      const okD = (x) => !b.last || timeline(i, n, { ...day, dinner: x.p.id }).finish <= b.end;   // 마지막 날은 저녁 먹고도 비행기 1시간 전 공항
      const opt = slotOptions('dinner', i, ctx, day, 3).find(okD) || slotOptions('dinner', i, ctx, day, 3, 1.6).find(okD);   // 가까운 식당가가 점심과 겹치면 조금 더 넓게
      if (opt) day.dinner = opt.p.id;
    }
  }

  // ── 날짜별 지역: 모든 날을 함께 따져 이동이 짧고 갈 곳이 많은 조합 ──
  // avoid: '다른 추천 보기' 때 직전(·그 전) 추천의 날짜별 지역 — 같은 날 같은 지역이면 점수를 깎아 다른 조합이 나오게
  const SIDE = { 서북부: 'W', 서남부: 'W', 서부: 'W', 남부: 'S', 동남부: 'E', 동북부: 'E', 동부: 'E' };
  const SIDE_BONUS = 60, CITY_MID = 25;
  function planAreas(ctx, avoid = []) {
    const n = ctx.days.length, P = pace();
    const names = [...AREAS, ...AREA_GROUPS].map((a) => a.name);   // 묶음(서부·동부)은 직접 골랐을 때만
    const info = ctx.days.map((_, i) => {
      const day = state.days[i] || fresh(), b = bounds(i, n);
      const room = b.end - b.start - (b.start < 13 * 60 && b.end > 12 * 60 + 30 ? MEAL_MIN : 0);
      const cap = b.cap;
      const scores = Object.fromEntries(names.map((a) => [a, places.filter((p) => inRegion(p.id, a) && eligible(p, ctx, i, day)).map((p) => baseScore(p, ctx, i, day)).sort((x, y) => y - x)]));
      // 그 지역까지 오가는 시간을 빼고 남는 시간으로 곳 수를 셈 (비행기 타는 날 먼 지역은 갈 곳이 줄어듦)
      const capOf = Object.fromEntries(names.map((a) => { const c = REGION_BY[a]; const go = (b.from ? travelMin(b.from, c) : 15) + (b.to ? travelMin(c, b.to) : 15); return [a, Math.max(1, Math.min(cap, Math.floor((room - go + 30) / 70)))]; }));
      return { b, cap, capOf, scores, lock: day.lockRegion ? day.region : '' };
    });
    // 그 지역에서 하루를 보내는 값: 상위 (하루 곳 수)개 점수 합. 이미 간 지역이면 그다음 곳들로
    // 같은 지역을 또 가면 남은 곳으로 계산하고, 하루 더 머무는 것 자체도 조금 뺌 (여행 내내 한 동네만 돌지 않게)
    // 꼭 가고 싶은 곳이 있는 지역은 그 지역을 처음 가는 날에 크게 더함 (그 곳들을 돌 날이 생기게)
    const mustIn = Object.fromEntries(names.map((a) => [a, state.must.filter((m) => membersOf(a).includes(AREA[m.id])).reduce((t, m) => t + (m.kind === 'sight' ? 1 : 0.5), 0)]));
    const value = (i, a, times) => { const { capOf, scores } = info[i]; const cap = capOf[a]; return 3 * scores[a].slice(cap * times, cap * times + cap).reduce((s, x) => s + x, 0) - times * 30 + (times ? 0 : 45 * mustIn[a]) + jitter(state.seed, `a${i}${a}`) * 4 - avoid.reduce((t, prev, k) => t + (prev[i] === a ? (k ? 15 : 30) : 0), 0); };
    const memo = new Map();
    const go = (i, prev, cnt) => {
      if (i === n) return { cost: 0, path: [] };
      const key = `${i}|${prev}|${cnt}`;
      if (memo.has(key)) return memo.get(key);
      let best = null;
      for (let ai = 0; ai < names.length; ai++) {
        const a = names[ai];
        if (info[i].lock ? info[i].lock !== a : !AREA_BY[a]) continue;
        const c = REGION_BY[a], { b } = info[i];
        // 숙소↔지역 이동: 40분 넘는 부분만 무겁게 (40분 안팎은 제주에서 흔한 거리)
        const w = (m) => Math.min(m, 40) * 0.5 + Math.max(0, m - 40) * 1.2;
        // 숙소에서 늦게 나서는 날은 먼 지역을 더 피함 (반나절에 오가는 시간만 길어짐)
        const late = 1 + Math.max(0, b.start - P.start) / 120;
        const inMove = (b.from ? w(travelMin(b.from, c)) : prev >= 0 ? w(travelMin(REGION_BY[names[prev]], c)) * 0.5 : 0) * late;
        // 낮에 체크인하는 날은 숙소를 한 번 더 오가므로 숙소 가까운 지역을 더 좋게
        const outMove = b.to ? w(travelMin(c, b.to)) * (b.checkin?.at != null && b.checkin.at < b.end - 120 ? 2.5 : 1) : 0;
        const times = +cnt[ai];
        // 사흘 넘는 여행은 동·서·남을 골고루: 아직 안 간 쪽이면 더함 (공항이 있는 제주시는 따로 셈)
        const sideNew = n >= 3 && SIDE[a] && !names.some((x, xi) => +cnt[xi] && SIDE[x] === SIDE[a]) ? SIDE_BONUS * (b.end - b.start >= 360 ? 1 : 0.4) : 0;
        // 제주시(공항 근처)는 도착·출발하는 날에 보고, 가운데 날에는 덜 고름
        const city = a === '제주시' && n >= 3 && i > 0 && i < n - 1 ? CITY_MID : 0;
        const here = inMove + outMove - value(i, a, times) - sideNew + city;
        const rest = go(i + 1, ai, cnt.slice(0, ai) + Math.min(9, times + 1) + cnt.slice(ai + 1));
        const total = here + rest.cost;
        if (!best || total < best.cost) best = { cost: total, path: [a, ...rest.path] };
      }
      memo.set(key, best);
      return best;
    };
    return go(0, -1, '0'.repeat(names.length)).path;
  }

  // ── 꼭 가고 싶은 곳을 날짜에 나누기 ──
  // 구경할 곳: 그날 지역 중심(없으면 숙소)에서 가까운 날. 하루 곳 수를 넘기면 다른 날을 더 봄, 반나절 코스는 하루 하나
  // 식당: 점심·저녁 칸이 빈 날 중 가까운 날 (숙소 쪽이 더 가까우면 저녁), 카페: 하루 하나
  function assignMust(ctx, regions) {
    const n = ctx.days.length;
    const seeds = ctx.days.map(() => ({ ids: [] }));
    const info = ctx.days.map((_, i) => {
      const b = bounds(i, n);
      return { b, center: REGION_BY[regions[i]] || b.from || b.to || AIRPORT, lunch: b.start <= 13 * 60 + 30 && b.end > 12 * 60 + 30, dinner: b.start <= 19 * 60 && (!b.last || b.end >= DINNER_AT + MEAL_MIN) };
    });
    const near = (i, p) => Math.min(travelMin(info[i].center, p), ...seeds[i].ids.map((id) => travelMin(byId[id], p)));
    const sights = state.must.filter((m) => m.kind === 'sight').map((m) => byId[m.id]).filter(Boolean)
      // 어느 날에서나 먼 곳(갈 수 있는 날이 적은 곳)부터
      .sort((a, c) => Math.min(...info.map((x) => travelMin(x.center, c))) - Math.min(...info.map((x) => travelMin(x.center, a))));
    for (const p of sights) {
      let best = -1, bestCost = Infinity;
      info.forEach(({ b }, i) => {
        const ids = [...seeds[i].ids, p.id];
        // 그날 남는 시간: 머무는 시간 + 곳마다 이동 약 30분이 넘치면 넘친 만큼 크게 (비행기 타는 날·늦게 도착하는 날)
        const room = b.end - b.start - (info[i].lunch ? MEAL_MIN : 0);
        const need = ids.reduce((t, id) => t + (byId[id].stay || 60) + 30, 0);
        let cost = near(i, p) + 35 * Math.max(0, countOf(ids, byId) - b.cap) + 1.5 * Math.max(0, need - room);
        if (p.stay >= LONG_STAY && (b.last || seeds[i].ids.some((id) => byId[id].stay >= LONG_STAY))) cost += 200;
        if (b.end - b.start < 150) cost += 120;   // 늦게 도착하거나 일찍 떠나는 날
        if (cost < bestCost) { bestCost = cost; best = i; }
      });
      if (best >= 0) seeds[best].ids.push(p.id);
    }
    for (const m of state.must.filter((x) => x.kind !== 'sight')) {
      const p = byId[m.id];
      if (!p) continue;
      let best = null;
      info.forEach((x, i) => {
        const slots = m.kind === 'cafe' ? ['cafe'] : ['lunch', 'dinner'];
        slots.forEach((k) => {
          if (seeds[i][k] || (k !== 'cafe' && !x[k]) || (k === 'cafe' && !x.lunch)) return;
          let cost = near(i, p);
          if (k === 'dinner') { cost = x.b.to && !x.b.last ? Math.min(cost, travelMin(p, x.b.to)) : cost; cost += 8; }
          if (!best || cost < best.cost) best = { i, k, cost };
        });
      });
      if (best) { seeds[best.i][best.k] = m.id; seeds[best.i][best.k + 'Shop'] = m.shop || ''; }
    }
    return seeds;
  }
  // 일정 줄에 '꼭' 표시 (식당가 안 가게를 고른 경우는 그 가게일 때만)
  const mustTag = (r, i) => (state.must.some((m) => m.id === r.p.id && (!m.shop || state.days[i]?.[r.kind + 'Shop'] === m.shop)) ? '<i class="must-tag">꼭</i>' : '');
  // 꼭 가고 싶은 곳이 지금 일정 몇째 날에 들어 있는지 (-1 = 아직 없음)
  const mustDay = (m) => state.days.findIndex((d) => d.ids.includes(m.id) || ['breakfast', 'lunch', 'cafe', 'dinner'].some((k) => d[k] === m.id && (!m.shop || d[k + 'Shop'] === m.shop)));

  // ── 한 번에 일정 만들기 ──
  function planAll(ctx, avoid = []) {
    const n = ctx.days.length;
    ensureDays(n);
    if (anyPlan()) undo = JSON.parse(JSON.stringify(state.days));
    const areas = planAreas(ctx, avoid);
    state.days = state.days.map((d, i) => ({ ...fresh(), concepts: [], lockRegion: d.lockRegion, start: d.start, region: d.lockRegion ? d.region : areas[i] }));
    const seeds = assignMust(ctx, state.days.map((d) => d.region));
    for (let i = 0; i < n; i++) fillDay(i, ctx, false, seeds[i]);
    state.active = 0; state.made = true; dirty = false; swapOpen = '';
  }

  // ── 그날 지역 바꾸기: 꼭 가고 싶은 곳은 지키면서 ──
  // 새 지역에서 40분 안이면 그날에 두고, 먼 곳은 가깝고 시간이 맞는 다른 날로 옮김 (그날이 꽉 차면 점수 낮은 곳 하나와 바꿈)
  // 옮길 날이 없으면 그날에 그대로 둠 (빠뜨리지 않음). 아직 일정에 못 넣은 곳도 새 지역에서 가까우면 넣음
  const MUST_NEAR = 40;
  const MEAL_KEYS = ['breakfast', 'lunch', 'cafe', 'dinner'];
  function changeRegion(k, region, ctx) {
    const n = ctx.days.length, d = state.days[k];
    const near = (p) => !REGION_BY[region] || awayFrom(region, p) <= MUST_NEAR;
    const isMust = (j, id, slot) => state.must.some((m) => m.id === id && (!slot || !m.shop || state.days[j][slot + 'Shop'] === m.shop));
    const seed = { ids: [] }, kept = [], moved = [], stuck = [], far = [], added = [];
    const mine = state.must.map((m) => ({ m, p: byId[m.id], at: mustDay(m) })).filter((x) => x.p && (x.at === k || x.at < 0));
    d.region = region; d.lockRegion = true;
    for (const { m, p, at } of mine) {
      const slot = at === k ? MEAL_KEYS.find((x) => d[x] === m.id) : null;
      const kind = slot || (m.kind === 'sight' ? 'sight' : m.kind === 'cafe' ? 'cafe' : 'meal');
      const put = () => { if (kind === 'sight') seed.ids.push(m.id); else { const sl = kind === 'meal' ? (seed.lunch ? 'dinner' : 'lunch') : kind; if (!seed[sl]) { seed[sl] = m.id; seed[sl + 'Shop'] = m.shop || ''; } } };
      if (near(p)) { put(); (at === k ? kept : added).push(m); continue; }
      if (at < 0) continue;                          // 원래 못 넣은 곳은 멀면 그대로
      // 식당가·카페 거리는 다른 날에도 들어 있을 수 있음 → 그날 것으로 충분
      const also = kind === 'sight' ? -1 : state.days.findIndex((x, j) => j !== k && MEAL_KEYS.some((sl) => x[sl] === m.id && (!m.shop || x[sl + 'Shop'] === m.shop)));
      if (also >= 0) { moved.push({ m, to: also, dup: true }); continue; }
      const to = moveMust(k, m, p, kind, ctx);
      if (to >= 0) moved.push({ m, to });
      else { put(); (to === -2 ? far : stuck).push(m); }
    }
    fillDay(k, ctx, false, seed);
    // 받침에 따라 은/는, 을/를 (이름 목록은 마지막 이름 기준)
    const names = (a, j1, j2) => { const t = a.map((m) => m.name), c = t.at(-1).charCodeAt(t.at(-1).length - 1); return `${t.map((x) => `<b>${esc(x)}</b>`).join(', ')}${c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? j1 : j2}`; };
    const parts = [];
    const dup = moved.filter((x) => x.dup), mv = moved.filter((x) => !x.dup);
    [...new Set(mv.map((x) => x.to))].sort().forEach((to) => parts.push(`${names(mv.filter((x) => x.to === to).map((x) => x.m), '은', '는')} ${to + 1}일차로 옮겼어요.`));
    [...new Set(dup.map((x) => x.to))].sort().forEach((to) => parts.push(`${names(dup.filter((x) => x.to === to).map((x) => x.m), '은', '는')} ${to + 1}일차에도 있어 이 날에서는 뺐어요.`));
    if (kept.length) parts.push(`${names(kept, '은', '는')} 이 날에 그대로 두었어요.`);
    if (added.length) parts.push(`그동안 못 넣은 ${names(added, '을', '를')} 이 날에 넣었어요.`);
    if (stuck.length) parts.push(`${names(stuck, '은', '는')} 새 지역에서 멀지만 옮길 날에 자리가 없어 이 날에 두었어요.`);
    if (far.length) parts.push(`${names(far, '은', '는')} 새 지역에서 멀지만 다른 날 동선에서도 멀어 이 날에 두었어요. 이동이 길어질 수 있어요.`);
    areaNote = parts.length ? { k, html: parts.join(' ') } : null;
  }
  // 먼 꼭 가고 싶은 곳을 다른 날로: 그날 동선에서 가장 가까운 날부터, 새 지역보다 가까운 날만. 옮긴 날 번호 (-1 = 못 옮김)
  function moveMust(k, m, p, kind, ctx) {
    const n = ctx.days.length, limit = awayFrom(state.days[k].region, p);
    const dist = (j) => { const x = state.days[j]; const pts = [...x.ids.map((id) => byId[id]), REGION_BY[x.region]].filter(Boolean); return pts.length ? Math.min(...pts.map((q) => travelMin(q, p))) : Infinity; };
    // 옮겨서 20분 넘게 가까워지는 날만 (비슷하게 먼 날로 옮기면 이동만 늘어남)
    const order = ctx.days.map((_, j) => j).filter((j) => j !== k && dist(j) <= limit - 20).sort((a, b) => dist(a) - dist(b));
    if (!order.length) return -2;                  // 다른 날이 더 멀면 그날이 낫다
    for (const j of order) {
      const x = state.days[j], b = bounds(j, n);
      if (kind === 'sight') {
        if (p.stay >= LONG_STAY && (b.last || x.ids.some((id) => byId[id].stay >= LONG_STAY))) continue;
        // 그대로 더하기 → 점수 낮은 곳 하나·둘과 바꾸기
        const free = x.ids.filter((id) => !isMustId(id)).sort((a, c) => baseScore(byId[a], ctx, j, x) - baseScore(byId[c], ctx, j, x));
        const tries = [x.ids, x.ids.filter((id) => id !== free[0]), x.ids.filter((id) => id !== free[0] && id !== free[1])];
        for (const ids of tries) {
          if (ids.length >= MAX_PER_DAY) continue;
          const o = bestOrder(j, n, x, [...ids, p.id]);
          if (o) { x.ids = o.ids; return j; }
        }
        // 그래도 안 맞으면 그날(지역은 그대로)을 이 곳을 넣어 다시 채움. 확인할 것이 늘면 되돌림
        const before = JSON.parse(JSON.stringify(x)), warnB = warnings(j, n, timeline(j, n), ctx).length;
        const seedJ = { ids: [...x.ids.filter(isMustId), p.id] };
        MEAL_KEYS.forEach((sl) => { if (isMustId(x[sl])) { seedJ[sl] = x[sl]; seedJ[sl + 'Shop'] = x[sl + 'Shop']; } });
        fillDay(j, ctx, false, seedJ);
        if (state.days[j].ids.includes(p.id) && warnings(j, n, timeline(j, n), ctx).length <= warnB) return j;
        state.days[j] = before;
      } else {
        const wants = { lunch: b.start <= 13 * 60 + 30 && b.end > 12 * 60 + 30, dinner: b.start <= 19 * 60 && (!b.last || b.end >= DINNER_AT + MEAL_MIN), cafe: !!x.lunch, breakfast: !!x.breakfast };
        const slots = kind === 'meal' ? ['lunch', 'dinner'] : [kind];
        for (const sl of slots) {
          if (isMustId(x[sl]) || (!x[sl] && !wants[sl])) continue;   // 꼭 가고 싶은 곳이 든 끼니는 그대로
          const next = { ...x, [sl]: m.id, [sl + 'Shop']: m.shop || '' };
          if (feasible(timeline(j, n, next))) { Object.assign(x, next); return j; }
        }
      }
    }
    return -1;
  }
  const isMustId = (id) => state.must.some((m) => m.id === id);

  // 다른 추천: 지역까지 새로 (직접 고른 지역도 풀고, 직전 두 번의 날짜별 지역은 피함)
  function rerollPlan(ctx) {
    reroll = [state.days.map((d) => d.region), ...reroll].slice(0, 2);
    state.days.forEach((d) => { d.lockRegion = false; });
    state.seed = (state.seed || 0) + 1;
    planAll(ctx, reroll);
  }

  // ── 지도 (섬 윤곽 + 날짜별 동선) ──
  const COAST = [[33.52, 126.49], [33.475, 126.33], [33.43, 126.255], [33.39, 126.21], [33.35, 126.165], [33.29, 126.155], [33.215, 126.245], [33.195, 126.29], [33.225, 126.33], [33.235, 126.41], [33.235, 126.5], [33.235, 126.57], [33.25, 126.625], [33.275, 126.7], [33.31, 126.83], [33.39, 126.9], [33.43, 126.935], [33.46, 126.945], [33.5, 126.91], [33.525, 126.87], [33.555, 126.79], [33.553, 126.7], [33.54, 126.64], [33.525, 126.58], [33.52, 126.49]];
  const X = (lng) => 8 + (lng - 126.14) / 0.84 * 344, Y = (lat) => Math.min(166, 10 + (33.585 - lat) / 0.4 * 150);
  const pt = (p) => `${X(p.lng).toFixed(1)},${Y(p.lat).toFixed(1)}`;
  // 지도에 적는 대표 지명 (대략적인 위치를 알 수 있게)
  const TOWNS = [
    ['제주시', 33.488, 126.545], ['애월', 33.452, 126.335], ['한림', 33.398, 126.272], ['대정', 33.238, 126.262], ['안덕', 33.268, 126.345],
    ['중문', 33.262, 126.425], ['서귀포', 33.262, 126.565], ['남원', 33.292, 126.705], ['표선', 33.338, 126.808], ['성산', 33.447, 126.900],
    ['구좌', 33.508, 126.840], ['조천', 33.522, 126.645], ['가시리', 33.380, 126.735], ['우도', 33.505, 126.962],
  ];
  // 지역 이름 (전체 지도에만, 흐리게)
  const AREA_TAGS = [['서북부', 33.372, 126.300], ['서남부', 33.292, 126.215], ['남부', 33.300, 126.500], ['동남부', 33.395, 126.840], ['동북부', 33.478, 126.735], ['제주시', 33.448, 126.475]];
  // 지도 아이콘: 점심·저녁 = 숟가락·젓가락, 카페 = 커피잔 (24칸 상자에 그려 크기만 바꿈)
  // 비행기 (24×24, 위쪽이 기수)
  const PLANE = '<path class="pl" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>';
  const plane = (x, y, size, cls) => `<g class="${cls}"><g transform="translate(${(x - size / 2).toFixed(1)} ${(y - size / 2).toFixed(1)}) scale(${(size / 24).toFixed(3)})"><circle class="bg" cx="12" cy="12" r="12"></circle><g transform="translate(12 12) rotate(45) translate(-12 -12) translate(2.6 2.6) scale(0.78)">${PLANE}</g></g></g>`;
  const ICONS = {
    meal: '<path class="fl" d="M8.6 3.6c1.6 0 2.6 1.6 2.6 3.5S10.2 10.4 8.6 10.4 6 9 6 7.1s1-3.5 2.6-3.5z"/><path class="st" d="M8.6 10.2V20.4M14.6 3.8l.4 16.6M17.8 3.8l-.4 16.6"/>',
    cafe: '<path class="fl" d="M5.4 10.2h11.2v3.4a5.6 5.6 0 0 1-5.6 5.6 5.6 5.6 0 0 1-5.6-5.6z"/><path class="st" d="M16.4 11.6h1.3a2.3 2.3 0 0 1 0 4.6h-1.5M8.6 3.6c-.9 1.1.9 2.2 0 3.4M12.6 3.6c-.9 1.1.9 2.2 0 3.4"/>',
  };
  // 바깥 g는 강조(확대)용, 안쪽 g가 자리·크기 — CSS transform이 위치 transform을 덮지 않게 나눔
  const icon = (x, y, kind, size, key = '') => `<g class="ico"${key ? ` data-row="${key}"` : ''}><g transform="translate(${(x - size / 2).toFixed(1)} ${(y - size / 2).toFixed(1)}) scale(${(size / 24).toFixed(3)})"><circle class="bg" cx="12" cy="12" r="12"></circle>${ICONS[kind === 'cafe' ? 'cafe' : 'meal']}</g></g>`;
  const LEGEND = `<p class="map-legend"><span><i class="lg-dot"></i>구경할 곳</span><span><svg viewBox="0 0 24 24" aria-hidden="true" class="d0">${ICONS.meal}</svg>식사</span><span><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.cafe}</svg>카페</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path class="fl" d="M12 3l8 7v10H4V10z"/></svg>숙소</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) rotate(45) translate(-12 -12)">${PLANE.replace('class="pl"', 'class="fl"')}</g></svg>공항</span></p>`;
  // 하루 순서 번호: 들르는 곳 모두 (구경할 곳 · 식사 · 카페 · 낮 체크인). 식사·카페는 번호 옆에 아이콘을 함께
  function stopNos(tl) {
    let no = 0;
    return { rows: tl.rows.map(() => ++no) };
  }
  // 이동 방향: 구간 가운데에 작은 화살표 (짧은 구간은 생략)
  const arrows = (pts, size) => pts.slice(1).map((q, k) => {
    const p = pts[k], x1 = X(p.lng), y1 = Y(p.lat), x2 = X(q.lng), y2 = Y(q.lat), len = Math.hypot(x2 - x1, y2 - y1);
    if (len < size * 5) return '';
    const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return `<path class="arw" d="M${size} 0 L${-size} ${size * 0.8} L${-size * 0.4} 0 L${-size} ${-size * 0.8} Z" transform="translate(${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}) rotate(${a.toFixed(0)})"></path>`;
  }).join('');
  function mapSvg(dayList, ctx, label) {
    const n = ctx.days.length;
    let vb = [0, 0, 360, 172], zk = 1;
    if (dayList.length === 1) {                       // 하루 보기: 그날 동선에 맞춰 확대
      const tl0 = timeline(dayList[0], n);
      const ps = [tl0.b.from, ...tl0.rows.map((r) => r.p), tl0.b.to].filter(Boolean);
      if (ps.length) {
        const xs = ps.map((p) => X(p.lng)), ys = ps.map((p) => Y(p.lat));
        let w = Math.max(...xs) - Math.min(...xs) + 50, h = Math.max(...ys) - Math.min(...ys) + 40;
        if (w / h < 360 / 172) w = h * 360 / 172; else h = w * 172 / 360;
        w = Math.min(360, Math.max(w, 120)); h = w * 172 / 360;
        const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
        vb = [Math.max(0, Math.min(360 - w, cx - w / 2)), Math.max(0, Math.min(172 - h, cy - h / 2)), w, h];
        zk = w / 360;
      }
    }
    const coast = `M${COAST.map(([a, b]) => pt({ lat: a, lng: b })).join(' L')} Z`;
    const stack = {};   // 한 숙소에 붙는 번호 수 (겹치지 않게)
    const routes = dayList.map((k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return '';
      const pts = [tl.b.from, ...tl.rows.map((r) => r.p), tl.b.to].filter(Boolean);
      const multi = dayList.length > 1, nos = stopNos(tl);
      const stops = tl.rows.map((r, j) => ({ r, j, no: nos.rows[j] })).filter((x) => x.r.kind === 'sight');
      // 낮 체크인: 숙소 자리에 집 모양 안에 번호. 같은 숙소에 번호가 여럿이면 옆으로 나란히
      const stayNos = tl.rows.map((r, j) => (r.kind === 'checkin' ? { p: r.p, no: nos.rows[j], j } : null)).filter(Boolean);
      const rad = (multi ? 5 : 7) * zk, fs = (multi ? 6.4 : 8.5) * zk, dy = (multi ? 2.2 : 3) * zk;
      // 일정 줄에 마우스를 올리면 지도에서 찾을 수 있게 data-row="날-줄"
      const badge = (x, y, no, j) => `<g class="stop" data-row="${k}-${j}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}"></circle><text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" class="no" style="font-size:${fs}px">${no}</text></g>`;
      const hr = rad * 1.25;   // 집: 지붕 꼭짓점 ~ 바닥, 숫자는 몸통 가운데
      const house = (x, y, no, j) => `<g class="stop stay-no" data-row="${k}-${j}"><path d="M${x.toFixed(1)} ${(y - hr * 1.05).toFixed(1)} L${(x + hr).toFixed(1)} ${(y - hr * 0.15).toFixed(1)} V${(y + hr * 0.9).toFixed(1)} H${(x - hr).toFixed(1)} V${(y - hr * 0.15).toFixed(1)} Z"></path><text x="${x.toFixed(1)}" y="${(y + hr * 0.18 + dy).toFixed(1)}" class="no" style="font-size:${fs}px">${no}</text></g>`;
      // 하루 시작·끝 지점: 평소엔 숨기고, 일정의 공항·숙소 줄에 마우스를 올리면 나타나 강조
      const endPt = (p, at) => {
        if (!p) return '';
        const x = X(p.lng), y = Y(p.lat);
        if (p === AIRPORT) return plane(x, y, rad * 2.2, 'stop pt apt-pt').replace('<g class="stop pt apt-pt">', `<g class="stop pt apt-pt" data-row="${k}-${at}">`);
        return `<g class="stop pt stay-no" data-row="${k}-${at}"><path d="M${x.toFixed(1)} ${(y - hr * 1.05).toFixed(1)} L${(x + hr).toFixed(1)} ${(y - hr * 0.15).toFixed(1)} V${(y + hr * 0.9).toFixed(1)} H${(x - hr).toFixed(1)} V${(y - hr * 0.15).toFixed(1)} Z"></path></g>`;
      };
      return `<g class="rt d${(k % 7) + 1}" data-day="${k}"><polyline points="${pts.map(pt).join(' ')}"></polyline>
        ${tl.rows.map((r, j) => { if (r.kind === 'sight' || r.kind === 'checkin') return ''; const key = `m${r.p.lat},${r.p.lng}`, c = (stack[key] = (stack[key] || 0) + 1) - 1, sz = (multi ? 10 : 16) * zk, x = X(r.p.lng) - c * rad * 1.9, y = Y(r.p.lat); return icon(x + sz * 0.32, y, r.kind, sz, `${k}-${j}`) + `<g class="stop meal-no" data-row="${k}-${j}"><circle cx="${(x - sz * 0.42).toFixed(1)}" cy="${(y - sz * 0.28).toFixed(1)}" r="${(rad * 0.85).toFixed(1)}"></circle><text x="${(x - sz * 0.42).toFixed(1)}" y="${(y - sz * 0.28 + dy * 0.85).toFixed(1)}" class="no" style="font-size:${(fs * 0.85).toFixed(1)}px">${nos.rows[j]}</text></g>`; }).join('')}
        ${arrows(pts, (multi ? 3 : 4.5) * zk)}
        ${stops.map(({ r, no, j }) => badge(X(r.p.lng), Y(r.p.lat), no, j)).join('')}
        ${stayNos.map(({ p, no, j }) => { const key = `${p.lat},${p.lng}`, c = (stack[key] = (stack[key] || 0) + 1) - 1; return house(X(p.lng) + c * hr * 2.3, Y(p.lat), no, j); }).join('')}${endPt(tl.b.from, 'from')}${endPt(tl.b.to, 'to')}</g>`;
    }).join('');
    const tx = (x, y, t) => `<text x="${x}" y="${y}" class="apt-t" style="font-size:${9 * zk}px">${t}</text>`;
    return `<svg viewBox="${vb.map((v) => v.toFixed(1)).join(' ')}" role="img" aria-label="${esc(label)}">
      <path class="isl-edge" d="${coast}"></path>
      ${dayList.length > 1 ? AREA_TAGS.filter(([t]) => t !== '제주시').map(([t, la, ln]) => `<text x="${X(ln).toFixed(1)}" y="${Y(la).toFixed(1)}" class="area-t">${t}</text>`).join('') : ''}
      ${TOWNS.map(([t, la, ln]) => `<text x="${X(ln).toFixed(1)}" y="${Y(la).toFixed(1)}" class="town-t" style="font-size:${6.5 * zk}px">${t}</text>`).join('')}
      <circle cx="${X(126.533)}" cy="${Y(33.362)}" r="${2.5 * zk}" class="halla"></circle>${tx(X(126.533) + 5 * zk, Y(33.362) + 3 * zk, '한라산')}
      ${routes}
      ${plane(X(AIRPORT.lng), Y(AIRPORT.lat), 10 * zk, 'apt')}${tx(X(AIRPORT.lng) - 8 * zk, Y(AIRPORT.lat) - 7.5 * zk, '공항')}
    </svg>${LEGEND}`;
  }


  // ── 추천 일정 지도 (카카오맵): 날짜별 도로 동선 · 번호 · 숙소 · 공항 · 아직 안 넣은 관광지 ──
  // 도로 경로는 OSRM 공개 서버(오픈스트리트맵 도로)에서 받아 저장해 두고, 못 받으면 점선 직선으로
  const DAY_COLORS = ['#ff7a1a', '#2f6fde', '#1f9d6a', '#8a4fd8', '#d9434f', '#1593a8', '#a26b2a'];
  // open: 누른 것('날-줄' 또는 'c:id'), from: 'map'이면 지도 위 창, 'list'면 목록 안에서 할 일
  // swap: 목록에서 '다른 곳으로 바꾸기'를 연 줄과 검색 상태
  const ov = { map: null, box: null, objs: [], lines: [], byKey: {}, sig: '', open: '', from: 'map', msg: '', ctx: null,
    swap: { row: '', q: '', res: null, busy: false, seq: 0, items: new Map() } };
  // 지도에 보이는 곳 주변의 카카오맵 관광명소 (우리 목록에 없는 곳을 회색 점으로 더 보여 줌)
  const kc = { items: new Map(), seen: new Set(), timer: 0 };
  const ROUTES = (() => { const r = store.get('jeju-routes'); return r && typeof r === 'object' ? r : {}; })();
  const routeKey = (pts) => pts.map((p) => `${(+p.lng).toFixed(4)},${(+p.lat).toFixed(4)}`).join(';');
  const routeQ = { busy: false, list: [], fail: new Set() };
  function decodePoly(str) {
    const out = []; let i = 0, lat = 0, lng = 0;
    while (i < str.length) {
      for (const k of [0, 1]) {
        let b, sh = 0, r = 0;
        do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
        const d = r & 1 ? ~(r >> 1) : r >> 1;
        if (k) lng += d; else lat += d;
      }
      out.push([lat / 1e5, lng / 1e5]);
    }
    return out;
  }
  // 한 번에 하나씩, 1초 간격 (공개 서버 이용 규칙)
  function needRoute(key) {
    if (ROUTES[key] || routeQ.fail.has(key) || routeQ.list.includes(key) || typeof fetch !== 'function') return;
    routeQ.list.push(key);
    if (!routeQ.busy) nextRoute();
  }
  function nextRoute() {
    const key = routeQ.list.shift();
    if (!key) { routeQ.busy = false; return; }
    routeQ.busy = true;
    fetch(`https://router.project-osrm.org/route/v1/driving/${key}?overview=full&geometries=polyline`)
      .then((r) => r.json())
      .then((j) => {
        if (j.code !== 'Ok' || !j.routes?.[0]?.geometry) throw new Error('no route');
        ROUTES[key] = j.routes[0].geometry;
        const keys = Object.keys(ROUTES);
        if (keys.length > 80) keys.slice(0, keys.length - 80).forEach((k) => delete ROUTES[k]);
        store.set('jeju-routes', ROUTES);
        const line = ov.byKey[key];
        if (line && kakao?.maps) { line.setPath(decodePoly(ROUTES[key]).map(([a, b]) => new kakao.maps.LatLng(a, b))); line.setOptions({ strokeStyle: 'solid' }); }
      })
      .catch(() => routeQ.fail.add(key))
      .finally(() => setTimeout(nextRoute, 1000));
  }
  const svgIcon = (kind) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[kind === 'cafe' ? 'cafe' : 'meal']}</svg>`;
  const PLANE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) rotate(45) translate(-12 -12) translate(2.6 2.6) scale(0.78)">${PLANE.replace('class="pl"', 'class="fl"')}</g></svg>`;
  // 지도에서 누른 것: 일정에 든 곳('날-줄') 또는 안 넣은 관광지('c:id')의 할 일
  function ovPopup(ctx) {
    const n = ctx.days.length, o = ov.open;
    if (!o) return null;
    const dayBtns = (id) => {
      const p = byId[id];
      const near = state.days.map((d, k) => { const pts = [...d.ids.map((x) => byId[x]), bounds(k, n).from, bounds(k, n).to].filter(Boolean); return { k, m: pts.length ? Math.min(...pts.map((q) => travelMin(q, p))) : 99, full: nSights(d) >= MAX_PER_DAY }; });
      const best = near.filter((x) => !x.full).sort((a, b) => a.m - b.m)[0];
      return near.map(({ k, m, full }) => `<button type="button" class="d${(k % 7) + 1}${best?.k === k ? ' best' : ''}" data-ovadd="${k}" data-id="${esc(id)}" ${full ? 'disabled title="이미 가득 찼어요"' : ''}><b>${k + 1}일차</b><i>${best?.k === k ? '가까운 날 · ' : ''}약 ${m}분</i></button>`).join('');
    };
    if (o.startsWith('c:')) {
      const id = o.slice(2), p = byId[id] || (kc.items.get(id) && extPlace(kc.items.get(id)));
      if (!p) return null;
      const info = p.ext ? `${esc(p.text || '관광명소')}` : `${esc(AREA[p.id] || '')} · ${p.stay}분${p.indoor ? ' · 실내' : ''}`;
      const more = p.ext ? (p.address ? `<p>${esc(p.address.replace(/^제주특별자치도\s*/, ''))}${p.url ? ` · <a href="${esc(p.url)}" target="_blank" rel="noopener">카카오맵 ↗</a>` : ''}</p>` : '') : p.text ? `<p>${esc(p.text)}</p>` : '';
      return { p, html: `<div class="km-pop"><button type="button" class="km-x" data-ovclose aria-label="닫기">✕</button><b>${esc(p.name)}</b><span>${info}</span>${more}<p class="km-pop-h">어느 날에 넣을까요?</p><div class="km-days">${dayBtns(p.id)}</div></div>` };
    }
    if (ov.from !== 'map') return null;   // 목록에서 누른 줄은 목록 안에서 고침 (지도는 그곳만 강조)
    const [k, j] = o.split('-').map(Number), tl = timeline(k, n), r = tl.rows[j];
    if (!r || r.kind === 'checkin') return null;
    const sight = r.kind === 'sight';
    return { p: r.p, html: `<div class="km-pop"><button type="button" class="km-x" data-ovclose aria-label="닫기">✕</button><b>${esc(r.p.name)}</b><span>${k + 1}일차 · ${hhmm(r.arrive)}${sight ? ` · ${r.leave - r.arrive}분` : ` · ${LABELS[r.kind]}`}</span>${ovActs(k, j, r, n)}</div>` };
  }
  // 일정에 든 곳의 할 일: 빼기 · 다른 날로 · 다른 곳으로 바꾸기(검색) · (식사는) 식당 고르기
  function ovActs(k, j, r, n) {
    const sight = r.kind === 'sight', row = `${k}-${j}`, on = ov.swap.row === row, delKind = r.extra ? 'sight' : r.kind;
    const others = Array.from({ length: n }, (_, x) => (x === k ? '' : `<option value="${x}">${x + 1}일차로</option>`)).join('');
    return `<div class="km-acts"><button type="button" class="del" data-ovdel="${k}" data-id="${esc(r.p.id)}" data-kind="${delKind}">빼기</button><button type="button" data-ovswap="${row}" aria-expanded="${on}">${sight ? '다른 곳으로 바꾸기' : '다른 식당 찾기'}</button>${sight && n > 1 ? `<select data-ovmove="${k}" data-id="${esc(r.p.id)}" aria-label="${esc(r.p.name)} 다른 날로 옮기기"><option value="">다른 날로</option>${others}</select>` : ''}${sight || r.extra ? '' : `<button type="button" data-ovmeal="${k}" data-kind="${r.kind}">추천에서 고르기</button>`}</div>`;
  }
  // 목록 안 '다른 곳으로 바꾸기': 이름 검색(우리 목록 + 카카오맵), 검색 전에는 가까운 곳 추천
  const swapKindOk = (slot, kind) => (slot === 'sight' ? kind === 'sight' : slot === 'xcafe' ? kind === 'cafe' : kind === 'meal' || kind === 'cafe');
  function ovSwapPanel(k, j, r, n, ctx) {
    const S = ov.swap, row = `${k}-${j}`;
    if (S.row !== row) return '';
    const planned = new Set(state.days.flatMap((d) => [...d.ids, d.breakfast, d.lunch, d.cafe, d.dinner]).filter(Boolean));
    let list, head;
    if (S.res) { list = S.res; head = S.busy ? '찾는 중… (카카오맵에서 더 찾는 중)' : `찾은 곳 ${list.length}곳`; }
    else {
      const want = r.kind === 'sight' ? 'sight' : r.kind === 'cafe' ? 'cafe' : 'meal';
      const near = places.filter((p) => kindOf(p) === want && !planned.has(p.id) && (want !== 'sight' || fit(p, ctx.month))).map((p) => itemOf(p));
      if (want === 'sight') kc.items.forEach((it) => { if (!planned.has(it.id)) near.push(it); });
      list = near.map((it) => ({ it, m: travelMin(r.p, it) })).sort((a, b) => a.m - b.m).slice(0, 6).map((x) => x.it);
      head = `${esc(r.p.name)} 근처`;
    }
    S.items = new Map(list.map((it) => [it.key, it]));
    const li = (it) => `<li><button type="button" data-ovswapto="${esc(it.key)}"${planned.has(it.id) && !it.shop ? ' class="in"' : ''}><b>${esc(it.name)}</b><span>${esc(it.sub || '')} · 여기서 약 ${travelMin(r.p, it)}분${planned.has(it.id) && !it.shop ? ' · 이미 일정에 있음(옮겨 와요)' : ''}</span></button></li>`;
    return `<div class="ov-swap"><form data-ovswapq="${row}" role="search" action="#"><input type="search" name="q" value="${esc(S.q)}" placeholder="${r.kind === 'sight' ? '관광지 이름으로 찾기' : '식당·카페 이름이나 메뉴로 찾기'}" aria-label="바꿀 곳 찾기" autocomplete="off" enterkeyhint="search"><button type="submit" class="btn">찾기</button></form><p class="swap-h">${head}</p>${list.length ? `<ul>${list.map(li).join('')}</ul>` : `<p class="swap-h">${S.busy ? '' : '맞는 곳이 없어요. 다른 이름으로 찾아보세요.'}</p>`}</div>`;
  }
  async function runSwap(row, q) {
    const S = ov.swap, seq = ++S.seq, [k, j] = row.split('-').map(Number);
    const r = timeline(k, getContext().days.length).rows[j];
    if (!r) return;
    S.row = row; S.q = q;
    if (!norm(q)) { S.res = null; S.busy = false; render(); return; }
    const slotK = r.extra ? 'xcafe' : r.kind;
    const db = searchDb(q).filter((x) => swapKindOk(slotK, x.kind));
    S.res = db; S.busy = !!kakao?.places; render();
    if (!kakao?.places) return;
    const kk = (await searchKakao(q, db)).filter((x) => swapKindOk(slotK, x.kind) && (r.kind !== 'sight' || x.tour));
    if (seq !== S.seq) return;
    const seen = new Set();
    S.res = [...db.filter((x) => x.rank <= 1), ...kk.filter((x) => !JUNK.test(x.name)), ...db.filter((x) => x.rank > 1)]
      .filter((x) => { const k = norm(x.name); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 15);
    S.busy = false; render();
    el.ovDays.querySelector(`form[data-ovswapq="${row}"] input`)?.focus?.({ preventScroll: true });
  }
  // 바꿀 관광지로 카카오맵 결과 중 구경할 만한 곳만 (병원·회사·숙소 등 제외)
  const TOURISH = /여행|관광|명소|공원|해수욕장|해변|박물관|미술관|기념관|전시|테마|체험|오름|폭포|동굴|숲|정원|수목원|목장|등대|항구|섬|산$|봉$|시장|사찰|절/;
  // 이름이 겹치면(한쪽이 다른 쪽을 포함) 같은 곳으로
  const sameName = (a, b) => { const x = norm(a), y = norm(b); return x.length >= 2 && y.length >= 2 && (x.includes(y) || y.includes(x)); };
  // 검색에 섞여 나오는 부속 시설 (주차장·매표소 등)
  const JUNK = /(주차장|매표소|화장실|정류장|안내소|입구|출구|사무실|관리소)$/;
  // (으)로: 받침이 없거나 ㄹ이면 '로'
  const ro = (w) => { const c = String(w).charCodeAt(String(w).length - 1), b = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return `${w}${b && b !== 8 ? '으로' : '로'}`; };
  function ovSwapTo(row, it, ctx) {
    const n = ctx.days.length, [k, j] = row.split('-').map(Number), d = state.days[k], r = timeline(k, n).rows[j];
    if (!r || !it) return '';
    let p = it.id.startsWith('k:') ? useExt(it) : byId[it.id];
    if (p && r.extra && it.shop) p = shopStop(p.id, it.shop);
    if (!p) return '';
    const old = r.p.name, now = it.shop || p.name;
    if (r.kind === 'sight' || r.extra) {
      if (p.id === r.p.id && !it.shop) return '';
      if (p.id !== r.p.id) dropAll(p.id);
      d.ids = d.ids.map((x) => (x === r.p.id ? p.id : x));
      reopt(k, n);
      const ok = feasible(timeline(k, n));
      return `${k + 1}일차 ${josa(old, '을', '를')} ${ro(now)} 바꾸고 동선을 가장 짧게 다시 맞췄어요.${ok ? '' : ' 시간이 빠듯해요. 그날 \'확인할 것\'을 봐 주세요.'}`;
    }
    ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((x) => { if (x !== r.kind && d[x] === p.id && !it.shop) { d[x] = ''; d[x + 'Shop'] = ''; } });
    d[r.kind] = p.id; d[r.kind + 'Shop'] = it.shop || '';
    reopt(k, n);
    return `${k + 1}일차 ${josa(LABELS[r.kind], '을', '를')} ${ro(now)} 바꾸고 동선을 다시 맞췄어요.`;
  }
  // 지도에 보이는 범위의 카카오맵 관광명소 (최대 45곳씩, 같은 범위는 한 번만)
  // 처음에는 섬을 여섯 구역으로 나눠 구역마다 찾아 고르게 (한 번에 찾으면 유명한 몇 곳만 나옴)
  const JEJU_RECTS = ['126.15,33.30,126.42,33.48', '126.40,33.42,126.75,33.57', '126.73,33.38,126.98,33.57', '126.62,33.22,126.95,33.40', '126.38,33.20,126.64,33.32', '126.15,33.18,126.40,33.30'];
  // 지도 확대 정도에 따라 이름 보이기 (멀면 숨김, 가까우면 회색 점 이름까지) + 멈추면 그 범위의 관광명소 찾기
  function watchMap(map, box) {
    const K = kakao.maps;
    const zoomCls = () => { const lv = map.getLevel(); box.classList.toggle('far', lv >= 12); box.classList.toggle('mid', lv === 11); box.classList.toggle('near', lv <= 9); };
    K.event.addListener(map, 'zoom_changed', zoomCls);
    K.event.addListener(map, 'idle', () => { zoomCls(); clearTimeout(kc.timer); kc.timer = setTimeout(() => fetchNear(map), 400); });
    // 처음 그릴 때는 지도가 움직이지 않으면 idle이 안 와서 한 번 직접
    setTimeout(() => { zoomCls(); fetchNear(map); }, 600);
  }
  function fetchNear(map = ov.map) {
    if (!kakao?.places || !map) return;
    if (!kc.seen.has('seed')) { kc.seen.add('seed'); JEJU_RECTS.forEach((r, i) => setTimeout(() => fetchArea(r), i * 250)); }
    const b = map.getBounds(), sw = b.getSouthWest(), ne = b.getNorthEast();
    if (map.getLevel() >= 10) return;   // 섬 전체 보기는 구역별로 이미 찾음
    fetchArea([sw.getLng(), sw.getLat(), ne.getLng(), ne.getLat()].map((x) => x.toFixed(3)).join(','));
  }
  function fetchArea(rect) {
    const key = rect.split(',').map((x) => (+x).toFixed(2)).join(',');
    if (kc.seen.has(key) || kc.seen.size > 50) return;
    kc.seen.add(key);
    let added = 0;
    const ours = places.filter((p) => p.lat && p.lng);
    const cb = (data, status, pg) => {
      if (status === kakao.ok) data.forEach((d) => {
        const id = `k:${d.id}`, x = { lat: +d.y, lng: +d.x };
        if (kc.items.has(id) || byId[id] && !byId[id].ext || !/^제주/.test(d.address_name || d.road_address_name || '')) return;
        if (JUNK.test(d.place_name) || /올레/.test(d.place_name)) return;   // 올레길 코스는 긴 길이라 점 하나로 넣기 어려움
        if (ours.some((p) => kmBetween(p, x) < (sameName(p.name, d.place_name) ? 2 : 0.15))) return;   // 우리 목록에 있는 곳
        const cat = (d.category_name || '').split(' > ').at(-1);
        kc.items.set(id, { key: id, id, name: d.place_name, ...x, kind: 'sight', sub: `${cat || '관광명소'} · 카카오맵`, addr: d.road_address_name || d.address_name || '', url: d.place_url || '', cat });
        added++;
      });
      if (status === kakao.ok && pg?.hasNextPage && pg.current < 3) pg.nextPage();
      else if (added) { if (ov.ctx && ov.map && el.ovMap.contains(ov.box)) ovKakao(ov.ctx); if (must.map) renderMust(); }
    };
    kakao.places.categorySearch('AT4', cb, { rect, size: 15 });
  }
  function ovKakao(ctx) {
    const K = kakao.maps, n = ctx.days.length;
    if (!ov.map || !el.ovMap.contains(ov.box)) {
      el.ovMap.innerHTML = `<div class="km-box ov-box"></div><p class="ov-msg" hidden></p><p class="map-tip">장소를 누르면 빼기·바꾸기·옮기기. 회색 점은 아직 안 넣은 관광지예요(확대하면 이름과 더 많은 곳이 보여요).</p>${LEGEND}`;
      ov.box = el.ovMap.firstChild;
      ov.map = new K.Map(ov.box, { center: new K.LatLng(33.375, 126.55), level: 10 });
      ov.map.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
      K.event.addListener(ov.map, 'click', () => { if (ov.open) { ov.open = ''; ov.swap.row = ''; render(); } });
      watchMap(ov.map, ov.box);
      ov.sig = '';
    }
    ov.ctx = ctx;
    ov.objs.forEach((o) => o.setMap(null));
    ov.objs = []; ov.lines = []; ov.byKey = {};
    const add = (o) => { o.setMap(ov.map); ov.objs.push(o); return o; };
    const at = (p) => new K.LatLng(p.lat, p.lng);
    const put = (p, html, z) => add(new K.CustomOverlay({ position: at(p), content: html, zIndex: z, clickable: true }));
    const spots = new Map();   // 같은 자리(같은 식당가에서 아침·저녁 등)는 한 표시에 번호를 나란히
    const planned = new Set(), bb = new K.LatLngBounds(), homes = new Map();
    state.days.forEach((d, k) => {
      const tl = timeline(k, n), nos = stopNos(tl), c = `d${(k % 7) + 1}`;
      [tl.b.from, tl.b.to].forEach((p) => { if (p && p !== AIRPORT) homes.set(`${p.lat},${p.lng}`, p); });
      const pts = [tl.b.from, ...tl.rows.map((r) => r.p), tl.b.to].filter(Boolean);
      pts.forEach((p) => bb.extend(at(p)));
      if (pts.length > 1) {
        const key = routeKey(pts), enc = ROUTES[key];
        if (!enc) needRoute(key);
        const line = add(new K.Polyline({ path: (enc ? decodePoly(enc).map(([a, b]) => new K.LatLng(a, b)) : pts.map(at)), strokeWeight: 5, strokeColor: DAY_COLORS[k % 7], strokeOpacity: 0.85, strokeStyle: enc ? 'solid' : 'shortdash', zIndex: 1 }));
        line.day = k; ov.lines.push(line); ov.byKey[key] = line;
      }
      tl.rows.forEach((r, j) => {
        planned.add(r.p.id);
        const row = `${k}-${j}`, sel = ov.open === row ? ' sel' : '';
        if (r.kind !== 'checkin') { const key = `${r.p.lat.toFixed(4)},${r.p.lng.toFixed(4)}`; if (!spots.has(key)) spots.set(key, []); spots.get(key).push({ r, row, k, c, sel, no: nos.rows[j] }); }
        else if (r.kind === 'checkin') put(r.p, `<span class="km-stop km-in ${c}" data-row="${row}" data-day="${k}" title="${esc(r.p.name)} 체크인"><em class="km-house"></em><b>${nos.rows[j]}</b><span>${esc(r.p.name)}</span></span>`, 5);
      });
    });
    // 구경할 곳: 번호 · 식사·카페: 번호 + 아이콘. 같은 자리면 번호를 나란히 (번호마다 그날 색, 눌러서 고름)
    spots.forEach((g) => {
      const e0 = g[0], meal = g.find((e) => e.r.kind !== 'sight'), name = e0.r.p.name;
      const ico = meal ? `<em class="km-mi">${svgIcon(meal.r.kind)}</em>` : '';
      const lbl = (e) => (e.r.kind === 'sight' ? '' : `${LABELS[e.r.kind]} · `);
      if (g.length === 1) {
        put(e0.r.p, `<button type="button" class="km-stop${meal ? ` km-meal ${e0.r.kind}` : ''} ${e0.c}${e0.sel}" data-ovpick="${e0.row}" data-row="${e0.row}" data-day="${e0.k}" title="${lbl(e0)}${esc(name)}"><b>${e0.no}</b>${ico}${name ? `<span>${esc(name)}</span>` : ''}</button>`, meal ? 4 : 5);
        return;
      }
      put(e0.r.p, `<span class="km-stop km-multi${meal ? ' km-meal' : ''} ${e0.c}${g.some((e) => e.sel) ? ' sel' : ''}" title="${esc(name)}">${g.map((e) => `<b class="${e.c}" role="button" tabindex="0" data-ovpick="${e.row}" data-row="${e.row}" data-day="${e.k}" title="${e.k + 1}일차 ${e.no}번 · ${lbl(e)}${esc(e.r.p.name)}">${e.no}</b>`).join('')}${ico}${name ? `<span>${esc(name)}</span>` : ''}</span>`, 5);
    });
    homes.forEach((p) => put(p, `<span class="km-home" title="${esc(p.name)} (숙소)"><em class="km-house"></em><span>${esc(p.name)}</span></span>`, 3));
    put(AIRPORT, `<span class="km-apt" title="제주공항">${PLANE_SVG}</span>`, 3);
    // 아직 안 넣은 관광지: 우리 목록(회색 점) + 카카오맵 관광명소(작은 점). 이름은 확대하거나 가리키면
    const cand = (p, x) => put(p, `<button type="button" class="km-cand${x ? ' kx' : ''}${ov.open === `c:${p.id}` ? ' sel' : ''}" data-ovcand="${esc(p.id)}" title="${esc(p.name)}"><i></i><span>${esc(p.name)}</span></button>`, ov.open === `c:${p.id}` ? 6 : x ? 1 : 2);
    places.filter((p) => kindOf(p) === 'sight' && !planned.has(p.id) && fit(p, ctx.month)).forEach((p) => cand(p, false));
    kc.items.forEach((it) => { if (!planned.has(it.id)) cand(it, true); });
    const pop = ovPopup(ctx);
    if (pop) add(new K.CustomOverlay({ position: at(pop.p), content: pop.html, zIndex: 20, yAnchor: 1.12, clickable: true }));
    const msg = el.ovMap.querySelector('.ov-msg');
    if (msg) { msg.hidden = !ov.msg; msg.textContent = ov.msg; }
    ov.map.relayout();
    // 일정이 새로 만들어지거나 숙소가 바뀌면 전체가 보이게
    const sig = `${n}|${state.stays.join(',')}|${state.seed}|${state.days.map((d) => d.region).join(',')}`;
    if (sig !== ov.sig && !bb.isEmpty?.()) { ov.sig = sig; ov.map.setBounds(bb, 30, 30, 30, 30); }
  }
  // 일정 줄 ↔ 카카오 지도 강조
  function klight(day, row) {
    if (!ov.map || !el.ovMap.contains(ov.box)) return;
    ov.lines.forEach((l) => l.setOptions({ strokeOpacity: day == null || l.day === +day ? 0.9 : 0.18, strokeWeight: l.day === +day ? 7 : 5, zIndex: l.day === +day ? 2 : 1 }));
    ov.box.classList.toggle('focusing', day != null);
    ov.box.querySelectorAll('[data-day]').forEach((x) => {
      const on = day != null && x.dataset.day === String(day), hit = !!row && x.dataset.row === row;
      x.classList.toggle('on', on); x.classList.toggle('hit', hit);
      const w = x.parentElement; if (!w) return;
      if (w.dataset.z == null) w.dataset.z = w.style.zIndex;
      w.style.zIndex = hit ? 15 : on ? 8 : w.dataset.z;
    });
  }
  // 일정에 넣기·빼기·옮기기 (지도·목록 공통)
  // 받침에 따라 을/를 · 은/는
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return `${w}${c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b}`; };
  const dropAll = (id) => state.days.forEach((d) => { d.ids = d.ids.filter((x) => x !== id); if (d.xshop?.[id]) { d.xshop = { ...d.xshop }; delete d.xshop[id]; } ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((k) => { if (d[k] === id) { d[k] = ''; d[k + 'Shop'] = ''; } }); });
  // 그날 순서를 가장 짧게 (시간 고정은 지킴, 직접 옮긴 점심·카페 자리는 풀고)
  function reopt(k, n) {
    const d = state.days[k];
    if (d.ids.length < 2) return;
    Object.assign(d, okPins());
    const o = bestOrder(k, n, d, d.ids) || leastLate(k, n, d, d.ids);
    d.ids = o ? o.ids : routeOrder(d.ids.map((id) => byId[id]), bounds(k, n).from).map((p) => p.id);
  }
  function ovAdd(k, id, ctx) {
    const n = ctx.days.length, d = state.days[k], p = byId[id];
    if (!p) return '';
    if (nSights(d) >= MAX_PER_DAY && !d.ids.includes(id)) return `${k + 1}일차는 이미 ${MAX_PER_DAY}곳이에요. 한 곳을 빼고 넣어 주세요.`;
    dropAll(id);
    d.ids = [...d.ids, id];
    reopt(k, n);
    const o = feasible(timeline(k, n));
    return o ? `${josa(p.name, '을', '를')} ${k + 1}일차에 넣고 동선을 가장 짧게 맞췄어요.` : `${josa(p.name, '을', '를')} ${k + 1}일차에 넣었는데 시간이 빠듯해요. 그날 '확인할 것'을 봐 주세요.`;
  }

  // ── 그리기 ──
  const noteOf = (k) => (areaNote && areaNote.k === k ? `<p class="area-note" role="status">${areaNote.html} <button type="button" data-areaundo>되돌리기</button></p>` : '');
    const opt = (v, label, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
  // k: 그날 꼭 가고 싶은 곳 중 그 지역에서 40분 안인 곳 수를 붙임 (지역을 바꿔도 그날에 남는 곳)
  const regionOpts = (cur, k = -1) => {
    const mine = k < 0 ? [] : state.must.filter((m) => byId[m.id] && mustDay(m) === k).map((m) => byId[m.id]);
    return REGION_OPTIONS.map((r) => { const c = mine.filter((p) => awayFrom(r, p) <= MUST_NEAR).length; return opt(r, `${REGION_BY[r].members ? `${r} 전체 (${REGION_BY[r].short})` : regionLabel(r)}${c ? ` · 꼭 ${c}곳` : ''}`, cur === r); }).join('');
  };
  const areaSelect = (k, attr) => `<select ${attr}="${k}" aria-label="${k + 1}일차 지역">${regionOpts(state.days[k]?.region, k)}</select>`;
  // 연박한 다음 날 숙소 나서는 시각 (체크아웃하는 날은 체크아웃 시각)
  const startSelect = (k) => `<select class="stay-start" data-prestart="${k}" aria-label="${k + 1}일차 숙소 출발 시각 (연박)">${START_TIMES.map((t) => opt(t === '09:00' ? '' : t, `다음 날 출발 ${t}`, (state.days[k]?.start || '09:00') === t)).join('')}</select>`;
  const preSelect = (k) => `<select class="dc-area" data-prearea="${k}" aria-label="${k + 1}일차 지역"><option value="">지역은 알아서</option>${regionOpts(state.days[k]?.lockRegion ? state.days[k].region : '')}</select>`;
  // ── 꼭 가고 싶은 곳: 지도(카카오맵, 없으면 섬 지도) + 검색 + 담은 목록 ──
  const KIND_NAME = { sight: '구경', meal: '식사', cafe: '카페' };
  const norm = (x) => String(x || '').replace(/\s+/g, '').toLowerCase();
  // 대표 관광지: 제주관광지도(제주관광발전협의회)에 크게 표시된 곳 위주로 섬 전체를 골고루 → 요즘 핫플
  const REP_IDS = [
    'jc-yongduam', 'jc-nohyeong', 'jc-arboretum',                                                   // 제주시
    'e-hamdeok', 'e-donghwa', 'e-bijarim', 'e-mazeland', 'e-railbike', 'e-snoopy', 'e-ecoland', 'e-udo',   // 동북부
    'e-seongsan', 'e-seopji', 'e-ilchulland', 'e-herb', 's-hueree', 'e-seongeup',                  // 동남부
    's-soesokkak', 's-cheonjiyeon', 's-submarine', 's-jusang', 's-teddy', 's-yeongsil',              // 남부
    'w-sanbang', 'w-camellia', 'w-osulloc', 'w-carmuseum', 'w-981', 'w-chocolate', 'w-marado',       // 서남부
    'w-hyeopjae', 'w-hallimpark', 'w-biyangdo', 'w-hwajowon', 'w-arte',                              // 서북부
  ];
  const REPS = [...new Set([...REP_IDS, ...HOT.keys()])]
    .map((id) => byId[id]).filter((p) => p && kindOf(p) === 'sight' && p.active !== false).slice(0, 40);
  const itemOf = (p, shop) => (shop
    ? { key: `${p.id}#${shop.name}`, id: p.id, shop: shop.name, name: shop.name, lat: p.lat, lng: p.lng, kind: kindOf(p) === 'cafe' ? 'cafe' : 'meal', sub: `${p.name}${shop.menu ? ` · ${shop.menu}` : ''}` }
    : { key: p.id, id: p.id, name: p.name, lat: p.lat, lng: p.lng, kind: kindOf(p), sub: `${AREA[p.id]} · ${KIND_NAME[kindOf(p)]}${HOT.has(p.id) ? ' · 요즘 핫플' : ''}` });
  function searchDb(q) {
    const k = norm(q);
    if (!k) return [];
    const out = [];
    places.forEach((p) => {
      if (norm(p.name).includes(k)) out.push({ ...itemOf(p), rank: norm(p.name).startsWith(k) ? 0 : 1 });
      shopsOf(p.id).forEach((x) => { if (norm(x.name).includes(k) || norm(x.menu).includes(k)) out.push({ ...itemOf(p, x), rank: norm(x.name).includes(k) ? 1 : 2 }); });
    });
    return out.sort((a, c) => a.rank - c.rank).slice(0, 15);
  }
  const must = { more: [], pop: [], q: '', res: null, busy: false, map: null, overlays: [], seq: 0, items: new Map(), msg: '', kerr: false };
  // 그 달 인기 관광지 → 꼭 가기 목록 항목. 우리 장소는 그대로, 아니면 'k:t관광공사id' 임시 장소
  function popItems(m) {
    return (POP[m] || []).map((x) => {
      const p = x.place && byId[x.place];
      if (p) return p.active === false ? null : itemOf(p);
      if (x.place) return null;                    // 숨긴 우리 장소
      const it = { key: `k:${x.id}`, id: `k:${x.id}`, name: x.name, lat: x.lat, lng: x.lng, kind: 'sight', cat: '관광지' };
      return { ...it, sub: areaOf(it) };
    }).filter(Boolean).map((it, r) => ({ ...it, rank: r + 1, sub: `${it.sub.split(' · ')[0]} · ${m}월 인기 ${r + 1}위` }));
  }
  // 카카오 장소 검색 (키가 있을 때). 제주 안만, 우리 장소와 이름이 같고 1km 안이면 우리 것으로
  function searchKakao(q, db) {
    if (!kakao?.places) return Promise.resolve([]);
    return new Promise((res) => {
      kakao.places.keywordSearch(q, (data, status) => {
        // ZERO_RESULT는 결과 없음, 그 밖(ERROR)은 키·도메인 문제
        if (status !== kakao.ok) { if (status !== 'ZERO_RESULT') must.kerr = true; return res([]); }
        must.kerr = false;
        res(data.filter((d) => /^제주/.test(d.address_name || d.road_address_name || ''))
          .map((d) => {
            const code = d.category_group_code, cat = (d.category_name || '').split(' > ').at(-1);
            return { key: `k:${d.id}`, id: `k:${d.id}`, name: d.place_name, lat: +d.y, lng: +d.x, kind: code === 'CE7' ? 'cafe' : code === 'FD6' ? 'meal' : 'sight', tour: code !== 'AD5' && !/숙박|호텔|펜션|게스트하우스|모텔|민박|리조트/.test(d.category_name || '') && (code === 'AT4' || code === 'CT1' || TOURISH.test(d.category_name || '')), sub: `${cat || '장소'} · ${(d.road_address_name || d.address_name || '').replace(/^제주특별자치도\s*/, '')}`, addr: d.road_address_name || d.address_name || '', url: d.place_url || '', cat };
          })
          .filter((x) => !db.some((y) => norm(y.name) === norm(x.name) && kmBetween(x, y) < 1)));
      }, { rect: '126.08,33.10,126.98,33.58', size: 15 });
    });
  }
  async function runSearch(q) {
    must.q = q;
    const seq = ++must.seq;
    if (!norm(q)) { must.res = null; renderMust(); return; }
    const db = searchDb(q);
    must.res = db; must.busy = !!kakao?.places; renderMust();
    if (!kakao?.places) return;
    const kk = await searchKakao(q, db);
    if (seq !== must.seq) return;
    // 이름이 맞는 등록 장소 → 카카오맵 결과 → 메뉴로 걸린 가게 (목록에 없는 곳이 아래로 묻히지 않게)
    const top = db.filter((x) => x.rank <= 1).slice(0, 6);
    must.res = [...top, ...kk, ...db.filter((x) => !top.includes(x))]; must.busy = false; renderMust();
  }
  const isMust = (key) => state.must.some((m) => m.key === key);
  function toggleMust(key) {
    if (isMust(key)) state.must = state.must.filter((m) => m.key !== key);
    else {
      const it = must.items.get(key);
      if (!it) return;
      if (state.must.length >= MUST_MAX) { must.msg = `꼭 가고 싶은 곳은 ${MUST_MAX}곳까지 담을 수 있어요.`; return; }
      const m = okMust([it])[0];
      if (!m) return;
      extPlace(m); state.must = [m, ...state.must];   // 방금 담은 곳이 목록 맨 위
    }
    must.msg = ''; dirty = true;
  }
  // 섬 지도 (카카오맵을 못 쓸 때)
  function mustSvg(reps, res) {
    const coast = `M${COAST.map(([a, b]) => pt({ lat: a, lng: b })).join(' L')} Z`;
    const dot = (it, cls, r, label) => `<g class="mp ${cls}" data-mkey="${esc(it.key)}" role="button" tabindex="-1"><circle cx="${X(it.lng).toFixed(1)}" cy="${Y(it.lat).toFixed(1)}" r="${r}"></circle>${label ? `<text x="${X(it.lng).toFixed(1)}" y="${(Y(it.lat) - r - 2).toFixed(1)}" class="mp-t">${esc(it.name)}</text>` : ''}<title>${esc(it.name)}</title></g>`;
    const houses = myStays().map((h) => { const x = X(h.lng), y = Y(h.lat); return `<g class="mp-stay"><path d="M${x} ${y - 6} L${x + 5} ${y - 1} V${y + 4} H${x - 5} V${y - 1} Z"></path><text x="${x}" y="${y - 8}" class="mp-t">${esc(h.name)}</text><title>${esc(h.name)} (숙소)</title></g>`; }).join('');
    return `<svg viewBox="0 0 360 172" role="img" aria-label="꼭 가고 싶은 곳 지도">
      <path class="isl-edge" d="${coast}"></path>${houses}
      ${TOWNS.map(([t, la, ln]) => `<text x="${X(ln).toFixed(1)}" y="${Y(la).toFixed(1)}" class="town-t" style="font-size:6.5px">${t}</text>`).join('')}
      ${plane(X(AIRPORT.lng), Y(AIRPORT.lat), 9, 'apt')}
      ${reps.filter((it) => !isMust(it.key)).map((it) => dot(it, 'rep', 2.6, true)).join('')}
      ${(res || []).filter((it) => !isMust(it.key)).map((it) => dot(it, 'res', 3.2, true)).join('')}
      ${state.must.map((m, k) => `<g class="mp must" data-mkey="${esc(m.key)}"><circle cx="${X(m.lng).toFixed(1)}" cy="${Y(m.lat).toFixed(1)}" r="5.2"></circle><text x="${X(m.lng).toFixed(1)}" y="${(Y(m.lat) + 2.2).toFixed(1)}" class="no">${k + 1}</text><title>${esc(m.name)}</title></g>`).join('')}
    </svg>`;
  }
  // 카카오맵: 지도는 한 번 만들고 표시만 다시 그림
  function kakaoPins(reps, res) {
    const K = kakao.maps;
    if (!must.map || !el.mustMap.contains(must.map.box)) {
      el.mustMap.innerHTML = '<div class="km-box"></div>';
      const box = el.mustMap.firstChild;
      must.map = new K.Map(box, { center: new K.LatLng(33.375, 126.55), level: 10 });
      must.map.box = box;
      must.map.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
      watchMap(must.map, box);
    }
    must.overlays.forEach((o) => o.setMap(null));
    const pin = (it, cls, label) => {
      const o = new K.CustomOverlay({ position: new K.LatLng(it.lat, it.lng), clickable: true, yAnchor: 1, zIndex: cls === 'must' ? 3 : cls === 'res' ? 2 : 1,
        content: `<button type="button" class="km-pin ${cls}" data-mkey="${esc(it.key)}" title="${esc(it.name)}">${label}</button>` });
      o.setMap(must.map); return o;
    };
    // 대표 관광지 말고도: 우리 목록의 다른 관광지(회색 점) + 카카오맵 관광명소(작은 점). 누르면 꼭 가기로 담음
    const dot = (it, x) => { const o = new K.CustomOverlay({ position: new K.LatLng(it.lat, it.lng), clickable: true, zIndex: x ? 0 : 1,
      content: `<button type="button" class="km-cand${x ? ' kx' : ''}" data-mkey="${esc(it.key)}" title="${esc(it.name)} · 눌러서 꼭 가기"><i></i><span>${esc(it.name)}</span></button>` }); o.setMap(must.map); return o; };
    must.overlays = [
      ...must.more.filter((it) => !isMust(it.key)).map((it) => dot(it, must.pop.length > 0)),
      ...must.pop.filter((it) => !isMust(it.key)).map((it) => dot(it, it.rank > POP_NAMED)),
      ...[...kc.items.values()].filter((it) => !isMust(it.key)).map((it) => dot(it, true)),
      ...reps.filter((it) => !isMust(it.key)).map((it) => pin(it, 'rep', `<i></i><span>${esc(it.name)}</span>`)),
      ...(res || []).filter((it) => !isMust(it.key)).map((it) => pin(it, 'res', `<i></i><span>${esc(it.name)}</span>`)),
      ...state.must.map((m, k) => pin(m, 'must', `<b>${k + 1}</b><span>${esc(m.name)}</span>`)),
      ...myStays().map((h) => { const o = new K.CustomOverlay({ position: new K.LatLng(h.lat, h.lng), yAnchor: 1, zIndex: 4, content: `<span class="km-pin stay" title="${esc(h.name)}"><em class="km-house"></em><span>${esc(h.name)}</span></span>` }); o.setMap(must.map); return o; }),
    ];
    // 검색하면 결과가 다 보이게
    if (res?.length && must.fitSeq !== must.seq) {
      must.fitSeq = must.seq;
      const bb = new K.LatLngBounds();
      res.forEach((it) => bb.extend(new K.LatLng(it.lat, it.lng)));
      if (res.length > 1) must.map.setBounds(bb, 40, 40, 40, 40); else must.map.setCenter(new K.LatLng(res[0].lat, res[0].lng));
    }
    must.map.relayout();
  }
  // 이름으로 찾아 고른 숙소 (정확한 위치를 아는 곳만, 같은 곳은 한 번)
  const myStays = () => [...new Set(state.stays.filter((x) => state.stayExt[x]))].map((x) => state.stayExt[x]);
  function renderMust() {
    if (!el.mustMap) return;
    const month = getContext().month;
    const pop = popItems(month);
    const reps = pop.length ? pop.filter((it) => it.rank <= POP_BOLD) : REPS.map((p) => itemOf(p));
    must.pop = pop.filter((it) => it.rank > POP_BOLD);
    const res = must.res;
    const repIds = new Set([...reps, ...must.pop].map((it) => it.id));
    must.more = places.filter((p) => kindOf(p) === 'sight' && p.active !== false && !repIds.has(p.id)).map((p) => itemOf(p));
    must.items = new Map([...must.more, ...must.pop, ...kc.items.values(), ...reps, ...(res || []), ...state.must].map((it) => [it.key, it]));
    if (kakao?.maps) kakaoPins(reps, res); else el.mustMap.innerHTML = mustSvg(reps, res);
    // 담은 곳은 맨 위로 (방금 담은 곳이 가장 위)
    const onTop = (list) => { const rank = (it) => state.must.findIndex((m) => m.key === it.key); return [...list.filter((it) => rank(it) >= 0).sort((a, b) => rank(a) - rank(b)), ...list.filter((it) => rank(it) < 0)]; };
    const row = (it) => {
      const on = isMust(it.key);
      return `<li data-mkey="${esc(it.key)}" title="누르면 지도에서 위치를 보여 줘요"><span class="mr-kind ${it.kind}">${KIND_NAME[it.kind]}</span><span class="mr-main"><b>${esc(it.name)}</b><i>${esc(it.sub || '')}</i></span><button type="button" class="mr-add${on ? ' on' : ''}" data-mustadd="${esc(it.key)}" aria-pressed="${on}">${on ? '담음 ✓' : '꼭 가기'}</button></li>`;
    };
    el.mustRes.innerHTML = res
      ? `<p class="mr-h">찾은 곳 <span>${res.length}곳${must.busy ? ' · 카카오맵에서 더 찾는 중…' : ''}</span></p>${must.kerr ? '<p class="mr-msg">카카오맵 검색을 쓸 수 없어 지금제주에 등록된 곳만 보여요.</p>' : ''}${res.length ? `<ul>${onTop(res).map(row).join('')}</ul>` : `<p class="mr-empty">${must.busy ? '찾는 중…' : `'${esc(must.q)}'에 맞는 곳이 없어요.${kakao?.places ? '' : ' 지금은 지금제주에 등록된 곳만 찾을 수 있어요.'}`}</p>`}`
      : pop.length
        ? `<p class="mr-h">${month}월 인기 관광지 <span>여행객이 많이 찾아본 순서 · 한국관광 데이터랩</span></p><ul>${onTop(pop.slice(0, 20)).map(row).join('')}</ul>`
        : `<p class="mr-h">대표 관광지 <span>지도의 점이나 목록에서 고르세요</span></p><ul>${onTop(reps).map(row).join('')}</ul>`;
    const made = state.made;
    el.mustList.innerHTML = `<p class="mr-h">꼭 가고 싶은 곳 <span>${state.must.length ? `${state.must.length}곳 · 이 곳들을 중심으로 동선을 짜요` : '담은 곳이 없으면 알아서 골라요'}</span></p>
      ${must.msg ? `<p class="mr-msg">${esc(must.msg)}</p>` : ''}
      ${state.must.length ? `<ol>${state.must.map((m, k) => { const d = made ? mustDay(m) : -1; return `<li data-mkey="${esc(m.key)}"><b class="mr-no">${k + 1}</b><span class="mr-main"><b>${esc(m.name)}</b><i>${KIND_NAME[m.kind]}${m.shop ? ` · ${esc(byId[m.id]?.name || '')}` : m.id.startsWith('k:') ? ` · ${esc(m.cat || '카카오맵')}` : ` · ${esc(AREA[m.id] || '')}`}${made ? (d >= 0 ? ` · <strong>${d + 1}일차</strong>` : ' · <em>일정에 못 넣음</em>') : ''}</i></span><button type="button" class="mr-del" data-mustdel="${esc(m.key)}" aria-label="${esc(m.name)} 빼기">✕</button></li>`; }).join('')}</ol>` : ''}`;
  }
  // ── 묵는 곳: 숙소 이름으로 찾기 (카카오맵) ──
  const staySearch = { k: -1, q: '', res: null, busy: false, err: '', seq: 0 };
  // cont: 앞 밤과 같은 숙소(연박) → 숙소를 옮기는 밤이면 여기서 따로 찾기
  function stayFind(k, cont = false) {
    if (!kakao?.places) return '';
    const S = staySearch, on = S.k === k, cur = cont ? null : state.stayExt[state.stays[k]];
    return `<form class="stay-find" data-stayfind="${k}" action="#" role="search"><input type="search" name="q" value="${on ? esc(S.q) : ''}" placeholder="${cont ? '이 밤에 숙소를 옮기면 이름으로 찾기' : cur ? '다른 숙소 찾기' : '숙소가 정해졌으면 이름으로 찾기'}" aria-label="${k + 1}박 숙소 이름" autocomplete="off" enterkeyhint="search"><button type="submit" class="btn">찾기</button></form>
      ${cur ? `<p class="stay-at">📍 ${esc(cur.addr || cur.name)}${cur.url ? ` · <a href="${esc(cur.url)}" target="_blank" rel="noopener">카카오맵 ↗</a>` : ''}</p>` : ''}
      ${on && (S.res || S.busy || S.err) ? `<ul class="stay-res">${S.busy ? '<li class="mr-empty">찾는 중…</li>' : S.err ? `<li class="mr-empty">${esc(S.err)}</li>` : S.res.map((x) => `<li><button type="button" data-staypick="${k}" data-key="${esc(x.key)}"><b>${esc(x.name)}</b><span>${esc(x.cat)} · ${esc(x.addr.replace(/^제주특별자치도\s*/, ''))}</span></button></li>`).join('')}<li><button type="button" class="stay-close" data-stayclose>닫기</button></li></ul>` : ''}`;
  }
  function searchStay(k, q) {
    const S = staySearch, seq = ++S.seq;
    Object.assign(S, { k, q, res: null, busy: true, err: '' });
    render();
    const done = (data, status) => {
      if (seq !== S.seq) return;
      const list = (status === kakao.ok ? data : []).filter((d) => /^제주/.test(d.address_name || d.road_address_name || ''))
        .map((d) => ({ key: `h:${d.id}`, name: d.place_name, lat: +d.y, lng: +d.x, addr: d.road_address_name || d.address_name || '', url: d.place_url || '', cat: (d.category_name || '').split(' > ').at(-1) || '숙소' }));
      S.items = new Map(list.map((x) => [x.key, x]));
      Object.assign(S, { res: list.slice(0, 8), busy: false, err: list.length ? '' : status === kakao.ok || status === 'ZERO_RESULT' ? `'${q}'에 맞는 제주 숙소가 없어요.` : '카카오맵 검색을 쓸 수 없어요.' });
      render();
    };
    // 숙박(AD5)에서 먼저, 없으면 전체에서
    kakao.places.keywordSearch(q, (d, st) => (st === kakao.ok && d.some((x) => /^제주/.test(x.address_name || '')) ? done(d, st) : kakao.places.keywordSearch(q, done, { rect: '126.08,33.10,126.98,33.58', size: 15 })), { category_group_code: 'AD5', rect: '126.08,33.10,126.98,33.58', size: 15 });
  }
  // 밤 하나를 바꾸면 같은 곳이던(또는 비어 있던) 뒤 밤도 함께
  function setNight(k, v) {
    const old = state.stays[k];
    for (let j = k + 1; j < state.stays.length && (state.stays[j] === old || !state.stays[j]); j++) state.stays[j] = v;
    state.stays[k] = v;
    // 어느 밤에도 안 쓰는 찾은 숙소는 지움
    state.stayExt = stayExt = Object.fromEntries(Object.entries(state.stayExt).filter(([key]) => state.stays.includes(key)));
  }
  // 담은(고른) 것을 맨 위로, 나머지는 원래 순서
  const pinTop = (list, on) => [...list.filter(on), ...list.filter((x) => !on(x))];
  // ── 다듬기 검색: 더 담을 곳(관광지) · 먹을 곳(식당가·가게·카페) ──
  const side = { rec: { q: '', res: null, busy: false, seq: 0 }, meal: { q: '', res: null, busy: false, seq: 0, k: '' }, items: new Map() };
  function sideDb(kind, q) {
    const k = norm(q);
    if (!k) return [];
    const want = kind === 'sight' ? 'sight' : kind === 'cafe' ? 'cafe' : 'meal';
    const out = [];
    places.forEach((p) => {
      if (kindOf(p) !== want) return;
      if (norm(p.name).includes(k)) out.push({ ...itemOf(p), rank: norm(p.name).startsWith(k) ? 0 : 1 });
      if (want !== 'sight') shopsOf(p.id).forEach((x) => { if (norm(x.name).includes(k) || norm(x.menu).includes(k)) out.push({ ...itemOf(p, x), rank: norm(x.name).includes(k) ? 1 : 2 }); });
    });
    return out.sort((a, c) => a.rank - c.rank).slice(0, 20);
  }
  async function sideSearch(which, q) {
    const S = side[which];
    S.q = q;
    const seq = ++S.seq;
    if (!norm(q)) { S.res = null; render(); return; }
    const kind = which === 'rec' ? 'sight' : mealFocus() === 'cafe' ? 'cafe' : 'meal';
    S.k = kind;
    const db = sideDb(kind, q);
    S.res = db; S.busy = !!kakao?.places; render();
    if (!kakao?.places) return;
    const kk = (await searchKakao(q, db)).filter((x) => x.kind === kind);
    if (seq !== S.seq) return;
    const top = db.filter((x) => x.rank <= 1).slice(0, 6);
    S.res = [...top, ...kk, ...db.filter((x) => !top.includes(x))]; S.busy = false; render();
  }
  // 지도 미리 보기: 목록에서 가리킨 곳을 그날 지도에 표시 (지도 밖이면 잠깐 넓혀서)
  function previewPin(id) {
    const svg = el.dayMap.querySelector('svg');
    if (!svg) return;
    svg.querySelector('.cand')?.remove();
    if (svg.dataset.vb0) { svg.setAttribute('viewBox', svg.dataset.vb0); delete svg.dataset.vb0; }
    const p = id && (side.items.get(id) || byId[id]);
    if (!p || !Number.isFinite(p.lat)) return;
    let [x0, y0, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
    const x = X(p.lng), y = Y(p.lat), pad = 12 * (w / 360);
    if (x < x0 + pad || x > x0 + w - pad || y < y0 + pad || y > y0 + h - pad) {
      svg.dataset.vb0 = [x0, y0, w, h].join(' ');
      const l = Math.min(x0, x - 25), r = Math.max(x0 + w, x + 25), t = Math.min(y0, y - 20), b = Math.max(y0 + h, y + 15);
      w = r - l; h = b - t;
      if (w / h < 360 / 172) w = h * 360 / 172; else h = w * 172 / 360;
      x0 = (l + r - w) / 2; y0 = (t + b - h) / 2;
      svg.setAttribute('viewBox', [x0, y0, w, h].map((v) => v.toFixed(1)).join(' '));
    }
    const zk = w / 360;
    svg.insertAdjacentHTML('beforeend', `<g class="cand"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(6 * zk).toFixed(2)}"></circle><circle class="cand-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2 * zk).toFixed(2)}"></circle><text x="${x.toFixed(1)}" y="${(y - 9 * zk).toFixed(1)}" style="font-size:${(8 * zk).toFixed(2)}px">${esc(p.name)}</text></g>`);
  }
  // 목록 줄을 누르면 지도를 그 곳으로 (카카오맵은 가까이 확대, 섬 지도는 크게 표시)
  function mustFocus(key) {
    const it = must.items.get(key);
    if (!it) return;
    if (kakao?.maps && must.map) {
      const K = kakao.maps;
      if (must.map.getLevel?.() > 7) must.map.setLevel(7);
      must.map.panTo(new K.LatLng(it.lat, it.lng));
    }
    mustLight(key);
    if (window.matchMedia?.('(max-width: 859px)').matches) el.mustMap.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }
  // 목록 줄 ↔ 지도 표시
  function mustLight(key) {
    el.mustMap.querySelectorAll('.hit').forEach((x) => { x.classList.remove('hit'); if (x.tagName === 'BUTTON') x.parentElement.style.zIndex = ''; });
    if (!key) return;
    const m = [...el.mustMap.querySelectorAll('[data-mkey]')].find((x) => x.dataset.mkey === key);
    if (!m) return;
    m.classList.add('hit');
    if (m.tagName === 'g') m.parentNode.appendChild(m);
    else m.parentElement.style.zIndex = 9;   // 카카오 오버레이
  }

  function render() {
    // 일정에서 빠진 곳의 시간 고정은 지움
    state.days.forEach((d) => {
      const keep = new Set([...d.ids, ...['breakfast', 'lunch', 'cafe', 'dinner'].filter((k) => d[k])]);
      d.fix = Object.fromEntries(Object.entries(d.fix || {}).filter(([k]) => keep.has(k)));
      d.xshop = Object.fromEntries(Object.entries(d.xshop || {}).filter(([k]) => d.ids.includes(k)));
    });
    const ctx = getContext();
    const n = ctx.days.length;
    ensureDays(n);
    const i = state.active, day = state.days[i];
    const made = anyPlan();

    // 1. 박마다 숙소
    el.nDaysWrap.hidden = ctx.fromDates;
    el.nDays.value = String(state.nDays);
    el.arrive.value = state.arrive; el.depart.value = state.depart;
    el.stays.hidden = n < 2;
    // 연박이면 첫 밤에만 체크인, 마지막 밤에만 체크아웃
    const inOpts = (k) => opt('', '체크인: 일정 마치고', !state.checkin[k]) + CHECKIN_TIMES.map((t) => opt(t, `체크인 ${t}`, state.checkin[k] === t)).join('');
    const outOpts = (k) => CHECKOUT_TIMES.map((t) => opt(t, `체크아웃·출발 ${t}`, (state.checkout[k] || CHECKOUT_DEFAULT) === t)).join('');
    el.stays.innerHTML = n < 2 ? '' : `<p class="stays-h">묵는 곳 <span>밤마다 고르거나 이름으로 찾으세요. 첫 밤을 고르면 뒤 밤도 같은 곳으로 채워지고, 숙소를 옮기는 밤은 그 밤에서 따로 찾으면 돼요.</span></p>
      <div class="stays-list">${Array.from({ length: n - 1 }, (_, k) => {
        const contIn = k > 0 && sameStay(k, k - 1), contOut = k < n - 2 && sameStay(k, k + 1), set = !!state.stays[k];
        return `<div class="stay-night"><label for="night-${k}"><span>${k + 1}박 · ${esc(ctx.days[k].label)} 밤</span>
        <select id="night-${k}" data-night="${k}">${STAYS.map((s) => opt(s.key, s.name, state.stays[k] === s.key)).join('')}${Object.values(state.stayExt).length ? `<optgroup label="찾아서 고른 숙소">${Object.values(state.stayExt).map((s) => opt(s.key, `🏠 ${s.name}`, state.stays[k] === s.key)).join('')}</optgroup>` : ''}</select></label>
        ${stayFind(k, contIn)}
        ${set ? `<div class="stay-times">${contIn ? '<span class="stay-cont">연박</span>' : `<select data-checkin="${k}" aria-label="${k + 1}박 체크인 희망 시각">${inOpts(k)}</select>`}${contOut ? startSelect(k + 1) : `<select data-checkout="${k}" aria-label="${k + 1}박 체크아웃 시각 (그날 숙소 출발)">${outOpts(k)}</select>`}</div>
        <label class="stay-bf"><input type="checkbox" data-hotelbf="${k}"${state.hotelbf[k] ? ' checked' : ''}> 숙소 조식 있음 <span>${esc(ctx.days[k + 1].label)} 아침</span></label>` : ''}</div>`;
      }).join('')}</div>
      <p class="stays-note">일정은 체크인·체크아웃 시각을 기준으로 짜요. 체크아웃하는 날은 체크아웃 시각에 숙소를 나서 일정을 시작하고, 체크인 시각을 고르면 그 시각에 숙소에 들러 짐을 풀어요. 같은 숙소에 연달아 묵는 날은 다음 날 숙소 나서는 시간을 따로 고를 수 있어요. 숙소 조식이 있는 날은 아침 식당 추천을 빼고, 조식 뒤 점심 시간을 맞춰요.</p>`;

    // 2. 누구와·속도·컨셉
    el.who.innerHTML = WHO.map((w) => `<button type="button" class="chip sm${state.who === w.key ? ' on' : ''}" data-who="${esc(w.key)}" aria-pressed="${state.who === w.key}"><b>${esc(w.name)}</b></button>`).join('');
    el.rent.innerHTML = [[1, '렌터카 빌려요', `첫날 받기 ${RENT_PICKUP}분 · 마지막 날 반납 ${RENT_RETURN}분`], [0, '렌터카 없이', '택시·버스·투어 (이동 시간은 차 기준)']]
      .map(([v, name, desc]) => `<button type="button" class="chip sm${state.rent === !!v ? ' on' : ''}" data-rent="${v}" aria-pressed="${state.rent === !!v}"><b>${name}</b><span>${desc}</span></button>`).join('');
    if (el.rentGo) el.rentGo.hidden = state.rent;
    el.pace.innerHTML = Object.entries(PACES).map(([k, p]) => `<button type="button" class="chip sm${state.pace === k ? ' on' : ''}" data-pace="${k}" aria-pressed="${state.pace === k}"><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></button>`).join('');
    renderMust();
    el.indoor.checked = state.indoor;
    el.breakfastOn.checked = state.breakfast;
    el.cafeOn.checked = state.cafe;
    el.planAllBtn.textContent = made ? (dirty ? '바뀐 조건으로 다시 만들기' : '일정 다시 만들기') : '이 조건으로 일정 만들기';
    el.planAllBtn.classList.toggle('pulse', made && dirty);

    // 3. 전체 일정
    el.ovEmpty.hidden = made;
    el.ovBody.hidden = !made;
    el.editSec.hidden = !made;
    el.undo.hidden = !undo;
    el.bar.hidden = !made;
    if (made) renderOverview(ctx);
    if (made) renderDay(ctx, i, day);
    save();
    onChange();
  }

  // 하루 처음과 끝 줄: 첫날 공항 도착·렌터카 받기 / 체크아웃·숙소 출발 … 숙소 도착·체크인 / 렌터카 반납·공항 도착·비행기
  function dayEnds(tl) {
    const head = [], tail = [], b = tl.b;
    if (b.first) {
      head.push({ t: toMin(state.arrive), text: '제주공항 도착' });
      head.push(state.rent ? { t: toMin(state.arrive), text: `렌터카 받기 (셔틀·수속 약 ${RENT_PICKUP}분)`, cls: 'car' } : { t: toMin(state.arrive), text: '짐 찾고 출발 준비 (약 30분)' });
    } else if (b.from) {
      if (tl.hotelBf != null) head.push({ t: tl.hotelBf, text: `${b.from.name} 숙소 조식`, cls: 'bf' });
      head.push({ t: b.start, text: `${b.checkout != null ? '체크아웃 · ' : ''}${b.from.name} 숙소 출발`, cls: 'stay' });
    } else head.push({ t: b.start, text: '출발' });
    if (b.last) {
      if (state.rent) tail.push({ t: tl.finish, text: `렌터카 반납 (반납·공항 셔틀 약 ${RENT_RETURN}분)`, cls: 'car' });
      tail.push({ t: tl.finish + (state.rent ? RENT_RETURN : 0), text: `제주공항 도착 (비행기 ${AIRPORT_BEFORE}분 전까지)` });
      tail.push({ t: toMin(state.depart), text: '비행기 출발' });
    } else if (b.to) {
      if (b.checkin && !tl.checkedIn) tail.push({ t: Math.max(tl.finish, b.checkin.at ?? 0), text: `${b.to.name} 숙소 체크인`, cls: 'stay', endStay: true });
      else tail.push({ t: tl.finish, text: `${b.to.name} 숙소${tl.checkedIn ? '로 돌아오기' : ' 도착'}`, cls: 'stay', endStay: true });
    }
    // at: 지도에서 강조할 곳 — 하루 시작 지점(공항·나서는 숙소) / 끝 지점(공항·드는 숙소)
    head.forEach((x) => { if (b.from) x.at = 'from'; });
    tail.forEach((x) => { if (b.to) x.at = 'to'; });
    return { head, tail };
  }

  function renderOverview(ctx) {
    const n = ctx.days.length;
    if (kakao?.maps) ovKakao(ctx);
    else el.ovMap.innerHTML = mapSvg(ctx.days.map((_, k) => k), ctx, '날짜별 동선 지도') + (ov.msg ? `<p class="ov-msg">${esc(ov.msg)}</p>` : '');
    let totalDrive = 0;
    el.ovDays.innerHTML = state.days.map((d, k) => {
      const tl = timeline(k, n);
      totalDrive += tl.drive;
      const warn = warnings(k, n, tl, ctx);
      const ends = dayEnds(tl);
      const nos = stopNos(tl);
      const noTag = (no, stay) => (no ? `<b class="ov-no${stay ? ' stay' : ''}">${no}</b>` : '');
      const endLi = (x) => `<li class="end"${x.at ? ` data-row="${k}-${x.at}"` : ''}><time>${hhmm(x.t)}</time><span>${x.cls === 'car' ? '🚗 ' : x.cls === 'bf' ? '🍴 ' : ''}${esc(x.text)}</span></li>`;
      return `<article class="ov-day d${(k % 7) + 1}" data-day="${k}">
        <header><span class="dot" aria-hidden="true"></span><b>${k + 1}일차</b><span class="lbl">${esc(ctx.days[k].label)}</span>${areaSelect(k, 'data-ovarea')}</header>${noteOf(k)}
        <p class="ov-ends">운전 약 ${Math.round(tl.drive / 10) * 10}분</p>
        ${tl.rows.length ? `<ol>${ends.head.map(endLi).join('')}${tl.rows.map((r, j) => { const pick = r.kind !== 'checkin', open = ov.open === `${k}-${j}`; return `<li class="${r.kind}${pick ? ' pick' : ''}${open ? ' sel' : ''}" data-row="${k}-${j}"${pick ? ` data-ovpick="${k}-${j}" title="눌러서 빼기·바꾸기·옮기기"` : ''}><time>${hhmm(r.arrive)}</time><span>${noTag(nos.rows[j], r.kind === 'checkin')}${r.kind !== 'sight' ? `<i>${LABELS[r.kind]}</i>` : ''}${esc(r.kind === 'checkin' ? `${r.p.name} 숙소` : r.p.name)}${r.fixed != null ? ` <em class="fix-tag${r.miss > 10 ? ' late' : ''}">🔒${hhmm(r.fixed)}</em>` : ''}${mustTag(r, k)}</span>${open ? ovActs(k, j, r, n) + ovSwapPanel(k, j, r, n, ctx) : ''}</li>`; }).join('')}${ends.tail.map(endLi).join('')}</ol>` : '<p class="plan-empty">이날은 시간이 짧아 비워 뒀어요.</p>'}
        ${warn.length ? `<p class="ov-warn">확인할 것 ${warn.length}개</p>` : ''}
        <button type="button" class="ov-edit" data-edit="${k}">이 날 다듬기 →</button>
      </article>`;
    }).join('');
    stayAdvice(n, ctx);
    busPromo(n);
    el.ovAside.textContent = `총 운전 약 ${Math.round(totalDrive / 60 * 2) / 2}시간`;
    // 예상 관람료 (어른 1인, 금액을 입력한 곳만)
    const sights = state.days.flatMap((d) => d.ids.map((id) => byId[id]));
    const priced = sights.filter((p) => !p.fee?.free && p.fee?.adult != null && p.fee.adult !== '');
    const unknown = sights.filter((p) => !p.fee?.free && (p.fee?.adult == null || p.fee.adult === '') && p.fee?.note);
    el.feeTotal.hidden = !priced.length && !unknown.length;
    el.feeTotal.textContent = `예상 관람료 (어른 1인) ${won(priced.reduce((s, p) => s + Number(p.fee.adult), 0))}${unknown.length ? ` + 금액 미확인 ${unknown.length}곳 (${unknown.map((p) => p.name).join(', ')})` : ''}`;
    const total = state.days.reduce((s, d) => s + d.ids.length, 0);
    el.barText.textContent = `${total}곳 · ${n === 1 ? '당일' : `${n - 1}박 ${n}일`}`;
  }

  // 숙소를 아직 안 정한 밤: 지금 일정으로 운전이 가장 짧아지는 숙소 지역 (그날 마지막 곳 → 숙소 → 다음 날 첫 곳)
  function stayAdvice(n, ctx) {
    const box = el.stayAdvice;
    if (!box) return;
    const open = Array.from({ length: Math.max(0, n - 1) }, (_, k) => k).filter((k) => !state.stays[k]);
    box.hidden = !open.length || !anyPlan();
    if (box.hidden) { box.innerHTML = ''; return; }
    const AREAS = STAYS.filter((x) => x.lat);
    const keep = state.stays.slice();
    const driveOf = (days) => days.reduce((sum, k) => sum + timeline(k, n).drive, 0);
    const touched = [...new Set(open.flatMap((k) => [k, k + 1]))];
    let one = [], per = [], perD = 0;
    try {
      // 한 곳에 계속 묵는다면 (안 정한 밤 모두 같은 곳)
      one = AREAS.map((a) => { open.forEach((k) => { state.stays[k] = a.key; }); const d = driveOf(touched); open.forEach((k) => { state.stays[k] = ''; }); return { a, d }; }).sort((x, y) => x.d - y.d);
      // 밤마다 따로 고른다면
      per = open.map((k) => {
        const r = AREAS.map((a) => { state.stays[k] = a.key; const d = driveOf([k, k + 1]); state.stays[k] = ''; return { a, d }; }).sort((x, y) => x.d - y.d);
        return { k, best: r[0], next: r[1] };
      });
      per.forEach((x) => { state.stays[x.k] = x.best.a.key; }); perD = driveOf(touched); open.forEach((k) => { state.stays[k] = ''; });
    } finally { state.stays = keep; }
    const nm = (a) => esc(a.name);
    const night = (k) => `${k + 1}박 ${esc(ctx.days[k].label)}`;
    const diff = one[1] ? Math.round((one[1].d - one[0].d) / open.length / 5) * 5 : 0;
    const perGain = Math.round((one[0].d - perD) / 5) * 5;
    const split = per.length > 1 && new Set(per.map((x) => x.best.a.key)).size > 1 && perGain >= 15;   // 옮겨서 15분 넘게 줄 때만
    box.innerHTML = `<p class="sa-h">숙소를 아직 정하지 않았다면</p>
      <p>지금 일정으로는 <b>${nm(one[0].a)}</b>에 묵을 때 동선이 가장 좋아요${diff >= 10 ? ` (다음으로 좋은 ${nm(one[1].a)}보다 하루 운전이 약 ${diff}분 짧아요)` : one[1] ? ` · 비슷한 곳: ${nm(one[1].a)}` : ''}. 그날 마지막 장소에서 숙소, 숙소에서 다음 날 첫 장소까지의 거리로 골랐어요.</p>
      ${split ? `<p>밤마다 옮겨도 된다면 ${per.map((x) => `${night(x.k)} <b>${nm(x.best.a)}</b>`).join(', ')} 순서가 가장 짧아요 (한 곳에 묵을 때보다 운전 약 ${perGain}분 덜해요).</p>` : ''}
      <div class="sa-acts"><button type="button" class="btn ghost" data-stayall="${esc(one[0].a.key)}">${nm(one[0].a)}로 숙소 정하기</button>${split ? `<button type="button" class="btn ghost" data-stayper="${esc(per.map((x) => `${x.k}:${x.best.a.key}`).join(','))}">밤마다 추천 지역으로</button>` : ''}</div>`;
  }

  // 부릉제주 원데이 버스투어: 렌터카 없이 → 이동 시간 / 렌터카 → 주차·맥주 한 잔·사고 걱정. 운전이 가장 긴 날을 짚어 줌
  function busPromo(n) {
    const box = el.busPromo;
    if (!box) return;
    box.hidden = !anyPlan();
    if (box.hidden) return;
    const drives = state.days.map((d, k) => ({ k, d, drive: timeline(k, n).drive })).filter((x) => x.d.ids.length);
    const far = drives.slice().sort((a, b) => b.drive - a.drive)[0];
    const total = drives.reduce((s, x) => s + x.drive, 0);
    const farDay = far ? `${far.k + 1}일차${far.d.region ? `(${esc(far.d.region)})` : ''}` : '';
    const farMin = far ? Math.round(far.drive / 10) * 10 : 0;
    const link = `<div class="bus-acts"><a class="btn bus-btn" href="${esc(box.dataset.href)}" target="_blank" rel="noopener">부릉제주 원데이 버스투어 보기 ↗</a><span>코스·출발 장소·예약은 부릉제주에서 확인해 주세요.</span></div>`;
    if (state.rent) {
      box.innerHTML = `<p class="bus-label">렌터카로 다니는 여행이라도</p>
        <h3>하루쯤은 운전대를 내려놓아 보세요</h3>
        <ul class="bus-points">
          <li><b>주차 걱정 없이</b> 이름난 해변·오름·카페 앞은 주말이나 성수기에 자리를 찾아 한참 도는 일이 잦아요. 버스투어 날은 내려서 바로 구경하면 돼요.</li>
          <li><b>맥주 한 잔까지 여행으로</b> 바다 보며 마시는 제주 맥주, 흑돼지에 곁들이는 한 잔. 운전하는 사람만 늘 빠지던 그 한 잔을 다 같이 누릴 수 있어요.</li>
          <li><b>사고 걱정 없이</b> 낯선 길에서 작은 접촉사고 하나만 나도 보험 접수, 렌터카 회사 연락, 수리비 이야기로 반나절이 사라지고 남은 여행 내내 마음이 쓰여요.</li>
        </ul>
        <p class="bus-tip">${far && farMin >= 90 ? `이 일정에서 운전이 가장 긴 날은 <b>${farDay}</b>, 약 ${farMin}분이에요. 이날을 버스투어로 바꾸면 운전하는 사람도 같이 쉬어요.` : '운전이 많은 하루를 골라 버스투어로 바꾸면 운전하는 사람도 같이 쉬어요.'}</p>
        ${link}`;
      return;
    }
    const farTxt = far && far.drive >= 60 ? `특히 ${farDay}는 차로만 약 ${farMin}분을 움직이는 날이라, 버스·택시로는 갈아타고 기다리는 시간이 더 붙어요. ` : '';
    box.innerHTML = `<p class="bus-label">렌터카 없이 가는 여행</p>
      <h3>멀리 도는 하루는 버스투어로 묶어 보세요</h3>
      <p>위 이동 시간은 차로 바로 가는 기준이에요 (총 약 ${Math.round(total / 60 * 2) / 2}시간). ${farTxt}이런 날은 부릉제주 원데이 버스투어로 대표 관광지를 하루에 다녀오고, 나머지 날은 숙소 근처를 여유 있게 다니는 쪽이 편해요.</p>
      ${link}`;
  }

  function renderDay(ctx, i, day) {
    const n = ctx.days.length;
    el.dayTabs.innerHTML = ctx.days.map((d, k) => { const x = state.days[k]; return `<button type="button" role="tab" aria-selected="${k === i}" data-day="${k}"><b>${k + 1}일차</b><span>${esc(d.label)}${x.region ? ' · ' + esc(x.region) : ''}</span><i>${x.ids.length}곳${x.breakfast ? ' · 아침' : ''}${x.lunch ? ' · 점심' : ''}${x.cafe ? ' · 카페' : ''}${x.dinner ? ' · 저녁' : ''}</i></button>`; }).join('');
    el.dayArea.innerHTML = `<label for="dayAreaSel">이 날 지역 <span>바꾸면 그날 일정을 새로 채워요 (되돌리기 가능)</span></label>${areaSelect(i, 'data-dayarea').replace('<select ', '<select id="dayAreaSel" ')}${noteOf(i)}`;
    el.dayMap.innerHTML = mapSvg([i], ctx, `${i + 1}일차 동선 지도`);

    const tl = timeline(i, n);
    const moveOpts = ctx.days.map((d, k) => (k === i ? '' : `<option value="${k}">${k + 1}일차로</option>`)).join('');
    const air = dayEnds(tl);
    const seq = seqOf(tl);
    const startLabel = tl.b.first ? `${hhmm(tl.b.start)} 공항에서 출발` : tl.b.from?.name ? `${hhmm(tl.b.start)} ${esc(tl.b.from.name)} 숙소에서 출발` : `${hhmm(tl.b.start)} 출발`;
    const nos = stopNos(tl);
    const rowsHtml = tl.rows.map((r, j) => {
      const sightNo = nos.rows[j];
      const slot = r.kind !== 'sight';
      const idx = day.ids.indexOf(r.p.id);
      const tok = r.kind === 'sight' || r.extra ? r.p.id : r.kind, si = seq.indexOf(tok), movable = si >= 0;
      if (r.kind === 'checkin') return `${r.move ? `<li class="pl-move-row"><span class="pl-move">차로 약 ${r.move}분</span></li>` : ''}<li class="meal" data-row="${i}-${j}"><time>${hhmm(r.arrive)}</time><div class="pl-body"><b><span class="no-tag stay">${sightNo}</span><span class="meal-tag checkin">체크인</span>${esc(r.p.name)} 숙소</b><span>짐 풀고 나오기 · ${CHECKIN_MIN}분 (체크인 희망 ${state.checkin[i]})</span></div></li>`;
      const tag = `<span class="no-tag">${sightNo}</span>${slot ? `<span class="meal-tag ${r.kind}">${SLOTS[r.kind]}</span>` : ''}`;
      const swaps = !slot && swapOpen === r.p.id ? swapOptions(ctx, i, idx) : null;
      return `${r.move ? `<li class="pl-move-row"><span class="pl-move">차로 약 ${r.move}분</span></li>` : ''}
      <li class="${slot ? 'meal' : ''}" data-row="${i}-${j}">
        <time>${hhmm(r.arrive)}</time>
        <div class="pl-body"><b>${tag}${esc(r.p.name)}${mustTag(r, i)}</b><span>${r.fixed != null ? `<em class="fix-tag${r.miss > 10 ? ' late' : ''}">🔒 ${hhmm(r.fixed)} 고정${r.miss > 0 ? ` · ${r.miss}분 늦음` : r.hold ? ` · ${r.hold}분 일찍 도착` : ''}</em> ` : ''}${esc(AREA[r.p.id])} · ${r.leave - r.arrive}분${r.wait ? ` · ${r.wait}분 기다림` : ''}${r.p.reserve ? ' · <em>예약 필요</em>' : ''}${r.p.note ? ` · <em>${esc(r.p.note)}</em>` : ''}</span></div>
        <div class="pl-act">
          ${slot ? `<button type="button" class="swap-btn" data-mealpick="${r.kind}">바꾸기</button>` : `<button type="button" class="swap-btn" data-swap="${esc(r.p.id)}" aria-expanded="${swapOpen === r.p.id}">바꾸기</button>`}
          ${movable ? `<button type="button" data-rowmv="-1" data-tok="${esc(tok)}" aria-label="${esc(r.p.name || SLOTS[r.kind])} 앞으로" ${si === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-rowmv="1" data-tok="${esc(tok)}" aria-label="${esc(r.p.name || SLOTS[r.kind])} 뒤로" ${si === seq.length - 1 ? 'disabled' : ''}>↓</button>` : ''}
          <button type="button" class="fix-btn${r.fixed != null ? ' on' : ''}" data-fixopen="${esc(tok)}" aria-expanded="${fixOpen === tok}" aria-label="${esc(r.p.name || SLOTS[r.kind])} 시간 고정" title="시간 고정 (공연·예약)">${r.fixed != null ? '🔒' : '⏰'}</button>
          <button type="button" data-remove="${esc(r.p.id)}" data-kind="${r.extra ? 'sight' : r.kind}" aria-label="${esc(r.p.name)} 빼기">✕</button>
        </div>
        ${fixOpen === tok ? `<div class="fix-edit"><label>도착 시각 고정 <input type="time" step="600" min="06:00" max="23:00" value="${r.fixed != null ? hhmm(r.fixed) : hhmm(Math.round(r.arrive / 10) * 10)}" data-fixtime="${esc(tok)}"></label><button type="button" class="btn" data-fixset="${esc(tok)}">고정</button>${r.fixed != null ? `<button type="button" class="btn ghost" data-fixclear="${esc(tok)}">고정 풀기</button>` : ''}<p>공연 시간·식당 예약처럼 시각이 정해진 곳을 고정하세요. 고정한 뒤 <b>가장 짧은 순서로</b>를 누르면 그 시각에 맞춰 순서를 다시 짜요.</p></div>` : ''}
        ${swaps ? `<div class="swap-list"><p class="swap-h">이 자리에 넣을 수 있는 곳 (추천)</p>${swaps.length ? swaps.map((x) => `<button type="button" data-swapto="${esc(x.p.id)}" data-swapfrom="${esc(r.p.id)}"><b>${esc(x.p.name)}</b><span>${esc(AREA[x.p.id])} · ${x.p.stay}분${x.extra ? ` · 운전 ${x.extra > 0 ? '+' : ''}${x.extra}분` : ''}${x.p.months?.includes(ctx.month) ? ' · 지금이 제철' : ''}</span></button>`).join('') : '<span class="plan-empty">시간이 맞는 다른 곳이 없어요</span>'}${dswapHtml(r.p.id)}${n > 1 ? `<select data-move="${esc(r.p.id)}" aria-label="${esc(r.p.name)} 다른 날로 옮기기"><option value="">다른 날로 옮기기</option>${moveOpts}</select>` : ''}</div>` : ''}
      </li>`;
    }).join('');
    const airLi = (x) => `<li class="pl-air${x.cls ? ' ' + x.cls : ''}"${x.at ? ` data-row="${i}-${x.at}"` : ''}><time>${hhmm(x.t)}</time><span>${x.cls === 'bf' ? '🍴 ' : ''}${esc(x.text)}</span></li>`;
    const spare = tl.b.last && tl.rows.length ? tl.b.end - tl.finish : 0;
    const spareLi = !tl.b.last ? '' : `${spare >= 30 ? `<li class="pl-air note"><span>비행기까지 예정보다 약 ${spare >= 60 ? `${Math.floor(spare / 30) / 2}시간` : `${spare}분`} 여유가 있어요. 공항에 일찍 가서 출발장 안 JDC 면세점이나 공항 식당가를 이용해도 좋고, 오른쪽에서 공항 가까운 곳을 더 담아도 돼요.</span></li>` : ''}<li class="pl-air tip"><span>공항이 붐비는 주말·연휴·성수기에는 비행기 2시간 전에 도착하는 걸 추천해요.</span></li>`;
    const endLabel = `${tl.home ? `<li class="pl-move-row"><span class="pl-move">${tl.b.last ? '공항' : '숙소'}까지 차로 약 ${tl.home}분</span></li>` : ''}${air.tail.map(airLi).join('')}${spareLi}`;
    el.dayPlan.innerHTML = tl.rows.length
      ? `<ol class="plan-list">${air.head.map(airLi).join('')}${rowsHtml}${endLabel}</ol>`
      : `<p class="plan-empty">${startLabel}. 아래에서 <b>담기</b>를 누르거나 <b>자동으로 채우기</b>를 눌러 보세요.</p>`;
    const ci = checkinAdvice(i, n, tl);
    const warn = warnings(i, n, tl, ctx).filter((w) => !(ci && w.startsWith('체크인하러')));
    el.dayWarn.innerHTML = (ci ? `<p class="ci-advice">${esc(ci.text)} <button type="button" class="btn" data-setcheckin="${i}" data-v="${esc(ci.v)}">체크인 '${esc(ci.v || '일정 마치고')}'${ci.v ? '으로' : '로'} 바꾸기</button></p>` : '') + warn.map((w) => `<p>${esc(w)}</p>`).join('');
    el.dayWarn.hidden = !warn.length && !ci;
    // 직접 바꾼 뒤 동선이 꼬였으면 팝업
    const pop = routeCheck ? tangle(i, n, day, tl) : null;
    if (!pop) routeCheck = false;
    el.dayPlan.querySelector('.route-pop')?.remove();
    if (pop) el.dayPlan.insertAdjacentHTML('beforeend', `<div class="route-pop" role="alert"><button type="button" class="x" data-popclose aria-label="닫기">✕</button><b>동선이 꼬였어요</b><p>지금 순서는 가장 짧은 순서보다 운전이 약 ${pop}분 더 걸려요. <b>가장 짧은 순서로</b>를 누르면 순서를 다시 맞춰요.</p><p class="sub">공연·식당 예약처럼 이 시간에 꼭 가야 하는 곳이 있으면, 먼저 그 줄의 <b>⏰ 시간 고정</b>을 누른 뒤 정렬하세요.</p><div><button type="button" class="btn" data-sortnow>가장 짧은 순서로</button><button type="button" class="btn ghost" data-popclose>이대로 둘게요</button></div></div>`);
    el.dayCount.textContent = `${day.ids.filter((id) => !isXcafe(id)).length}곳 · 운전 약 ${tl.drive}분`;
    el.sortBtn.disabled = day.ids.length < 2;
    el.clearBtn.disabled = !day.ids.length && !day.breakfast && !day.lunch && !day.cafe && !day.dinner;
    el.fillBtn.disabled = nSights(day) >= MAX_PER_DAY && day.lunch;

    // 먹을 곳: 식사 칸(탭) → 그날 동선에 맞는 식당가 → 그 식당가 가게
    const k = mealFocus(), label = SLOTS[k];
    // 오른쪽: 관광지 | 식당·카페 탭
    el.sideTabs?.querySelectorAll('[data-sidetab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sidetab === sideTab)));
    if (el.recSec) el.recSec.hidden = sideTab !== 'rec';
    el.mealSec.hidden = sideTab !== 'meal';
    el.mealTabs.innerHTML = Object.entries(SLOTS).map(([x, l]) => { const c = day[x] ? byId[day[x]] : null; return `<button type="button" role="tab" data-mealfocus="${x}" aria-selected="${x === k}"><b>${l}</b><i>${c ? esc(day[x + 'Shop'] || c.name) : '비어 있음'}${x === 'cafe' && day.ids.some(isXcafe) ? ` 외 ${day.ids.filter(isXcafe).length}곳` : ''}</i></button>`; }).join('');
    {
      const cur = day[k] ? byId[day[k]] : null;
      const opts = pinTop(slotOptions(k, i, ctx, day), (x) => day[k] === x.p.id);
      el.slotHint.textContent = k === 'breakfast' ? (tl.b.first ? '공항 근처 또는 첫 장소 가는 길' : '숙소 근처 또는 첫 장소 가는 길') : k === 'cafe' ? '점심 먹은 곳 근처' : k === 'lunch' ? '오전 장소와 오후 장소 사이' : tl.b.to && !tl.b.last ? '관광지 근처 또는 숙소 근처' : '마지막 장소 근처';
      const optBtn = ({ p, m, n: nx, d, h, nearHome }) => `<button type="button" class="opt${day[k] === p.id ? ' on' : ''}${shownDistrict(k, i, ctx, day) === p.id ? ' focus' : ''}" data-slot="${k}" data-id="${esc(p.id)}" data-pv="${esc(p.id)}" aria-pressed="${day[k] === p.id}">${esc(p.name)}<i>${shopsOf(p.id).length ? `가게 ${shopsOf(p.id).length}곳 · ` : ''}${k === 'breakfast' ? (m <= nx ? `${tl.b.first ? '공항' : '숙소'}에서 ${m}분` : `첫 장소 근처 · ${nx}분`) : nearHome ? `숙소 근처 · 숙소에서 ${h}분` : d > 5 ? `${d}분 더 돌아감` : '가는 길'}${cafeZone(p) && k !== 'cafe' ? ' · 카페 많은 곳' : ''}</i></button>`;
      const xc = day.ids.filter(isXcafe);
      const mode = k === 'cafe' && day.cafe ? `<div class="cafe-mode" role="group" aria-label="카페 고르는 방법"><button type="button" data-cafemode="0" aria-pressed="${!cafeAdd}">첫 카페 바꾸기</button><button type="button" data-cafemode="1" aria-pressed="${cafeAdd}">＋ 카페 하나 더 넣기</button></div>${xc.length ? `<p class="cafe-more">더 넣은 카페: ${xc.map((id) => `<span>${esc(day.xshop?.[id] || byId[id].name)} <button type="button" data-remove="${esc(id)}" data-kind="sight" aria-label="${esc(byId[id].name)} 빼기">✕</button></span>`).join('')}</p>` : ''}${cafeAdd ? '<p class="cafe-more tip">아래 카페 거리·가게·검색 결과를 누르면 일정에 카페가 하나 더 들어가요.</p>' : ''}` : '';
      el.slots.innerHTML = `${mode}<div class="slot-opts">${opts.map(optBtn).join('')}${cur && !opts.some((o) => o.p.id === cur.id) ? `<button type="button" class="opt on" data-slot="${k}" data-id="${esc(cur.id)}" data-pv="${esc(cur.id)}" aria-pressed="true">${esc(cur.name)}<i>${cur.ext ? '찾아서 넣은 곳' : '직접 고른 곳'}</i></button>` : ''}${!opts.length && !cur ? `<span class="plan-empty">${k === 'breakfast' ? '숙소·첫 장소 20분 안에 식당가가 없어요' : k === 'lunch' ? '앞뒤 장소에서 30분 안에 식당가가 없어요' : k === 'cafe' ? '점심 먹은 곳 15분 안에 카페가 없어요' : '가까운 곳이 없어요'}. 아래에서 찾아 넣을 수 있어요.</span>` : ''}${cur ? `<button type="button" class="opt none" data-slot="${k}" data-id="">${label} 빼기</button>` : ''}</div>`;
    }

    // 구경할 곳 추천 (그날 지역 + 가까운 곳) — 검색하면 찾은 곳
    const R = side.rec;
    if (R.res) {
      const full = nSights(day) >= MAX_PER_DAY;
      R.res.forEach((it) => side.items.set(it.key, it));
      el.recTitle.textContent = '찾은 곳';
      el.recCount.textContent = `${R.res.length}곳${R.busy ? ' · 카카오맵에서 더 찾는 중…' : ''}`;
      el.recs.innerHTML = pinTop(R.res, (it) => day.ids.includes(it.id)).map((it) => {
        const ext = it.id.startsWith('k:'), here = day.ids.includes(it.id), other = !here && state.days.some((d) => d.ids.includes(it.id));
        const p = byId[it.id];
        return `<li class="rec${here ? ' here' : ''}" data-pv="${esc(it.key)}">
          ${p?.image ? `<img src="${esc(asset(p.image))}" alt="${esc(p.image_alt || p.name)}" loading="lazy" width="160" height="160">` : `<div class="ph-txt" aria-hidden="true">${esc(it.name.slice(0, 1))}</div>`}
          <div class="rec-body"><b>${esc(it.name)}</b><span class="rec-meta">${esc(it.sub || '')}${ext ? ' · 카카오맵' : ''}</span>${p?.text ? `<p>${esc(p.text)}</p>` : ''}${ext && it.url ? `<a class="map-link" href="${esc(it.url)}" target="_blank" rel="noopener">카카오맵에서 보기 ↗</a>` : ''}</div>
          <button type="button" class="add" ${ext ? `data-addext="${esc(it.key)}"` : `data-add="${esc(it.id)}"`} aria-pressed="${here}" ${!here && full ? 'disabled' : ''}>${here ? '담음' : other ? '이 날로 옮기기' : '담기'}</button>
        </li>`;
      }).join('') || `<li class="plan-empty">'${esc(R.q)}'에 맞는 곳이 없어요.${kakao?.places ? '' : ' 지금은 지금제주에 등록된 곳만 찾을 수 있어요.'}</li>`;
      el.more.hidden = true;
    } else {
    const list = candidates(ctx, i, day);
    // 모두 보여 주고 목록 안에서 스크롤. 이 날 담은 곳은 일정 순서대로 맨 위에
    const shown = [...day.ids.map((id) => list.find((x) => x.p.id === id) || (byId[id] && { p: byId[id], used: false, inArea: inRegion(id, day.region) })).filter(Boolean), ...list.filter((x) => !day.ids.includes(x.p.id))];
    const full = nSights(day) >= MAX_PER_DAY;
    el.recTitle.textContent = `${day.region || '전체'} 근처 · 더 담을 곳`;
    el.recCount.textContent = `${list.length}곳`;
    el.recs.innerHTML = shown.map(({ p, used, inArea }) => {
      const here = day.ids.includes(p.id);
      const btn = here ? `<button type="button" class="add" data-add="${esc(p.id)}" aria-pressed="true">담음</button>`
        : `<button type="button" class="add" data-add="${esc(p.id)}" ${full ? 'disabled' : ''}>${used ? '이 날로 옮기기' : '담기'}</button>`;
      return `<li class="rec${here ? ' here' : ''}" data-pv="${esc(p.id)}">
        ${p.image ? `<img src="${esc(asset(p.image))}" alt="${esc(p.image_alt || p.name)}" loading="lazy" width="160" height="160">` : `<div class="ph-txt" aria-hidden="true">${esc(p.name.slice(0, 1))}</div>`}
        <div class="rec-body">
          <b>${esc(p.name)}</b>
          <span class="rec-meta">${esc(AREA[p.id])}${inArea ? '' : ' (가까운 지역)'}${conceptsOf(p).length ? ` · ${conceptsOf(p).map(esc).join('·')}` : ''}${HOT.get(p.id) ? ` · <strong>${esc(HOT.get(p.id))}</strong>` : ''} · ${p.stay}분${p.indoor ? ' · 실내' : ''}${state.who && (p.good_for || []).includes(state.who) ? ` · <strong>${esc(WHO.find((w) => w.key === state.who).name)} 추천</strong>` : ''}${p.months?.length && p.months.includes(ctx.month) ? ' · <strong>지금이 제철</strong>' : ''}</span>
          <p>${esc(p.text)}</p>
          ${hoursText(p) || feeText(p) ? `<span class="rec-info">${[hoursText(p), feeText(p)].filter(Boolean).map(esc).join(' · ')}</span>` : ''}
          ${p.reserve ? '<span class="rec-note">예약 필요</span>' : ''}${p.note ? `<span class="rec-note">${esc(p.note)}</span>` : ''}
        </div>
        ${btn}
      </li>`;
    }).join('') || '<li class="plan-empty">조건에 맞는 곳이 없어요. 지역이나 컨셉을 바꿔 보세요.</li>';
    el.more.hidden = list.length <= 4;
    el.more.textContent = `↓ 목록을 내려 ${list.length}곳 모두 보기`;
    }
    if (state.active !== lastRecDay) { el.recScroll.scrollTop = 0; lastRecDay = state.active; }

    // 가게 추천: 위에서 고른 동네(식당가·카페 거리) 안의 실제 가게 — 검색하면 찾은 곳
    const did = shownDistrict(k, i, ctx, day), dp = byId[did];
    const AM = /해장국|국밥|국수|죽|김밥|빵|베이커리|브런치|정식|백반|토스트|샌드위치/;
    const shops = k === 'breakfast' ? [...shopsOf(did)].sort((a, b) => AM.test(b.menu || '') - AM.test(a.menu || '')) : shopsOf(did);
    const wd = ctx.days[i]?.date ? WD[new Date(ctx.days[i].date).getUTCDay()] : '';
    const map = (q) => `https://map.naver.com/p/search/${encodeURIComponent(`제주 ${q}`)}`;
    const M = side.meal, mealKind = k === 'cafe' ? 'cafe' : 'meal';
    if (M.res && M.k !== mealKind) { M.res = null; M.q = ''; if (el.mealQ) el.mealQ.value = ''; }   // 식사 칸을 바꾸면 (식당 ↔ 카페) 검색을 비움
    if (M.res) {
      M.res.forEach((it) => side.items.set(it.key, it));
      el.mealTitle.textContent = `찾은 ${k === 'cafe' ? '카페' : '식당'}`;
      el.mealCount.textContent = `${M.res.length}곳${M.busy ? ' · 카카오맵에서 더 찾는 중…' : ''}`;
      el.mealHint.innerHTML = `<b>${label}</b> 칸에 넣을 곳을 고르세요. 줄에 마우스를 올리면 왼쪽 지도에 위치가 보여요.`;
      el.mealRecs.innerHTML = pinTop(M.res, (it) => day[k] === it.id).map((it) => {
        const ext = it.id.startsWith('k:'), on = day[k] === it.id && (it.shop ? day[k + 'Shop'] === it.shop : !day[k + 'Shop'] || ext);
        const btn = ext ? `data-mealext="${esc(it.key)}"` : it.shop ? `data-shopk="${k}" data-shopd="${esc(it.id)}" data-shop="${esc(it.shop)}"` : `data-slot="${k}" data-id="${esc(it.id)}"`;
        return `<li class="rec shop${on ? ' here' : ''}" data-pv="${esc(it.key)}"><div class="ph-txt" aria-hidden="true">${esc(it.name.slice(0, 1))}</div>
          <div class="rec-body"><b>${esc(it.name)}</b><span class="rec-meta">${esc(it.sub || '')}${ext ? ' · 카카오맵' : ''}</span>${ext && it.url ? `<a class="map-link" href="${esc(it.url)}" target="_blank" rel="noopener">카카오맵에서 보기 ↗</a>` : ''}</div>
          <button type="button" class="add" ${btn} aria-pressed="${on}">${on ? '골랐어요' : '여기로'}</button></li>`;
      }).join('') || `<li class="plan-empty">'${esc(M.q)}'에 맞는 곳이 없어요.${kakao?.places ? '' : ' 지금은 지금제주에 등록된 곳만 찾을 수 있어요.'}</li>`;
      return;
    }
    el.mealTitle.textContent = dp ? `가게 · ${dp.name}` : '가게';
    el.mealCount.textContent = dp && !dp.ext ? `${shops.length}곳` : '';
    el.mealHint.innerHTML = !dp ? `들를 만한 ${k === 'cafe' ? '카페 거리' : '식당가'}가 없어요. 위 검색으로 찾아 넣을 수 있어요.`
      : dp.ext ? `카카오맵에서 찾아 넣은 곳이에요.${dp.url ? ` <a href="${esc(dp.url)}" target="_blank" rel="noopener">카카오맵에서 보기 ↗</a>` : ''}`
      : (k === 'breakfast' ? '아침은 문 여는 시간을 꼭 확인하세요 (해장국·국수·죽집이 일찍 열어요). ' : '') + (day[k] ? `고른 <b>${esc(dp.name)}</b>의 가게예요. <b>여기로</b>를 누르면 일정에 가게 이름이 들어가요.`
      : `식당가를 고르면 그 동네 가게가 보여요. 지금은 가장 가까운 <b>${esc(dp.name)}</b>를 보여 드려요.`);
    if (dp?.ext) { el.mealRecs.innerHTML = ''; return; }
    el.mealRecs.innerHTML = !dp ? '' : pinTop(shops, (x) => day[k] === did && day[k + 'Shop'] === x.name).map((x) => {
      const on = day[k] === did && day[k + 'Shop'] === x.name;
      const off = wd && (x.closed_days || []).includes(wd);
      const info = [x.hours, x.closed_days?.length ? `${x.closed_days.join('·')} 휴무` : ''].filter(Boolean).join(' · ');
      return `<li class="rec shop${on ? ' here' : ''}" data-pv="${esc(did)}">
        <div class="ph-txt" aria-hidden="true">${esc(x.name.slice(0, 1))}</div>
        <div class="rec-body">
          <b>${esc(x.name)}</b>
          <span class="rec-meta">${x.menu ? `<strong>${esc(x.menu)}</strong> · ` : ''}${esc(dp.name)}${off ? ' · <em>이날 휴무</em>' : ''}</span>
          ${x.text ? `<p>${esc(x.text)}</p>` : ''}
          ${info ? `<span class="rec-info">${esc(info)}</span>` : ''}${x.note ? `<span class="rec-note">${esc(x.note)}</span>` : ''}
          <a class="map-link" href="${map(x.name)}" target="_blank" rel="noopener">지도에서 보기 ↗</a>
        </div>
        <button type="button" class="add" data-shopk="${k}" data-shopd="${esc(did)}" data-shop="${esc(x.name)}" aria-pressed="${on}" ${off && !on ? 'disabled' : ''}>${on ? '골랐어요' : '여기로'}</button>
      </li>`;
    }).join('') + `<li class="shop-more"><a href="${map(`${dp.name.replace(/ 식당가| 카페거리| 해변 카페| 해안 카페| 바다 카페| 카페/g, '')} ${k === 'cafe' ? '카페' : '맛집'}`)}" target="_blank" rel="noopener">${shops.length ? '다른 가게도' : '아직 등록된 가게가 없어요.'} 지도에서 ${esc(dp.name)} ${k === 'cafe' ? '카페' : '맛집'} 찾아보기 ↗</a></li>`;
  }

  // 지금 순서가 가장 짧은 순서보다 운전이 10분 넘게 더 걸리면 그 차이 (꼬임)
  function tangle(i, n, day, tl) {
    if (day.ids.length < 2) return null;
    const o = day.ids.length <= 6 ? bestOrder(i, n, { ...day, ...okPins() }, day.ids) : null;
    if (!o) return null;
    const best = timeline(i, n, { ...day, ...okPins(), ids: o.ids }).drive;
    return tl.drive - best >= 10 ? tl.drive - best : null;
  }
  // 체크인 때문에 숙소에 들렀다 나오느라 돌아가면: 알리고 가장 좋은 체크인 시각을 추천
  function checkinAdvice(i, n, tl) {
    const j = tl.rows.findIndex((r) => r.kind === 'checkin');
    if (j < 0 || i >= n - 1) return null;
    const r = tl.rows[j], prev = tl.rows[j - 1]?.p || tl.b.from, nx = tl.rows[j + 1]?.p;
    if (!prev || !nx) return null;   // 마지막에 체크인하면 돌아가는 게 아님
    const detour = r.move + tl.rows[j + 1].move - travelMin(prev, nx);
    if (detour < 25) return null;
    const day = state.days[i], cur = state.checkin[i];
    const driveWith = (v) => {
      state.checkin[i] = v;
      const o = day.ids.length <= 5 ? bestOrder(i, n, day, day.ids) : null;
      const t2 = timeline(i, n, o ? { ...day, ids: o.ids } : day);
      return { v, drive: t2.drive, ok: feasible(t2) };
    };
    let opts;
    try { opts = ['', ...CHECKIN_TIMES].map(driveWith); } finally { state.checkin[i] = cur; }
    const base = opts.find((x) => x.v === cur) || driveWith(cur);
    state.checkin[i] = cur;
    // 운전이 같으면 '일정 마치고'(늦은 시각을 고르는 것과 같음) → 그다음은 이른 시각
    const best = opts.filter((x) => x.ok || !base.ok).sort((a, b) => a.drive - b.drive || (a.v ? 1 : 0) - (b.v ? 1 : 0))[0];
    if (!best || best.v === cur || base.drive - best.drive < 15) return null;
    let label = best.v;
    if (!best.v) { state.checkin[i] = ''; const t2 = timeline(i, n); state.checkin[i] = cur; label = `일정 마치고 (숙소 도착 약 ${hhmm(Math.ceil(t2.finish / 10) * 10)})`; }
    return { v: best.v, label, text: `숙소 체크인(${cur}) 때문에 동선이 꼬여요. 체크인하러 숙소에 들렀다 나오느라 운전이 약 ${detour}분 늘어요. 체크인을 '${label}'${best.v ? '으로' : '로'} 바꾸면 운전이 약 ${base.drive - best.drive}분 줄어요.` };
  }
  // 다듬기 '바꾸기' 안의 검색: 찾은 곳으로 그 자리만 바꿈 (동선은 '가장 짧은 순서로'로)
  function dswapHtml(from) {
    if (dsw.for !== from) Object.assign(dsw, { q: '', res: null, busy: false, for: from });
    const used = usedIds();
    const li = (it) => `<button type="button" ${it.id.startsWith('k:') ? `data-swapext="${esc(it.key)}"` : `data-swapto="${esc(it.id)}"`} data-swapfrom="${esc(from)}"><b>${esc(it.name)}</b><span>${esc(it.sub || '')}${used.has(it.id) ? ' · 이미 일정에 있음(옮겨 와요)' : ''}</span></button>`;
    dsw.items = new Map((dsw.res || []).map((it) => [it.key, it]));
    return `<p class="swap-h">원하는 곳 찾아서 바꾸기</p><form class="swap-find" data-dswapq="${esc(from)}" role="search" action="#"><input type="search" name="q" value="${esc(dsw.q)}" placeholder="관광지 이름으로 찾기" aria-label="바꿀 관광지 찾기" autocomplete="off" enterkeyhint="search"><button type="submit" class="btn">찾기</button></form>${dsw.res ? (dsw.res.length ? dsw.res.map(li).join('') : `<span class="plan-empty">${dsw.busy ? '찾는 중…' : `'${esc(dsw.q)}'에 맞는 관광지가 없어요.`}</span>`) + (dsw.busy && dsw.res.length ? '<span class="plan-empty">카카오맵에서 더 찾는 중…</span>' : '') : ''}<p class="swap-h tip">바꾼 자리는 그대로 두고, 동선은 아래 <b>가장 짧은 순서로</b>를 눌러 다시 맞추세요.</p>`;
  }
  async function runDSwap(from, q) {
    const seq = ++dsw.seq;
    Object.assign(dsw, { for: from, q });
    if (!norm(q)) { dsw.res = null; dsw.busy = false; render(); return; }
    const db = searchDb(q).filter((x) => x.kind === 'sight');
    dsw.res = db; dsw.busy = !!kakao?.places; render();
    if (!kakao?.places) return;
    const kk = (await searchKakao(q, db)).filter((x) => x.kind === 'sight' && x.tour);
    if (seq !== dsw.seq) return;
    const seen = new Set();
    dsw.res = [...db.filter((x) => x.rank <= 1), ...kk.filter((x) => !JUNK.test(x.name)), ...db.filter((x) => x.rank > 1)]
      .filter((x) => { const k = norm(x.name); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
    dsw.busy = false; render();
    el.dayPlan.querySelector('form[data-dswapq] input')?.focus?.({ preventScroll: true });
  }
  // 바꾸기: 그 자리에 넣어도 시간이 맞는 곳, 덜 돌아가는 순
  function swapOptions(ctx, i, idx) {
    const n = ctx.days.length, day = state.days[i];
    const used = usedIds();
    const base = timeline(i, n).drive;
    return candidates(ctx, i, day)
      .filter((x) => !used.has(x.p.id))
      .map((x) => {
        const ids = day.ids.slice(); ids[idx] = x.p.id;
        const tl = timeline(i, n, { ...day, ids });
        return { ...x, ok: feasible(tl) || !feasible(timeline(i, n)), extra: tl.drive - base };
      })
      .filter((x) => x.ok && x.extra <= 30)
      .sort((a, b) => (b.s - b.extra / 15) - (a.s - a.extra / 15))
      .slice(0, 3);
  }

  // ── 텍스트·링크 ──
  // 카카오톡에 붙여 넣기 좋게: 짧은 줄, 날마다 구분선, 종류별 이모지
  function asText() {
    const ctx = getContext(), n = ctx.days.length;
    const who = WHO.find((w) => w.key === state.who)?.name;
    const ICON = { sight: '📍', breakfast: '🍴', lunch: '🍴', dinner: '🍴', cafe: '☕', checkin: '🏠' };
    const lines = [`🍊 제주 여행 일정${ctx.rangeLabel ? `\n${ctx.rangeLabel}` : ''}`, `✈️ 첫날 ${state.arrive} 도착 · 마지막 날 ${state.depart} 출발`, `${state.rent ? '🚗 렌터카' : '🚌 렌터카 없이'} · ${who} · ${pace().name}`];
    state.days.forEach((d, k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return;
      lines.push('', '━━━━━━━━━━', `📅 ${k + 1}일차 ${ctx.days[k].label}${d.region ? ` · ${d.region}` : ''}`, '━━━━━━━━━━');
      const ends = dayEnds(tl);
      const endLine = (x) => `${hhmm(x.t)} ${x.cls === 'car' ? '🚗' : x.cls === 'stay' ? '🏠' : x.cls === 'bf' ? '🍴' : '✈️'} ${x.text}`;
      ends.head.forEach((x) => lines.push(endLine(x)));
      tl.rows.forEach((r) => lines.push(`${hhmm(r.arrive)} ${ICON[r.kind]} ${r.kind !== 'sight' ? `${LABELS[r.kind]} · ` : ''}${r.kind === 'checkin' ? `${r.p.name} 숙소` : r.p.name}${r.kind === 'sight' ? ` (${r.p.stay}분)` : ''}`));
      ends.tail.forEach((x) => lines.push(endLine(x)));
      if (tl.b.last) lines.push('※ 붐비는 날(주말·연휴·성수기)은 공항에 2시간 전 도착 추천');
    });
    lines.push('', state.rent ? '※ 운전이 긴 하루는 부릉제주 원데이 버스투어로 바꿔 운전하는 사람도 같이 쉬어 보세요' : '※ 렌터카 없이 간다면 멀리 도는 날은 부릉제주 원데이 버스투어로 다녀와도 좋아요');
    lines.push('', `지금제주에서 만든 일정${tripUrl ? `\n${tripUrl}` : ''}`);
    return lines.join('\n');
  }
  function shareParam() {
    const ctx = getContext();
    const o = { d: state.days.map((d) => [d.region, d.ids, d.lunch, d.dinner, d.cafe, d.concepts, d.lockRegion ? 1 : 0, [d.lunchShop, d.cafeShop, d.dinnerShop], d.start || '', [d.breakfast, d.breakfastShop, d.lunchAt, d.cafeAt, d.cafeFirst ? 1 : 0, Object.keys(d.xshop || {}).length ? d.xshop : 0], Object.keys(d.fix || {}).length ? d.fix : 0]), hb: state.hotelbf.slice(0, Math.max(0, ctx.days.length - 1)), n: state.nDays, s: ctx.start || '', e: ctx.end || '', a: state.arrive, b: state.depart, st: state.stays.slice(0, Math.max(0, ctx.days.length - 1)), sx: Object.values(state.stayExt).filter((x) => state.stays.includes(x.key)).map((x) => [x.key, x.name, +x.lat.toFixed(5), +x.lng.toFixed(5)]), ci: state.checkin.slice(0, Math.max(0, ctx.days.length - 1)), co: state.checkout.slice(0, Math.max(0, ctx.days.length - 1)), w: state.who, p: state.pace, r: state.rent ? 1 : 0, bf: state.breakfast ? 1 : 0, cf: state.cafe ? 1 : 0, m: state.must.map((m) => [m.key, m.id, m.name, +m.lat.toFixed(5), +m.lng.toFixed(5), m.kind, m.shop || '', m.cat || '']), x: state.ext.map((m) => [m.key, m.id, m.name, +m.lat.toFixed(5), +m.lng.toFixed(5), m.kind, '', m.cat || '']) };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function loadParam(param) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(param.replace(/-/g, '+').replace(/_/g, '/')))));
      const old = okConcepts(o.c);
      state.must = okMust((o.m || []).map(([key, id, name, lat, lng, kind, shop, cat]) => ({ key, id, name, lat, lng, kind, shop, cat })));
      state.must.forEach(extPlace);
      state.ext = okExt((o.x || []).map(([key, id, name, lat, lng, kind, , cat]) => ({ key, id, name, lat, lng, kind, cat })));
      state.ext.forEach(extPlace);
      if (o.cf != null) state.cafe = !!o.cf;
      state.days = (o.d || []).map(([r, ids, l, dn, c, cs, lk, sh, st, bf, fx]) => ({
        concepts: okConcepts(cs).length ? okConcepts(cs) : old, lockRegion: !!lk && !!REGION_BY[r],
        region: REGION_BY[r] ? r : '',
        ids: (ids || []).map(okStopId).filter((id) => byId[id] && STOP_KINDS.includes(kindOf(byId[id]))).slice(0, MAX_PER_DAY + MAX_CAFES), xshop: okXshop(bf?.[5]),
        lunch: okSlot(l, 'meal'), dinner: okSlot(dn, 'meal'), cafe: okSlot(c, 'cafe'),
        lunchShop: sh?.[0] || '', cafeShop: sh?.[1] || '', dinnerShop: sh?.[2] || '', start: okStart(st),
        breakfast: okSlot(bf?.[0], 'meal'), breakfastShop: bf?.[1] || '', ...okPins({ lunchAt: bf?.[2], cafeAt: bf?.[3], cafeFirst: bf?.[4] }), fix: okFix(fx),
      }));
      state.days.forEach((d) => fixShops(d));
      state.days.forEach((d) => { if (!d.region && d.ids.length) d.region = AREA[d.ids[0]]; });
      state.nDays = Math.min(7, Math.max(1, +o.n || state.days.length || 3));
      if (/^\d\d:\d\d$/.test(o.a || '')) state.arrive = o.a;
      if (/^\d\d:\d\d$/.test(o.b || '')) state.depart = o.b;
      state.stayExt = stayExt = { ...state.stayExt, ...okStayExt((o.sx || []).map(([key, name, lat, lng]) => ({ key, name, lat, lng }))) };
      state.stays = Array.isArray(o.st) ? o.st.map(okStay) : o.h ? Array(6).fill(okStay(o.h)) : [];
      if (WHO.some((w) => w.key === o.w)) state.who = o.w;
      if (PACES[o.p]) state.pace = o.p;
      if (o.r != null) state.rent = !!o.r;
      state.checkin = Array.isArray(o.ci) ? o.ci.map(okIn) : [];
      state.checkout = Array.isArray(o.co) ? o.co.map(okOut) : [];
      state.hotelbf = Array.isArray(o.hb) ? o.hb.map((x) => (x ? 1 : 0)) : [];
      if (o.bf != null) state.breakfast = !!o.bf;
      state.active = 0; state.made = true;
      save();
      return { start: o.s, end: o.e };
    } catch { return null; }
  }

  async function copy(text, btn) {
    const old = btn.textContent;
    try { await navigator.clipboard.writeText(text); btn.textContent = '복사했어요'; }
    catch { el.copyBox.hidden = false; el.copyBox.value = text; el.copyBox.select(); btn.textContent = '아래 글을 복사하세요'; }
    setTimeout(() => { btn.textContent = old; }, 2000);
  }
  const scrollTo = (node) => node?.scrollIntoView({ behavior: 'smooth', block: 'start' });


  // ── 이벤트 ──
  // 일정 위에 마우스를 올리면(휴대폰은 누르면) 지도에서 그날 동선을 맨 위로, 그 줄의 번호·아이콘을 크게
  let lit = null;
  function light(svg, day, row) {
    if (lit) { lit.svg.classList.remove('focusing'); lit.svg.querySelectorAll('.on, .hit').forEach((x) => x.classList.remove('on', 'hit')); lit = null; }
    if (!svg || day == null) return;
    const g = svg.querySelector(`.rt[data-day="${day}"]`);
    if (!g) return;
    g.parentNode.appendChild(g);          // SVG는 나중에 그린 것이 위로
    g.classList.add('on'); svg.classList.add('focusing');
    const hit = row && g.querySelector(`[data-row="${row}"]`);
    if (hit) { hit.classList.add('hit'); hit.parentNode.appendChild(hit); }
    lit = { svg };
  }
  el.root.addEventListener('pointerover', (e) => {
    // 다듬기 오른쪽 목록 → 왼쪽 지도에 위치 미리 보기
    const pv = e.target.closest?.('[data-pv]');
    previewPin(pv && el.editSec.contains(pv) ? pv.dataset.pv : null);
    if (el.must?.contains(e.target)) { const r = e.target.closest('li[data-mkey], [data-mkey]'); mustLight(r?.dataset.mkey || ''); return; }
    const card = e.target.closest?.('.ov-day[data-day]');
    const row = e.target.closest?.('[data-row]');
    if (card) { const r = row && card.contains(row) ? row.dataset.row : ''; klight(card.dataset.day, r); return light(el.ovMap.querySelector('svg'), card.dataset.day, r); }
    if (ov.box?.contains(e.target)) { const m = e.target.closest('[data-day]'); klight(m ? m.dataset.day : null, m?.dataset.row || ''); return; }
    if (row && el.dayPlan.contains(row)) return light(el.dayMap.querySelector('svg'), row.dataset.row.split('-')[0], row.dataset.row);
    if (!e.target.closest?.('.ov-map')) klight(null);
    if (lit && !e.target.closest?.('.ov-map, .pl-day svg')) light(null);
  });
  el.root.addEventListener('pointerleave', () => { light(null); klight(null); previewPin(null); });
  // 묵는 곳: 숙소 이름으로 찾기 (밤마다 다시 그려지므로 위임)
  el.root.addEventListener?.('submit', (e) => {
    const h = e.target.closest?.('form[data-dswapq]');
    if (h) { e.preventDefault(); runDSwap(h.dataset.dswapq, h.querySelector('input').value.trim()); return; }
    const g = e.target.closest?.('form[data-ovswapq]');
    if (g) { e.preventDefault(); runSwap(g.dataset.ovswapq, g.querySelector('input').value.trim()); return; }
    const f = e.target.closest?.('form[data-stayfind]');
    if (!f) return;
    e.preventDefault();
    const q = f.querySelector('input').value.trim();
    if (q) searchStay(+f.dataset.stayfind, q);
  });
  el.root.addEventListener('click', (e) => {
    const sp = e.target.closest('[data-staypick], [data-stayclose]');
    if (sp) {
      if (sp.dataset.staypick !== undefined) {
        const it = staySearch.items?.get(sp.dataset.key);
        if (!it) return;
        state.stayExt = stayExt = { ...state.stayExt, [it.key]: { key: it.key, name: it.name, lat: it.lat, lng: it.lng, addr: it.addr, url: it.url } };
        setNight(+sp.dataset.staypick, it.key);
        dirty = true;
      }
      Object.assign(staySearch, { k: -1, q: '', res: null, busy: false, err: '' });
      render(); return;
    }
    // 추천 일정: 일정 줄·지도 번호를 누르면 빼기·옮기기, 회색 점은 날 골라 넣기
    const oa = e.target.closest('[data-ovdel], [data-ovadd], [data-ovclose], [data-ovmeal], [data-ovswap], [data-ovswapto]');
    if (oa && el.ovSec?.contains(oa)) {
      const ctx = getContext();
      if (oa.dataset.ovswap) {
        // 다른 곳으로 바꾸기: 목록 안에 검색창을 열고 그 줄로 (지도 위 창은 닫음)
        const row = oa.dataset.ovswap, opening = ov.swap.row !== row || ov.from === 'map';
        Object.assign(ov.swap, { row: opening ? row : '', q: '', res: null, busy: false, seq: ov.swap.seq + 1 });
        ov.open = row; ov.from = 'list';
        render();
        if (opening) { const inp = el.ovDays.querySelector(`form[data-ovswapq="${row}"] input`); inp?.closest('li')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }); inp?.focus?.({ preventScroll: true }); }
        return;
      }
      if (oa.dataset.ovclose !== undefined) { ov.open = ''; ov.swap.row = ''; }
      else if (oa.dataset.ovmeal !== undefined) { state.active = +oa.dataset.ovmeal; state.mealFocus = oa.dataset.kind; sideTab = 'meal'; ov.open = ''; render(); scrollTo(el.editSec); return; }
      else {
        undo = JSON.parse(JSON.stringify(state.days)); areaNote = null;
        if (oa.dataset.ovdel !== undefined) {
          const d = state.days[+oa.dataset.ovdel], id = oa.dataset.id, kind = oa.dataset.kind;
          if (kind === 'sight') d.ids = d.ids.filter((x) => x !== id); else { d[kind] = ''; d[kind + 'Shop'] = ''; }
          reopt(+oa.dataset.ovdel, ctx.days.length);
          ov.msg = `${josa(byId[id]?.name || '', '을', '를')} ${+oa.dataset.ovdel + 1}일차에서 빼고 동선을 다시 맞췄어요. 되돌리기로 다시 넣을 수 있어요.`;
        } else if (oa.dataset.ovswapto) {
          ov.msg = ovSwapTo(ov.swap.row, ov.swap.items.get(oa.dataset.ovswapto), ctx);
        } else {
          const id = oa.dataset.id;
          if (id.startsWith('k:') && !useExt(kc.items.get(id) || state.ext.find((x) => x.id === id))) return;
          ov.msg = ovAdd(+oa.dataset.ovadd, id, ctx);
        }
        ov.open = ''; Object.assign(ov.swap, { row: '', q: '', res: null, busy: false, seq: ov.swap.seq + 1 });
      }
      render(); return;
    }
    if (e.target.closest('select, .ov-swap')) { /* 옮기기 선택은 change에서, 검색창은 submit에서 */ }
    else {
      const op = e.target.closest('[data-ovpick], [data-ovcand]');
      if (op && el.ovSec?.contains(op)) {
        const v = op.dataset.ovcand ? `c:${op.dataset.ovcand}` : op.dataset.ovpick, from = op.closest('.ov-map') ? 'map' : 'list';
        ov.open = ov.open === v && ov.from === from ? '' : v; ov.from = from;
        if (ov.swap.row && ov.swap.row !== ov.open) Object.assign(ov.swap, { row: '', q: '', res: null, busy: false, seq: ov.swap.seq + 1 });
        // 지도를 그곳으로 (지도 위 창이 뜨면 잘리지 않게 아래쪽으로)
        if (ov.open && ov.map && el.ovMap.contains(ov.box)) {
          const q = v.startsWith('c:') ? byId[v.slice(2)] || kc.items.get(v.slice(2)) : (() => { const [k, j] = v.split('-').map(Number); return timeline(k, getContext().days.length).rows[j]?.p; })();
          const up = from === 'map' ? Math.min(120, ov.box.clientHeight / 2 - 30) : 0;
          if (q) { const pr = ov.map.getProjection(), pt = pr.containerPointFromCoords(new kakao.maps.LatLng(q.lat, q.lng)); ov.map.panTo(pr.coordsFromContainerPoint(new kakao.maps.Point(pt.x, pt.y - up))); }
        }
        render(); return;
      }
    }
    // 꼭 가고 싶은 곳: 지도 점·목록 버튼
    const mk = e.target.closest('[data-mustadd], [data-mustdel], .mp[data-mkey], .km-pin[data-mkey], .km-cand[data-mkey]');
    if (mk && el.must?.contains(mk)) {
      toggleMust(mk.dataset.mustadd || mk.dataset.mustdel || mk.dataset.mkey);
      render(); return;
    }
    const mrow = e.target.closest('li[data-mkey]');
    if (mrow && el.must?.contains(mrow)) { mustFocus(mrow.dataset.mkey); return; }
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const ctx = getContext();
    const day = state.days[state.active];
    const removeEverywhere = (id) => state.days.forEach((d) => { d.ids = d.ids.filter((x) => x !== id); ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((k) => { if (d[k] === id) d[k] = ''; }); });
    const keepUndo = t === el.undo || t === el.planAllBtn || t === el.reroll || t.dataset.edit !== undefined || t.dataset.day !== undefined || t.dataset.swap !== undefined;
    if (t.dataset.concept) {
      const c = t.dataset.concept, k = t.dataset.cday;
      const toggle = (d, on) => { d.concepts = on ? [...new Set([...d.concepts, c])] : d.concepts.filter((x) => x !== c); };
      if (k === 'all') { const on = !state.days.every((d) => d.concepts.includes(c)); state.days.forEach((d) => toggle(d, on)); }
      else { const d = state.days[+k]; toggle(d, !d.concepts.includes(c)); }
      dirty = true;
    } else if (t.dataset.who !== undefined) { state.who = t.dataset.who; dirty = true; }
    else if (t.dataset.pace) { state.pace = t.dataset.pace; dirty = true; }
    else if (t.dataset.rent !== undefined) { state.rent = t.dataset.rent === '1'; dirty = true; }
    else if (t.dataset.day !== undefined) { state.active = +t.dataset.day; state.showAll = false; swapOpen = ''; fixOpen = ''; }
    else if (t.dataset.edit !== undefined) { state.active = +t.dataset.edit; state.showAll = false; swapOpen = ''; render(); scrollTo(el.editSec); return; }
    else if (t.dataset.swap) swapOpen = swapOpen === t.dataset.swap ? '' : t.dataset.swap;
    else if (t.dataset.sortnow !== undefined) { routeCheck = false; el.sortBtn.click(); return; }
    else if (t.dataset.popclose !== undefined) { routeCheck = false; el.dayPlan.querySelector('.route-pop')?.remove(); return; }
    else if (t.dataset.stayall !== undefined) {
      state.stays.forEach((v, k) => { if (!v) state.stays[k] = okStay(t.dataset.stayall); }); dirty = true;
    }
    else if (t.dataset.stayper !== undefined) {
      t.dataset.stayper.split(',').forEach((x) => { const [k, v] = x.split(':'); if (!state.stays[+k]) state.stays[+k] = okStay(v); }); dirty = true;
    }
    else if (t.dataset.setcheckin !== undefined) {
      state.checkin[+t.dataset.setcheckin] = t.dataset.v; dirty = true;
      const n = ctx.days.length, o = day.ids.length <= 6 ? bestOrder(state.active, n, { ...day, ...okPins() }, day.ids) : null;
      if (o) Object.assign(day, okPins(), { ids: o.ids });
    }
    else if (t.dataset.fixopen) fixOpen = fixOpen === t.dataset.fixopen ? '' : t.dataset.fixopen;
    else if (t.dataset.fixset) {
      const v = t.closest('.fix-edit')?.querySelector('input')?.value || '';
      const f = okFix({ ...(day.fix || {}), [t.dataset.fixset]: v });
      if (!f[t.dataset.fixset]) return;
      day.fix = f; fixOpen = '';
    } else if (t.dataset.fixclear) { const f = { ...(day.fix || {}) }; delete f[t.dataset.fixclear]; day.fix = f; fixOpen = ''; }
    else if (t.dataset.swapto || t.dataset.swapext) {
      // 그 자리만 바꿈 (다른 날·다른 자리에 있던 곳이면 거기서 빼 옴)
      const to = t.dataset.swapto || useExt(dsw.items.get(t.dataset.swapext))?.id, from = t.dataset.swapfrom;
      if (!to || to === from) return;
      state.days.forEach((d, k) => { if (d !== day) d.ids = d.ids.filter((x) => x !== to); });
      day.ids = day.ids.filter((x) => x !== to || x === from).map((x) => (x === from ? to : x));
      swapOpen = ''; Object.assign(dsw, { q: '', res: null, busy: false, for: '' });
      routeCheck = true;
    }
    else if (t.dataset.add || t.dataset.addext) {
      let id = t.dataset.add;
      if (!id) { const p = useExt(side.items.get(t.dataset.addext)); if (!p) return; id = p.id; }   // 카카오맵에서 찾은 곳
      if (day.ids.includes(id)) day.ids = day.ids.filter((x) => x !== id);
      else if (nSights(day) < MAX_PER_DAY) {
        removeEverywhere(id);
        const o = bestOrder(state.active, ctx.days.length, day, [...day.ids, id]);   // 시간이 맞는 자리에 끼워 넣음
        day.ids = o ? o.ids : [...day.ids, id];
      }
    } else if (t.dataset.sidetab) {
      sideTab = t.dataset.sidetab;
    } else if (t.dataset.mealpick) {
      state.mealFocus = t.dataset.mealpick; sideTab = 'meal';
      render(); el.sideTabs?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      return;
    } else if (t.dataset.mealfocus) {
      state.mealFocus = t.dataset.mealfocus;
    } else if (t.dataset.mealext) {
      const k = mealFocus(), p = useExt(side.items.get(t.dataset.mealext));
      if (!p) return;
      ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((x) => { if (day[x] === p.id) { day[x] = ''; day[x + 'Shop'] = ''; } });
      day[k] = p.id; day[k + 'Shop'] = '';
    } else if (t.dataset.cafemode !== undefined) {
      cafeAdd = t.dataset.cafemode === '1';
    } else if (cafeAdd && day.cafe && (t.dataset.slot === 'cafe' && t.dataset.id || t.dataset.shopk === 'cafe' || t.dataset.mealext && mealFocus() === 'cafe')) {
      // 카페 하나 더: 일정 줄에 넣고 시간이 맞는 자리로 (같은 곳이면 가게 이름만 바꿈)
      const base = t.dataset.mealext ? useExt(side.items.get(t.dataset.mealext)) : byId[t.dataset.id || t.dataset.shopd];
      if (!base) return;
      const shop = t.dataset.shop || '', p = shop ? shopStop(base.id, shop) : base;   // 가게를 골랐으면 가게 하나가 한 곳
      if (!p || (p.id === day.cafe && !day.cafeShop) || (shop && base.id === day.cafe && day.cafeShop === shop)) return;   // 이미 첫 카페
      if (day.ids.includes(p.id)) return;
      if (day.ids.filter(isXcafe).length >= MAX_CAFES) { el.dayWarn.hidden = false; el.dayWarn.innerHTML = `<p>카페는 하루에 ${MAX_CAFES + 1}곳까지 넣을 수 있어요.</p>`; return; }
      const o = day.ids.length < 6 ? bestOrder(state.active, ctx.days.length, day, [...day.ids, p.id]) : null;
      day.ids = o ? o.ids : [...day.ids, p.id];
      routeCheck = true;
    } else if (t.dataset.slot) {
      const k = t.dataset.slot, id = t.dataset.id;
      state.mealFocus = k;
      if (!id) { day[k] = ''; day[k + 'Shop'] = ''; }
      else if (day[k] !== id) { ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((x) => { if (day[x] === id) { day[x] = ''; day[x + 'Shop'] = ''; } }); day[k] = id; day[k + 'Shop'] = ''; }
    } else if (t.dataset.shop !== undefined) {
      const k = t.dataset.shopk, id = t.dataset.shopd, name = t.dataset.shop;
      state.mealFocus = k;
      if (day[k] !== id) { ['breakfast', 'lunch', 'cafe', 'dinner'].forEach((x) => { if (day[x] === id) { day[x] = ''; day[x + 'Shop'] = ''; } }); day[k] = id; }
      day[k + 'Shop'] = day[k + 'Shop'] === name ? '' : name;
    } else if (t.dataset.remove) {
      const k = t.dataset.kind;
      if (k === 'sight') day.ids = day.ids.filter((x) => x !== t.dataset.remove); else day[k] = '';
      swapOpen = '';
    }
    else if (t.dataset.rowmv) {
      // 위·아래: 점심·카페도 구경할 곳 사이로 옮길 수 있음 (옮기면 그 자리에 고정)
      const seq = seqOf(timeline(state.active, ctx.days.length)), a = seq.indexOf(t.dataset.tok), b = a + +t.dataset.rowmv;
      if (a < 0 || b < 0 || b >= seq.length) return;
      const meal = (x) => x === 'lunch' || x === 'cafe';
      const pin = meal(seq[a]) || meal(seq[b]);
      [seq[a], seq[b]] = [seq[b], seq[a]];
      applySeq(day, seq, pin || day.lunchAt != null || day.cafeAt != null);
      routeCheck = true;
    }
    else if (t === el.sortBtn) {
      routeCheck = false;
      const n = ctx.days.length, hasFix = Object.keys(day.fix || {}).length > 0;
      Object.assign(day, okPins());
      const o = bestOrder(state.active, n, day, day.ids) || (hasFix ? leastLate(state.active, n, day, day.ids) : null);
      day.ids = o ? o.ids : routeOrder(day.ids.map((id) => byId[id]), bounds(state.active, n).from).map((p) => p.id);
    }
    else if (t === el.clearBtn) Object.assign(day, { ids: [], breakfast: '', lunch: '', cafe: '', dinner: '', breakfastShop: '', lunchShop: '', cafeShop: '', dinnerShop: '' }, okPins());
    else if (t === el.fillBtn) fillDay(state.active, ctx, true);
    else if (t === el.planAllBtn) { reroll = []; ov.open = ''; ov.msg = ''; planAll(ctx); render(); scrollTo(el.ovSec); return; }
    else if (t === el.reroll) { ov.open = ''; ov.msg = ''; rerollPlan(ctx); render(); return; }
    else if (t === el.undo || t.dataset.areaundo !== undefined) { if (undo) { state.days = undo; undo = null; } areaNote = null; }
    else if (t === el.copyBtn) return copy(asText(), t);
    else if (t === el.barBtn) { scrollTo(el.ovSec); return; }
    else return;
    if (!keepUndo) undo = null;
    ov.msg = ''; if (t === el.planAllBtn || t === el.reroll) ov.open = '';
    if (!undo || t === el.planAllBtn || t === el.reroll) areaNote = null;
    render();
  });
  el.root.addEventListener('change', (e) => {
    const s = e.target;
    const ctx = getContext();
    if (s.dataset.ovmove !== undefined) {
      if (s.value === '') return;
      undo = JSON.parse(JSON.stringify(state.days)); areaNote = null;
      const id = s.dataset.id, from = +s.dataset.ovmove;
      ov.msg = ovAdd(+s.value, id, ctx).replace('넣고', '옮기고').replace('넣었는데', '옮겼는데');
      reopt(from, ctx.days.length);
      ov.open = '';
      render(); return;
    }
    if (s.dataset.move !== undefined && s.value !== '') {
      const id = s.dataset.move, k = +s.value, to = state.days[k];
      if (nSights(to) >= MAX_PER_DAY) { s.value = ''; el.dayWarn.hidden = false; el.dayWarn.innerHTML = `<p>${k + 1}일차는 이미 ${MAX_PER_DAY}곳이에요. 한 곳을 빼고 옮겨 주세요.</p>`; return; }
      state.days[state.active].ids = state.days[state.active].ids.filter((x) => x !== id);
      const o = bestOrder(k, ctx.days.length, to, [...to.ids, id]);
      to.ids = o ? o.ids : [...to.ids, id];
    } else if (s.dataset.ovarea !== undefined || s.dataset.dayarea !== undefined) {
      const k = +(s.dataset.ovarea ?? s.dataset.dayarea), d = state.days[k];
      undo = JSON.parse(JSON.stringify(state.days));        // 지역을 바꾸기 전 상태로 되돌릴 수 있게
      changeRegion(k, s.value, ctx);
      state.active = k;
      render();
      return;
    } else if (s.dataset.prearea !== undefined) {
      const d = state.days[+s.dataset.prearea];
      d.lockRegion = !!s.value; if (s.value) d.region = s.value;
      dirty = true;
    } else if (s.dataset.prestart !== undefined) {
      state.days[+s.dataset.prestart].start = okStart(s.value);
      dirty = true;
    } else if (s.dataset.checkin !== undefined) { state.checkin[+s.dataset.checkin] = okIn(s.value); dirty = true; }
    else if (s.dataset.checkout !== undefined) { state.checkout[+s.dataset.checkout] = okOut(s.value); dirty = true; }
    else if (s.dataset.hotelbf !== undefined) {
      const k = +s.dataset.hotelbf, d = state.days[k + 1];
      state.hotelbf[k] = s.checked ? 1 : 0;
      if (s.checked && d?.breakfast) { d.breakfast = ''; d.breakfastShop = ''; if (d.fix?.breakfast) { d.fix = { ...d.fix }; delete d.fix.breakfast; } }   // 숙소에서 먹으니 바깥 아침은 뺌
      dirty = true;
    }
    else if (s.dataset.night !== undefined) {
      setNight(+s.dataset.night, s.value);
      dirty = true;
    }
    else if (s === el.nDays) { state.nDays = +s.value; dirty = true; }
    else if (s === el.arrive) { state.arrive = s.value; dirty = true; }
    else if (s === el.depart) { state.depart = s.value; dirty = true; }
    else if (s === el.indoor) { state.indoor = s.checked; state.showAll = false; dirty = true; }
    else if (s === el.breakfastOn) { state.breakfast = s.checked; dirty = true; }
    else if (s === el.cafeOn) { state.cafe = s.checked; dirty = true; }
    else return;
    areaNote = null;
    render();
  });

  // 제주GO로 넘어가기 전에 일정을 복사해 둠 (링크 이동은 그대로)
  el.reviewBtn.addEventListener('click', () => {
    const text = asText();
    navigator.clipboard?.writeText(text).then(() => { el.reviewNote.hidden = false; })
      .catch(() => { el.copyBox.hidden = false; el.copyBox.value = text; });
  });

  // 일정에 들어간 장소 (준비 체크리스트가 씀)
  function items() {
    const ctx = getContext();
    return state.days.flatMap((d, k) => [
      ...d.ids.map((id) => ({ p: byId[id], kind: 'sight', day: k })),
      ...['breakfast', 'lunch', 'cafe', 'dinner'].filter((x) => d[x]).map((x) => ({ p: byId[d[x]], kind: x, day: k })),
    ]).map((x) => ({ ...x, date: ctx.days[x.day]?.date || null }));
  }

  // 테스트용: 조건을 넣고 한 번에 만들기 (화면 없이 측정할 때)
  function debug() {
    const ctx = getContext();
    return state.days.map((d, k) => { const tl = timeline(k, ctx.days.length); return { region: d.region, ids: d.ids, breakfast: d.breakfast, lunch: d.lunch, cafe: d.cafe, dinner: d.dinner, drive: tl.drive, rows: tl.rows.map((r) => ({ id: r.p.id, kind: r.kind, move: r.move, arrive: r.arrive, leave: r.leave })), finish: tl.finish, b: { start: tl.b.start, end: tl.b.end, from: !!tl.b.from, to: !!tl.b.to }, warn: warnings(k, ctx.days.length, tl, ctx) }; });
  }

  // 다듬기 검색 (더 담을 곳 · 먹을 곳)
  [[el.recQ, 'rec'], [el.mealQ, 'meal']].forEach(([inp, which]) => {
    if (!inp) return;
    let tm = 0;
    inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => sideSearch(which, inp.value), 300); });
    inp.closest?.('form')?.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(tm); sideSearch(which, inp.value); });
  });
  // 검색: 입력하면 잠깐 뒤 찾기 (카카오 검색 호출을 줄이려고), Enter는 바로
  if (el.mustQ) {
    let tm = 0;
    el.mustQ.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => runSearch(el.mustQ.value), 300); });
    el.mustQ.closest?.('form')?.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(tm); runSearch(el.mustQ.value); });
  }
  return { render, loadParam, items, debug, plan: () => planAll(getContext()), _test: { reroll: () => rerollPlan(getContext()), area: (k, r) => { changeRegion(k, r, getContext()); return areaNote; }, slotOptions, timeline, feasible, slotPlace, shareParam, get state() { return state; } }, get nDays() { return state.nDays; } };
}
