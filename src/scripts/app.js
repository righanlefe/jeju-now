// 날짜에 따라 바뀌는 부분(축제 D-day, 계절, 이번 주 날씨, 일정 짜기)은 방문자 브라우저에서 계산한다.
// 콘텐츠는 src/data/*.json → Layout이 #site-data 로 넣어 준다.
import { createPlanner } from './planner.js';
import { loadKakao } from './kakao.js';

const DATA = JSON.parse(document.getElementById('site-data').textContent);
const BASE = document.body.dataset.base || '';
const asset = (p) => (p && p.startsWith('/') ? BASE + p : p);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── 날짜 도우미 (KST, 하루 단위) ──
const kst = new Date(Date.now() + 9 * 3600e3);
const TODAY = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
const DAY = 864e5;
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const md = (t) => { const x = new Date(t); return `${x.getUTCMonth() + 1}.${x.getUTCDate()}`; };
const mon = (t) => new Date(t).getUTCMonth() + 1;
const NOW_M = mon(TODAY);
const seasonOf = (m) => m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 10 ? '가을' : '겨울';
const NOW_S = seasonOf(NOW_M);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
};
const VJ = 'https://www.visitjeju.net/kr/festival/list?menuId=DOM_000001718007000000';
const MONTH = Object.fromEntries(DATA.months.map((m) => [m.month, m]));

// ── 옷차림 규칙 (낮 최고기온, 바람 강하면 한 단계 따뜻하게) ──
const WEAR = [[28, '반팔·반바지, 모자와 선크림'], [23, '반팔에 얇은 셔츠'], [17, '긴팔에 가디건·바람막이'], [12, '니트에 자켓·트렌치코트'], [6, '코트·경량패딩, 목도리'], [-99, '두꺼운 패딩·장갑, 내복']];
const WINDY = [11, 12, 1, 2, 3];
function wear(hi, windy) {
  let i = WEAR.findIndex(([t]) => hi >= t);
  if (windy && i < WEAR.length - 1) i++;
  return WEAR[i][1] + (windy ? ' · 바람 강함' : '');
}

// ── 축제: 확정 날짜가 남아 있으면 그 날짜, 아니면 해마다 열리는 시기(예정)로 다음 개최 계산 ──
function occ(f) {
  if (f.confirmed_start && day(f.confirmed_end || f.confirmed_start) >= TODAY) {
    return { s: day(f.confirmed_start), e: day(f.confirmed_end || f.confirmed_start), conf: true };
  }
  if (f.once) return null;                                   // 비짓제주 자동 추가 축제는 해마다 반복하지 않음
  let y = new Date(TODAY).getUTCFullYear();
  for (let k = 0; k < 2; k++, y++) {
    const s = day(`${y}-${f.start}`); let e = day(`${y}-${f.end}`);
    if (e < s) e = day(`${y + 1}-${f.end}`);
    if (e >= TODAY) return { s, e, conf: false };
  }
  return null;
}
function monthsOf(f) {
  const a = +f.start.slice(0, 2), b = +f.end.slice(0, 2), out = [];
  for (let m = a; ; m = m % 12 + 1) { out.push(m); if (m === b || out.length > 12) break; }
  return out;
}
function renderFests(rail, countEl, range) {
  const Y = new Date(TODAY).getUTCFullYear();
  const list = DATA.festivals.map((f) => ({ f, o: occ(f) }))
    .filter((x) => x.o && x.o.s <= range.e && x.o.e >= range.s)
    .sort((a, b) => a.o.s - b.o.s);
  let live = 0;
  rail.innerHTML = list.map(({ f, o }) => {
    let st, cls = '';
    if (!o.conf) { st = '예정'; cls = 'plan'; }
    else if (range.trip) { st = '여행 중 열려요'; cls = 'live'; live++; }
    else { const n = Math.round((o.s - TODAY) / DAY); if (n <= 0) { st = '진행 중'; cls = 'live'; live++; } else st = `D-${n}`; }
    const yr = new Date(o.s).getUTCFullYear();
    const when = o.conf ? (o.s === o.e ? md(o.s) : `${md(o.s)} – ${md(o.e)}`) : `${yr !== Y ? yr + '년 ' : ''}${esc(f.when)} 예정`;
    const pic = f.image
      ? `<div class="f-pic"><img src="${esc(asset(f.image))}" alt="${esc(f.image_alt)}" loading="lazy" width="800" height="1000">${f.photo_credit ? `<span class="credit">${/포스터/.test(f.photo_credit) ? '' : '사진 '}${esc(f.photo_credit)}</span>` : ''}</div>`
      : `<div class="poster" aria-hidden="true"><b>${mon(o.s)}월</b><span>${esc(f.place)}</span></div>`;
    const extra = [f.auto && o.conf ? '날짜 출처 비짓제주' : '', f.tag].filter(Boolean).map(esc).join(' · ');   // 작년 개최 날짜는 표시하지 않음
    return `<article class="f">${pic}<span class="st ${cls}">${st}</span><h3>${esc(f.name)}</h3>
      <span class="m">${when} · ${esc(f.place)}</span><p>${esc(f.line)}</p>${extra ? `<span class="last">${extra}</span>` : ''}
      <a class="go" href="${esc(f.url || VJ)}" target="_blank" rel="noopener">${f.url && !/visitjeju\.net/.test(f.url) ? '공식 정보' : '비짓제주에서 보기'}</a></article>`;
  }).join('') || '<p class="empty">이 기간에 열리는 대표 축제가 없어요. 아래 계절 캘린더에서 다른 달도 확인해 보세요.</p>';
  countEl.textContent = live ? `진행 중 ${live} · 전체 ${list.length}` : `${list.length}개`;
}

