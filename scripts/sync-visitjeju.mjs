// 비짓제주 축제 동기화 — GitHub Actions가 매일 0시(KST) 사이트를 만들기 전에 실행
//
// 1) 비짓제주 오픈API(category=c5 축제/행사)로 전체 목록을 받는다.          (VISITJEJU_API_KEY 필요)
// 2) 오픈API에는 기간이 없어서 상세 페이지의 Nuxt 데이터에서 시작·종료일을 읽는다.
//    상세는 1건에 약 800KB라 src/data/visitjeju-cache.json 에 보관하고, 최근·다가오는 것만 다시 확인한다.
// 3) 관리자 화면의 '대표 축제'와 이름이 맞는 비짓제주 행사를 찾아 올해 날짜를 채운다.
// 4) 대표 축제 말고도 관광객이 관심 가질 만한 축제를 규칙으로 골라 몇 개 더한다 (최대 개수는 관리자 화면 설정).
// 결과: src/data/visitjeju.json (사이트가 읽음). 키가 없거나 실패하면 지난 결과를 그대로 둔다.
//
// 테스트: VJ_FIXTURE=<폴더> 를 주면 인터넷 대신 그 폴더의 list.json, details/<id>.json 을 쓴다.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'src/data/visitjeju.json');
const CACHE = path.join(ROOT, 'src/data/visitjeju-cache.json');
const SITE = path.join(ROOT, 'src/data/site.json');
const FEST_DIR = path.join(ROOT, 'src/content/festivals');
const API = 'https://api.visitjeju.net/vsjApi/contents/searchList';
const IMG_DIR = path.join(ROOT, 'public/img/vj');          // 받은 축제 사진 (세로 4:5 WebP)
const photoUrl = (it) => it?.repPhoto?.photoid?.imgpath || it?.repPhoto?.photoid?.thumbnailpath || '';
const DETAIL = (cid) => `https://www.visitjeju.net/kr/festival/view?contentsid=${cid}&menuId=DOM_000001718007000000`;
const FIXTURE = process.env.VJ_FIXTURE || '';
const KEY = (process.env.VISITJEJU_API_KEY || '').trim();
const TODAY = process.env.VJ_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // KST
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const day = (s) => Date.parse(s + 'T00:00:00Z');
const addDays = (s, n) => new Date(day(s) + n * 864e5).toISOString().slice(0, 10);
const ymd = (v) => (v && /^\d{8}$/.test(v) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (jeju-now festival sync)' } });
      if (r.ok) return await r.text();
    } catch { /* 다시 */ }
    await sleep(1500 * (i + 1));
  }
  throw new Error(`불러오지 못함: ${url.replace(/apiKey=[^&]+/, 'apiKey=***')}`);
}

// ── 1. 목록 ──
async function fetchList() {
  if (FIXTURE) return readJSON(path.join(FIXTURE, 'list.json'), []);
  const items = {};
  for (let page = 1; page < 40; page++) {
    const d = JSON.parse(await get(`${API}?apiKey=${encodeURIComponent(KEY)}&locale=kr&category=c5&page=${page}`));
    if (String(d.result) !== '200') throw new Error(`비짓제주 API 응답 이상: ${d.result} ${d.resultMessage}`);
    for (const it of d.items || []) items[it.contentsid] = it;
    if (page >= (d.pageCount || 1)) break;
  }
  return Object.values(items);
}

