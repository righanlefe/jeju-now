// 내 여행 일정 만들기
// 1) 날짜별 지역 정하기(지도) → 2) 추천 일정 한 번에 만들기 → 3) 하루씩 다듬기
// 하루 = 구경할 곳 최대 5곳 + 점심 · 식후 카페 · 저녁 칸
// 항공 도착·출발 시각과 숙소 위치로 하루의 시작·끝을 정하고 동선·시간을 자동 계산한다.
// 장소 데이터: src/data/places.json — kind: sight(구경) | meal(식사 지역) | cafe(카페)

export const REGIONS = [
  { name: '제주시내', desc: '공항·구도심·이호·용두암', cafe: '도두·이호 해안' },
  { name: '동부', desc: '함덕·월정·세화·성산·우도·표선', cafe: '함덕·월정·세화' },
  { name: '서부', desc: '애월·한림·협재·산방산·모슬포', cafe: '애월·협재' },
  { name: '서귀포시', desc: '서귀포 시내·중문·남원·위미', cafe: '중문·이중섭거리' },
];
const RING = ['제주시내', '서부', '서귀포시', '동부'];          // 섬을 시계 방향으로 도는 순서
export const CONCEPTS = [
  { name: '꽃·풍경', desc: '꽃, 오름, 바다 풍경 구경' },
  { name: '액티비티', desc: '물놀이, 체험, 전시' },
  { name: '먹거리', desc: '제철 음식, 저녁까지 챙기기' },
];
export const STAYS = [
  { key: '', name: '아직 안 정했어요' },
  { key: 'jeju', name: '제주시내·공항', lat: 33.4996, lng: 126.5312 },
  { key: 'hamdeok', name: '함덕·조천', lat: 33.5400, lng: 126.6700 },
  { key: 'seongsan', name: '성산', lat: 33.4600, lng: 126.9200 },
  { key: 'pyoseon', name: '표선·남원', lat: 33.3000, lng: 126.7500 },
  { key: 'seogwipo', name: '서귀포 시내', lat: 33.2500, lng: 126.5600 },
  { key: 'jungmun', name: '중문', lat: 33.2500, lng: 126.4120 },
  { key: 'hallim', name: '협재·한림', lat: 33.3940, lng: 126.2500 },
  { key: 'aewol', name: '애월', lat: 33.4630, lng: 126.3200 },
];
// 카페가 모여 있는 곳 (반경 3km): 점심을 이 근처에서 먹으면 식후 카페를 붙인다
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
const STAY_REGION = { jeju: '제주시내', hamdeok: '동부', seongsan: '동부', pyoseon: '동부', seogwipo: '서귀포시', jungmun: '서귀포시', hallim: '서부', aewol: '서부' };
const REGION_CENTER = { 제주시내: { lat: 33.50, lng: 126.53 }, 동부: { lat: 33.46, lng: 126.80 }, 서부: { lat: 33.36, lng: 126.28 }, 서귀포시: { lat: 33.26, lng: 126.52 } };
export const MAX_PER_DAY = 5;
const AIRPORT = { lat: 33.5066, lng: 126.4929, name: '제주공항' };
const DAY_START = 9 * 60 + 30;   // 둘째 날부터 09:30 출발
const DAY_END = 19 * 60;         // 구경은 19시 전에 마치기
const LUNCH_AT = 11 * 60 + 30;   // 11:30 이후 첫 이동 때 점심
const CAFE_AT = 14 * 60 + 30;    // 점심 없이 카페만 있으면 오후에
const DINNER_AT = 17 * 60 + 30;
const MEAL_MIN = 60;
const LONG_STAY = 180;           // 섬·등산처럼 반나절
const MEAL_REACH = 40;           // 식당은 40분 이내
const CAFE_REACH = 15;           // 식후 카페는 15분 이내
const SLOTS = { lunch: '점심', cafe: '식후 카페', dinner: '저녁' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const kindOf = (p) => p.kind || 'sight';
// 영업시간·관람료 (관리자 화면에서 입력, 비어 있으면 제약 없음)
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

// 가까운 곳부터 차례로 (시작점이 없으면 가장 서쪽부터)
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

export function createPlanner({ places: allPlaces, el, getContext, store, asset = (p) => p, tripUrl, onChange = () => {} }) {
  const places = allPlaces.filter((p) => p.active !== false);         // '숨기기'한 장소는 추천하지 않음
  const byId = Object.fromEntries(allPlaces.map((p) => [p.id, p]));   // 옛 공유 링크에 든 숨긴 장소도 읽을 수는 있게
  const fresh = () => ({ concepts: [], region: '', ids: [], lunch: '', cafe: '', dinner: '' });
  const okConcepts = (c) => (Array.isArray(c) ? c.filter((x) => CONCEPTS.some((y) => y.name === x)) : []);
  const okSlot = (id, kind) => (byId[id] && kindOf(byId[id]) === kind ? id : '');
  let state = Object.assign({ concepts: [], days: [], active: 0, nDays: 3, showAll: false, indoor: false, cafeAfter: true, stay: '', arrive: '09:00', depart: '19:00' }, store.get('jeju-plan') || {});
  state.days = (state.days || []).map((d) => ({
    concepts: okConcepts(d.concepts).length ? okConcepts(d.concepts) : okConcepts(state.concepts),   // 예전 저장값(전체 컨셉) 이어받기
    region: d.region || '', lockRegion: !!d.lockRegion,
    ids: (d.ids || []).filter((id) => byId[id] && kindOf(byId[id]) === 'sight'),
    lunch: okSlot(d.lunch, 'meal'), cafe: okSlot(d.cafe, 'cafe'), dinner: okSlot(d.dinner, 'meal'),
  }));
  let undo = null;
  const save = () => store.set('jeju-plan', state);
  const stayPt = () => STAYS.find((s) => s.key === state.stay && s.lat) || null;
  const fit = (p, m) => !p.months.length || p.months.includes(m);

  function ensureDays(n) {
    while (state.days.length < n) state.days.push(fresh());
    if (state.days.length > n) state.days.length = n;
    if (state.active >= n) state.active = 0;
  }

  // ── 하루의 시작·끝 ──
  function bounds(i, n) {
    const first = i === 0, last = i === n - 1;
    const start = first ? toMin(state.arrive) + 60 : DAY_START;        // 도착 후 짐·렌터카 1시간
    const end = last ? toMin(state.depart) - 90 : DAY_END;             // 출발 1시간 반 전 공항
    const from = first ? AIRPORT : (stayPt() || lastPlace(i - 1));
    const to = last ? AIRPORT : stayPt();
    return { start, end, from, to, first, last };
  }
  function lastPlace(i) {
    const d = state.days[i];
    if (!d) return null;
    const id = d.dinner || d.ids.at(-1) || d.cafe || d.lunch;
    return id ? byId[id] : null;
  }

  // ── 시간표: 구경할 곳 사이에 점심 → 식후 카페, 마지막에 저녁 ──
  function timeline(i, n, day = state.days[i]) {
    const b = bounds(i, n);
    const rows = [];
    let t = b.start, prev = b.from;
    let lunchDone = !day.lunch, cafeDone = !day.cafe;
    const visit = (p, kind) => {
      const move = prev ? travelMin(prev, p) : 0;
      let arrive = t + move, wait = 0;
      if (kind === 'dinner') arrive = Math.max(arrive, DINNER_AT);
      const op = openAt(p);
      if (op != null && arrive < op) { wait = op - arrive; arrive = op; }   // 문 열 때까지 기다림
      const li = lastIn(p);
      const late = li != null && arrive > li;
      const stay = kind === 'sight' ? p.stay : kind === 'cafe' ? (p.stay || 40) : MEAL_MIN;
      rows.push({ p, kind, move, arrive, leave: arrive + stay, wait, late });
      t = rows.at(-1).leave; prev = p;
    };
    const slots = () => {
      if (!lunchDone && t >= LUNCH_AT) { visit(byId[day.lunch], 'lunch'); lunchDone = true; if (!cafeDone) { visit(byId[day.cafe], 'cafe'); cafeDone = true; } }
      if (lunchDone && !cafeDone && !day.lunch && t >= CAFE_AT) { visit(byId[day.cafe], 'cafe'); cafeDone = true; }
    };
    day.ids.forEach((id) => { slots(); visit(byId[id], 'sight'); });
    slots();
    if (!lunchDone) { visit(byId[day.lunch], 'lunch'); lunchDone = true; }
    if (!cafeDone) visit(byId[day.cafe], 'cafe');
    if (day.dinner) visit(byId[day.dinner], 'dinner');
    const home = b.to && prev ? travelMin(prev, b.to) : 0;
    return { rows, b, finish: t + home, home };
  }

  function warnings(i, n, tl, ctx) {
    const d = state.days[i], out = [];
    const date = ctx.days[i]?.date;
    tl.rows.forEach((r) => {
      if (closedOn(r.p, date)) out.push(`${r.p.name}은(는) ${WD[new Date(date).getUTCDay()]}요일 휴무예요. 다른 날로 옮기거나 빼 주세요.`);
      if (r.late) out.push(`${r.p.name} 입장 마감(${r.p.hours.last_entry || r.p.hours.close})이 지나서 도착해요. 순서를 앞으로 옮겨 보세요.`);
      if (r.wait >= 30) out.push(`${r.p.name}은(는) ${r.p.hours.open}에 문을 열어요. ${r.wait}분 기다려야 해서 순서를 바꾸면 좋아요.`);
      if (r.move > 60) out.push(`${r.p.name}까지 이동이 약 ${r.move}분이에요. 먼 지역은 다른 날로 나누면 좋아요.`);
      if (r.p.ferry && r.kind === 'sight' && r.arrive > 13 * 60) out.push(`${r.p.name}은(는) 배 시간 때문에 오전에 가는 게 좋아요.`);
      if (date && r.p.market_days?.length) {
        const dd = new Date(date).getUTCDate();
        if (!r.p.market_days.includes(dd % 10)) out.push(`${r.p.name}은(는) ${dd}일에 열리지 않아요 (끝자리 ${r.p.market_days.join('·')}일만).`);
      }
      if (r.p.market_days?.length && r.kind === 'dinner') out.push(`${r.p.name}은(는) 오후에 문을 닫는 곳이 많아요. 점심으로 옮겨 보세요.`);
    });
    if (d.ids.filter((id) => byId[id].stay >= LONG_STAY).length > 1) out.push('반나절 걸리는 곳(섬·등산)이 두 곳이에요. 하루에 한 곳만 넣는 게 좋아요.');
    const sights = tl.rows.filter((r) => r.kind !== 'dinner');
    const endAt = sights.length ? sights.at(-1).leave : tl.b.start;
    if (tl.b.last && sights.length && endAt + (tl.b.to ? travelMin(sights.at(-1).p, tl.b.to) : 0) > tl.b.end) out.push(`출발 비행기(${state.depart})에 빠듯해요. 한 곳을 빼거나 공항 가까운 곳으로 바꿔 보세요.`);
    else if (!tl.b.last && endAt > tl.b.end) out.push(`마지막 일정이 ${hhmm(endAt)}에 끝나요. 한 곳을 빼거나 다른 날로 옮겨 보세요.`);
    return out;
  }

  // ── 구경할 곳 추천 ──
  function score(p, ctx, i, day) {
    const n = ctx.days.length, b = bounds(i, n);
    let s = p.months.length && p.months.includes(ctx.month) ? 3 : 1;
    if (day.concepts.length) s += 2 * p.concepts.filter((c) => day.concepts.includes(c)).length;
    if (day.concepts.includes('먹거리') && cafeZone(p)) s += 1;          // 먹거리 날은 카페·식당 많은 동네 쪽으로
    const anchor = day.ids.length ? byId[day.ids.at(-1)] : (b.first || b.last ? AIRPORT : b.from);
    if (anchor) s += Math.max(0, 4 - travelMin(anchor, p) / 15);      // 가까울수록 위로 (첫날·마지막 날은 공항 기준)
    if (state.indoor && p.indoor) s += 2;
    return s;
  }
  const usedIds = () => new Set(state.days.flatMap((d) => [...d.ids, d.lunch, d.cafe, d.dinner]).filter(Boolean));
  function candidates(ctx, i, day) {
    const used = usedIds();
    return places
      .filter((p) => kindOf(p) === 'sight' && fit(p, ctx.month))
      .filter((p) => !closedOn(p, ctx.days[i]?.date))                     // 그날 쉬는 곳은 빼고
      .filter((p) => !day.region || p.region === day.region)
      .filter((p) => !state.indoor || p.indoor)
      .filter((p) => { const cs = day.concepts.filter((c) => c !== '먹거리'); return state.indoor || !cs.length || p.concepts.some((c) => cs.includes(c)); })
      .map((p) => ({ p, s: score(p, ctx, i, day), used: used.has(p.id) }))
      .sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name, 'ko'));
  }

  // ── 점심·카페·저녁 후보: 그 칸이 놓일 자리에서 가까운 순 ──
  function slotAnchor(kind, i, n, day) {
    const tl = timeline(i, n, { ...day, [kind]: '' });
    if (kind === 'dinner') return stayPt() || tl.rows.filter((r) => r.kind !== 'dinner').at(-1)?.p || tl.b.from;
    if (kind === 'cafe' && day.lunch) return byId[day.lunch];
    const at = kind === 'lunch' ? LUNCH_AT : CAFE_AT;
    const before = tl.rows.filter((r) => r.kind === 'sight' && r.leave <= at + 60).at(-1);
    return before?.p || tl.rows.find((r) => r.kind === 'sight')?.p || tl.b.from;
  }
  function slotOptions(kind, i, ctx, day, limit = 4) {
    const n = ctx.days.length, pt = slotAnchor(kind, i, n, day);
    const date = ctx.days[i]?.date;
    const open = (p) => !p.market_days?.length || !date || p.market_days.includes(new Date(date).getUTCDate() % 10);
    const used = usedIds();
    const want = kind === 'cafe' ? 'cafe' : 'meal';
    return places
      .filter((p) => kindOf(p) === want && fit(p, ctx.month) && open(p) && !closedOn(p, date) && (!used.has(p.id) || day[kind] === p.id))
      .filter((p) => !(kind === 'dinner' && p.market_days?.length))
      .map((p) => ({ p, m: pt ? travelMin(pt, p) : 0, same: !day.region || p.region === day.region || kind === 'dinner' }))
      .sort((a, b) => (b.same - a.same) || a.m - b.m)                     // 그날 지역 안의 식당·카페 먼저
      .slice(0, limit);
  }

  // ── 자동으로 채우기 (하루) ──
  function fillDay(i, ctx) {
    const n = ctx.days.length, day = state.days[i], b = bounds(i, n);
    const wantLunch = b.start < 13 * 60 + 30 && b.end > 13 * 60;          // 점심때가 일정 안에 있을 때만
    const center = REGION_CENTER[day.region] || (day.ids.length ? byId[day.ids[0]] : AIRPORT);
    const probe = (id, kind, stay) => ({ ...center, id, name: '', kind, concepts: ['먹거리'], months: [], stay, region: '' });
    const fits = () => {
      byId.__lunch = probe('__lunch', 'meal', MEAL_MIN); byId.__cafe = probe('__cafe', 'cafe', 40);
      const test = { ...day, lunch: day.lunch || (wantLunch ? '__lunch' : ''), cafe: day.cafe || (wantLunch && state.cafeAfter ? '__cafe' : '') };
      const tl = timeline(i, n, test);
      delete byId.__lunch; delete byId.__cafe;
      const sights = tl.rows.filter((r) => r.kind === 'sight');
      const last = sights.at(-1);
      const late = sights.some((r) => r.p.ferry && r.arrive > 12 * 60);   // 섬은 정오 전에 들어가야
      return !late && !sights.some((r) => r.late || r.wait > 45) && (!last || last.leave + (b.last ? travelMin(last.p, AIRPORT) : 0) <= b.end);
    };
    // 한 곳 담을 때마다 마지막 장소 기준으로 다시 점수를 매겨, 가까운 곳부터 이어 담음
    const tried = new Set();
    while (day.ids.length < MAX_PER_DAY) {
      const next = candidates(ctx, i, day).find((x) => !x.used && !tried.has(x.p.id) && !(x.p.stay >= 120 && day.ids.some((id) => byId[id].stay >= 120)));
      if (!next) break;
      tried.add(next.p.id);
      day.ids.push(next.p.id);
      day.ids = routeOrder(day.ids.map((id) => byId[id]), b.from).map((p) => p.id);
      if (!fits()) day.ids = day.ids.filter((id) => id !== next.p.id);
    }
    const islandDay = day.ids.some((id) => byId[id].stay >= LONG_STAY);   // 섬·등산 날은 그 안에서 식사
    if (wantLunch && !islandDay && !day.lunch && day.ids.length) {
      const m = slotOptions('lunch', i, ctx, day, 1)[0];
      if (m && m.m <= MEAL_REACH) day.lunch = m.p.id;
    }
    // 식후 카페: 점심 먹은 곳 15분 안에 카페가 있으면 (카페가 모인 지역)
    if (state.cafeAfter && day.lunch && !day.cafe) {
      const c = slotOptions('cafe', i, ctx, day, 1)[0];
      if (c && c.m <= CAFE_REACH) day.cafe = c.p.id;
    }
    const over = () => { const last = timeline(i, n).rows.filter((r) => r.kind === 'sight').at(-1); return last && last.leave + (b.last ? travelMin(last.p, AIRPORT) : 0) > b.end; };
    while (day.ids.length > 1 && over()) day.ids.pop();
    if (!day.dinner && !b.last && day.concepts.includes('먹거리') && day.ids.length) {
      const m = slotOptions('dinner', i, ctx, day, 1)[0];
      if (m && m.m <= MEAL_REACH) day.dinner = m.p.id;
    }
  }

  // ── 날짜별 추천 지역 ──
  function recommendRegions(ctx) {
    const n = ctx.days.length, stay = stayPt();
    const strength = (r, cs) => places.filter((p) => kindOf(p) === 'sight' && p.region === r && fit(p, ctx.month)
      && (!cs.length || p.concepts.some((c) => cs.includes(c))) && (!state.indoor || p.indoor)).length;
    const weight = (r, cs) => strength(r, cs) - (stay ? travelMin(stay, REGION_CENTER[r]) / 6 : 0);   // 숙소에서 먼 지역은 뒤로
    if (n === 1) return ['제주시내'];                                         // 당일치기는 공항 주변
    // 마지막 날을 뺀 날마다, 아직 안 간 지역 중 그날 컨셉에 가장 맞는 곳
    const pick = [], left = RING.filter((r) => r !== '제주시내');
    for (let k = 0; k < n - 1; k++) {
      const cs = state.days[k]?.concepts || [];
      const pool = left.length ? left : RING.filter((r) => r !== '제주시내');
      const best = pool.slice().sort((a, b) => weight(b, cs) - weight(a, cs))[0];
      pick.push(best);
      if (left.includes(best)) left.splice(left.indexOf(best), 1);
    }
    // 섬을 한 방향으로 돌도록 순서 정리 (같은 지역은 붙여서). 단, 첫날은 숙소 지역이면 그곳부터
    const order = (r) => RING.indexOf(r);
    const days = pick.map((r, k) => ({ r, k })).sort((a, b) => order(a.r) - order(b.r) || a.k - b.k).map((x) => x.r);
    const home = STAY_REGION[state.stay];
    if (home && home !== '제주시내' && days.includes(home) && days[0] !== home) { days.splice(days.indexOf(home), 1); days.unshift(home); }
    return [...days, '제주시내'];                                             // 마지막 날은 공항 가까이
  }

  // ── 한 번에 일정 만들기: 정한 지역(비우면 추천)대로 모두 채움 ──
  function planAll(ctx) {
    const n = ctx.days.length, rec = recommendRegions(ctx);
    undo = JSON.parse(JSON.stringify(state.days));
    state.days = Array.from({ length: n }, (_, i) => ({ ...fresh(), concepts: state.days[i]?.concepts || [], region: state.days[i]?.lockRegion ? state.days[i].region : (rec[i] || '') }));
    for (let i = 0; i < n; i++) fillDay(i, ctx);
    state.active = 0;
  }

  // ── 지도: 지역 4개와 배정된 날짜 ──
  function renderMap(ctx) {
    const rec = recommendRegions(ctx);
    const days = (r) => ctx.days.map((_, k) => ((state.days[k]?.region || rec[k]) === r ? k + 1 : 0)).filter(Boolean);
    const zone = (r, x, y, w, h, lx, ly) => {
      const d = days(r), on = d.length > 0;
      return `<g class="zone${on ? ' on' : ''}" data-zone="${r}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#isl)"></rect>
        <text x="${lx}" y="${ly}" class="zn">${r}</text>
        <text x="${lx}" y="${ly + 18}" class="zd">${on ? d.map((k) => `${k}일차`).join('·') : '—'}</text>
      </g>`;
    };
    el.regionMap.innerHTML = `<svg viewBox="0 0 360 170" role="img" aria-label="제주 지역 구분과 날짜별 배정">
      <defs><clipPath id="isl"><path d="M14 92 C 18 52, 70 30, 130 24 C 190 18, 270 22, 320 46 C 352 62, 352 100, 330 118 C 290 146, 210 152, 150 150 C 90 148, 30 134, 14 92 Z"></path></clipPath></defs>
      ${zone('서부', 0, 0, 118, 170, 58, 92)}
      ${zone('제주시내', 118, 0, 120, 82, 178, 50)}
      ${zone('서귀포시', 118, 82, 120, 88, 178, 118)}
      ${zone('동부', 238, 0, 122, 170, 292, 86)}
      <path class="isl-edge" d="M14 92 C 18 52, 70 30, 130 24 C 190 18, 270 22, 320 46 C 352 62, 352 100, 330 118 C 290 146, 210 152, 150 150 C 90 148, 30 134, 14 92 Z"></path>
      <circle cx="166" cy="30" r="4" class="apt"></circle><text x="172" y="26" class="apt-t">공항</text>
      <circle cx="180" cy="86" r="3" class="halla"></circle><text x="186" y="90" class="apt-t">한라산</text>
    </svg>`;
    const made = state.days.some((d) => d.ids.length);
    el.regionAside.textContent = made ? '만든 일정 기준' : '만들기 전 추천';
    el.regionLegend.innerHTML = REGIONS.map((r) => `<li><b>${r.name}</b><span>${esc(r.desc)}</span><span class="cafe-line">카페 많은 곳 · ${esc(r.cafe)}</span></li>`).join('');
    el.regionRows.innerHTML = ctx.days.map((d, k) => `<label class="rr" for="rr-${k}"><span><b>${k + 1}일차</b> ${esc(d.label)}</span>
      <select id="rr-${k}" data-dayregion="${k}"><option value="">${state.days[k]?.region && !state.days[k]?.lockRegion ? `추천: ${state.days[k].region}` : `자동 (추천: ${rec[k] || '-'})`}</option>${REGIONS.map((r) => `<option value="${r.name}"${state.days[k]?.lockRegion && state.days[k]?.region === r.name ? ' selected' : ''}>${r.name}</option>`).join('')}</select></label>`).join('');
  }

  // ── 그리기 ──
  function render() {
    const ctx = getContext();
    const n = ctx.days.length;
    ensureDays(n);
    const i = state.active, day = state.days[i];

    const chip = (k, c, on) => `<button type="button" class="chip cc${on ? ' on' : ''}" data-concept="${esc(c.name)}" data-cday="${k}" aria-pressed="${on}"><b>${esc(c.name)}</b></button>`;
    const allSame = (c) => state.days.every((d) => d.concepts.includes(c.name));
    el.dayConcepts.innerHTML = (n > 1 ? `<div class="dc-row all"><span class="dc-day"><b>모든 날</b><i>한 번에 고르기</i></span><div class="dc-chips">${CONCEPTS.map((c) => chip('all', c, allSame(c))).join('')}</div></div>` : '')
      + ctx.days.map((d, k) => `<div class="dc-row"><span class="dc-day"><b>${k + 1}일차</b><i>${esc(d.label)}${k === 0 && n > 1 ? ` · ${state.arrive} 도착` : ''}${k === n - 1 && n > 1 ? ` · ${state.depart} 출발` : ''}</i></span><div class="dc-chips">${CONCEPTS.map((c) => chip(k, c, state.days[k].concepts.includes(c.name))).join('')}</div></div>`).join('')
      + `<p class="dc-help">${CONCEPTS.map((c) => `<b>${esc(c.name)}</b> ${esc(c.desc)}`).join(' · ')}</p>`;
    el.nDaysWrap.hidden = ctx.fromDates;
    el.nDays.value = String(state.nDays);
    el.arrive.value = state.arrive; el.depart.value = state.depart; el.stay.value = state.stay;
    el.indoor.checked = state.indoor;
    el.cafeAfter.checked = state.cafeAfter;
    el.undo.hidden = !undo;
    renderMap(ctx);

    el.dayTabs.innerHTML = ctx.days.map((d, k) => { const x = state.days[k]; return `<button type="button" role="tab" aria-selected="${k === i}" data-day="${k}"><b>${k + 1}일차</b><span>${esc(d.label)}${x.region ? ' · ' + esc(x.region) : ''}</span><i>${x.ids.length}/${MAX_PER_DAY}${x.lunch ? ' · 점심' : ''}${x.cafe ? ' · 카페' : ''}${x.dinner ? ' · 저녁' : ''}</i></button>`; }).join('');
    el.regions.innerHTML = [{ name: '', desc: '지역 상관없이' }, ...REGIONS].map((r) => `<button type="button" class="chip sm${day.region === r.name ? ' on' : ''}" data-region="${esc(r.name)}" aria-pressed="${day.region === r.name}"><b>${r.name || '전체'}</b><span>${esc(r.desc)}</span></button>`).join('');

    // 그날 시간표
    const tl = timeline(i, n);
    const moveOpts = ctx.days.map((d, k) => (k === i ? '' : `<option value="${k}">${k + 1}일차로</option>`)).join('');
    const startLabel = tl.b.first ? `${hhmm(toMin(state.arrive))} 제주공항 도착` : tl.b.from?.name ? `${hhmm(tl.b.start)} ${esc(tl.b.from.name)}에서 출발` : `${hhmm(tl.b.start)} 출발`;
    const rowsHtml = tl.rows.map((r) => {
      const slot = r.kind !== 'sight';
      const idx = day.ids.indexOf(r.p.id);
      const zoneName = cafeZone(r.p);
      const tag = slot ? `<span class="meal-tag ${r.kind}">${SLOTS[r.kind]}</span>` : '';
      const zoneTag = zoneName && r.kind !== 'cafe' ? `<span class="zone-tag">카페 많은 곳</span>` : '';
      return `${r.move ? `<li class="pl-move-row"><span class="pl-move">차로 약 ${r.move}분</span></li>` : ''}
      <li class="${slot ? 'meal' : ''}">
        <time>${hhmm(r.arrive)}</time>
        <div class="pl-body"><b>${tag}${esc(r.p.name)}${zoneTag}</b><span>${esc(r.p.region)} · ${r.leave - r.arrive}분${r.wait ? ` · ${r.wait}분 기다림` : ''}${r.p.reserve ? ' · <em>예약 필요</em>' : ''}${r.p.note ? ` · <em>${esc(r.p.note)}</em>` : ''}</span></div>
        <div class="pl-act">
          ${slot ? '' : `<button type="button" data-up="${idx}" aria-label="${esc(r.p.name)} 위로" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-down="${idx}" aria-label="${esc(r.p.name)} 아래로" ${idx === day.ids.length - 1 ? 'disabled' : ''}>↓</button>
          ${n > 1 ? `<select data-move="${esc(r.p.id)}" aria-label="${esc(r.p.name)} 다른 날로 옮기기"><option value="">⇄</option>${moveOpts}</select>` : ''}`}
          <button type="button" data-remove="${esc(r.p.id)}" data-kind="${r.kind}" aria-label="${esc(r.p.name)} 빼기">✕</button>
        </div>
      </li>`;
    }).join('');
    const endLabel = tl.b.last ? `<li class="pl-end"><span>${hhmm(toMin(state.depart))} 제주공항 출발${tl.home ? ` · 마지막 장소에서 차로 약 ${tl.home}분` : ''}</span></li>`
      : tl.b.to && tl.home ? `<li class="pl-end"><span>숙소까지 차로 약 ${tl.home}분</span></li>` : '';
    el.dayPlan.innerHTML = tl.rows.length
      ? `<ol class="plan-list"><li class="pl-start"><span>${startLabel}</span></li>${rowsHtml}${endLabel}</ol>`
      : `<p class="plan-empty">${startLabel}. 아래 추천에서 <b>담기</b>를 누르거나 <b>자동으로 채우기</b>를 눌러 보세요.</p>`;
    const warn = warnings(i, n, tl, ctx);
    el.dayWarn.innerHTML = warn.map((w) => `<p>${esc(w)}</p>`).join('');
    el.dayWarn.hidden = !warn.length;
    el.dayCount.textContent = `${day.ids.length}/${MAX_PER_DAY}`;
    el.sortBtn.disabled = day.ids.length < 2;
    el.clearBtn.disabled = !day.ids.length && !day.lunch && !day.cafe && !day.dinner;
    el.fillBtn.disabled = day.ids.length >= MAX_PER_DAY && day.lunch;

    // 점심 · 식후 카페 · 저녁 칸
    el.slots.innerHTML = Object.entries(SLOTS).map(([k, label]) => {
      const cur = day[k] ? byId[day[k]] : null;
      const opts = slotOptions(k, i, ctx, day);
      const hint = k === 'cafe' ? '점심 먹은 곳 근처 카페' : k === 'lunch' ? '오전 일정 끝나는 곳 근처' : stayPt() ? '숙소 근처' : '마지막 장소 근처';
      return `<div class="slot">
        <div class="slot-head"><b>${label}</b><span>${cur ? `${esc(cur.name)}${cafeZone(cur) && k !== 'cafe' ? ' · 카페 많은 곳' : ''}` : hint}</span></div>
        <div class="slot-opts">${opts.map(({ p, m }) => `<button type="button" class="opt${day[k] === p.id ? ' on' : ''}" data-slot="${k}" data-id="${esc(p.id)}" aria-pressed="${day[k] === p.id}">${esc(p.name)}<i>차로 ${m}분${cafeZone(p) && k !== 'cafe' ? ' · 카페 많은 곳' : ''}</i></button>`).join('') || '<span class="plan-empty">가까운 곳이 없어요</span>'}
        ${cur ? `<button type="button" class="opt none" data-slot="${k}" data-id="">빼기</button>` : ''}</div>
      </div>`;
    }).join('');

    // 구경할 곳 추천
    const list = candidates(ctx, i, day);
    const shown = state.showAll ? list : list.slice(0, 12);
    const full = day.ids.length >= MAX_PER_DAY;
    el.recTitle.textContent = `${ctx.month}월${day.region ? ' · ' + day.region : ''}${day.concepts.length ? ' · ' + day.concepts.join('·') : ''}${state.indoor ? ' · 실내' : ''} 구경할 곳`;
    el.recCount.textContent = `${list.length}곳`;
    el.recs.innerHTML = shown.map(({ p, used }) => {
      const here = day.ids.includes(p.id);
      const btn = here ? `<button type="button" class="add" data-add="${esc(p.id)}" aria-pressed="true">담음</button>`
        : `<button type="button" class="add" data-add="${esc(p.id)}" ${full ? 'disabled' : ''}>${used ? '이 날로 옮기기' : '담기'}</button>`;
      return `<li class="rec${here ? ' here' : ''}">
        ${p.image ? `<img src="${esc(asset(p.image))}" alt="${esc(p.image_alt)}" loading="lazy" width="160" height="160">` : `<div class="ph-txt" aria-hidden="true">${esc(p.name.slice(0, 1))}</div>`}
        <div class="rec-body">
          <b>${esc(p.name)}</b>
          <span class="rec-meta">${esc(p.region)} · ${p.concepts.map(esc).join('·')} · ${p.stay}분${p.indoor ? ' · 실내' : ''}${cafeZone(p) ? ' · <u>카페 많은 곳</u>' : ''}${p.months.length && p.months.includes(ctx.month) ? ' · <strong>지금이 제철</strong>' : ''}</span>
          <p>${esc(p.text)}</p>
          ${hoursText(p) || feeText(p) ? `<span class="rec-info">${[hoursText(p), feeText(p)].filter(Boolean).map(esc).join(' · ')}</span>` : ''}
          ${p.reserve ? '<span class="rec-note">예약 필요</span>' : ''}${p.note ? `<span class="rec-note">${esc(p.note)}</span>` : ''}
        </div>
        ${btn}
      </li>`;
    }).join('') || '<li class="plan-empty">조건에 맞는 곳이 없어요. 지역이나 컨셉을 바꿔 보세요.</li>';
    el.more.hidden = list.length <= 12;
    el.more.textContent = state.showAll ? '접기' : `${list.length - 12}곳 더 보기`;

    renderSummary(ctx);
    save();
    onChange();
  }

  function renderSummary(ctx) {
    const n = ctx.days.length;
    const total = state.days.reduce((s, d) => s + d.ids.length, 0);
    const any = state.days.some((d) => d.ids.length || d.lunch || d.cafe || d.dinner);
    el.summary.innerHTML = any ? state.days.map((d, k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return `<div class="sum-day"><h3>${k + 1}일차 <span>${esc(ctx.days[k].label)}</span></h3><p class="plan-empty">아직 담은 곳이 없어요.</p></div>`;
      return `<div class="sum-day"><h3>${k + 1}일차 <span>${esc(ctx.days[k].label)}${d.region ? ' · ' + esc(d.region) : ''}</span></h3><ol>${tl.rows.map((r) => `<li><time>${hhmm(r.arrive)}</time><span>${r.kind !== 'sight' ? `${SLOTS[r.kind]} · ` : ''}${esc(r.p.name)}</span></li>`).join('')}</ol></div>`;
    }).join('') : '<p class="plan-empty">일정을 담으면 여기에 날짜별로 모여요.</p>';
    el.summaryActions.hidden = !any;
    // 예상 관람료 (어른 1인, 금액을 입력한 곳만)
    const sights = state.days.flatMap((d) => d.ids.map((id) => byId[id]));
    const priced = sights.filter((p) => !p.fee?.free && p.fee?.adult != null && p.fee.adult !== '');
    const unknown = sights.filter((p) => !p.fee?.free && (p.fee?.adult == null || p.fee.adult === '') && p.fee?.note);
    el.feeTotal.hidden = !priced.length && !unknown.length;
    el.feeTotal.textContent = `예상 관람료 (어른 1인) ${won(priced.reduce((s, p) => s + Number(p.fee.adult), 0))}${unknown.length ? ` + 금액 미확인 ${unknown.length}곳 (${unknown.map((p) => p.name).join(', ')})` : ''}`;
    el.bar.hidden = !any;
    el.barText.textContent = `${total}곳 담음 · ${n === 1 ? '당일' : `${n - 1}박 ${n}일`}`;
  }

  // ── 텍스트·링크 ──
  function asText() {
    const ctx = getContext(), n = ctx.days.length;
    const lines = [`[지금제주] 제주 여행 일정${ctx.rangeLabel ? ` (${ctx.rangeLabel})` : ''}`];
    lines.push(`비행기: 첫날 ${state.arrive} 도착 · 마지막 날 ${state.depart} 출발${stayPt() ? ` · 숙소 ${stayPt().name}` : ''}`);
    state.days.forEach((d, k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return;
      lines.push('', `${k + 1}일차 ${ctx.days[k].label}${d.region ? ' · ' + d.region : ''}${d.concepts.length ? ' · ' + d.concepts.join('·') : ''}`);
      tl.rows.forEach((r) => lines.push(` ${hhmm(r.arrive)} ${r.kind !== 'sight' ? `[${SLOTS[r.kind]}] ` : ''}${r.p.name}${r.kind === 'sight' ? ` (${r.p.stay}분)` : ''}`));
    });
    return lines.join('\n');
  }
  function shareParam() {
    const ctx = getContext();
    const o = { d: state.days.map((d) => [d.region, d.ids, d.lunch, d.dinner, d.cafe, d.concepts, d.lockRegion ? 1 : 0]), n: state.nDays, s: ctx.start || '', e: ctx.end || '', a: state.arrive, b: state.depart, h: state.stay };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function loadParam(param) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(param.replace(/-/g, '+').replace(/_/g, '/')))));
      const old = okConcepts(o.c);
      state.days = (o.d || []).map(([r, ids, l, dn, c, cs, lk]) => ({
        concepts: okConcepts(cs).length ? okConcepts(cs) : old, lockRegion: !!lk,
        region: REGIONS.some((x) => x.name === r) ? r : '',
        ids: (ids || []).filter((id) => byId[id] && kindOf(byId[id]) === 'sight').slice(0, MAX_PER_DAY),
        lunch: okSlot(l, 'meal'), dinner: okSlot(dn, 'meal'), cafe: okSlot(c, 'cafe'),
      }));
      state.nDays = Math.min(5, Math.max(1, +o.n || state.days.length || 3));
      if (/^\d\d:\d\d$/.test(o.a || '')) state.arrive = o.a;
      if (/^\d\d:\d\d$/.test(o.b || '')) state.depart = o.b;
      if (STAYS.some((s) => s.key === o.h)) state.stay = o.h;
      state.active = 0;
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

  // ── 이벤트 ──
  el.root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const ctx = getContext();
    const day = state.days[state.active];
    const removeEverywhere = (id) => state.days.forEach((d) => { d.ids = d.ids.filter((x) => x !== id); ['lunch', 'cafe', 'dinner'].forEach((k) => { if (d[k] === id) d[k] = ''; }); });
    if (t.dataset.concept) {
      const c = t.dataset.concept, k = t.dataset.cday;
      const toggle = (d, on) => { d.concepts = on ? [...new Set([...d.concepts, c])] : d.concepts.filter((x) => x !== c); };
      if (k === 'all') { const on = !state.days.every((d) => d.concepts.includes(c)); state.days.forEach((d) => toggle(d, on)); }
      else { const d = state.days[+k]; toggle(d, !d.concepts.includes(c)); }
    } else if (t.dataset.day) { state.active = +t.dataset.day; state.showAll = false; }
    else if (t.dataset.region !== undefined) { day.region = t.dataset.region; day.lockRegion = !!t.dataset.region; state.showAll = false; }
    else if (t.dataset.add) {
      const id = t.dataset.add;
      if (day.ids.includes(id)) day.ids = day.ids.filter((x) => x !== id);
      else if (day.ids.length < MAX_PER_DAY) { removeEverywhere(id); day.ids.push(id); }
    } else if (t.dataset.slot) {
      const k = t.dataset.slot, id = t.dataset.id;
      if (!id || day[k] === id) day[k] = '';
      else { removeEverywhere(id); day[k] = id; }
    } else if (t.dataset.remove) {
      const k = t.dataset.kind;
      if (k === 'sight') day.ids = day.ids.filter((x) => x !== t.dataset.remove); else day[k] = '';
    }
    else if (t.dataset.up) { const k = +t.dataset.up; [day.ids[k - 1], day.ids[k]] = [day.ids[k], day.ids[k - 1]]; }
    else if (t.dataset.down) { const k = +t.dataset.down; [day.ids[k + 1], day.ids[k]] = [day.ids[k], day.ids[k + 1]]; }
    else if (t === el.sortBtn) day.ids = routeOrder(day.ids.map((id) => byId[id]), bounds(state.active, ctx.days.length).from).map((p) => p.id);
    else if (t === el.clearBtn) Object.assign(day, { ids: [], lunch: '', cafe: '', dinner: '' });
    else if (t === el.fillBtn) fillDay(state.active, ctx);
    else if (t === el.planAllBtn) { planAll(ctx); render(); el.dayTabs.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    else if (t === el.undo) { if (undo) { state.days = undo; undo = null; } }
    else if (t === el.more) state.showAll = !state.showAll;
    else if (t === el.copyBtn) return copy(asText(), t);
    else if (t === el.shareBtn) return copy(`${tripUrl}?p=${shareParam()}`, t);
    else if (t === el.barBtn) { el.summaryTitle.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    else return;
    if (t !== el.undo && t !== el.planAllBtn) undo = null;
    render();
  });
  el.root.addEventListener('change', (e) => {
    const s = e.target;
    if (s.dataset.move !== undefined && s.value !== '') {
      const id = s.dataset.move, k = +s.value, to = state.days[k];
      if (to.ids.length >= MAX_PER_DAY) { s.value = ''; el.dayWarn.hidden = false; el.dayWarn.innerHTML = `<p>${k + 1}일차는 이미 ${MAX_PER_DAY}곳이에요. 한 곳을 빼고 옮겨 주세요.</p>`; return; }
      state.days[state.active].ids = state.days[state.active].ids.filter((x) => x !== id);
      to.ids.push(id);
    } else if (s.dataset.dayregion !== undefined) {
      const k = +s.dataset.dayregion, d = state.days[k], ctx = getContext();
      const had = d.ids.length || d.lunch || d.cafe || d.dinner;
      d.lockRegion = !!s.value;
      d.region = s.value || recommendRegions(ctx)[k] || '';
      if (had) { undo = JSON.parse(JSON.stringify(state.days)); Object.assign(d, { ids: [], lunch: '', cafe: '', dinner: '' }); fillDay(k, ctx); state.active = k; }
    }
    else if (s === el.nDays) state.nDays = +s.value;
    else if (s === el.arrive) state.arrive = s.value;
    else if (s === el.depart) state.depart = s.value;
    else if (s === el.stay) state.stay = s.value;
    else if (s === el.indoor) { state.indoor = s.checked; state.showAll = false; }
    else if (s === el.cafeAfter) state.cafeAfter = s.checked;
    else return;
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
      ...['lunch', 'cafe', 'dinner'].filter((x) => d[x]).map((x) => ({ p: byId[d[x]], kind: x, day: k })),
    ]).map((x) => ({ ...x, date: ctx.days[x.day]?.date || null }));
  }

  return { render, loadParam, items, get nDays() { return state.nDays; } };
}
