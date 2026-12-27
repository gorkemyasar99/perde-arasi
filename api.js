'use strict';
/* Veri katmanı: anahtarsız, açık kaynaklar. Cevaplar telefonda saklanır, süresi dolmadan yeniden inmez. */
const H = 3600, D = 86400;
const norm = s => (s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const enc = encodeURIComponent;
const strip = h => (h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const YEAR = new Date().getFullYear();
const inflight = new Map();

const store = 'caches' in self ? caches.open('veri1').catch(() => null) : Promise.resolve(null);
async function get(url, ttl = D) {
  if (/wikidata\.org|wikipedia\.org/.test(url)) url += '&origin=*';
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const C = await store, hit = C && await C.match(url).catch(() => null), age = hit ? Date.now() - +hit.headers.get('x-t') : 1 / 0;
    if (age < ttl * 1000) return hit.json();
    try {
      for (let n = 0; ; n++) {
        const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
        try {
          const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
          if ((r.status === 429 || r.status === 503) && n < 2) { await new Promise(z => setTimeout(z, 1600 * (n + 1))); continue; }
          if (!r.ok) throw new Error('ag');
          const x = await r.text(), j = JSON.parse(x); if (j && j.error && /wiki/.test(url)) throw new Error('ag');
          if (C) C.put(url, new Response(x, { headers: { 'content-type': 'application/json', 'x-t': String(Date.now()) } })).catch(() => { });
          return j;
        } finally { clearTimeout(t); }
      }
    } catch (e) { if (hit) return hit.json(); throw e; }
  })();
  inflight.set(url, p);
  try { return await p; } finally { inflight.delete(url); }
}
store.then(async C => { if (!C) return; const k = await C.keys(); if (k.length > 700) for (const x of k.slice(0, 300)) await C.delete(x); }).catch(() => { });
const soft = (p, d) => p.catch(() => d);

const GEN = { Action: 'Aksiyon', Adventure: 'Macera', Animation: 'Animasyon', Biography: 'Biyografi', Comedy: 'Komedi', Crime: 'Suç', Documentary: 'Belgesel', Drama: 'Dram', Family: 'Aile', Fantasy: 'Fantastik', History: 'Tarih', Horror: 'Korku', Mystery: 'Gizem', Romance: 'Romantik', 'Sci-Fi': 'Bilim kurgu', 'Science-Fiction': 'Bilim kurgu', Sport: 'Spor', Thriller: 'Gerilim', War: 'Savaş', Western: 'Western', Music: 'Müzik', Musical: 'Müzikal' };
const genTr = g => GEN[g] || g;

const CM = 'https://v3-cinemeta.strem.io';
const poster = id => 'https://images.metahub.space/poster/medium/' + id + '/img';
const backdrop = id => 'https://images.metahub.space/background/medium/' + id + '/img';
const yr = s => { const m = String(s || '').match(/\d{4}/); return m ? +m[0] : 0; };

function fromCM(m, type) {
  const info = String(m.releaseInfo || m.year || '');
  const o = { id: m.imdb_id || m.id, type: type || m.type, title: m.name, year: yr(info), info, poster: poster(m.imdb_id || m.id) };
  if (m.imdbRating) o.rating = +m.imdbRating || 0;
  const g = m.genres || m.genre; if (g && g.length) o.genres = g;
  return o;
}
async function catalog(type, cat, genre, skip) {
  const ex = [genre && 'genre=' + enc(genre), skip && 'skip=' + skip].filter(Boolean).join('&');
  const j = await get(`${CM}/catalog/${type}/${cat}${ex ? '/' + ex : ''}.json`, 2 * D);
  return (j.metas || []).filter(m => /^tt\d+/.test(m.imdb_id || m.id)).map(m => fromCM(m, type));
}
async function searchCM(type, q) {
  const j = await get(`${CM}/catalog/${type}/top/search=${enc(q)}.json`, D);
  return (j.metas || []).filter(m => /^tt\d+/.test(m.imdb_id || m.id)).map(m => fromCM(m, type));
}

