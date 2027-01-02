'use strict';
/* Ortak liste: her kayıt lists/{gizli kod}/items/{liste_id} belgesinde. Sadece değişen alanlar yazılır, sadece yeni değişiklikler okunur. */
const Sync = (() => {
  const CFG = { apiKey: 'AIzaSyByReyjoJw7N8tGaOvFYZTwj3BhZxbz7O4', authDomain: 'perde-arasi-1b1de.firebaseapp.com', projectId: 'perde-arasi-1b1de', storageBucket: 'perde-arasi-1b1de.firebasestorage.app', messagingSenderId: '913821734055', appId: '1:913821734055:web:5b8bebc46aac9450a97782' };
  const LIVE = ['st', 'dd', 'note', 'pg', 'hr', 'act', 'add', 'pages', 'tg'], LOCAL = ['upd', 'xt', 'items', 'w', 'r', ...LIVE];
  let db, col, off, base = new Map(), bb = new Map(), state = 'off', ready = false;
  const FV = () => firebase.firestore.FieldValue;
  // kayıt -> düz alanlar. m: tanıtım bilgisi (tek metin), w: izlenen bölümler, r: kişi puanları
  const encd = it => { const m = {}; Object.keys(it).sort().forEach(k => { if (!LOCAL.includes(k) && it[k] !== undefined) m[k] = it[k]; }); const o = { m: JSON.stringify(m), w: { ...(it.w || {}) }, r: { ...(it.r || {}) } }; LIVE.forEach(k => { if (it[k] !== undefined && it[k] !== null && it[k] !== '') o[k] = it[k]; }); return o; };
  const docs = () => { const o = new Map(); for (const sp in S.sp) for (const id in S.sp[sp]) o.set(sp + '_' + id, S.sp[sp][id]); return o; };
  const key = id => id.replace(/\//g, '-');
  function diff(a, b) { // a: son bilinen, b: şimdiki
    const p = {};
    for (const k of ['w', 'r']) { const d = {}; for (const x in b[k]) if (a[k][x] !== b[k][x]) d[x] = b[k][x]; for (const x in a[k]) if (!(x in b[k])) d[x] = FV().delete(); if (Object.keys(d).length) p[k] = d; }
    if (a.m !== b.m) p.m = b.m;
    LIVE.forEach(k => { if (a[k] !== b[k]) p[k] = b[k] === undefined ? FV().delete() : b[k]; });
    return Object.keys(p).length ? p : null;
  }
  const fail = e => { console.warn('sync', e && e.code); if (e && e.code === 'permission-denied') state = 'deny'; };
  /* Birlikte'deki ilerleme herkesin kendi listesine de işlenir. Tek yönlüdür: kendi listen Birlikte'yi değiştirmez.
     o: Birlikte kaydının önceki hali (yoksa null). tg: bu kişisel kayıt Birlikte'den doğdu. */
  // bütçe: g_{kayıt} belgeleri; kayıt bütün olarak yazılır, son yazan geçerlidir
  const btDocs = () => new Map([...Object.entries(S.bt.g), ['lim', { lim: S.bt.lim }], ...Object.entries(S.bt.s).map(e => ['s_' + e[0], e[1]]), ...Object.entries(S.bt.va).map(e => ['v_' + e[0], e[1]]), ...Object.entries(S.bt.kr).map(e => ['k_' + e[0], e[1]]), ...(S.bt.nk ? [['nk', S.bt.nk]] : [])].map(([i, e]) => [i, JSON.stringify(e)]));
  const btSet = (id, e) => col.doc('g_' + id).set({ ...e, by: S.me, _t: FV().serverTimestamp() }).catch(fail);
  function btPush() { const now = btDocs(); for (const [i, t] of now) if (bb.get(i) !== t && !(i === 'lim' && !bb.has(i) && t === '{"lim":{}}')) { bb.set(i, t); btSet(i, JSON.parse(t)); } for (const i of [...bb.keys()]) if (!now.has(i)) { bb.delete(i); btSet(i, { del: true }); } }
  function btApply(i, d) {
    if (i === 'lim') { const t = JSON.stringify({ lim: d.lim || {} }); if (btDocs().get('lim') === t) return null; S.bt.lim = d.lim || {}; bb.set('lim', JSON.stringify({ lim: S.bt.lim })); return {}; }
    const m = i === 'nk' ? ['nk'] : i[1] === '_' ? [{ s: 's', k: 'kr' }[i[0]] || 'va', i.slice(2)] : null;
    if (m) { // sabit, varlık/borç, nakit
      const o = m[1] ? S.bt[m[0]] : S.bt, k = m[1] || 'nk', old = o[k], ad = m[1] ? '' : 'Nakit'; if (d.del) { bb.delete(i); if (!old) return null; if (m[1]) delete o[k]; else o[k] = null; return { x: (ad || old.n) + ' silindi' }; }
      if (m[0] === 's' ? !d.v : m[0] === 'kr' ? !(d.ks > 0) : !(d.k >= 0)) return null; const e = {}; ['t', 'n', 'c', 'p', 'g', 'v', 'x', 'b', 'k', 'd', 'ts', 'kr', 'ks', 'so', 'lm', 'a0', 'dt', 'kp'].forEach(f => { if (d[f] !== undefined) e[f] = d[f]; });
      const dz = q => JSON.stringify(q, (_, z) => z && typeof z === 'object' ? Object.fromEntries(Object.entries(z).sort()) : z), ayni = old && dz(old) === dz(e); o[k] = e; bb.set(i, JSON.stringify(e)); return ayni ? null : { x: (ad || e.n) + ' güncellendi' };
    }
    if (d.del) { const e = S.bt.g[i]; bb.delete(i); if (!e) return null; delete S.bt.g[i]; return { x: `${catN(e)} ${tl(e.a)} silindi` }; }
    if (!(d.a > 0) || !/^\d{4}-\d\d-\d\d$/.test(d.d)) return null; const e = {}, old = S.bt.g[i], F = ['t', 'a', 'c', 'd', 'p', 'ts', 'n', 's', 'tk', 'o', 'kr']; F.forEach(k => { if (d[k] !== undefined) e[k] = d[k]; }); const t = JSON.stringify(e);
    bb.set(i, t); if (old && F.every(k => old[k] === e[k])) { S.bt.g[i] = e; return null; } S.bt.g[i] = e; return { x: `${catN(e)} ${tl(e.a)} ${old ? 'güncellendi' : 'ekledi'}` };
  }
  /* alınacaklar: g_ls-{ürün} belgeleri. Yalnız değişen alanlar gider: biri tiklerken öteki not yazarsa ikisi de kalır.
     Yeni yazılan da birleştirilerek gider: öteki telefonun bildiği ama buraya daha gelmemiş geçmiş silinmesin.
     g_ ile başladığı için bu bölümü bilmeyen eski sürüm bu belgelere dokunmaz. */
  const LA = ['n', 'm', 'p', 'ts', 'b', 'bt', 'h', 'g', 'r']; let lb = new Map();
  const lsSade = e => { const o = {}; LA.forEach(k => { const v = e[k]; if (v !== undefined && v !== null && v !== '' && v !== 0) o[k] = Array.isArray(v) ? [...v] : v; }); return o; };
  const lsSon = () => new Map(Object.entries(S.ls).map(([i, e]) => [i, lsSade(e)]));
  const lsYolla = (i, d, m) => col.doc('g_ls-' + i).set({ ...d, by: S.me, _t: FV().serverTimestamp() }, m ? { merge: true } : {}).catch(fail);
  function lsPush() {
    const now = lsSon(); for (const [i, n] of now) { const o = lb.get(i), p = {}; if (!o) { ['b', 'bt', 'g', 'del'].forEach(k => { p[k] = FV().delete(); }); lb.set(i, n); lsYolla(i, { ...p, ...n }, 1); continue; } LA.forEach(k => { if (JSON.stringify(o[k]) !== JSON.stringify(n[k])) p[k] = n[k] === undefined ? FV().delete() : n[k]; }); if (Object.keys(p).length) { lb.set(i, n); lsYolla(i, p, 1); } }
    for (const i of [...lb.keys()]) if (!now.has(i)) { lb.delete(i); lsYolla(i, { del: true }); }
  }
  function lsApply(i, d) { // -> { ne: ekledi | '' }, değişmediyse null
    const o = S.ls[i]; if (d.del) { lb.delete(i); if (!o) return null; delete S.ls[i]; return { i, ne: '' }; } if (!d.n || typeof d.n !== 'string') return null;
    const n = lsSade(d), ayni = o && JSON.stringify(lsSade(o)) === JSON.stringify(n); lb.set(i, n); if (ayni) return null; S.ls[i] = { ...n }; return { i, ne: !n.g && !n.bt && (!o || o.g || o.bt) ? 'ekledi' : '' };
  }
  const undone = new Set();
  function mir(k, it, o) {
    const L = S.sp[k] || (S.sp[k] = {}), W = it.w || {}, ow = o ? o.w : {}, ser = it.type === 'series', prog = it.st === 'done' || it.st === 'doing' && (!ser || Object.keys(W).length > 0);
    let p = L[it.id]; const mark = (it.r || {})[k], was = o ? o.r[k] : undefined;
    if (!p) { if (!prog) return; p = L[it.id] = JSON.parse(JSON.stringify(it)); delete p.note; p.r = mark ? { [k]: mark } : {}; p.tg = 1; return; }
    if (mark !== was) { p.r = p.r || {}; if (mark) p.r[k] = mark; else delete p.r[k]; }
    if (o && o.dd && it.dd && o.dd !== it.dd && p.dd === o.dd) p.dd = it.dd;
    if (it.pg > (p.pg || 0)) { p.pg = it.pg; if (it.pages) p.pages = it.pages; } if (it.hr > (p.hr || 0)) p.hr = it.hr;
    if (it.st === 'drop') { if (p.tg && (!o || o.st !== 'drop')) p.st = 'drop'; return; }
    if (ser) {
      p.w = p.w || {}; if ((it.eps || []).length > (p.eps || []).length) { p.eps = JSON.parse(JSON.stringify(it.eps)); p.ended = it.ended; }
      let up = 0, down = 0; for (const e in W) if (ow[e] !== W[e] && !p.w[e]) { p.w[e] = W[e]; up++; } for (const e in ow) if (!(e in W) && p.w[e] === ow[e]) { delete p.w[e]; down++; }
      const any = Object.keys(p.w).length;
      if (down && !any) { if (p.tg) delete L[it.id]; else { p.st = 'plan'; delete p.dd; } return; }
      if (up && p.st !== 'done' || down) { p.st = 'doing'; delete p.dd; }
      if (it.st === 'done' && !any && (!o || o.st !== 'done')) { p.st = 'done'; p.dd = it.dd; }
      if (up || down) { p.act = it.act; syncSeries(p); }
      return;
    }
    if (o && o.st === it.st) return;
    if (it.st === 'done') { if (p.st !== 'done') { p.st = 'done'; if (it.dd) p.dd = it.dd; p.act = it.act; } }
    else if (it.st === 'doing' && p.st !== 'done') { p.st = 'doing'; p.act = it.act; }
    else if (o && o.st === 'done' && p.dd === o.dd) { if (p.tg && !prog) delete L[it.id]; else { p.st = it.st; delete p.dd; } }
  }
  const people = () => Object.keys(S.n);
  function mirror() {
    const B = S.sp.b || {};
    for (const x in B) { const o = base.get('b_' + x), n = encd(B[x]); if (o && !diff(o, n)) continue; people().forEach(k => mir(k, B[x], o || null)); }
    undone.forEach(x => { if (!B[x]) people().forEach(k => { const p = (S.sp[k] || {})[x]; if (p && p.tg) delete S.sp[k][x]; }); }); undone.clear();
  }
  function backfill() { // kişi katıldığında (ya da bu özellik geldiğinde) önceki ortak ilerleme bir kez işlenir
    const k = people().filter(x => !(S.bf || {})[x]); if (!k.length) return; const B = S.sp.b || {};
    k.forEach(x => { for (const i in B) mir(x, B[i], null); }); S.bf = { ...(S.bf || {}) }; k.forEach(x => S.bf[x] = 1);
    col.doc('_cfg').set({ bf: S.bf, _t: FV().serverTimestamp() }, { merge: true }).catch(fail); save(); redraw();
  }
  function push() {
    if (!ready) return; btPush(); lsPush(); mirror(); const now = docs(); N.save(JSON.stringify(S));
    const send = (id, data, merge) => col.doc(key(id)).set({ ...data, by: S.me, _t: FV().serverTimestamp() }, merge ? { merge: true } : {}).catch(fail);
    for (const [id, it] of now) { const n = encd(it), o = base.get(id); if (!o) send(id, n, false); else { const d = diff(o, n); if (!d) continue; send(id, d, true); } base.set(id, n); }
    for (const id of [...base.keys()]) if (!now.has(id)) { base.delete(id); send(id, { del: true }, false); }
  }
  function apply(id, d) { // sunucudan gelen belge -> yerel kayıt (aynı nesne korunur)
    const i = id.indexOf('_'), sp = id.slice(0, i), iid = id.slice(i + 1), L = S.sp[sp] || (S.sp[sp] = {});
    if (d.del) { if (!L[iid]) return null; const t = L[iid].title; delete L[iid]; base.delete(id); return { t, del: 1 }; }
    let m; try { m = JSON.parse(d.m); } catch (e) { return null; } if (!m || !m.id) return null;
    const it = L[iid], n = { ...m, w: d.w || {}, r: d.r || {} }; LIVE.forEach(k => { if (d[k] !== undefined) n[k] = d[k]; });
    const same = it && !diff(encd(it), encd(n)); base.set(id, encd(n)); if (same) return null;
    const k = it || {}, upd = k.upd || (m.desc || m.eps ? Date.now() : 0), xt = k.xt || (m.qid ? Date.now() : 0);
    Object.keys(k).forEach(x => delete k[x]); Object.assign(k, n); if (upd) k.upd = upd; if (xt) k.xt = xt; L[iid] = k; R.delete(iid);
    return { t: T(k), sp };
  }
  let shown = false;
  function redraw(L) { if (tab === 'liste' && LS.sek === 'liste' && !pages.length && !shOn()) return lsUzak(L || []); const f = document.activeElement; if (shOn() || f && /INPUT|TEXTAREA/.test(f.tagName) || $('.tear')) { if (!shown) { shown = true; setTimeout(() => { shown = false; redraw(); }, 1500); } return; } if (pages.length) cur().redraw(); else if (tab === 'find') drawF(); else draw(); }
  function listen() {
    off && off(); let first = true, filled = false; const from = Math.max(0, (S.last || 0) - 120000);
    off = col.where('_t', '>', new Date(from)).onSnapshot({ includeMetadataChanges: true }, s => {
      if (saveT) flush(); state = 'on'; let ch = 0, note = null; const ls = [];
      s.docChanges().forEach(c => {
        if (c.type === 'removed') return; const d = c.doc.data({ serverTimestamps: 'estimate' }), id = c.doc.id;
        if (!c.doc.metadata.hasPendingWrites && d._t) S.last = Math.max(S.last || 0, d._t.toMillis());
        if (id === '_cfg') { if (d.bf) S.bf = { ...(S.bf || {}), ...d.bf }; if (JSON.stringify(S.n) !== JSON.stringify(d.n || {})) { S.n = d.n || {}; ch++; } return; }
        if (c.doc.metadata.hasPendingWrites) return;
        if (id.startsWith('g_ls-')) { const z = lsApply(id.slice(5), d); if (z) { ch++; ls.push({ ...z, by: d.by }); } return; }
        if (id.startsWith('g_')) { const z = btApply(id.slice(2), d); if (z) { ch++; if (z.x && d.by && d.by !== S.me && S.n[d.by]) note = [S.n[d.by], z]; } return; }
        const r = apply(id, d); if (r) { ch++; if (d.by && d.by !== S.me && S.n[d.by]) note = [S.n[d.by], r]; }
      });
      if (ch || s.docChanges().length) N.save(JSON.stringify(S)); const le = ls.filter(z => z.ne && z.by !== S.me && S.n[z.by]); if (le.length && !(tab === 'liste' && LS.sek === 'liste' && !pages.length)) note = [S.n[le[0].by], { x: `alınacaklara ${le.length > 1 ? lsSay(le.length) : lsAd(S.ls[le[0].i])} ekledi` }];
      if (ch) redraw(ls.map(z => z.i)); if (note && !first && !shOn()) toast(`${note[0]}: ${note[1].x || note[1].t + (note[1].del ? ' çıkarıldı' : ' güncellendi')}`); if (first && ch) warm(); if (!filled && !(s.metadata && s.metadata.fromCache)) { filled = true; backfill(); btMig(); } first = false;
    }, e => { fail(e); setTimeout(() => state !== 'deny' && listen(), 15000); });
  }
  const code = () => { const a = new Uint8Array(26); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
  const link = () => location.origin + location.pathname + '#liste=' + S.code;
  const codeIn = t => { const m = String(t || '').match(/liste=([a-z0-9]{20,40})/) || String(t || '').trim().match(/^([a-z0-9]{20,40})$/); return m ? m[1] : ''; };
  async function connect(c) {
    if (!db) {
      firebase.initializeApp(CFG); db = firebase.firestore();
      if (window.EMU) { firebase.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 8088); }
      await db.enablePersistence({ synchronizeTabs: true }).catch(() => { });
    }
    if (!firebase.auth().currentUser) { await new Promise(r => { const u = firebase.auth().onAuthStateChanged(() => { u(); r(); }); }); if (!firebase.auth().currentUser) await firebase.auth().signInAnonymously(); }
    col = db.collection('lists').doc(c).collection('items');
  }
  function start() { base = new Map(); ready = true; for (const [id, it] of docs()) base.set(id, encd(it)); bb = btDocs(); lb = lsSon(); if (!S.lsv) { S.last = 0; S.lsv = 1; } listen(); } // lsv: eski sürüm açıkken gelmiş alınacaklar kaçmasın diye bir kez baştan okunur
  /* ilk açılış */
  let mode = null;
  const page = h => { odaR('ev'); $('#gate').innerHTML = `${MRK}<div class="tk"><div class="main" style="display:block;padding:24px 20px 26px">${h[0]}</div>${h[1]}</div>${h[2] || ''}`; $('#gate').classList.add('on'); };
  const inp = (id, ph) => `<input class="fld gf" id="${id}" autocomplete="off" maxlength="${id === 'gn' ? 24 : 300}" placeholder="${ph}">`;
  function welcome() { mode = 'new'; page([`<h1>İkimiz</h1><p style="margin:10px 0 18px">Dizileriniz, bütçeniz ve alışveriş listeniz ikinizin telefonunda da hep aynı kalsın.</p>${inp('gn', 'Adın')}`, `<button class="stub" id="gb">Ortak liste kur</button>`, `<button class="btn w1" id="gj" style="margin-top:14px">Davet linkim var</button>`]); $('#gb').onclick = create; $('#gj').onclick = askLink; }
  function askLink() { page([`<h1>Davet linki</h1><p style="margin:10px 0 18px">Eşinden gelen linki buraya yapıştır.</p>${inp('gl', 'https://…')}`, `<button class="stub" id="gb">Listeyi aç</button>`, `<button class="btn w1" id="gx" style="margin-top:14px">Geri</button>`]); $('#gb').onclick = () => { const c = codeIn($('#gl').value); c ? join(c) : toast('Bu link bir davet linkine benzemiyor'); }; $('#gx').onclick = welcome; }
  const busy = on => { const b = $('#gb'); if (b) { b.disabled = on; b.style.opacity = on ? .5 : 1; } };
  const netErr = e => { console.warn(e && e.code, e && e.message); busy(false); toast('Bağlanamadım. İnterneti kontrol edip tekrar dene.'); };
  const enter = (c, me, n) => { S.code = c; S.me = me; S.n = n; S.last = 0; N.save(JSON.stringify(S)); history.replaceState(null, '', '#liste=' + c); $('#gate').classList.remove('on'); $('#gate').innerHTML = ''; start(); boot(); };
  const lim = p => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('zaman')), 20000))]);
  async function create() { const nm = $('#gn').value.trim(); if (!nm) return toast('Önce adını yaz'); busy(true); const c = code(); try { await lim(connect(c)); await lim(col.doc('_cfg').set({ n: { p1: nm }, _t: FV().serverTimestamp() })); enter(c, 'p1', { p1: nm }); setTimeout(() => sheet(`<h2>Listen hazır, ${esc(nm)}</h2><p class="mu" style="margin:8px 0 18px">Eşine davet linkini gönder. iPhone'da linki Safari'de açıp Paylaş menüsünden "Ana Ekrana Ekle" desin.</p><button class="btn p w1" data-a="invite">Davet linkini gönder</button><button class="btn w1" style="margin-top:10px" data-a="close">Sonra</button>`), 500); } catch (e) { netErr(e); } }
  async function join(c) {
    page([`<h1>İkimiz</h1><p style="margin:10px 0 4px">Açılıyor…</p>`, `<div class="stub">&nbsp;</div>`]); let n;
    try { await lim(connect(c)); const d = await lim(col.doc('_cfg').get({ source: 'server' })); if (!d.exists) { toast('Bu davet linki geçerli değil'); return welcome(); } n = d.data().n || {}; }
    catch (e) { page([`<h1>Bağlanamadım</h1><p style="margin:10px 0 4px">İnterneti kontrol edip tekrar dene.</p>`, `<button class="stub" id="gb">Tekrar dene</button>`]); $('#gb').onclick = () => join(c); return; }
    const K = Object.keys(n);
    page([`<h1>Sen kimsin?</h1><p style="margin:10px 0 16px">Puanların ve kendi listen adına göre ayrılır.</p>${K.map(k => `<button class="btn w1 gp" data-k="${k}">${esc(n[k])}</button>`).join('')}${K.length < 4 ? `<div style="margin-top:${K.length ? 14 : 0}px">${inp('gn', 'Listede yoksan adını yaz')}</div>` : ''}`, `<button class="stub" id="gb">Yeni kişi olarak katıl</button>`]);
    $$('.gp').forEach(b => b.onclick = () => enter(c, b.dataset.k, n));
    $('#gb').onclick = async () => { const nm = ($('#gn') || {}).value; if (!nm || !nm.trim()) return toast('Adını yaz ya da yukarıdan seç'); busy(true); let k = 1; while (n['p' + k]) k++; try { await lim(col.doc('_cfg').set({ n: { ['p' + k]: nm.trim() }, _t: FV().serverTimestamp() }, { merge: true })); enter(c, 'p' + k, { ...n, ['p' + k]: nm.trim() }); } catch (e) { netErr(e); } };
  }
  async function init() {
    const h = codeIn(location.hash);
    if (S.code && S.me && (!h || h === S.code)) { history.replaceState(null, '', '#liste=' + S.code); boot(); try { await connect(S.code); start(); } catch (e) { state = 'off'; setTimeout(init2, 8000); } return; }
    if (h) { if (S.code && S.code !== h) { S = wrap(blank()); btNorm(); } return join(h); }
    welcome();
  }
  async function init2() { try { await connect(S.code); start(); } catch (e) { setTimeout(init2, 20000); } }
  const text = () => state === 'on' ? (navigator.onLine ? 'Eşitleme açık, değişiklikler iki telefona da gider.' : 'İnternet yok, bağlanınca eşitlenecek.') : state === 'deny' ? 'Listeye erişim reddedildi.' : 'Bağlanıyor…';
  return { init, push, link, text, codeIn, undone };
})();
window.Sync = Sync;
/* yeni sürüm: sayfa boştayken kendini yeniler */
let verT = 0;
async function checkVer() { if (Date.now() - verT < 60000) return; verT = Date.now(); try { const v = (await (await fetch('surum.json?' + Date.now(), { cache: 'no-store' })).json()).v; if (v !== window.V && !pages.length && !shOn() && !$('#gate').classList.contains('on') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) { flush(); setTimeout(() => location.reload(), 400); } } catch (e) { } }
const _res = window.onResume; window.onResume = () => { _res(); checkVer(); };
setInterval(() => document.hidden || checkVer(), 600000);
window.addEventListener('hashchange', () => { const c = Sync.codeIn(location.hash); if (c && c !== S.code) location.reload(); });
Sync.init();
if ('serviceWorker' in navigator && !window.EMU) navigator.serviceWorker.register('sw.js').catch(() => { });