// ── 계절별 가볼 곳·먹을 것 ──
const spotsOf = (s) => DATA.spots.filter((x) => x.seasons.includes(s));
const foodsOf = (s) => DATA.foods.filter((x) => x.seasons.includes(s));
function renderSpots(el, s) {
  el.innerHTML = spotsOf(s).map((x) => `<li><img src="${esc(asset(x.image))}" alt="${esc(x.image_alt)}" loading="lazy" width="800" height="800"><div><b>${esc(x.name)}</b><span>${esc(x.text)}</span></div></li>`).join('');
}
function renderFoods(el, s) {
  el.innerHTML = foodsOf(s).map((x) => `<li><img src="${esc(asset(x.image))}" alt="${esc(x.image_alt)}" loading="lazy" width="360" height="360"><div><b>${esc(x.name)}</b><span class="where">${esc(x.where)}</span><p>${esc(x.text)}</p></div></li>`).join('');
}

// ── 일몰 (제주시 33.5°N 126.53°E, 근사식) ──
function sunset(t) {
  const N = (t - Date.UTC(new Date(t).getUTCFullYear(), 0, 0)) / DAY, rad = Math.PI / 180, lat = 33.5, lng = 126.53;
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + N) / 365);
  const B = 2 * Math.PI * (N - 81) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const H = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec * rad)) / (Math.cos(lat * rad) * Math.cos(dec * rad))) / rad;
  const mins = 720 + (135 - lng) * 4 - eot + H * 4;
  return `${Math.floor(mins / 60)}:${String(Math.round(mins % 60)).padStart(2, '0')}`;
}