/* ---- Wikidata ---- */
const WD = 'https://www.wikidata.org/w/api.php?format=json&';
const WCL = {
  film: ['Q11424', 'Q24862', 'Q202866', 'Q29168811', 'Q506240', 'Q20650540', 'Q226730', 'Q93204', 'Q229390', 'Q130232', 'Q157443', 'Q188473', 'Q471839', 'Q319221', 'Q959790', 'Q200092', 'Q17517379', 'Q18089587'],
  series: ['Q5398426', 'Q1259759', 'Q63952888', 'Q581714', 'Q117467246', 'Q526877', 'Q7724161', 'Q15416', 'Q21664088', 'Q113671041', 'Q1366112', 'Q23739', 'Q100269041'],
  game: ['Q7889', 'Q64170203', 'Q4393107', 'Q90181054', 'Q63433940', 'Q116741534'],
  no: ['Q21191270', 'Q1983062', 'Q3464665', 'Q5', 'Q24856', 'Q196600', 'Q15773317']
};
const cl = (e, p) => (e.claims && e.claims[p] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak.datavalue).map(c => c.mainsnak.datavalue.value);
const lab = e => { const l = e.labels || {}; const g = k => l[k] && l[k].value; return { tr: l.tr && l.tr.language === 'tr' ? l.tr.value : '', en: g('en') || g('mul') || g('tr') || '' }; };
async function wdSearch(q, n = 12) {
  const j = await get(WD + `action=query&list=search&srlimit=${n}&srprop=&srsearch=${enc(q)}`, 7 * D);
  return ((j.query && j.query.search) || []).map(x => x.title);
}
async function wdEnt(ids, props = 'labels|claims') {
  const out = {};
  for (let i = 0; i < ids.length; i += 25) {
    const j = await get(WD + `action=wbgetentities&props=${enc(props)}&languages=${enc('tr|en|mul')}&sitefilter=${enc('trwiki|enwiki')}&ids=${enc(ids.slice(i, i + 25).join('|'))}`, 14 * D);
    Object.assign(out, j.entities || {});
  }
  return ids.map(i => out[i]).filter(e => e && !('missing' in e));
}
function kindOf(e) {
  const p = cl(e, 'P31').map(v => v.id), has = k => p.some(x => WCL[k].includes(x));
  if (has('game')) return 'game';
  if (has('no') && !has('film') && !has('series')) return null;
  if (has('series')) return 'series';
  if (has('film')) return 'movie';
  if (cl(e, 'P50').length && !cl(e, 'P57').length) return 'book';
  if (cl(e, 'P57').length && cl(e, 'P345').length) return cl(e, 'P1113').length ? 'series' : 'movie';
  return null;
}
function wdDate(e) {
  const t = cl(e, 'P577').concat(cl(e, 'P580')).map(v => (v.time || '').slice(1, 11)).filter(x => /^\d{4}/.test(x)).sort()[0];
  return t ? t.replace(/-00/g, '-01') : '';
}
function fromWD(e) {
  const k = kindOf(e); if (!k) return null;
  const l = lab(e), date = wdDate(e), o = { type: k, qid: e.id, title: l.en || l.tr, year: yr(date), date };
  if (!o.title) return null;
  if (l.tr && l.tr !== o.title) o.tr = l.tr;
  if (k === 'movie' || k === 'series') { const t = cl(e, 'P345').find(x => /^tt\d+/.test(x)); if (!t) return null; o.id = t; o.poster = poster(t); }
  else if (k === 'game') { const s = cl(e, 'P1733')[0]; o.id = s ? 'st' + s : e.id; if (s) o.poster = steamPoster(s); }
  else { o.id = e.id; if (l.tr) { o.title = l.tr; delete o.tr; } o.aq = (cl(e, 'P50')[0] || {}).id; }
  const site = e.sitelinks || {}; if (site.trwiki) o.wtr = site.trwiki.title; if (site.enwiki) o.wen = site.enwiki.title;
  return o;
}
async function wiki(lang, titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 20) {
    const j = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=${enc('extracts|pageimages')}&exintro=1&explaintext=1&exlimit=20&exchars=900&piprop=thumbnail&pithumbsize=500&pilimit=20&pilicense=any&titles=${enc(titles.slice(i, i + 20).join('|'))}`, 14 * D);
    const q = j.query || {}, back = {};
    for (const r of [...(q.normalized || []), ...(q.redirects || [])]) back[r.to] = back[r.from] || r.from;
    for (const p of Object.values(q.pages || {})) { const v = { text: (p.extract || '').trim(), img: p.thumbnail && p.thumbnail.source }; out[p.title] = v; if (back[p.title]) out[back[p.title]] = v; }
  }
  return out;
}
async function wdCovers(list) { // afişi olmayanlara Vikipedi kapağı
  const need = list.filter(o => !o.poster);
  for (const [lg, k] of [['tr', 'wtr'], ['en', 'wen']]) {
    const n = need.filter(o => !o.poster && o[k]); if (!n.length) continue;
    const w = await soft(wiki(lg, n.map(o => o[k])), {});
    n.forEach(o => { const v = w[o[k]]; if (v && v.img) o.poster = v.img; });
  }
  return list;
}
async function authors(list) {
  const ids = [...new Set(list.map(o => o.aq).filter(Boolean))]; if (!ids.length) return list;
  const m = {}; (await soft(wdEnt(ids, 'labels'), [])).forEach(e => { const l = lab(e); m[e.id] = l.tr || l.en; });
  list.forEach(o => { if (o.aq && m[o.aq]) o.author = m[o.aq]; }); return list;
}

/* ---- TVmaze ---- */
const TM = 'https://api.tvmaze.com';
function fromTM(s) {
  const id = s.externals && s.externals.imdb, end = yr(s.ended);
  return { id: id || 'tvm' + s.id, tvm: s.id, type: 'series', title: s.name, year: yr(s.premiered), info: yr(s.premiered) ? yr(s.premiered) + '–' + (end || '') : '', ended: s.status === 'Ended', genres: (s.genres || []), rating: s.rating && s.rating.average || 0, runtime: s.averageRuntime || s.runtime || 0, poster: s.image ? s.image.original || s.image.medium : id ? poster(id) : '', desc: strip(s.summary) };
}
const tmEps = l => l.filter(e => e.season > 0 && e.number > 0).map(e => [e.season, e.number, e.name || '', e.airdate || '']);

/* ---- Oyun ve kitap ---- */
const steamPoster = id => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
const JUNK = /soundtrack|\bdemo\b|\bdlc\b|season pass|redkit|artbook|art book|wallpaper|dedicated server|\bost\b|gamepack|upgrade pack|expansion pass/i;
async function searchSteam(q) {
  const j = await get(`https://store.steampowered.com/api/storesearch/?term=${enc(q)}&l=turkish&cc=TR`, D);
  return (j.items || []).filter(x => x.type === 'app' && !JUNK.test(x.name)).map(x => ({ id: 'st' + x.id, type: 'game', title: x.name, poster: steamPoster(x.id), alt: x.tiny_image, meta: +x.metascore || 0 }));
}
async function searchOL(q) {
  const j = await get(`https://openlibrary.org/search.json?q=${enc(q)}&limit=20&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median`, 7 * D);
  return (j.docs || []).map(d => ({ id: 'ol' + d.key.split('/').pop(), type: 'book', title: d.title, author: (d.author_name || [])[0] || '', year: d.first_publish_year || 0, pages: d.number_of_pages_median || 0, poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '' }));
}

