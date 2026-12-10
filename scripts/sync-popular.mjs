// 인기 관광지 동기화 — 한국관광 데이터랩 '내국인 관심 관광지'(제주 100위, 월별)
//
// 1) 데이터랩 지역별 관광 현황 화면이 쓰는 주소에서 아직 없는 달을 받는다 (키 필요 없음).
//    자료는 지난달까지 나오고, 한 번 나온 달은 바뀌지 않으므로 없는 달만 받는다.
//    순위 기준: 대한민국 구석구석(korean.visitkorea.or.kr)에서 관광지 페이지를 많이 본 순서.
// 2) 좌표를 붙인다: ① popular-fix.json의 직접 입력 ② 우리 장소와 이름이 같으면 그 좌표
//    ③ 관광공사 관광정보 API에서 장소 번호(CONT_ID)로 바로 (TOURAPI_KEY 있을 때, 가장 정확)
//    ④ 비짓제주 관광지 목록에서 이름이 같은 곳 (VISITJEJU_API_KEY 있을 때). 못 찾은 곳은 miss에 남긴다.
// 결과: src/data/popular-raw.json (월별 순위), src/data/popular-geo.json (좌표). 실패하면 지난 결과를 그대로 둔다.
// 사이트는 src/lib/data.js 에서 두 파일 + popular-fix.json(숨김 목록)으로 달마다 순위를 계산한다.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.join(ROOT, 'src/data/popular-raw.json');
const GEO = path.join(ROOT, 'src/data/popular-geo.json');
const FIX = path.join(ROOT, 'src/data/popular-fix.json');
const PLACES = path.join(ROOT, 'src/content/places');
const DL = 'https://datalab.visitkorea.or.kr/visualize/getTempleteData.do';
const VJ = 'https://api.visitjeju.net/vsjApi/contents/searchList';
const KEY = (process.env.VISITJEJU_API_KEY || '').trim();
const TOUR_KEY = (process.env.TOURAPI_KEY || '').trim();   // 공공데이터포털 '한국관광공사_국문 관광정보 서비스_GW' 인증키(Decoding)
const TOUR = 'https://apis.data.go.kr/B551011/KorService2/detailCommon2';
const FROM = process.env.POP_FROM || '';                 // 처음 받을 달 (기본: 24개월 전)
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { 'user-agent': 'Mozilla/5.0 (jeju-now popular sync)' };

// 관광지가 아닌 분류는 받을 때 뺀다 (식당·숙소·마트 등). 시장은 관광지로 남김
export const SKIP_CAT = (l, m) => ['음식', '숙박'].includes(l) || (l === '쇼핑' && m !== '시장');
// 이름 맞추기: 괄호·[유네스코…]·공백·'제주'·가운뎃점 무시
export const normName = (s) => String(s || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/제주(특별자치도)?|\s|·|‧|-/g, '').toLowerCase();

const kst = new Date(Date.now() + 9 * 3600e3);
const ymOf = (y, m) => `${y}${String(m).padStart(2, '0')}`;
const addM = (ym, n) => { const t = +ym.slice(0, 4) * 12 + (+ym.slice(4) - 1) + n; return ymOf(Math.floor(t / 12), t % 12 + 1); };
const LAST = addM(ymOf(kst.getUTCFullYear(), kst.getUTCMonth() + 1), -1);

async function fetchMonth(ym) {
  const body = new URLSearchParams({ qid: 'LN_03_01_064', SGG_CD: '50', BASE_YM1: ym, BASE_YM2: ym, srchAreaDate: '1' });
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(DL, { method: 'POST', body, headers: { ...UA, 'x-requested-with': 'XMLHttpRequest' } });
      if (r.ok) return (await r.json()).list || [];
    } catch { /* 다시 */ }
    await sleep(2000 * (i + 1));
  }
  throw new Error(`데이터랩 응답 없음 (${ym})`);
}

async function syncRanks(raw) {
  const months = raw.months || {};
  let ym = FROM || (Object.keys(months).sort()[0] || addM(LAST, -23));
  let added = 0;
  for (; ym <= LAST; ym = addM(ym, 1)) {
    if (months[ym]?.length) continue;
    const list = await fetchMonth(ym);
    if (!list.length) { console.log(`${ym}: 아직 자료 없음`); continue; }
    months[ym] = list.map((x) => [String(x.CONT_ID), x.TAR_NM, x.KTO_CATE_LCLS_NM || '', x.KTO_CATE_MCLS_NM || '', x.SGG_NM || '']);
    added++; console.log(`${ym}: ${list.length}곳`);
    await sleep(800);
  }
  raw.months = Object.fromEntries(Object.entries(months).sort(([a], [b]) => a.localeCompare(b)));
  return added;
}

