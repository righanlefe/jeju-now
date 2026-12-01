// 내 여행 일정 만들기: 컨셉 → 날짜별 지역 → 장소 담기(하루 5곳) → 동선·시간 자동 계산
// 장소 데이터: src/data/places.json (관리자 화면 "일정 만들기 장소"에서 편집)

export const REGIONS = [
  { name: '제주시내', desc: '공항·구도심·이호·용두암' },
  { name: '동부', desc: '함덕·월정·세화·성산·우도·표선' },
  { name: '서부', desc: '애월·한림·협재·산방산·모슬포' },
  { name: '서귀포시', desc: '서귀포 시내·중문·남원·위미' },
];
export const CONCEPTS = [
  { name: '꽃·풍경', desc: '꽃, 오름, 바다 풍경 구경' },
  { name: '액티비티', desc: '물놀이, 체험, 섬 여행' },
  { name: '먹거리', desc: '시장, 제철 음식, 카페' },
];
export const MAX_PER_DAY = 5;
const START_MIN = 9 * 60 + 30;          // 09:30 출발
const LATE_MIN = 19 * 60;               // 19:00 넘으면 경고
const AIRPORT = { lat: 33.5066, lng: 126.4929 };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

// 직선거리 × 1.4(도로 우회) ÷ 시속 40km, 5분 단위
export function travelMin(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  return Math.max(5, Math.round((km * 1.4 / 40) * 60 / 5) * 5);
}

// 가까운 곳부터 차례로 (시작점이 있으면 거기서 출발)
export function routeOrder(items, start) {
  if (items.length < 2) return items.slice();
  const left = items.slice(), out = [];
  let cur = start || left.reduce((w, p) => (p.lng < w.lng ? p : w), left[0]); // 시작점 없으면 가장 서쪽
  if (!start) { out.push(cur); left.splice(left.indexOf(cur), 1); }
  while (left.length) {
    let best = 0;
    left.forEach((p, i) => { if (travelMin(cur, p) < travelMin(cur, left[best])) best = i; });
    cur = left.splice(best, 1)[0]; out.push(cur);
  }
  return out;
}

// 동선 순서는 그대로 두고, 먹거리는 점심(12시)·저녁 무렵에 오도록 옮김
export function mealAware(items) {
  const food = items.filter((p) => p.concepts.length === 1 && p.concepts[0] === '먹거리');
  if (!food.length || food.length === items.length) return items;
  const rest = items.filter((p) => !food.includes(p));
  // 점심: 도착 시각이 12:00에 가장 가까운 자리
  let best = 0, bestGap = Infinity;
  for (let i = 0; i <= rest.length; i++) {
    const trial = [...rest.slice(0, i), food[0], ...rest.slice(i)];
    const gap = Math.abs(schedule(trial)[i].arrive - 12 * 60);
    if (gap < bestGap) { bestGap = gap; best = i; }
  }
  const out = [...rest.slice(0, best), food[0], ...rest.slice(best)];
  return [...out, ...food.slice(1)];                // 나머지 먹거리는 저녁으로
}

export const LONG_STAY = 180;                       // 섬·등산처럼 반나절 걸리는 곳

export function schedule(items) {
  let t = START_MIN;
  return items.map((p, i) => {
    const arrive = t;
    const move = i < items.length - 1 ? travelMin(p, items[i + 1]) : 0;
    t = arrive + p.stay + move;
    return { p, arrive, leave: arrive + p.stay, move };
  });
}