// ── 월별 제주: 월 탭 + 꽃·먹거리·기온·대표 축제 ──
function monthCal(start) {
  const mrow = $('mrow'), mpanel = $('mpanel');
  if (!mrow) return;
  const show = (m) => {
    mrow.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(+b.dataset.m === m)));
    const M = MONTH[m];
    const fests = DATA.festivals.filter((f) => !f.once && monthsOf(f).includes(m)).map((f) => esc(f.name)).join(', ') || '대표 축제 없음';
    mpanel.innerHTML = `<dl><div><dt>꽃·풍경</dt><dd>${esc(M.view)}</dd></div><div><dt>제철 먹거리</dt><dd>${esc(M.food)}</dd></div>
      <div><dt>평년 기온</dt><dd>${Math.round(M.lo)}° / ${Math.round(M.hi)}° · ${wear(M.hi, WINDY.includes(m))}</dd></div>
      <div><dt>해 지는 시각</dt><dd>${sunset(Date.UTC(new Date(TODAY).getUTCFullYear(), m - 1, 15))}쯤 (15일 기준)</dd></div>
      <div><dt>대표 축제</dt><dd>${fests}</dd></div>
      ${(DATA.popular?.months?.[m] || []).length ? `<div><dt>인기 관광지</dt><dd><ol class="pop-list">${DATA.popular.months[m].map((n) => `<li>${esc(n)}</li>`).join('')}</ol><small class="pop-src">여행객이 많이 찾아본 순서 · 최근 2년 ${m}월 · 한국관광 데이터랩</small></dd></div>` : ''}</dl>`;
    const b = mrow.querySelector(`[data-m="${m}"]`); if (b) mrow.scrollLeft = b.offsetLeft - 40;
    $('calAside').textContent = m === NOW_M ? '이번 달' : '월별 경향';
  };
  for (let m = 1; m <= 12; m++) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.m = m;
    b.innerHTML = `${m}월${m === NOW_M ? '<span class="dot" aria-label="이번 달"></span>' : ''}`;
    b.addEventListener('click', () => show(m));
    mrow.appendChild(b);
  }
  show(start);
}

// ── 이번 주 날씨: 제주시·서귀포 7일 (Open-Meteo, 키 없음 · 실패하면 숨김) ──
const WX_KIND = (c) => (c === 0 ? ['sun', '맑음'] : c <= 2 ? ['part', '구름 조금'] : c === 3 ? ['cloud', '흐림'] : c <= 48 ? ['fog', '안개']
  : (c >= 71 && c <= 77) || c === 85 || c === 86 ? ['snow', '눈'] : c >= 95 ? ['storm', '뇌우'] : ['rain', c <= 57 ? '이슬비' : '비']);
const WX_SVG = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  part: '<circle cx="9" cy="9" r="3"/><path d="M9 3.5v1.2M3.5 9h1.2M5.1 5.1l.9.9M12.9 5.1l-.9.9"/><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18z"/>',
  fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
  rain: '<path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 14z"/><path d="M8 18h.01M12 19h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  storm: '<path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 14z"/><path d="M12 14l-2 4h3l-2 4"/>',
};
async function weekWeather() {
  const box = $('wkWx');
  if (!box) return;
  try {
    const KEY = 'jeju-wx7', cached = store.get(KEY);
    let wx = cached && Date.now() - cached.at < 3 * 3600e3 ? cached.wx : null;
    if (!wx) {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=33.4996,33.2541&longitude=126.5312,126.5600'
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FSeoul&forecast_days=7&wind_speed_unit=ms';
      const r = await fetch(u);
      if (!r.ok) return;
      const [j, s] = await r.json();
      const pick = (d) => d.daily.time.map((t, i) => ({ t, code: d.daily.weather_code[i], hi: Math.round(d.daily.temperature_2m_max[i]), lo: Math.round(d.daily.temperature_2m_min[i]), pop: d.daily.precipitation_probability_max[i] ?? 0, wind: d.daily.wind_speed_10m_max[i] }));
      wx = { jeju: pick(j), sgp: pick(s) };
      store.set(KEY, { at: Date.now(), wx });
    }
    const WD = ['일', '월', '화', '수', '목', '금', '토'];
    const days = wx.jeju.map((x, i) => { const t = day(x.t); return { t, name: i === 0 ? '오늘' : i === 1 ? '내일' : WD[new Date(t).getUTCDay()], md: md(t), we: [0, 6].includes(new Date(t).getUTCDay()) }; });
    const cell = (x) => { const [k, w] = WX_KIND(x.code); return `<td><svg viewBox="0 0 24 24" class="wi ${k}" role="img" aria-label="${w}"><title>${w}</title>${WX_SVG[k]}</svg><b>${x.hi}°</b><span class="lo">${x.lo}°</span><span class="pop${x.pop >= 60 ? ' hi' : ''}">${x.pop >= 30 ? `비 ${x.pop}%` : '&nbsp;'}</span></td>`; };
    const rainy = days.filter((_, i) => Math.max(wx.jeju[i].pop, wx.sgp[i].pop) >= 60).map((d) => d.name);
    const windy = wx.jeju.filter((x) => x.wind >= 9).length >= 2;
    const avgHi = Math.round(wx.jeju.reduce((a, x) => a + x.hi, 0) / wx.jeju.length);
    const note = [rainy.length ? `비 소식: ${rainy.join('·')}요일쯤${rainy.length >= 3 ? ' · 실내 일정도 챙기세요' : ''}`.replace('오늘요일', '오늘').replace('내일요일', '내일') : '이번 주는 큰 비 소식이 없어요',
      `옷차림: ${wear(avgHi, windy)}`].join(' · ');
    box.innerHTML = `<div class="wk-head"><h3>이번 주 날씨</h3><span>제주시 · 서귀포 · 예보 출처 Open-Meteo</span></div>
      <div class="wk-scroll"><table class="wk"><thead><tr><th scope="col"><span class="sr">지역</span></th>${days.map((d) => `<th scope="col" class="${d.we ? 'we' : ''}">${d.name}<small>${d.md}</small></th>`).join('')}</tr></thead>
      <tbody><tr><th scope="row">제주시</th>${wx.jeju.map(cell).join('')}</tr><tr><th scope="row">서귀포</th>${wx.sgp.map(cell).join('')}</tr></tbody></table></div>
      <p class="wk-note">${esc(note)}</p>`;
    box.hidden = false;
  } catch { /* 날씨만 숨김 */ }
}