/* ---- Birleşik arama: her kaynak geldikçe onPart çağrılır ---- */
function rank(list, q) {
  const n = norm(q), f = t => { t = norm(t); return !t ? 0 : t === n ? 4 : t.startsWith(n + ' ') ? 3 : t.startsWith(n) ? 2.5 : (' ' + t).includes(' ' + n) ? 2 : t.includes(n) ? 1.5 : n.split(' ').every(w => t.includes(w)) ? 1 : 0; };
  return list.map((o, i) => [Math.max(f(o.title), f(o.tr), f(o.author) * .5) - Math.min(i, 30) * .04, i, o]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]);
}
async function search(type, q, onPart) {
  const map = new Map(); let ok = 0, fail = 0;
  const key = o => type === 'book' || type === 'game' ? norm(o.title) + (o.author ? '|' + norm(o.author).split(' ').pop() : '') : o.id;
  const put = l => {
    ok++;
    for (const o of l) {
      if (!o || o.type !== type || !o.title) continue;
      let k = key(o);
      if (type === 'book' && !map.has(k)) { const t = norm(o.title); for (const [kk, v] of map) if (norm(v.title) === t && (!v.author || !o.author)) { k = kk; break; } }
      const e = map.get(k);
      if (!e) map.set(k, { ...o });
      else for (const p in o) if (!e[p] && o[p]) e[p] = o[p];
    }
    onPart(rank([...map.values()], q));
  };
  const run = p => p.then(put, () => { fail++; });
  const wd = async (extra) => { const ids = await wdSearch(q + ' ' + extra, 15); if (!ids.length) return []; return (await wdEnt(ids, 'labels|claims|sitelinks')).map(fromWD).filter(Boolean); };
  const jobs = [];
  if (type === 'movie') jobs.push(run(searchCM('movie', q)), run(wd('haswbstatement:P345')));
  if (type === 'series') jobs.push(run(searchCM('series', q)), run(get(`${TM}/search/shows?q=${enc(q)}`, D).then(l => l.map(x => fromTM(x.show)))), run(wd('haswbstatement:P345')));
  if (type === 'game') jobs.push(run(searchSteam(q)), run(wd('haswbstatement:P31=Q7889').then(wdCovers)));
  if (type === 'book') jobs.push(run(wd('haswbstatement:P50').then(l => l.filter(o => o.type === 'book')).then(authors).then(wdCovers)), run(searchOL(q)));
  await Promise.all(jobs);
  if (!ok && fail) throw new Error('ag');
  return rank([...map.values()], q);
}