export function createPlanner({ places, el, getContext, store, asset = (p) => p, tripUrl }) {
  const byId = Object.fromEntries(places.map((p) => [p.id, p]));
  let state = store.get('jeju-plan') || { concepts: [], days: [], active: 0, nDays: 3, showAll: false };
  state.days = (state.days || []).map((d) => ({ region: d.region || '', ids: (d.ids || []).filter((id) => byId[id]) }));
  const save = () => store.set('jeju-plan', state);

  function fit(p, month) { return !p.months.length || p.months.includes(month); }
  function score(p, ctx, dayIds) {
    let s = p.months.length && p.months.includes(ctx.month) ? 3 : 1;
    if (state.concepts.length) s += 2 * p.concepts.filter((c) => state.concepts.includes(c)).length;
    if (dayIds.length) {
      const last = byId[dayIds.at(-1)];
      s += Math.max(0, 2 - travelMin(last, p) / 30);   // 가까울수록 조금 위로
    }
    return s;
  }
  function candidates(ctx, day) {
    const used = new Set(state.days.flatMap((d) => d.ids));
    return places
      .filter((p) => fit(p, ctx.month))
      .filter((p) => !day.region || p.region === day.region)
      .filter((p) => !state.concepts.length || p.concepts.some((c) => state.concepts.includes(c)))
      .map((p) => ({ p, s: score(p, ctx, day.ids), used: used.has(p.id), here: day.ids.includes(p.id) }))
      .sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name, 'ko'));
  }

  function ensureDays(n) {
    while (state.days.length < n) state.days.push({ region: '', ids: [] });
    if (state.days.length > n) state.days.length = n;
    if (state.active >= n) state.active = 0;
  }

  function startPoint(i) {
    if (i === 0) return AIRPORT;
    const prev = state.days[i - 1];
    return prev?.ids.length ? byId[prev.ids.at(-1)] : null;
  }

  // ── 그리기 ──
  function render() {
    const ctx = getContext();
    ensureDays(ctx.days.length);
    const day = state.days[state.active];

    // 컨셉 칩
    el.concepts.innerHTML = CONCEPTS.map((c) => `<button type="button" class="chip${state.concepts.includes(c.name) ? ' on' : ''}" data-concept="${esc(c.name)}" aria-pressed="${state.concepts.includes(c.name)}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join('');

    // 일수 선택 (날짜가 없을 때만)
    el.nDaysWrap.hidden = ctx.fromDates;
    el.nDays.value = String(state.nDays);

    // 날짜 탭
    el.dayTabs.innerHTML = ctx.days.map((d, i) => {
      const n = state.days[i].ids.length;
      return `<button type="button" role="tab" aria-selected="${i === state.active}" data-day="${i}"><b>${i + 1}일차</b><span>${esc(d.label)}${state.days[i].region ? ' · ' + esc(state.days[i].region) : ''}</span><i>${n}/${MAX_PER_DAY}</i></button>`;
    }).join('');

    // 지역 칩
    el.regions.innerHTML = [{ name: '', desc: '지역 상관없이' }, ...REGIONS].map((r) => `<button type="button" class="chip sm${day.region === r.name ? ' on' : ''}" data-region="${esc(r.name)}" aria-pressed="${day.region === r.name}"><b>${r.name || '전체'}</b><span>${esc(r.desc)}</span></button>`).join('');

    // 그날 일정
    const items = day.ids.map((id) => byId[id]);
    const sch = schedule(items);
    const warn = [];
    sch.forEach((x) => { if (x.move > 60) warn.push(`${x.p.name} 다음 이동이 약 ${x.move}분이에요. 먼 지역은 다른 날로 나누면 좋아요.`); });
    if (items.filter((p) => p.stay >= LONG_STAY).length > 1) warn.push('반나절 걸리는 곳(섬·등산)이 두 곳이에요. 하루에 한 곳만 넣는 게 좋아요.');
    if (sch.length && sch.at(-1).leave > LATE_MIN) warn.push(`마지막 일정이 ${hhmm(sch.at(-1).leave)}에 끝나요. 한 곳을 빼거나 다른 날로 옮겨 보세요.`);
    el.dayPlan.innerHTML = sch.length ? `<ol class="plan-list">${sch.map((x, i) => `
      <li>
        <time>${hhmm(x.arrive)}</time>
        <div class="pl-body"><b>${esc(x.p.name)}</b><span>${esc(x.p.region)} · ${x.p.stay}분${x.p.note ? ` · <em>${esc(x.p.note)}</em>` : ''}</span></div>
        <div class="pl-act">
          <button type="button" data-up="${i}" aria-label="${esc(x.p.name)} 위로" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-down="${i}" aria-label="${esc(x.p.name)} 아래로" ${i === sch.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" data-remove="${esc(x.p.id)}" aria-label="${esc(x.p.name)} 빼기">✕</button>
        </div>
        ${x.move ? `<span class="pl-move">차로 약 ${x.move}분</span>` : ''}
      </li>`).join('')}</ol>` : `<p class="plan-empty">아래 추천에서 <b>담기</b>를 눌러 하루 ${MAX_PER_DAY}곳까지 담아 보세요.</p>`;
    el.dayWarn.innerHTML = warn.map((w) => `<p>${esc(w)}</p>`).join('');
    el.dayWarn.hidden = !warn.length;
    el.dayCount.textContent = `${items.length}/${MAX_PER_DAY}`;
    el.sortBtn.disabled = items.length < 2;
    el.clearBtn.disabled = !items.length;
    el.fillBtn.disabled = items.length >= MAX_PER_DAY;

    // 추천 목록
    const list = candidates(ctx, day);
    const shown = state.showAll ? list : list.slice(0, 12);
    const full = day.ids.length >= MAX_PER_DAY;
    el.recTitle.textContent = `${ctx.month}월${day.region ? ' · ' + day.region : ''}${state.concepts.length ? ' · ' + state.concepts.join('·') : ''} 추천`;
    el.recCount.textContent = `${list.length}곳`;
    el.recs.innerHTML = shown.map(({ p, used, here }) => `
      <li class="rec${here ? ' here' : ''}">
        ${p.image ? `<img src="${esc(asset(p.image))}" alt="${esc(p.image_alt)}" loading="lazy" width="160" height="160">` : `<div class="ph-txt" aria-hidden="true">${esc(p.name.slice(0, 1))}</div>`}
        <div class="rec-body">
          <b>${esc(p.name)}</b>
          <span class="rec-meta">${esc(p.region)} · ${p.concepts.map(esc).join('·')} · ${p.stay}분${p.months.length && p.months.includes(ctx.month) ? ' · <strong>지금이 제철</strong>' : ''}</span>
          <p>${esc(p.text)}</p>
          ${p.note ? `<span class="rec-note">${esc(p.note)}</span>` : ''}
        </div>
        <button type="button" class="add" data-add="${esc(p.id)}" ${here ? 'aria-pressed="true"' : ''} ${!here && full ? 'disabled' : ''}>${here ? '담음' : used ? '다른 날 담음' : '담기'}</button>
      </li>`).join('') || '<li class="plan-empty">조건에 맞는 곳이 없어요. 지역이나 컨셉을 바꿔 보세요.</li>';
    el.more.hidden = list.length <= 12;
    el.more.textContent = state.showAll ? '접기' : `${list.length - 12}곳 더 보기`;

    renderSummary(ctx);
    save();
  }

  function renderSummary(ctx) {
    const any = state.days.some((d) => d.ids.length);
    el.summary.innerHTML = any ? state.days.map((d, i) => {
      if (!d.ids.length) return `<div class="sum-day"><h3>${i + 1}일차 <span>${esc(ctx.days[i].label)}</span></h3><p class="plan-empty">아직 담은 곳이 없어요.</p></div>`;
      const sch = schedule(d.ids.map((id) => byId[id]));
      return `<div class="sum-day"><h3>${i + 1}일차 <span>${esc(ctx.days[i].label)}${d.region ? ' · ' + esc(d.region) : ''}</span></h3><ol>${sch.map((x) => `<li><time>${hhmm(x.arrive)}</time><span>${esc(x.p.name)}</span></li>`).join('')}</ol></div>`;
    }).join('') : '<p class="plan-empty">일정을 담으면 여기에 날짜별로 모여요.</p>';
    el.summaryActions.hidden = !any;
  }

  // ── 텍스트·링크 ──
  function asText() {
    const ctx = getContext();
    const lines = [`[지금제주] 제주 여행 일정${ctx.rangeLabel ? ` (${ctx.rangeLabel})` : ''}`];
    if (state.concepts.length) lines.push(`컨셉: ${state.concepts.join(', ')}`);
    state.days.forEach((d, i) => {
      if (!d.ids.length) return;
      lines.push('', `${i + 1}일차 ${ctx.days[i].label}${d.region ? ' · ' + d.region : ''}`);
      schedule(d.ids.map((id) => byId[id])).forEach((x) => lines.push(` ${hhmm(x.arrive)} ${x.p.name} (${x.p.stay}분)${x.move ? ` → 차로 약 ${x.move}분` : ''}`));
    });
    return lines.join('\n');
  }
  function shareParam() {
    const ctx = getContext();
    const o = { c: state.concepts, d: state.days.map((d) => [d.region, d.ids]), n: state.nDays, s: ctx.start || '', e: ctx.end || '' };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function loadParam(param) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(param.replace(/-/g, '+').replace(/_/g, '/')))));
      state.concepts = (o.c || []).filter((c) => CONCEPTS.some((x) => x.name === c));
      state.days = (o.d || []).map(([r, ids]) => ({ region: REGIONS.some((x) => x.name === r) ? r : '', ids: (ids || []).filter((id) => byId[id]).slice(0, MAX_PER_DAY) }));
      state.nDays = Math.min(5, Math.max(1, +o.n || state.days.length || 3));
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
    const day = state.days[state.active];
    if (t.dataset.concept) {
      const c = t.dataset.concept;
      state.concepts = state.concepts.includes(c) ? state.concepts.filter((x) => x !== c) : [...state.concepts, c];
    } else if (t.dataset.day) { state.active = +t.dataset.day; state.showAll = false; }
    else if (t.dataset.region !== undefined) { day.region = t.dataset.region; state.showAll = false; }
    else if (t.dataset.add) {
      const id = t.dataset.add;
      if (day.ids.includes(id)) day.ids = day.ids.filter((x) => x !== id);
      else if (day.ids.length < MAX_PER_DAY) {
        state.days.forEach((d) => { d.ids = d.ids.filter((x) => x !== id); }); // 같은 곳은 하루에만
        day.ids.push(id);
      }
    } else if (t.dataset.remove) day.ids = day.ids.filter((x) => x !== t.dataset.remove);
    else if (t.dataset.up) { const i = +t.dataset.up; [day.ids[i - 1], day.ids[i]] = [day.ids[i], day.ids[i - 1]]; }
    else if (t.dataset.down) { const i = +t.dataset.down; [day.ids[i + 1], day.ids[i]] = [day.ids[i], day.ids[i + 1]]; }
    else if (t === el.sortBtn) day.ids = mealAware(routeOrder(day.ids.map((id) => byId[id]), startPoint(state.active))).map((p) => p.id);
    else if (t === el.clearBtn) day.ids = [];
    else if (t === el.fillBtn) {
      const ctx = getContext();
      const pool = candidates(ctx, day).filter((x) => !x.used);
      // 먹거리를 골랐으면 한 곳은 먹거리로
      const wantFood = state.concepts.includes('먹거리') && !day.ids.some((id) => byId[id].concepts.includes('먹거리'));
      if (wantFood) { const f = pool.find((x) => x.p.concepts.includes('먹거리')); if (f) day.ids.push(f.p.id); }
      for (const x of pool) {
        if (day.ids.length >= MAX_PER_DAY) break;
        if (day.ids.includes(x.p.id)) continue;
        const stay = day.ids.reduce((s, id) => s + byId[id].stay, 0);
        if (stay + x.p.stay > 8 * 60) continue;
        if (x.p.stay >= 120 && day.ids.some((id) => byId[id].stay >= 120)) continue;   // 긴 일정은 하루 한 곳
        day.ids.push(x.p.id);
      }
      day.ids = mealAware(routeOrder(day.ids.map((id) => byId[id]), startPoint(state.active))).map((p) => p.id);
    } else if (t === el.more) state.showAll = !state.showAll;
    else if (t === el.copyBtn) return copy(asText(), t);
    else if (t === el.shareBtn) return copy(`${tripUrl}?p=${shareParam()}`, t);
    else return;
    render();
  });
  // 제주GO로 넘어가기 전에 일정을 복사해 둠 (링크 이동은 그대로)
  el.reviewBtn.addEventListener('click', () => {
    const text = asText();
    navigator.clipboard?.writeText(text).then(() => { el.reviewNote.hidden = false; })
      .catch(() => { el.copyBox.hidden = false; el.copyBox.value = text; });
  });
  el.nDays.addEventListener('change', () => { state.nDays = +el.nDays.value; render(); });

  return { render, loadParam, get nDays() { return state.nDays; } };
}
