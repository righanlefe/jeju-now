// 내 여행 일정 만들기
// 컨셉 → (한 번에 만들기 또는) 날짜별 지역 → 구경할 곳 담기(하루 5곳) + 점심·저녁 칸
// 항공 도착·출발 시각, 숙소 위치로 하루의 시작·끝을 정하고 동선·시간을 자동 계산한다.
// 장소 데이터: src/data/places.json (관리자 화면 "일정 만들기 장소")

export const REGIONS = [
  { name: '제주시내', desc: '공항·구도심·이호·용두암' },
  { name: '동부', desc: '함덕·월정·세화·성산·우도·표선' },
  { name: '서부', desc: '애월·한림·협재·산방산·모슬포' },
  { name: '서귀포시', desc: '서귀포 시내·중문·남원·위미' },
];
const RING = ['제주시내', '서부', '서귀포시', '동부'];          // 섬을 시계 방향으로 도는 순서
export const CONCEPTS = [
  { name: '꽃·풍경', desc: '꽃, 오름, 바다 풍경 구경' },
  { name: '액티비티', desc: '물놀이, 체험, 전시' },
  { name: '먹거리', desc: '시장, 제철 음식, 카페' },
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
const STAY_REGION = { jeju: '제주시내', hamdeok: '동부', seongsan: '동부', pyoseon: '동부', seogwipo: '서귀포시', jungmun: '서귀포시', hallim: '서부', aewol: '서부' };
const REGION_CENTER = { 제주시내: { lat: 33.50, lng: 126.53 }, 동부: { lat: 33.46, lng: 126.80 }, 서부: { lat: 33.36, lng: 126.28 }, 서귀포시: { lat: 33.26, lng: 126.52 } };
export const MAX_PER_DAY = 5;
const AIRPORT = { lat: 33.5066, lng: 126.4929, name: '제주공항' };
const DAY_START = 9 * 60 + 30;   // 둘째 날부터 09:30 출발
const DAY_END = 19 * 60;         // 구경은 19시 전에 마치기
const LUNCH_AT = 11 * 60 + 30;   // 11:30 이후 첫 이동 때 점심
const DINNER_AT = 17 * 60 + 30;
const MEAL_MIN = 60;
const LONG_STAY = 180;           // 섬·등산처럼 반나절

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const isMeal = (p) => p.concepts.length === 1 && p.concepts[0] === '먹거리';

// 직선거리 × 1.4(도로 우회) ÷ 시속 40km, 5분 단위
export function travelMin(a, b) {
  if (!a || !b) return 0;
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  return Math.max(5, Math.round((km * 1.4 / 40) * 60 / 5) * 5);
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

export function createPlanner({ places, el, getContext, store, asset = (p) => p, tripUrl }) {
  const byId = Object.fromEntries(places.map((p) => [p.id, p]));
  const fresh = () => ({ region: '', ids: [], lunch: '', dinner: '' });
  let state = Object.assign({ concepts: [], days: [], active: 0, nDays: 3, showAll: false, indoor: false, stay: '', arrive: '09:00', depart: '19:00' }, store.get('jeju-plan') || {});
  state.days = (state.days || []).map((d) => ({
    region: d.region || '',
    ids: (d.ids || []).filter((id) => byId[id] && !isMeal(byId[id])),
    lunch: byId[d.lunch] ? d.lunch : '', dinner: byId[d.dinner] ? d.dinner : '',
  }));
  let undo = null;
  const save = () => store.set('jeju-plan', state);
  const stayPt = () => STAYS.find((s) => s.key === state.stay && s.lat) || null;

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
    const id = d.dinner || d.ids.at(-1) || d.lunch;
    return id ? byId[id] : null;
  }

  // ── 시간표: 구경할 곳 사이에 점심, 마지막에 저녁 ──
  function timeline(i, n) {
    const d = state.days[i], b = bounds(i, n);
    const rows = [];
    let t = b.start, prev = b.from, lunchDone = !d.lunch;
    const visit = (p, kind) => {
      const move = prev ? travelMin(prev, p) : 0;
      let arrive = t + move;
      if (kind === 'dinner') arrive = Math.max(arrive, DINNER_AT);
      rows.push({ p, kind, move, arrive, leave: arrive + (kind === 'sight' ? p.stay : MEAL_MIN) });
      t = rows.at(-1).leave; prev = p;
    };
    d.ids.forEach((id) => {
      if (!lunchDone && t >= LUNCH_AT) { visit(byId[d.lunch], 'lunch'); lunchDone = true; }
      visit(byId[id], 'sight');
    });
    if (!lunchDone) visit(byId[d.lunch], 'lunch');
    if (d.dinner) visit(byId[d.dinner], 'dinner');
    const home = b.to && prev ? travelMin(prev, b.to) : 0;
    return { rows, b, finish: t + home, home };
  }

  function warnings(i, n, tl, ctx) {
    const d = state.days[i], out = [];
    tl.rows.forEach((r) => {
      if (r.move > 60) out.push(`${r.p.name}까지 이동이 약 ${r.move}분이에요. 먼 지역은 다른 날로 나누면 좋아요.`);
      if (r.p.ferry && r.kind === 'sight' && r.arrive > 13 * 60) out.push(`${r.p.name}은(는) 배 시간 때문에 오전에 가는 게 좋아요.`);
      const date = ctx.days[i]?.date;
      if (date && r.p.market_days?.length) {
        const dd = new Date(date).getUTCDate();
        if (!r.p.market_days.includes(dd % 10)) out.push(`${r.p.name}은(는) ${dd}일에 열리지 않아요 (끝자리 ${r.p.market_days.join('·')}일만).`);
      }
    });
    if (d.ids.filter((id) => byId[id].stay >= LONG_STAY).length > 1) out.push('반나절 걸리는 곳(섬·등산)이 두 곳이에요. 하루에 한 곳만 넣는 게 좋아요.');
    const sights = tl.rows.filter((r) => r.kind !== 'dinner');
    const endAt = sights.length ? sights.at(-1).leave : tl.b.start;
    if (tl.b.last && sights.length && endAt + (tl.b.to ? travelMin(sights.at(-1).p, tl.b.to) : 0) > tl.b.end) out.push(`출발 비행기(${state.depart})에 빠듯해요. 한 곳을 빼거나 공항 가까운 곳으로 바꿔 보세요.`);
    else if (!tl.b.last && endAt > tl.b.end) out.push(`마지막 일정이 ${hhmm(endAt)}에 끝나요. 한 곳을 빼거나 다른 날로 옮겨 보세요.`);
    return out;
  }

  // ── 추천 ──
  const fit = (p, m) => !p.months.length || p.months.includes(m);
  function score(p, ctx, i, day) {
    const n = ctx.days.length, b = bounds(i, n);
    let s = p.months.length && p.months.includes(ctx.month) ? 3 : 1;
    if (state.concepts.length) s += 2 * p.concepts.filter((c) => state.concepts.includes(c)).length;
    const anchor = day.ids.length ? byId[day.ids.at(-1)] : (b.first || b.last ? AIRPORT : b.from);
    if (anchor) s += Math.max(0, 2 - travelMin(anchor, p) / 30);      // 가까울수록 위로 (첫날·마지막 날은 공항 기준)
    if (state.indoor && p.indoor) s += 2;
    return s;
  }
  function candidates(ctx, i, day, { meals = false } = {}) {
    const used = new Set(state.days.flatMap((d) => [...d.ids, d.lunch, d.dinner]).filter(Boolean));
    return places
      .filter((p) => fit(p, ctx.month))
      .filter((p) => !day.region || p.region === day.region)
      .filter((p) => (meals ? isMeal(p) : true))
      .filter((p) => !state.indoor || p.indoor)
      .filter((p) => meals || state.indoor || !state.concepts.length || p.concepts.some((c) => state.concepts.includes(c)))
      .map((p) => ({ p, s: score(p, ctx, i, day), used: used.has(p.id) }))
      .sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name, 'ko'));
  }

  // ── 자동으로 채우기 (하루) ──
  function fillDay(i, ctx) {
    const n = ctx.days.length, day = state.days[i], b = bounds(i, n);
    const wantLunch = b.start < 13 * 60 + 30 && b.end > 13 * 60;          // 점심때가 일정 안에 있을 때만
    const pool = candidates(ctx, i, day).filter((x) => !x.used && !isMeal(x.p));
    const fits = () => {
      const saved = day.lunch;
      if (wantLunch && !day.lunch) day.lunch = '__probe';                // 점심 1시간을 미리 잡아 둠
      byId.__probe = { ...AIRPORT, id: '__probe', name: '', concepts: ['먹거리'], stay: MEAL_MIN, region: '' };
      const tl = timeline(i, n);
      day.lunch = saved; delete byId.__probe;
      const sights = tl.rows.filter((r) => r.kind !== 'dinner');
      const last = sights.at(-1);
      return !last || last.leave + (b.last ? travelMin(last.p, AIRPORT) : 0) <= b.end;
    };
    for (const x of pool) {
      if (day.ids.length >= MAX_PER_DAY) break;
      if (day.ids.includes(x.p.id)) continue;
      if (x.p.stay >= 120 && day.ids.some((id) => byId[id].stay >= 120)) continue;
      day.ids.push(x.p.id);
      day.ids = routeOrder(day.ids.map((id) => byId[id]), b.from).map((p) => p.id);
      if (!fits()) day.ids = day.ids.filter((id) => id !== x.p.id);
    }
    // 점심: 일정 가운데쯤과 가까운 식당, 저녁: 먹거리를 골랐을 때 마지막 장소 근처
    const date = ctx.days[i]?.date;
    const openOn = (p) => !p.market_days?.length || (date && p.market_days.includes(new Date(date).getUTCDate() % 10));
    const used = new Set(state.days.flatMap((d) => [d.lunch, d.dinner]).filter(Boolean));
    const near = (pt, dinner) => places                                    // 지역과 상관없이 가까운 식당 (40분 이내)
      .filter((p) => isMeal(p) && fit(p, ctx.month) && !used.has(p.id) && p.id !== day.lunch && openOn(p) && !(dinner && p.market_days?.length))
      .map((p) => ({ p, m: travelMin(pt, p) })).filter((x) => x.m <= 40)
      .sort((a, c) => a.m - c.m)[0];
    const islandDay = day.ids.some((id) => byId[id].stay >= LONG_STAY);   // 섬·등산 날은 그 안에서 식사
    if (wantLunch && !islandDay && !day.lunch && day.ids.length) { const m = near(byId[day.ids[Math.min(1, day.ids.length - 1)]]); if (m) day.lunch = m.p.id; }
    if (!day.dinner && !b.last && state.concepts.includes('먹거리') && day.ids.length) { const m = near(stayPt() || byId[day.ids.at(-1)], true); if (m) day.dinner = m.p.id; }   // 저녁은 숙소 근처
  }

  // ── 한 번에 일정 만들기: 날짜별 지역을 나누고 모두 채움 ──
  function planAll(ctx) {
    const n = ctx.days.length;
    undo = JSON.parse(JSON.stringify(state.days));
    const strength = (r) => places.filter((p) => p.region === r && fit(p, ctx.month) && !isMeal(p)
      && (!state.concepts.length || p.concepts.some((c) => state.concepts.includes(c)))
      && (!state.indoor || p.indoor)).length;
    const stay = stayPt();
    const weight = (r) => strength(r) - (stay ? travelMin(stay, REGION_CENTER[r]) / 6 : 0);   // 숙소에서 먼 지역은 뒤로
    const outer = RING.filter((r) => r !== '제주시내').sort((a, b) => weight(b) - weight(a));
    let pick = ['제주시내'];                                      // 당일치기는 공항 주변
    if (n > 1) {
      const chosen = outer.slice(0, Math.min(3, n - 1));
      const seq = RING.filter((r) => chosen.includes(r));         // 섬을 한 방향으로 돌도록
      for (let extra = n - 1 - seq.length, j = 0; extra > 0; extra--, j++) {
        const r = outer[j % outer.length];                        // 남는 날은 좋은 지역을 하루 더 (붙여서)
        seq.splice(seq.indexOf(r) + 1, 0, r);
      }
      pick = [...seq, '제주시내'];                                // 마지막 날은 공항 가까이
      const home = STAY_REGION[state.stay];                       // 첫날은 공항 → 숙소 가는 길의 지역
      if (home && home !== '제주시내' && pick.includes(home) && pick[0] !== home) {
        pick.splice(pick.indexOf(home), 1); pick.unshift(home);
      }
    }
    state.days = Array.from({ length: n }, (_, i) => ({ ...fresh(), region: pick[i] || '' }));
    for (let i = 0; i < n; i++) fillDay(i, ctx);
    state.active = 0;
  }

  // ── 그리기 ──
  function render() {
    const ctx = getContext();
    const n = ctx.days.length;
    ensureDays(n);
    const i = state.active, day = state.days[i];

    el.concepts.innerHTML = CONCEPTS.map((c) => `<button type="button" class="chip${state.concepts.includes(c.name) ? ' on' : ''}" data-concept="${esc(c.name)}" aria-pressed="${state.concepts.includes(c.name)}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join('');
    el.nDaysWrap.hidden = ctx.fromDates;
    el.nDays.value = String(state.nDays);
    el.arrive.value = state.arrive; el.depart.value = state.depart; el.stay.value = state.stay;
    el.indoor.checked = state.indoor;
    el.undo.hidden = !undo;

    el.dayTabs.innerHTML = ctx.days.map((d, k) => `<button type="button" role="tab" aria-selected="${k === i}" data-day="${k}"><b>${k + 1}일차</b><span>${esc(d.label)}${state.days[k].region ? ' · ' + esc(state.days[k].region) : ''}</span><i>${state.days[k].ids.length}/${MAX_PER_DAY}${state.days[k].lunch ? ' · 점심' : ''}</i></button>`).join('');
    el.regions.innerHTML = [{ name: '', desc: '지역 상관없이' }, ...REGIONS].map((r) => `<button type="button" class="chip sm${day.region === r.name ? ' on' : ''}" data-region="${esc(r.name)}" aria-pressed="${day.region === r.name}"><b>${r.name || '전체'}</b><span>${esc(r.desc)}</span></button>`).join('');

    // 그날 시간표
    const tl = timeline(i, n);
    const moveOpts = ctx.days.map((d, k) => (k === i ? '' : `<option value="${k}">${k + 1}일차로</option>`)).join('');
    const startLabel = tl.b.first ? `${hhmm(toMin(state.arrive))} 제주공항 도착` : tl.b.from?.name ? `${hhmm(tl.b.start)} ${esc(tl.b.from.name)}에서 출발` : stayPt() ? `${hhmm(tl.b.start)} 숙소(${esc(stayPt().name)})에서 출발` : `${hhmm(tl.b.start)} 출발`;
    const rowsHtml = tl.rows.map((r) => {
      const meal = r.kind !== 'sight';
      const idx = day.ids.indexOf(r.p.id);
      const tag = r.kind === 'lunch' ? '<span class="meal-tag">점심</span>' : r.kind === 'dinner' ? '<span class="meal-tag">저녁</span>' : '';
      return `${r.move ? `<li class="pl-move-row"><span class="pl-move">차로 약 ${r.move}분</span></li>` : ''}
      <li class="${meal ? 'meal' : ''}">
        <time>${hhmm(r.arrive)}</time>
        <div class="pl-body"><b>${tag}${esc(r.p.name)}</b><span>${esc(r.p.region)} · ${meal ? MEAL_MIN : r.p.stay}분${r.p.note ? ` · <em>${esc(r.p.note)}</em>` : ''}</span></div>
        <div class="pl-act">
          ${meal ? '' : `<button type="button" data-up="${idx}" aria-label="${esc(r.p.name)} 위로" ${idx === 0 ? 'disabled' : ''}>↑</button>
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
    el.clearBtn.disabled = !day.ids.length && !day.lunch && !day.dinner;
    el.fillBtn.disabled = day.ids.length >= MAX_PER_DAY && day.lunch;

    // 추천 목록
    const list = candidates(ctx, i, day);
    const shown = state.showAll ? list : list.slice(0, 12);
    const full = day.ids.length >= MAX_PER_DAY;
    el.recTitle.textContent = `${ctx.month}월${day.region ? ' · ' + day.region : ''}${state.concepts.length ? ' · ' + state.concepts.join('·') : ''}${state.indoor ? ' · 실내' : ''} 추천`;
    el.recCount.textContent = `${list.length}곳`;
    el.recs.innerHTML = shown.map(({ p, used }) => {
      const here = day.ids.includes(p.id) || day.lunch === p.id || day.dinner === p.id;
      let btn;
      if (isMeal(p)) {
        btn = `<div class="meal-btns"><button type="button" class="add" data-meal="lunch" data-id="${esc(p.id)}" ${day.lunch === p.id ? 'aria-pressed="true"' : ''}>점심</button><button type="button" class="add" data-meal="dinner" data-id="${esc(p.id)}" ${day.dinner === p.id ? 'aria-pressed="true"' : ''}>저녁</button></div>`;
      } else if (here) btn = `<button type="button" class="add" data-add="${esc(p.id)}" aria-pressed="true">담음</button>`;
      else btn = `<button type="button" class="add" data-add="${esc(p.id)}" ${full ? 'disabled' : ''}>${used ? '이 날로 옮기기' : '담기'}</button>`;
      return `<li class="rec${here ? ' here' : ''}">
        ${p.image ? `<img src="${esc(asset(p.image))}" alt="${esc(p.image_alt)}" loading="lazy" width="160" height="160">` : `<div class="ph-txt" aria-hidden="true">${esc(p.name.slice(0, 1))}</div>`}
        <div class="rec-body">
          <b>${esc(p.name)}</b>
          <span class="rec-meta">${esc(p.region)} · ${p.concepts.map(esc).join('·')} · ${isMeal(p) ? '식사' : p.stay + '분'}${p.indoor ? ' · 실내' : ''}${p.months.length && p.months.includes(ctx.month) ? ' · <strong>지금이 제철</strong>' : ''}</span>
          <p>${esc(p.text)}</p>
          ${p.note ? `<span class="rec-note">${esc(p.note)}</span>` : ''}
        </div>
        ${btn}
      </li>`;
    }).join('') || '<li class="plan-empty">조건에 맞는 곳이 없어요. 지역이나 컨셉을 바꿔 보세요.</li>';
    el.more.hidden = list.length <= 12;
    el.more.textContent = state.showAll ? '접기' : `${list.length - 12}곳 더 보기`;

    renderSummary(ctx);
    save();
  }

  function renderSummary(ctx) {
    const n = ctx.days.length;
    const total = state.days.reduce((s, d) => s + d.ids.length, 0);
    const any = state.days.some((d) => d.ids.length || d.lunch || d.dinner);
    el.summary.innerHTML = any ? state.days.map((d, k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return `<div class="sum-day"><h3>${k + 1}일차 <span>${esc(ctx.days[k].label)}</span></h3><p class="plan-empty">아직 담은 곳이 없어요.</p></div>`;
      return `<div class="sum-day"><h3>${k + 1}일차 <span>${esc(ctx.days[k].label)}${d.region ? ' · ' + esc(d.region) : ''}</span></h3><ol>${tl.rows.map((r) => `<li><time>${hhmm(r.arrive)}</time><span>${r.kind === 'lunch' ? '점심 · ' : r.kind === 'dinner' ? '저녁 · ' : ''}${esc(r.p.name)}</span></li>`).join('')}</ol></div>`;
    }).join('') : '<p class="plan-empty">일정을 담으면 여기에 날짜별로 모여요.</p>';
    el.summaryActions.hidden = !any;
    // 화면 아래 고정 막대
    el.bar.hidden = !any;
    el.barText.textContent = `${total}곳 담음 · ${n === 1 ? '당일' : `${n - 1}박 ${n}일`}`;
  }

  // ── 텍스트·링크 ──
  function asText() {
    const ctx = getContext(), n = ctx.days.length;
    const lines = [`[지금제주] 제주 여행 일정${ctx.rangeLabel ? ` (${ctx.rangeLabel})` : ''}`];
    if (state.concepts.length) lines.push(`컨셉: ${state.concepts.join(', ')}`);
    lines.push(`비행기: 첫날 ${state.arrive} 도착 · 마지막 날 ${state.depart} 출발${stayPt() ? ` · 숙소 ${stayPt().name}` : ''}`);
    state.days.forEach((d, k) => {
      const tl = timeline(k, n);
      if (!tl.rows.length) return;
      lines.push('', `${k + 1}일차 ${ctx.days[k].label}${d.region ? ' · ' + d.region : ''}`);
      tl.rows.forEach((r) => lines.push(` ${hhmm(r.arrive)} ${r.kind === 'lunch' ? '[점심] ' : r.kind === 'dinner' ? '[저녁] ' : ''}${r.p.name}${r.kind === 'sight' ? ` (${r.p.stay}분)` : ''}`));
    });
    return lines.join('\n');
  }
  function shareParam() {
    const ctx = getContext();
    const o = { c: state.concepts, d: state.days.map((d) => [d.region, d.ids, d.lunch, d.dinner]), n: state.nDays, s: ctx.start || '', e: ctx.end || '', a: state.arrive, b: state.depart, h: state.stay };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function loadParam(param) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(param.replace(/-/g, '+').replace(/_/g, '/')))));
      state.concepts = (o.c || []).filter((c) => CONCEPTS.some((x) => x.name === c));
      state.days = (o.d || []).map(([r, ids, l, dn]) => ({
        region: REGIONS.some((x) => x.name === r) ? r : '',
        ids: (ids || []).filter((id) => byId[id] && !isMeal(byId[id])).slice(0, MAX_PER_DAY),
        lunch: byId[l] ? l : '', dinner: byId[dn] ? dn : '',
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
    const removeEverywhere = (id) => state.days.forEach((d) => { d.ids = d.ids.filter((x) => x !== id); if (d.lunch === id) d.lunch = ''; if (d.dinner === id) d.dinner = ''; });
    if (t.dataset.concept) {
      const c = t.dataset.concept;
      state.concepts = state.concepts.includes(c) ? state.concepts.filter((x) => x !== c) : [...state.concepts, c];
    } else if (t.dataset.day) { state.active = +t.dataset.day; state.showAll = false; }
    else if (t.dataset.region !== undefined) { day.region = t.dataset.region; state.showAll = false; }
    else if (t.dataset.add) {
      const id = t.dataset.add;
      if (day.ids.includes(id)) day.ids = day.ids.filter((x) => x !== id);
      else if (day.ids.length < MAX_PER_DAY) { removeEverywhere(id); day.ids.push(id); }
    } else if (t.dataset.meal) {
      const k = t.dataset.meal, id = t.dataset.id;
      if (day[k] === id) day[k] = '';
      else { removeEverywhere(id); day[k] = id; }
    } else if (t.dataset.remove) {
      const id = t.dataset.remove, k = t.dataset.kind;
      if (k === 'lunch') day.lunch = ''; else if (k === 'dinner') day.dinner = ''; else day.ids = day.ids.filter((x) => x !== id);
    }
    else if (t.dataset.up) { const k = +t.dataset.up; [day.ids[k - 1], day.ids[k]] = [day.ids[k], day.ids[k - 1]]; }
    else if (t.dataset.down) { const k = +t.dataset.down; [day.ids[k + 1], day.ids[k]] = [day.ids[k], day.ids[k + 1]]; }
    else if (t === el.sortBtn) day.ids = routeOrder(day.ids.map((id) => byId[id]), bounds(state.active, ctx.days.length).from).map((p) => p.id);
    else if (t === el.clearBtn) Object.assign(day, { ids: [], lunch: '', dinner: '' });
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
      const id = s.dataset.move, to = state.days[+s.value];
      if (to.ids.length >= MAX_PER_DAY) { const k = +s.value + 1; s.value = ''; return alertBox(`${k}일차는 이미 ${MAX_PER_DAY}곳이에요. 한 곳을 빼고 옮겨 주세요.`); }
      state.days[state.active].ids = state.days[state.active].ids.filter((x) => x !== id);
      to.ids.push(id);
    } else if (s === el.nDays) state.nDays = +s.value;
    else if (s === el.arrive) state.arrive = s.value;
    else if (s === el.depart) state.depart = s.value;
    else if (s === el.stay) state.stay = s.value;
    else if (s === el.indoor) { state.indoor = s.checked; state.showAll = false; }
    else return;
    render();
  });
  function alertBox(msg) { el.dayWarn.hidden = false; el.dayWarn.innerHTML = `<p>${esc(msg)}</p>`; }

  // 제주GO로 넘어가기 전에 일정을 복사해 둠 (링크 이동은 그대로)
  el.reviewBtn.addEventListener('click', () => {
    const text = asText();
    navigator.clipboard?.writeText(text).then(() => { el.reviewNote.hidden = false; })
      .catch(() => { el.copyBox.hidden = false; el.copyBox.value = text; });
  });

  return { render, loadParam, get nDays() { return state.nDays; } };
}