// ── 2. 상세(기간) ──
async function fetchDetail(cid) {
  if (FIXTURE && !process.env.VJ_LIVE_DETAIL) return readJSON(path.join(FIXTURE, 'details', `${cid}.json`), null);
  if (FIXTURE && fs.existsSync(path.join(FIXTURE, 'details', `${cid}.json`))) return readJSON(path.join(FIXTURE, 'details', `${cid}.json`), null);
  const s = await get(DETAIL(cid), 2);
  const m = s.match(/__NUXT_DATA__[^>]*>(\[.*?\])<\/script>/s);
  const hit = s.match(/"festivalcontents"\s*:\s*(\d+)/);
  if (!m || !hit) return null;
  const arr = JSON.parse(m[1]);
  const deref = (v, d = 0) => {
    if (d > 6) return null;
    if (Number.isInteger(v) && v >= 0 && v < arr.length) return deref(arr[v], d + 1);
    if (Array.isArray(v)) return v.map((x) => deref(x, d + 1));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deref(x, d + 1)]));
    return v;
  };
  let node = deref(Number(hit[1]));
  while (Array.isArray(node) && node.length) node = node[0];
  if (!node || typeof node !== 'object') return null;
  return { stday: node.stday || '', fnsday: node.fnsday || '', host: node.host || '' };
}

// ── 3·4. 고르기 ──
const norm = (s) => String(s || '')
  .replace(/\(.*?\)|\[.*?\]/g, '')
  .replace(/20\d\d년?|제\s*\d+\s*회|\d+회/g, '')
  .replace(/[^가-힣a-zA-Z]/g, '')
  .toLowerCase();
// 축제다운 이름
const FESTIVE = /축제|페스티벌|페스타|문화제|박람회|불꽃|축전|들불|입춘굿|해맞이|일출제|카니발/;
// 관광객 대상이 아닌 행사
const NOT_FOR_TOURISTS = /반부패|인권|청렴|캠페인|홍보주간|주간\s*페스티벌|임직원|직원|정책|선거|안전체험|취소|공모|모집|교육|강좌|강의|세미나|포럼|설명회|워크숍|회의|시상|채용|입찰|공고|교실|클래스|특강|토크|북콘서트|학술|심포지엄|간담회|발표회|오디션|경연대회|사생대회|백일장|평가|컨퍼런스|콘퍼런스|총회|협의회|기념식|개막식|폐막식|추모|위령제|봉사|후원|판매전|바자회|정기공연|연주회|독주회|리사이틀|합창|전시회|기획전|특별전|개인전|초대전|사진전/;

function score(it, d) {
  const title = it.title || '';
  const start = ymd(d.stday), end = ymd(d.fnsday) || start;
  const days = (day(end) - day(start)) / 864e5 + 1;
  let s = 0;
  const why = [];
  if (FESTIVE.test(title)) { s += 4; why.push('축제 이름'); }
  if (/축제|관광|체험|먹거리|음식|꽃|불꽃|야간|가족|아이/.test(it.alltag || '')) { s += 2; why.push('관광 태그'); }
  if (days >= 2 && days <= 10) { s += 2; why.push(`${days}일간`); } else if (days === 1) s += 1;
  if (it.repPhoto?.photoid?.imgpath) s += 1;
  if (/마을|동네|리민|동민|읍민|면민|주민|[가-힣]{1,3}리\s/.test(title)) { s -= 3; why.push('마을 행사'); }   // 아주 작은 마을 행사는 대표급에서 뺌
  return { s, why, start, end, days };
}

function matchCurated(curated, pool, last) {
  // 관리자 화면 대표 축제 ↔ 비짓제주 행사: visitjeju_id가 있으면 그것, 없으면 이름(+검색어)으로
  const out = {};
  for (const f of curated) {
    const wants = [f.name, ...(f.visitjeju_keyword ? String(f.visitjeju_keyword).split(',') : [])].map(norm).filter((w) => w.length >= 3);
    const cands = pool.filter((x) => (f.visitjeju_id ? x.it.contentsid === f.visitjeju_id
      : wants.some((want) => norm(x.it.title).includes(want) || (want.includes(norm(x.it.title)) && norm(x.it.title).length >= 4)))
      && !/취소/.test(x.it.title));
    // 지난 회차 중 가장 최근 = '작년 개최'
    const past = cands.filter((x) => x.end < TODAY).sort((a, b) => b.start.localeCompare(a.start))[0];
    if (past) last[f.id] = { start: past.start, end: past.end, title: past.it.title, contentsid: past.it.contentsid, photo: photoUrl(past.it) };
    // 끝나지 않은 것 중 가장 가까운 회차
    const next = cands.filter((x) => x.end >= TODAY).sort((a, b) => a.start.localeCompare(b.start))[0];
    if (next) out[f.id] = { start: next.start, end: next.end, title: next.it.title, url: DETAIL(next.it.contentsid), contentsid: next.it.contentsid, photo: photoUrl(next.it) };
  }
  return out;
}