/* ---- Ayrıntı ---- */
async function loadMain(it) { // it üzerinde yerinde günceller
  if (it.type === 'movie' || it.type === 'series') {
    if (/^tt/.test(it.id)) {
      const j = await soft(get(`${CM}/meta/${it.type}/${it.id}.json`, it.type === 'series' ? 8 * H : 7 * D), {}), m = j.meta;
      if (m && m.name) {
        const b = fromCM(m, it.type);
        if (!it.title) it.title = b.title; if (!it.poster) it.poster = b.poster;
        it.year = b.year || it.year; it.info = b.info || it.info; if (b.rating) it.rating = b.rating; if (b.genres) it.genres = b.genres;
        it.runtime = parseInt(m.runtime) || it.runtime || 0; it.desc = m.description || it.desc || ''; it.bg = backdrop(it.id);
        it.cast = (m.cast || []).slice(0, 6); it.director = (m.director || []).slice(0, 2); it.date = (m.released || '').slice(0, 10) || it.date || '';
        const tr = (m.trailers || [])[0]; if (tr) it.trailer = tr.source;
        if (it.type === 'series') {
          it.ended = m.status ? /ended|cancel/i.test(m.status) : /\d{4}\D+\d{4}/.test(b.info);
          const ep = (m.videos || []).map(v => [v.season, v.episode || v.number, v.name || v.title || '', (v.released || v.firstAired || '').slice(0, 10)]).filter(e => e[0] > 0 && e[1] > 0);
          if (ep.length) it.eps = ep;
        }
      }
    }
    if (it.type === 'series' && !(it.eps && it.eps.length)) {
      let s = null;
      if (it.tvm) s = await soft(get(`${TM}/shows/${it.tvm}?embed=episodes`, 8 * H), null);
      else if (/^tt/.test(it.id)) { const l = await soft(get(`${TM}/lookup/shows?imdb=${it.id}`, 7 * D), null); if (l && l.id) { it.tvm = l.id; s = await soft(get(`${TM}/shows/${l.id}?embed=episodes`, 8 * H), null); } }
      if (s && s.id) { const b = fromTM(s); for (const k of ['genres', 'runtime', 'desc', 'rating', 'info', 'year', 'poster', 'title']) if (!it[k] || (it[k].length === 0)) it[k] = b[k]; it.ended = b.ended; it.eps = tmEps((s._embedded && s._embedded.episodes) || []); }
    }
    if (it.eps) { const seen = new Set(); it.eps = it.eps.filter(e => { const k = e[0] + ':' + e[1]; return seen.has(k) ? false : seen.add(k); }).sort((a, b) => a[0] - b[0] || a[1] - b[1]); }
  }
  if (it.type === 'game' && /^st/.test(it.id)) {
    const id = it.id.slice(2), j = await soft(get(`https://store.steampowered.com/api/appdetails?appids=${id}&l=turkish`, 7 * D), {}), d = j[id] && j[id].data;
    if (d) { it.desc = strip(d.short_description); it.genres = (d.genres || []).map(g => g.description); it.director = (d.developers || []).slice(0, 2); it.year = yr(d.release_date && d.release_date.date) || it.year; it.meta = d.metacritic ? d.metacritic.score : it.meta; it.bg = d.header_image; it.alt = d.header_image; }
  }
  it.upd = Date.now();
  return it;
}
async function loadExtra(it) { // Türkçe ad, özet ve seri bilgisi
  let q = it.qid;
  if (!q) {
    const s = /^tt/.test(it.id) ? 'haswbstatement:P345=' + it.id : /^st/.test(it.id) ? 'haswbstatement:P1733=' + it.id.slice(2) : /^Q/.test(it.id) ? it.id : it.type === 'book' && it.author ? `${it.title} ${it.author} haswbstatement:P50` : '';
    if (!s) return it;
    q = /^Q/.test(s) ? s : (await wdSearch(s, 1))[0];
    if (!q) { it.xt = Date.now(); return it; }
    it.qid = q;
  }
  const e = (await wdEnt([q], 'labels|claims|sitelinks'))[0]; if (!e) return it;
  const o = fromWD(e), l = lab(e), site = e.sitelinks || {};
  if (l.tr && norm(l.tr) !== norm(it.title)) it.tr = l.tr;
  if (it.type === 'book' && o) { if (!it.year) it.year = o.year; if (!it.author) { it.aq = o.aq; await authors([it]); } }
  if (it.type === 'game' && o && !it.year) it.year = o.year;
  if (site.trwiki) { const w = Object.values(await soft(wiki('tr', [site.trwiki.title]), {}))[0]; if (w && w.text.length > 60) it.descTr = w.text; if (w && w.img && !it.poster) it.poster = w.img; }
  if ((!it.desc && !it.descTr || !it.poster) && site.enwiki) { const w = Object.values(await soft(wiki('en', [site.enwiki.title]), {}))[0]; if (w) { if (!it.desc) it.desc = w.text; if (!it.poster && w.img) it.poster = w.img; } }
  // seri
  const ser = cl(e, 'P179').map(v => v.id).slice(0, 4), cols = [];
  const need = it.type === 'book' ? 'haswbstatement:P50' : it.type === 'game' ? 'haswbstatement:P31=Q7889' : 'haswbstatement:P345';
  const names = {}; if (ser.length) (await soft(wdEnt(ser, 'labels'), [])).forEach(x => { const n = lab(x); names[x.id] = n.tr || n.en; });
  for (const s of ser) {
    const ids = await wdSearch(`haswbstatement:P179=${s} ${need}`, 50);
    if (ids.length < 2) continue;
    const mem = (await wdEnt(ids, 'labels|claims|sitelinks')).map(x => {
      const m = fromWD(x); if (!m) return null;
      if (it.type === 'book' ? m.type !== 'book' : it.type === 'game' ? m.type !== 'game' : !/movie|series/.test(m.type)) return null;
      const c = (x.claims.P179 || []).find(c => c.mainsnak.datavalue && c.mainsnak.datavalue.value.id === s);
      const n = c && c.qualifiers && c.qualifiers.P1545 && c.qualifiers.P1545[0].datavalue; m.ord = n ? parseFloat(n.value) || 0 : 0;
      if (x.id === q) { m.id = it.id; }
      return m;
    }).filter(Boolean);
    if (mem.length < 2 || !mem.some(m => m.id === it.id)) continue;
    const allOrd = mem.every(m => m.ord) && new Set(mem.map(m => m.ord)).size === mem.length;
    mem.sort((a, b) => allOrd && it.type !== 'movie' ? a.ord - b.ord : (a.date || '9999').localeCompare(b.date || '9999'));
    if (it.type === 'book' || it.type === 'game') await soft(wdCovers(mem), 0);
    cols.push({ n: names[s] || 'Seri', m: mem.map(m => ({ id: m.id, qid: m.qid, type: m.type, title: m.title, tr: m.tr, year: m.year, date: m.date, poster: m.poster })) });
  }
  cols.sort((a, b) => a.m.length - b.m.length);
  const uniq = []; for (const c of cols) { const k = c.m.map(x => x.id).sort().join(); if (!uniq.some(u => u.k === k)) uniq.push({ k, c }); }
  it.col = uniq.map(u => u.c).slice(0, 2);
  it.xt = Date.now();
  return it;
}

/* ---- Hazır izleme sıraları: eksik kimlikleri ilk açılışta bulur ---- */
async function resolveFilm(t, y) {
  const n = norm(t), l = await searchCM('movie', t.replace(/[*:]/g, ' ').replace(/ - /g, ' '));
  const sc = o => { const a = norm(o.title); const d = Math.abs((o.year || 0) - y); if (d > 1) return 0; if (a === n) return 3 - d; const A = a.split(' '), N = n.split(' '), c = N.filter(w => A.includes(w)).length; return c / Math.max(A.length, N.length) >= .6 ? 1 + c / 20 - d : 0; };
  return l.map(o => [sc(o), o]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1])[0] || null;
}