// ══════════ 1. 지금 제주 ══════════
if (document.body.dataset.page === 'now') {
  $('when').textContent = `${NOW_M}월 ${new Date(TODAY).getUTCDate()}일 · ${NOW_S}`;
  // 이번 달과 다음 달 (다음 달 여행을 준비하는 사람도 보게)
  const nowDate = new Date(TODAY), Y = nowDate.getUTCFullYear(), M0 = nowDate.getUTCMonth();
  const endNext = Date.UTC(Y, M0 + 2, 0);                   // 다음 달 마지막 날
  const nextM = new Date(endNext).getUTCMonth() + 1;
  renderFests($('railNow'), $('festCount'), { s: TODAY, e: endNext });
  // 빌드 후 계절이 바뀌었으면 다시 그림
  if (!$('h-spots').textContent.startsWith(NOW_S)) {
    $('h-spots').textContent = `${NOW_S}에 가면 좋은 곳`;
    $('h-food').textContent = `${NOW_S}에 먹어야 할 것`;
    renderSpots($('spotsNow'), NOW_S); renderFoods($('foodNow'), NOW_S);
    $('spotsCount').textContent = `${spotsOf(NOW_S).length}곳`;
    $('foodCount').textContent = `${foodsOf(NOW_S).length}가지`;
  }
  weekWeather();
  monthCal(NOW_M);
}