async function visitjejuSights() {
  if (!KEY) return [];
  const out = [];
  for (let page = 1; page < 80; page++) {
    const r = await fetch(`${VJ}?apiKey=${encodeURIComponent(KEY)}&locale=kr&category=c1&page=${page}`, { headers: UA });
    if (!r.ok) throw new Error(`비짓제주 응답 ${r.status}`);
    const d = await r.json();
    if (String(d.result) !== '200') throw new Error(`비짓제주 API 응답 이상: ${d.result}`);
    for (const it of d.items || []) if (it.latitude && it.longitude) out.push({ name: it.title, lat: +it.latitude, lng: +it.longitude, alt: it.alltag || '' });
    if (page >= (d.pageCount || 1)) break;
  }
  return out;
}

// 관광공사 장소 번호 → 좌표 (실패하면 null)
async function tourapiPoint(id) {
  if (!TOUR_KEY) return null;
  try {
    const q = new URLSearchParams({ serviceKey: TOUR_KEY, MobileOS: 'ETC', MobileApp: 'jejunow', _type: 'json', contentId: id });
    const r = await fetch(`${TOUR}?${q}`, { headers: UA });
    if (!r.ok) return null;
    const it = [].concat((await r.json())?.response?.body?.items?.item || [])[0];
    return it && +it.mapy && +it.mapx ? { lat: +it.mapy, lng: +it.mapx, src: 'tourapi' } : null;
  } catch { return null; }
}

async function syncGeo(raw) {
  const geo = readJSON(GEO, { spots: {}, miss: [] });
  const fix = readJSON(FIX, { hide: [], geo: [] });
  const places = fs.readdirSync(PLACES).filter((f) => f.endsWith('.json')).map((f) => readJSON(path.join(PLACES, f), null)).filter((p) => p && p.lat && p.lng);
  const byNorm = new Map();
  places.forEach((p) => { const k = normName(p.name); if (k && (!byNorm.has(k) || p.kind === 'sight')) byNorm.set(k, p); });
  // 한쪽 이름이 다른 쪽에 들어 있으면 같은 곳 (4글자 이상만: '한라산'이 '한라산 영실코스'에 붙지 않게)
  const sights = places.filter((p) => p.kind === 'sight').map((p) => [normName(p.name), p]);
  const near = (k) => (k.length >= 4 && sights.find(([a]) => a.length >= 4 && (a.includes(k) || k.includes(a)))?.[1]) || null;
  const fixBy = new Map((fix.geo || []).filter((g) => g?.name).map((g) => [normName(g.name), g]));
  const seen = new Map();
  Object.values(raw.months).forEach((list) => list.forEach(([id, name, l, m]) => { if (!SKIP_CAT(l, m)) seen.set(id, { name, n: (seen.get(id)?.n || 0) + 1 }); }));

  let vj = null;
  const spots = {}, miss = [];
  for (const [id, { name, n }] of seen) {
    const k = normName(name), f = fixBy.get(k);
    let g = null;
    if (f?.place && places.find((p) => p.id === f.place)) { const p = places.find((x) => x.id === f.place); g = { lat: p.lat, lng: p.lng, place: p.id, src: 'fix' }; }
    else if (f && Number.isFinite(+f.lat) && Number.isFinite(+f.lng) && +f.lat) g = { lat: +f.lat, lng: +f.lng, src: 'fix' };
    else if (byNorm.has(k) || near(k)) { const p = byNorm.get(k) || near(k); g = { lat: p.lat, lng: p.lng, place: p.id, src: 'place' }; }
    else if (['visitjeju', 'tourapi'].includes(geo.spots[id]?.src)) g = geo.spots[id];          // 지난번에 찾은 좌표
    else if ((g = await tourapiPoint(id))) await sleep(150);
    else {
      if (vj === null) { try { vj = await visitjejuSights(); console.log(`비짓제주 관광지 ${vj.length}곳`); } catch (e) { console.log(`비짓제주 건너뜀: ${e.message}`); vj = []; } }
      const hit = vj.find((v) => normName(v.name) === k) || (k.length >= 3 && vj.find((v) => { const a = normName(v.name); return a.length >= 3 && (a.includes(k) || k.includes(a)); }));
      if (hit) g = { lat: hit.lat, lng: hit.lng, src: 'visitjeju', vjName: hit.name };
    }
    if (g) spots[id] = { name, ...g }; else miss.push({ id, name, months: n });
  }
  miss.sort((a, b) => b.months - a.months);
  writeJSON(GEO, { note: '인기 관광지 좌표 (scripts/sync-popular.mjs가 채움). 못 찾은 곳(miss)은 관리자 화면 > 인기 관광지 > 좌표 직접 입력으로', spots, miss });
  console.log(`좌표: ${Object.keys(spots).length}곳 · 못 찾음 ${miss.length}곳`);
}

const raw = readJSON(RAW, { note: '한국관광 데이터랩 내국인 관심 관광지 (제주, 월별 100위) [CONT_ID, 이름, 대분류, 중분류, 시]', months: {} });
try {
  const added = await syncRanks(raw);
  writeJSON(RAW, raw);
  console.log(`새로 받은 달: ${added} · 마지막 달: ${Object.keys(raw.months).at(-1)}`);
} catch (e) {
  console.log(`순위 받기 실패 (지난 자료 유지): ${e.message}`);
}
await syncGeo(raw);