async function savePhotos(entries) {
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { console.log('sharp 없음 — 사진은 건너뜀'); return; }
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const keep = new Set();
  for (const e of entries) {
    if (!e.photo || !e.contentsid) continue;
    const file = path.join(IMG_DIR, `${e.contentsid}.webp`);
    keep.add(path.basename(file));
    if (!fs.existsSync(file)) {
      if (FIXTURE && !process.env.VJ_LIVE_PHOTO) continue;
      try {
        const r = await fetch(e.photo);
        if (!r.ok) throw new Error(r.status);
        const buf = Buffer.from(await r.arrayBuffer());
        await sharp(buf, { animated: false }).rotate().resize(800, 1000, { fit: 'cover', position: 'attention' }).webp({ quality: 72 }).toFile(file);
      } catch (err) { console.log(`  사진 실패 ${e.contentsid}: ${err.message}`); continue; }
    }
    e.image = `/img/vj/${e.contentsid}.webp`;
  }
  // 더 이상 쓰지 않는 사진 지우기
  for (const f of fs.readdirSync(IMG_DIR)) if (f.endsWith('.webp') && !keep.has(f)) fs.unlinkSync(path.join(IMG_DIR, f));
}

async function main() {
  const prev = readJSON(OUT, {});
  const site = readJSON(SITE, {});
  const conf = { enabled: true, max_extras: 4, horizon_days: 60, exclude: [], ...(site.visitjeju || {}) };
  if (!FIXTURE && !KEY) {
    console.log('VISITJEJU_API_KEY 없음 — 지난 결과를 그대로 씁니다.');
    return;
  }
  const list = await fetchList();
  const cache = readJSON(CACHE, {});
  // 다시 확인: 캐시에 없거나, 최근 30일~앞으로 150일 안에 걸친 것 (날짜가 바뀔 수 있음)
  const lo = addDays(TODAY, -30), hi = addDays(TODAY, 150);
  const stale = (c) => {
    const d = cache[c];
    if (!d || !d.stday) return true;
    const a = ymd(d.stday), b = ymd(d.fnsday) || a;
    return (a >= lo && a <= hi) || (b >= lo && b <= hi);
  };
  // 상세(약 800KB)는 후보만: 축제다운 이름이면서 관광객 대상이 아닌 행사가 아닌 것, 또는 대표 축제와 이름이 맞는 것
  const curatedNorm = fs.readdirSync(FEST_DIR).filter((f) => f.endsWith('.json')).map((f) => readJSON(path.join(FEST_DIR, f), {}))
    .flatMap((f) => [f.name, ...(f.visitjeju_keyword ? String(f.visitjeju_keyword).split(',') : [])].map((n) => ({ n: norm(n), id: f.visitjeju_id })))
    .filter((f) => f.n.length >= 3 || f.id);
  const candidate = (it) => (FESTIVE.test(it.title || '') && !NOT_FOR_TOURISTS.test(it.title || ''))
    || curatedNorm.some((f) => f.id === it.contentsid || (f.n.length >= 3 && norm(it.title).includes(f.n)));
  const todo = list.filter(candidate).map((it) => it.contentsid).filter(stale);
  console.log(`비짓제주 축제·행사 ${list.length}건, 상세 확인 ${todo.length}건`);
  for (let i = 0; i < todo.length; i += 6) {
    const batch = todo.slice(i, i + 6);
    const res = await Promise.all(batch.map((c) => fetchDetail(c).catch(() => null)));
    batch.forEach((c, k) => { if (res[k]) cache[c] = { ...res[k], checked: TODAY }; });
  }
  // 목록에서 사라진 행사는 캐시에서도 지움
  const ids = new Set(list.map((it) => it.contentsid));
  for (const c of Object.keys(cache)) if (!ids.has(c)) delete cache[c];

  const pool = list
    .map((it) => ({ it, d: cache[it.contentsid] }))
    .filter((x) => x.d && ymd(x.d.stday))
    .map((x) => ({ ...x, ...score(x.it, x.d) }));

  const curated = fs.readdirSync(FEST_DIR).filter((f) => f.endsWith('.json')).map((f) => readJSON(path.join(FEST_DIR, f), null)).filter(Boolean);
  const last = {};
  const matched = matchCurated(curated.filter((f) => f.active !== false), pool, last);
  const matchedIds = new Set(Object.values(matched).map((m) => m.contentsid));
  const excluded = (x) => (conf.exclude || []).some((e) => e && (x.it.contentsid === e || x.it.title.includes(e)));

  // 다음 달 마지막 날까지는 늘 포함 (사이트가 이번 달·다음 달을 보여 줌)
  const [ty, tm] = TODAY.split('-').map(Number);
  const endNext = new Date(Date.UTC(ty, tm + 1, 0)).toISOString().slice(0, 10);
  const byDays = addDays(TODAY, conf.horizon_days || 60);
  const until = byDays > endNext ? byDays : endNext;
  const extras = !conf.enabled ? [] : pool
    .filter((x) => !matchedIds.has(x.it.contentsid) && !excluded(x))
    .filter((x) => x.end >= TODAY && x.start <= until)                       // 진행 중이거나 곧 열리는 것
    .filter((x) => x.days <= 31)                                             // 상설 전시·장기 행사 제외
    .filter((x) => FESTIVE.test(x.it.title) && !NOT_FOR_TOURISTS.test(x.it.title))
    .filter((x) => x.s >= (conf.min_score ?? 7))                             // 대표급만 (기본 7점 이상)
    .sort((a, b) => b.s - a.s || a.start.localeCompare(b.start))
    .slice(0, conf.max_extras ?? 4)
    .map((x) => ({
      contentsid: x.it.contentsid,
      name: x.it.title.replace(/^\s*(20\d\d년?\s*)?(제\s*\d+\s*회\s*)?/, '').trim(),
      start: x.start, end: x.end,
      place: [x.it.region2cd?.label, (x.it.roadaddress || x.it.address || '').replace(/^제주특별자치도\s*/, '').split(' ').slice(0, 3).join(' ')].filter(Boolean)[0] || '',
      line: (x.it.introduction || '').slice(0, 60),
      url: DETAIL(x.it.contentsid), photo: photoUrl(x.it),
      score: x.s, why: x.why,
    }));

  const out = { updated: TODAY, source: '비짓제주 관광정보 OPEN API', total: list.length, matched, last, extras };
  // ── 사진: 비짓제주 대표 사진을 받아 세로 4:5 WebP로 줄여 저장 (이미 있으면 건너뜀) ──
  // 받는 사진: 이번 회차 포스터 전부 + 지난 회차 포스터는 관리자 사진이 없는 대표 축제만 + 자동 추가 축제
  const noOwnImage = new Set(curated.filter((f) => !f.image).map((f) => f.id));
  await savePhotos([...Object.values(matched), ...Object.entries(last).filter(([id]) => noOwnImage.has(id)).map(([, v]) => v), ...extras]);
  fs.writeFileSync(CACHE, JSON.stringify(cache) + '\n');
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(`대표 축제 날짜 채움 ${Object.keys(matched).length}건, 추가 축제 ${extras.length}건`);
  console.log(extras.map((e) => `  + ${e.start} ${e.name} (${e.score}점: ${e.why.join(', ')})`).join('\n'));
  if (JSON.stringify(prev.matched) !== JSON.stringify(matched)) console.log('  대표 축제 날짜가 바뀌었어요:', Object.keys(matched).join(', '));
}

main().catch((e) => { console.error('비짓제주 동기화 실패 — 지난 결과를 그대로 씁니다:', e.message); process.exit(0); });