// ══════════ 2. 제주여행일정짜기 ══════════
let trip = null;
if (document.body.dataset.page === 'trip') {
  const tS = $('t-start'), tE = $('t-end');
  tS.min = iso(TODAY); tS.max = iso(TODAY + 366 * DAY); tE.min = tS.min; tE.max = tS.max;
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dlabel = (t) => `${md(t)}(${WD[new Date(t).getUTCDay()]})`;
  const MAX_DAYS = 7;

  // 공유 링크(?p=)로 들어온 경우 그 일정을 불러옴
  const shared = new URLSearchParams(location.search).get('p');
  let selMonth = store.get('jeju-month') || NOW_M;
  const saved = store.get('jeju-trip');
  if (saved?.s && day(saved.e || saved.s) >= TODAY) { tS.value = saved.s; tE.value = saved.e || ''; }

  const readTrip = () => {
    if (!tS.value) return null;
    const s = day(tS.value);
    let e = tE.value ? day(tE.value) : s + 2 * DAY;
    if (e < s) { e = s; tE.value = tS.value; }
    if (e - s > (MAX_DAYS - 1) * DAY) { e = s + (MAX_DAYS - 1) * DAY; tE.value = iso(e); }
    return { s, e };
  };
  // 선택한 달의 다음 기간(올해 지났으면 내년)
  const monthRange = (m) => {
    let y = new Date(TODAY).getUTCFullYear();
    if (m < NOW_M) y++;
    const s = Date.UTC(y, m - 1, 1), e = Date.UTC(y, m, 0);
    return { s: Math.max(s, TODAY), e };
  };

  function renderTripHead() {
    $('tripSum').hidden = !trip; $('tripHint').hidden = !!trip;
    if (!trip) return;
    const nights = Math.round((trip.e - trip.s) / DAY);
    const until = Math.round((trip.s - TODAY) / DAY);
    $('tsRange').textContent = `${md(trip.s)} – ${md(trip.e)} · ${nights ? `${nights}박 ${nights + 1}일` : '당일'}`;
    $('tsD').textContent = until > 0 ? `출발까지 D-${until}` : until === 0 ? '오늘 출발' : '여행 중';
  }

  // 날짜를 안 정했을 때: 여행 달 고르기
  const tMonth = $('tMonth');
  tMonth.innerHTML = Array.from({ length: 12 }, (_, k) => { const m = (NOW_M - 1 + k) % 12 + 1; return `<option value="${m}">${m}월${m === NOW_M ? ' (이번 달)' : ''}</option>`; }).join('');
  tMonth.value = String(selMonth);
  tMonth.addEventListener('change', () => { selMonth = +tMonth.value; store.set('jeju-month', selMonth); planner.render(); renderChecks(); });

  // 일정 만들기
  const KAKAO = {};   // 카카오맵을 불러오면 채워짐 (없으면 비어 있음 → 섬 지도)
  const planner = createPlanner({
    kakao: KAKAO,
    places: DATA.places,
    hot: DATA.hot || [],
    popular: DATA.popular || null,
    store,
    onChange: () => renderChecks(),
    asset,
    tripUrl: `${location.origin}${BASE}/trip/`,
    el: {
      root: $('planner'), nDaysWrap: $('nDaysWrap'), nDays: $('nDays'), arrive: $('arrive'), depart: $('depart'), stays: $('stays'),
      who: $('who'), pace: $('pace'), must: $('must'), mustMap: $('mustMap'), mustQ: $('mustQ'), mustRes: $('mustRes'), mustList: $('mustList'), indoor: $('indoorOnly'), breakfastOn: $('breakfastOn'), cafeOn: $('cafeOn'), rent: $('rent'), rentGo: $('rentGo'), planAllBtn: $('planAllBtn'),
      ovSec: $('ovSec'), ovEmpty: $('ovEmpty'), ovBody: $('ovBody'), ovMap: $('ovMap'), ovDays: $('ovDays'), ovAside: $('ovAside'), reroll: $('rerollBtn'), undo: $('undoBtn'),
      feeTotal: $('feeTotal'), stayAdvice: $('stayAdvice'), copyBtn: $('copyBtn'), reviewBtn: $('reviewBtn'), reviewNote: $('reviewNote'), busPromo: $('busPromo'), copyBox: $('copyBox'),
      editSec: $('editSec'), dayTabs: $('dayTabs'), dayArea: $('dayArea'), dayMap: $('dayMap'), dayPlan: $('dayPlan'), dayWarn: $('dayWarn'), dayCount: $('dayCount'),
      slots: $('slots'), fillBtn: $('fillBtn'), sortBtn: $('sortBtn'), clearBtn: $('clearBtn'),
      recTitle: $('recTitle'), recCount: $('recCount'), recs: $('recs'), more: $('more'), recScroll: $('recScroll'),
      mealSec: $('mealSec'), recSec: $('recSec'), sideTabs: $('sideTabs'), recQ: $('recQ'), mealQ: $('mealQ'), slotHint: $('slotHint'), mealTitle: $('mealTitle'), mealCount: $('mealCount'), mealTabs: $('mealTabs'), mealHint: $('mealHint'), mealRecs: $('mealRecs'),
      bar: $('planBar'), barText: $('planBarText'), barBtn: $('planBarBtn'),
    },
    getContext() {
      if (trip) {
        const days = [];
        for (let t = trip.s; t <= trip.e; t += DAY) days.push({ label: dlabel(t), date: t });
        return { month: mon(trip.s), days, fromDates: true, start: iso(trip.s), end: iso(trip.e), rangeLabel: `${md(trip.s)}–${md(trip.e)}` };
      }
      return { month: selMonth, days: Array.from({ length: planner.nDays }, () => ({ label: `${selMonth}월` })), fromDates: false, rangeLabel: `${selMonth}월` };
    },
  });
  loadKakao(import.meta.env.PUBLIC_KAKAO_JS_KEY).then((k) => { if (k) { Object.assign(KAKAO, k); planner.render(); } });
  if (shared) {
    const r = planner.loadParam(shared);
    if (r?.start && day(r.end || r.start) >= TODAY) { tS.value = r.start; tE.value = r.end || ''; store.set('jeju-trip', { s: r.start, e: r.end }); }
    history.replaceState(null, '', location.pathname);
  }

  $('backOv').addEventListener('click', () => $('ovSec').scrollIntoView({ behavior: 'smooth', block: 'start' }));

  // 준비 체크리스트
  const checked = new Set(store.get('jeju-checks') || []);
  const keyOf = (t) => t.title;
  // 일정에 들어간 장소에 맞춰 항목을 고름: when 조건이 없으면 늘 보이고, 있으면 일정에 해당 장소가 있을 때만
  function matchTask(t, items) {
    const w = t.when || {};
    const keys = Object.keys(w).filter((k) => (Array.isArray(w[k]) ? w[k].length : w[k]));
    if (!keys.length) return { show: true, hits: [] };
    const hits = items.filter(({ p, kind }) =>
      (w.places?.length && w.places.includes(p.id))
      || (w.note && (p.note || '').includes(w.note))
      || (w.flag === 'ferry' && p.ferry)
      || (w.flag === 'market' && p.market_days?.length)
      || (w.flag === 'reserve' && p.reserve)
      || (w.flag === 'closed' && (p.hours?.closed_days?.length || /휴관|휴무/.test(p.hours?.note || '')))
      || (w.flag === 'paid' && !p.fee?.free && ((p.fee?.adult ?? '') !== '' || p.fee?.note))
      || (w.kinds?.length && w.kinds.includes(kind)));
    return { show: hits.length > 0, hits };
  }
  function renderChecks() {
    const months = trip ? [...new Set([mon(trip.s), mon(trip.e)])] : [selMonth];
    const y = trip ? new Date(trip.s).getUTCFullYear() : 0;
    const peak = trip && trip.s <= day(`${y}-12-31`) && trip.e >= day(`${y}-12-24`);
    const items = planner.items();
    const list = DATA.checklist
      .filter((t) => !t.months?.length || t.months.some((x) => months.includes(+x)))
      .map((t) => ({ ...t, m: matchTask(t, items), due: trip ? trip.s - t.lead * DAY : null }))
      .filter((t) => t.m.show)
      .sort((a, b) => b.lead - a.lead);
    $('checks').innerHTML = list.map((t, i) => {
      let due, cls = '';
      if (!trip) due = t.lead === 1 ? '출발 전날' : `출발 ${t.lead}일 전`;
      else if (t.due <= TODAY) { due = '지금'; cls = 'now'; }
      else { due = `${md(t.due)}까지`; if (t.due - TODAY <= 3 * DAY) cls = 'now'; }
      const done = checked.has(keyOf(t));
      const names = t.list_names ? [...new Set(t.m.hits.map((h) => h.p.name))] : [];
      return `<li class="${done ? 'done' : ''}"><input type="checkbox" id="c-${i}" data-k="${esc(keyOf(t))}" ${done ? 'checked' : ''}>
        <label for="c-${i}"><b>${esc(t.title)}</b><span>${esc(t.text)}</span>${names.length ? `<span class="hit">내 일정: ${names.map(esc).join(', ')}</span>` : ''}</label>
        <span class="due ${cls}">${due}</span>${t.review_button ? `<a class="inline" href="${esc(DATA.site.links.jejugo)}" target="_blank" rel="noopener">제주GO에서 신청 ↗</a>` : ''}</li>`;
    }).join('');
    const left = list.filter((t) => !checked.has(keyOf(t))).length;
    const nowCount = trip ? list.filter((t) => !checked.has(keyOf(t)) && t.due - TODAY <= 3 * DAY).length : 0;
    $('prepCount').textContent = trip && nowCount ? `지금 할 일 ${nowCount}` : `남은 일 ${left}`;
    $('prepNote').textContent = !items.length ? '일정을 만들면 일정에 들어간 장소에 맞춰 항목이 바뀌어요 (배 시간, 예약, 휴관일 등).'
      : !trip ? '여행 날짜를 넣으면 언제까지 하면 되는지 날짜로 알려 드려요.'
      : peak ? '연말 성수기에 걸려 있어요. 숙소와 렌터카는 서두르세요.' : '내 일정에 맞춘 목록이에요. 체크한 항목은 이 기기에 저장돼요.';
    $('checks').querySelectorAll('input').forEach((el) => el.addEventListener('change', () => {
      el.checked ? checked.add(el.dataset.k) : checked.delete(el.dataset.k);
      store.set('jeju-checks', [...checked]); renderChecks();
    }));
  }


  const renderAll = () => {
    trip = readTrip();
    renderTripHead();
    $('tMonthWrap').hidden = !!trip;
    planner.render(); renderChecks();
  };
  const onDate = () => {
    if (tS.value) tE.min = tS.value;
    store.set('jeju-trip', tS.value ? { s: tS.value, e: tE.value } : null);
    renderAll();
  };
  tS.addEventListener('change', () => { if (tS.value && (!tE.value || tE.value < tS.value)) tE.value = iso(day(tS.value) + 2 * DAY); onDate(); });
  tE.addEventListener('change', onDate);
  $('tripClear').addEventListener('click', () => { tS.value = ''; tE.value = ''; tE.min = tS.min; onDate(); });
  renderAll();
}

// ══════════ 공통: 날씨 바 (Open-Meteo, 키 없음 · 실패하면 숨김) ══════════
(async () => {
  try {
    const KEY = 'jeju-wx', cached = store.get(KEY);
    let wx = cached && Date.now() - cached.at < 3 * 3600e3 ? cached.wx : null;   // 3시간 캐시
    if (!wx) {
      const u = 'https://api.open-meteo.com/v1/forecast?latitude=33.4996,33.2541&longitude=126.5312,126.5600'
        + '&daily=temperature_2m_max,temperature_2m_min,wind_speed_10m_max&timezone=Asia%2FSeoul&forecast_days=1&wind_speed_unit=ms';
      const r = await fetch(u);
      if (!r.ok) return;
      const [j, s] = await r.json();
      const pick = (d) => ({ lo: Math.round(d.daily.temperature_2m_min[0]), hi: Math.round(d.daily.temperature_2m_max[0]), wind: d.daily.wind_speed_10m_max[0] });
      wx = { jeju: pick(j), sgp: pick(s) };
      store.set(KEY, { at: Date.now(), wx });
    }
    const city = $('city');
    const paint = () => {
      const w = wx[city.value];
      if (!w || w.hi == null) return;
      $('temp').innerHTML = `<span>${w.lo ?? '–'}°</span> ${w.hi}°`;
      $('wear').textContent = wear(w.hi, w.wind >= 8);
    };
    city.addEventListener('change', paint); paint();
    $('weather').hidden = false;
  } catch { /* 날씨 바만 숨김 */ }
})();

// ══════════ 공통: 하단 버튼 · 신청 시트 ══════════
const sticky = $('sticky'); let y0 = scrollY;
if (document.body.dataset.page === 'trip') sticky.remove();   // 일정 짜기 페이지는 완성 일정 아래에 신청 버튼이 있음
addEventListener('scroll', () => {
  if (!sticky.isConnected) return;
  const y = scrollY;
  if (y < 240) sticky.classList.add('hide');
  else if (y > y0 + 4) sticky.classList.remove('hide');
  else if (y < y0 - 4) sticky.classList.add('hide');
  y0 = y;
}, { passive: true });
