'use strict';
/* Uygulamalar sekmesi ve ortak aylık bütçe. Tutarlar kuruş olarak tam sayı saklanır.
   g[id] = { t:'h'|'k' (harcama/kazanç), a:kuruş, c:kategori, n:not, d:'YYYY-AA-GG', p:kişi, ts, tk:taksit sayısı (a toplamdır), o:ilk taksit kaç ay sonra }
   s[id] = { t, n, c, p, g:ayın günü, v:{ 'YYYY-AA': o aydan itibaren kuruş }, x:{ 'YYYY-AA': sadece o ay, 0 = yok }, b:bittiği ay, ts }  sabitler; aylara yazılmaz, bEnt hesaplar
   kr[id] = { n, p, ks:kesim günü, so:son ödeme günü, lm:limit, a0:eklenirkenki borç, dt, kp:1 kapatıldı, ts }  kart; g ve s kayıtlarında kr = kart kimliği
   va[id] = { t:'v'|'b' (varlık/borç), n, k:kuruş, ts }   nk = { k:kuruş, d, ts } girilen nakit   lim = { kategori: kuruş } */
const HK = { market: 'Market', ev: 'Kira ve ev', fatura: 'Faturalar', ulasim: 'Ulaşım', yemek: 'Dışarıda yemek', giyim: 'Giyim', saglik: 'Sağlık', eglence: 'Eğlence', abonelik: 'Abonelik', borc: 'Kredi ve borç', hediye: 'Hediye', diger: 'Diğer' };
const KK = { maas: 'Maaş', prim: 'Prim ve ikramiye', ek: 'Ek gelir', diger: 'Diğer' };
const catN = e => (e.t === 'k' ? KK : HK)[e.c] || 'Diğer';
const HKI = { market: 'sepet', ev: 'ev', fatura: 'simsek', ulasim: 'otobus', yemek: 'catal', giyim: 'tisort', saglik: 'nabiz', eglence: 'misir', abonelik: 'abone', borc: 'banka', hediye: 'hediye', diger: 'nokta' }, KKI = { maas: 'canta', prim: 'madalya', ek: 'elpara', diger: 'nokta' };
const catI = e => (e.t === 'k' ? KKI : HKI)[e.c] || 'nokta';
const TLF = [0, 2].map(b => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: 2 })), sayi = k => TLF[k % 100 ? 1 : 0].format(Math.abs(k) / 100);
const tl = (k, sign) => (k < 0 ? '−' : sign && k ? '+' : '') + '₺' + sayi(k);
function para(s) { // "1.250,50", "1250.5", "1250" -> kuruş
  s = String(s || '').replace(/[^\d.,]/g, ''); if (!/\d/.test(s)) return 0;
  if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, ''); else if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.').replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Math.round(parseFloat(s) * 100); return n > 0 && n < 1e12 ? n : 0;
}
const yaz = k => k ? sayi(k) : '';
const ayNow = () => today().slice(0, 7);
const ayAdd = (a, n) => { const [y, m] = a.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); };
const ayAd = (a, o) => trt(new Date(a + '-01T12:00'), o || { month: 'long', year: 'numeric' });
const ayGun = a => { const [y, m] = a.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const B = { ay: ayNow(), sek: 'ay' };
const btNorm = () => { S.bt = { ...{ g: {}, lim: {}, s: {}, va: {}, kr: {}, nk: null }, ...(S.bt || {}) }; return S.bt; }; btNorm();
const gs = (a, b) => a < b ? -1 : a > b ? 1 : 0; // YYYY-AA-GG metinleri için, localeCompare'den çok daha hızlı
const raw = f => { const r = []; for (const id in S.bt.g) { const e = S.bt.g[id]; if (!f || f(e)) r.push({ ...e, id }); } return r.sort((x, y) => gs(y.d, x.d) || (y.ts || 0) - (x.ts || 0)); };
const gunlu = (ay, g) => ay + '-' + pad2(Math.min(Math.max(1, g || 1), ayGun(ay)));
const tkA = (e, i) => { const b = Math.floor(e.a / e.tk); return i ? b : e.a - b * (e.tk - 1); };
const tkAy = (e, i) => ayAdd(e.d.slice(0, 7), (e.o || 0) + i);
const tkGun = (e, i) => gunlu(tkAy(e, i), +e.d.slice(8));
function sabV(s, ay) { if (s.x && ay in s.x) return s.x[ay]; if (s.b && ay >= s.b) return 0; let r = 0, m = ''; for (const k in s.v) if (k <= ay && k > m) { m = k; r = s.v[k]; } return r; }
function bEnt(ay) { // bir ayın bütün hareketleri: elle girilenler + o aya düşen taksitler + sabitler
  const r = [];
  for (const id in S.bt.g) { const e = S.bt.g[id]; if (!e.tk) { if (e.d.slice(0, 7) === ay) r.push({ ...e, id }); continue; } const f = tkAy(e, 0), i = (+ay.slice(0, 4) - +f.slice(0, 4)) * 12 + +ay.slice(5) - +f.slice(5); if (i >= 0 && i < e.tk) r.push({ ...e, id, a: tkA(e, i), d: tkGun(e, i), no: i + 1 }); }
  for (const id in S.bt.s) { const s = S.bt.s[id], a = sabV(s, ay); if (a > 0) r.push({ id, sb: 1, t: s.t, a, c: s.c, n: s.n, p: s.p, d: gunlu(ay, s.g), ts: 0, ...(s.kr ? { kr: s.kr } : {}) }); }
  return r.sort((x, y) => gs(y.d, x.d) || (y.ts || 0) - (x.ts || 0));
}
const top2 = (l, t) => l.reduce((s, e) => s + (e.t === t ? e.a : 0), 0);
const kisi = p => p === 'o' ? 'Ortak' : S.n[p] || 'Ortak';
const bId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function gecen(ay) { // önceki en yakın ayın elle girilmiş kazançları, bu ayda henüz olmayanlar
  const l = raw(e => e.t === 'k' && e.d.slice(0, 7) < ay); if (!l.length) return []; const a = l[0].d.slice(0, 7), k = e => [e.c, e.p, norm(e.n)].join('|'), have = new Set(bEnt(ay).filter(e => e.t === 'k').map(k));
  return l.filter(e => e.d.slice(0, 7) === a && !have.has(k(e))).reverse();
}
/* kart: harcama kesim gününe göre bir ekstreye girer, nakitten son ödeme gününde düşer */
const kart = e => e.kr && S.bt.kr[e.kr] || null;
const kesim = (c, d) => { const a = d.slice(0, 7), k = gunlu(a, c.ks); return d <= k ? k : gunlu(ayAdd(a, 1), c.ks); };
const sonG = (c, d) => { const a = d.slice(0, 7), s = gunlu(a, c.so); return s > d ? s : gunlu(ayAdd(a, 1), c.so); }; // d'den sonraki ilk son ödeme günü
const odeG = e => { const c = kart(e); return c ? sonG(c, kesim(c, e.d)) : e.d; };
const kartL = () => Object.entries(S.bt.kr).map(e => ({ id: e[0], ...e[1] })).sort((a, b) => (a.p === S.me ? 0 : 1) - (b.p === S.me ? 0 : 1) || a.p.localeCompare(b.p) || a.ts - b.ts);
function kartOz() { // her kart: ödenmemiş borç, son ödeme günlerine göre dağılım, ileriki taksitler, bu ayki harcama
  const t = today(), ay = ayNow(), O = {}; kartL().forEach(c => { const o = O[c.id] = { c, borc: 0, ay: 0, gel: 0, gun: {} }; if (c.a0) { const g = sonG(c, c.dt); if (g > t) { o.borc += c.a0; o.gun[g] = { a: c.a0, k: c.dt }; } } });
  for (let i = -2; i <= 0; i++) for (const e of bEnt(ayAdd(ay, i))) { const o = O[e.kr]; if (!o) continue; if (!i) o.ay += e.a; if (e.d > t) continue; const g = odeG(e); if (g <= t) continue; o.borc += e.a; const k = kesim(o.c, e.d), z = o.gun[g] = o.gun[g] || { a: 0, k }; z.a += e.a; if (k > z.k) z.k = k; }
  taksitler().forEach(e => { if (O[e.kr]) O[e.kr].gel += e.kal; }); return O;
}
const ekstre = (id, ay) => { const c = S.bt.kr[id]; return [...bEnt(ay), ...bEnt(ayAdd(ay, -1))].filter(e => e.kr === id && kesim(c, e.d).slice(0, 7) === ay); };
function nakit() { // girilen tutar + o andan bugüne kadarki hareketler
  const n = S.bt.nk; if (!n) return null; const t = today(); let k = 0, h = 0, kk = 0;
  for (const c of kartL()) if (c.a0) { const g = sonG(c, c.dt); if (g <= t && g > n.d) kk += c.a0; }
  for (let a = ayAdd(n.d.slice(0, 7), -2); a <= t.slice(0, 7); a = ayAdd(a, 1)) for (const e of bEnt(a)) if (kart(e)) { const g = odeG(e); if (g <= t && g > n.d) kk += e.a; } else if (e.d <= t && (e.d > n.d || e.d === n.d && (e.ts || 0) > n.ts && !(e.no > 1))) e.t === 'k' ? k += e.a : h += e.a;
  return { k, h, kk, son: n.k + k - h - kk };
}
const nakdeGirer = e => { const n = S.bt.nk; return !!n && (e.d > n.d || e.d === n.d && (e.ts || 0) > n.ts && !(e.no > 1)); }; // nakit girildikten sonraki hareket mi
function nakitL() { // nakdi değiştiren her hareket, eskiden yeniye; kart harcamaları ekstre olarak tek satır
  const n = S.bt.nk; if (!n) return null; const t = today(), L = [], K = {}, koy = (id, g, a) => { if (g > t || g <= n.d) return; const k = g + id; K[k] = K[k] || { d: g, kid: id, a: 0 }; K[k].a -= a; };
  for (const c of kartL()) if (c.a0) koy(c.id, sonG(c, c.dt), c.a0);
  for (let a = ayAdd(n.d.slice(0, 7), -2); a <= t.slice(0, 7); a = ayAdd(a, 1)) for (const e of bEnt(a)) if (kart(e)) koy(e.kr, odeG(e), e.a); else if (e.d <= t && nakdeGirer(e)) L.push({ d: e.d, e, a: e.t === 'k' ? e.a : -e.a });
  L.push(...Object.values(K)); L.sort((x, y) => gs(x.d, y.d) || (x.e && x.e.ts || 0) - (y.e && y.e.ts || 0)); let s = n.k; L.forEach(x => { s += x.a; x.son = s; }); return L;
}
const taksitler = () => raw(e => e.tk).map(e => { const t = today(); let od = 0, kal = 0; for (let i = 0; i < e.tk; i++) if (tkGun(e, i) <= t) od++; else kal += tkA(e, i); return { ...e, od, kal }; });
function btMig() { // ilk sürümde "her ay var" işaretlenen harcamalar sabite dönüşür
  const G = {}; let c = 0; raw().filter(e => e.s).forEach(e => { const k = [e.t, e.c, e.p, norm(e.n)].join('|'); if (!G[k]) G[k] = e; });
  for (const k in G) { const e = G[k], id = 'm' + e.id; if (!S.bt.s[id]) { S.bt.s[id] = { t: e.t, n: e.n || catN(e), c: e.c, p: e.p, g: +e.d.slice(8), v: { [ayAdd(e.d.slice(0, 7), 1)]: e.a }, ts: e.ts || 1 }; c++; } }
  for (const id in S.bt.g) if (S.bt.g[id].s) { delete S.bt.g[id].s; c++; } if (c) { save(); refresh(); }
}

/* ---------- Sözler ---------- */
const kes = "’", gunI = g => g + kes + (g % 10 ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][g % 10] : { 10: 'u', 20: 'si', 30: 'u' }[g]); // 5'i
const gunDe = g => { const x = gunI(g); return x + (/[ıu]$/.test(x) ? 'nda' : 'nde'); }; // 5'inde
const gAy = d => { const x = new Date(d + 'T12:00'); return x.getDate() + ' ' + trt(x, { month: 'long' }); }, ayI = d => +d.slice(5, 7) - 1;
const tarDe = d => gAy(d) + kes + ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'][ayI(d)], tarDen = d => gAy(d) + kes + ['tan', 'tan', 'tan', 'dan', 'tan', 'dan', 'dan', 'tan', 'den', 'den', 'dan', 'tan'][ayI(d)];
const yilDe = y => y + kes + (y % 10 ? ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'][y % 10] : { 20: 'de', 30: 'da', 40: 'ta', 50: 'de' }[y % 100] || 'de'), ayDe = a => a.slice(0, 4) === ayNow().slice(0, 4) ? tarDe(a + '-01').replace(/^1 /, '') : ayAd(a, { month: 'long' }) + ' ' + yilDe(+a.slice(0, 4)); // Mart’ta, Mart 2027’de
const ayS = a => ayAd(a, a.slice(0, 4) === ayNow().slice(0, 4) ? { month: 'long' } : null); // bu yılsa yalnız ay adı
function okunus(k) { // tutarın yazıyla okunuşu: fazladan ya da eksik sıfır hemen fark edilsin
  const B = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const uc = n => { const y = Math.floor(n / 100); return [y ? (y > 1 ? B[y] + ' ' : '') + 'yüz' : '', O[Math.floor(n % 100 / 10)], B[n % 10]].filter(Boolean).join(' '); };
  let n = Math.floor(k / 100); const kr = k % 100, s = []; for (const [d, ad] of [[1e9, 'milyar'], [1e6, 'milyon'], [1e3, 'bin']]) { const q = Math.floor(n / d); if (q) { s.push(d === 1e3 && q === 1 ? ad : uc(q) + ' ' + ad); n %= d; } } if (n) s.push(uc(n));
  return [s.length ? s.join(' ') + ' lira' : '', kr ? uc(kr) + ' kuruş' : ''].filter(Boolean).join(' ');
}
function bicim(el, tur) { // yazarken binlik nokta koyar, imleci yerinde tutar
  const eski = el.dataset.o || '', v0 = el.value; if (tur === 'insertFromPaste' || tur === 'insertReplacementText' || v0.length - eski.length > 1) { el.value = el.dataset.o = yaz(para(v0)); return; }
  let v = v0, c = el.selectionStart == null ? v.length : el.selectionStart; const ekli = v.length > eski.length;
  if (!v0) el.dataset.b = ''; if (ekli && /[.,]/.test(v[c - 1] || '')) { if (!eski.includes(',')) el.dataset.y = v[c - 1]; if (eski.includes(',')) { v = v.slice(0, c - 1) + v.slice(c); c--; } else v = v.slice(0, c - 1) + ',' + v.slice(c); }
  const tut = x => x.replace(/[^\d,]/g, ''), sag = tut(v.slice(c)).length; let [t, o] = tut(v).split(',');
  if (o && o.length === 3 && t !== '0' && (t.length <= 3 || el.dataset.y === '.' && el.dataset.b)) { t += o; o = undefined; if (el.dataset.y === '.') el.dataset.b = 1; } /* üçüncü hane geldiyse ayraç binlikmiş */ if (o !== undefined) o = o.slice(0, 2); t = t.replace(/^0+(?=\d)/, '').slice(0, 9); if (!t && o !== undefined) t = '0';
  const y = t.replace(/\B(?=(\d{3})+$)/g, '.') + (o !== undefined ? ',' + o : ''); let p = y.length, n = 0; while (p > 0 && n < sag) { p--; if (y[p] !== '.') n++; } if (!ekli && y[p - 1] === '.') p--;
  el.value = el.dataset.o = y; try { el.setSelectionRange(p, p); } catch (e) { }
}

/* ---------- Bir kayıt neyi değiştirir ---------- */
function nakde(e) { // bu kaydın elinizdeki nakde etkisi, tek cümle
  const n = S.bt.nk, t = today(), c = e.t === 'h' && kart(e), ilk = e.tk ? { ...e, d: tkGun(e, 0), no: 1 } : e;
  if (c) { const g = odeG(ilk); return e.tk ? `Taksitler ${c.n} ekstrelerine girer, ilki ${tarDe(g)} ödenir.` : g > t ? `Nakit şimdi değişmez. ${tarDe(g)} ${c.n} ekstresiyle ödenir.` : `${c.n} ekstresiyle ${tarDe(g)} ödenmiş sayılır.`; }
  if (!n) return 'Nakit girilmedi, o yüzden elinizdeki para hesaplanmıyor.';
  if (ilk.d > t) return `Nakit ${tarDe(ilk.d)} değişir.`; if (nakdeGirer(ilk)) return e.t === 'k' ? 'Nakde eklendi.' : 'Nakitten düştü.';
  return ilk.d < n.d ? `Nakit değişmez, çünkü bu tarih nakdi girdiğin ${tarDen(n.d)} önce.` : 'Nakit değişmez, çünkü bu kayıt nakdi girmenden önce yapıldı.';
}
const olc = ay => { const l = bEnt(ay), n = nakit(); return { ay, k: top2(l, 'k'), h: top2(l, 'h'), n: n && n.son, b: Object.fromEntries(Object.entries(kartOz()).map(([i, z]) => [i, z.borc])) }; };
const fark = (ad, a, b) => a === b ? '' : `<div><span>${ad}</span><s>${tl(a)}</s>${ic('oksag')}<b>${tl(b)}</b></div>`;
function etki(o, e) { // kayıttan sonra: ne neydi, ne oldu
  const y = olc(o.ay), ad = ayS(o.ay); let h = o.k || y.k ? fark(ad + ' ayından kalan', o.k - o.h, y.k - y.h) : fark(ad + ' gideri', o.h, y.h);
  for (const i in y.b) if (S.bt.kr[i]) h += fark(esc(S.bt.kr[i].n) + ' borcu', o.b[i] || 0, y.b[i]);
  if (o.n !== null && y.n !== null) h += fark('Elinizdeki nakit', o.n, y.n); if (e && y.n === o.n) h += `<p>${esc(nakde(e))}</p>`; return h;
}
const dene = (k, id, v, f) => { const vardi = id in S.bt[k], o = S.bt[k][id]; S.bt[k][id] = v; try { return f(); } finally { if (vardi) S.bt[k][id] = o; else delete S.bt[k][id]; } }; // kaydetmeden sonucu görmek için

/* ---------- Uygulamalar: her biri bir oda, içinde kendi kâğıdı ---------- */
const WM = '<span class="wm" role="img" aria-label="İkimiz"><span style="--n:var(--p1)">I</span>k<span style="--n:var(--p2)">ı</span>m<span style="--n:var(--sar)">ı</span>z</span>';
const tlK = k => tl(Math.abs(k) >= 1e6 ? Math.trunc(k / 100) * 100 : k); // küçük kâğıtta büyük tutarın kuruşu yazılmaz
function rApps() {
  const l = bEnt(ayNow()), k = top2(l, 'k'), h = top2(l, 'h'), nk = nakit(), Z = Object.values(S.sp.b || {}).filter(i => i.type === 'series' && i.st === 'doing' && nextEp(i) && aired(nextEp(i), i)).sort((a, b) => (b.act || 0) - (a.act || 0)), d = Z[0], e = d && nextEp(d), son = d || Object.values(S.sp.b || {}).sort((a, b) => (b.act || 0) - (a.act || 0))[0], A_ = lsKal(), kal = k || !nk ? k - h : nk.son;
  const oda = (a, o, ad, s, es) => `<button class="app" data-oda="${o}" data-a="${a}"><span class="bc">${ad}</span><span class="dr">${s}</span>${es}</button>`, kim = [S.me, ...others()].map(p => S.n[p]).filter(Boolean);
  return `<div class="pad"><div class="row"><div class="sp"><h1>${WM}</h1></div><button class="ib" data-a="settings" aria-label="Ayarlar" style="margin-right:-10px">${ic('gear')}</button></div>${kim.length ? `<div class="row" style="gap:8px;margin-top:10px;font-weight:600">${kim.length > 1 ? kb('o') : kb(S.me)}${esc(kim.join(' ve '))}</div>` : ''}<div class="apps">
  ${oda('izle', 'film', 'Film ve dizi', d ? (Z.length > 1 ? Z.length + ' dizide sıradaki bölüm hazır' : 'Sıradaki bölüm hazır') : 'İzledikleriniz ve sırada bekleyenler', `<span class="es mbi">${ps(son || { id: '', title: 'Sırada ne var?', type: 'movie' }, { nomk: 1 })}<span>${e ? `<small>Sezon</small><b>${e[0]}</b><small style="margin-top:6px">Bölüm</small><b>${e[1]}</b>` : '<b class="ss">Sen<br>seç</b>'}</span></span>`)}
  ${oda('butce', 'butce', 'Bütçe', k ? `Bu aydan ${tlK(k - h)} kalıyor` : h ? `Bu ay ${tlK(h)} gider var` : 'Kazanç, harcama, kart, nakit', `<span class="es mfi"><span>Kazanç<i>${tlK(k)}</i></span><span>Gider<i>${tlK(-h)}</i></span><hr>${k || !nk ? 'Kalan' : 'Nakit'}<b class="${tlK(kal).length > 8 ? 'uz' : ''}">${tlK(kal)}</b></span>`)}
  ${oda('saglik', 'saglik', 'Sağlık', 'Beslenme, takviye ve tahlil notları', '<span class="es mno"><span>Bağırsak</span><span>Tiroid</span><span>Beslenme</span><span>Takviyeler</span></span>')}
  ${oda('liste', 'liste', 'Alınacaklar', A_.length ? lsSay(A_.length) + ' alınacak' : 'Ortak alışveriş listeniz', `<span class="es mli">${A_.length ? A_.slice(0, 5).map(x => `<span style="--k:${lsInk(x.p)}"><i></i><span class="el">${esc(lsAd(x))}</span></span>`).join('') : '<span class="nl">Ne lazım?</span><span></span><span></span><span></span>'}</span>`)}</div></div>`;
}

/* ---------- Bütçe ---------- */
const NAVB = [['ay', 'Bu ay', 'fis'], ['sabit', 'Düzenli', 'takvim'], ['kart', 'Kartlar', 'kart'], ['bilanco', 'Bilanço', 'terazi']], navB = () => B.sek === 'taksit' ? 'sabit' : B.sek;
const bas = h => `<div class="pad"><h1>${h}</h1></div>`, duz = () => bas('Düzenli ödemeler') + `<div class="seg" style="margin:6px 0 0">${[['sabit', 'Her ay'], ['taksit', 'Taksitler']].map(x => `<button data-a="bSek" data-x="${x[0]}" class="${B.sek === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
let bAyS = ayNow(); // ay değişince yeni aya geç
const rButce = () => { if (bAyS !== ayNow()) B.ay = bAyS = ayNow(); return { ay: rAy, sabit: rSabit, taksit: rTaksit, kart: rKartlar, bilanco: rBil }[B.sek](); };
const bUst = () => { $('#t-butce').scrollTop = 0; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && tab === 'butce' && !pages.length && !shOn()) draw(); });
const rozet = e => (e.no ? `<i class="rz">${e.no}/${e.tk} taksit</i>` : '') + (e.sb ? '<i class="rz">her ay</i>' : '') + (e.t === 'h' && kart(e) ? `<i class="rz" style="--k:${pk(kart(e).p)}">${ic('kart')}${esc(kart(e).n)}</i>` : '');
const acE = e => e.kid ? `data-a="bKrA" data-x="${e.kid}"` : `data-a="${e.sb ? 'bTekAy' : 'bDuz'}" data-x="${e.id}" data-v="${e.d.slice(0, 7)}"`;
const isim = e => esc(e.kid ? e.n + ' ekstresi' : e.n || catN(e)), tutS = e => tl(e.t === 'k' ? e.a : -e.a, e.t === 'k');
const tasE = e => `<span class="ta ${e.t === 'k' ? 'gk' : ''}">${ic(e.kid ? 'kart' : catI(e))}${kb(e.p)}</span>`;
const satir = (e, sol, alt = '') => `<button class="hr" ${acE(e)}>${sol || tasE(e)}<span class="sp"><span class="ad el">${isim(e)}</span><span class="alt">${alt}${e.n && !e.kid && !sol ? esc(catN(e)) : ''}${rozet(e)}</span><span class="gz">${esc(kisi(e.p))}</span></span><b class="${e.t === 'k' ? 'gel' : ''}">${tutS(e)}</b></button>`;
const gunlere = l => { let g = ''; return l.map(e => (e.d !== g ? `<div class="gun pad"><span>${(g = e.d) === today() ? 'Bugün' : fdate(e.d)}</span></div>` : '') + satir(e)).join(''); };
const gunT = (d, ya) => `<span class="gt ${ya ? 'ya' : ''}"><b>${+d.slice(8)}</b>${trt(new Date(d + 'T12:00'), { month: 'short' })}</span>`;
const kalB = k => `<div class="kal ${k < 0 ? 'ek' : ''} ${tl(k).length > 11 ? 'uz' : ''}">${tl(k)}</div>`;

/* fişteki toplam satırı: dokununca içindeki kayıtlar açılır */
const AC = new Set();
function fisS(id, ad, l, t) {
  const top_ = l.reduce((s, e) => s + e.a, 0), ac = AC.has(id) && l.length; l = [...l].sort((a, b) => a.d.localeCompare(b.d));
  return `<button class="fs ${ac ? 'ac' : ''}" data-a="bAc" data-x="${id}" ${l.length ? '' : 'disabled'} aria-expanded="${!!ac}"><span class="sp">${ad}${l.length ? `<i class="adet">${l.length} kayıt</i>` : ''}</span><b class="${t === 'k' && top_ ? 'gelir' : ''}">${tl(t === 'k' ? top_ : -top_, t === 'k' && top_)}</b>${l.length ? ic('asagi') : '<span class="bos"></span>'}</button>${ac ? `<div class="fi">${l.map(e => `<button ${acE(e)}><span class="g">${+e.d.slice(8)} ${trt(new Date(e.d + 'T12:00'), { month: 'short' })}</span><span class="sp el">${isim(e)}</span><b>${tl(e.a)}</b></button>`).join('')}</div>` : ''}`;
}
const kurulum = () => { const l = bEnt(ayNow()); return [
  ['Bu ayın kazançları', top2(l, 'k') > 0, 'bBas', '', 'Maaşlar ve ek gelirler'], ['Elinizdeki nakit', !!S.bt.nk, 'bNak', '', 'Cüzdanda ve hesapta şu an ne var?'],
  ['Her ay ödenenler', Object.values(S.bt.s).some(s => s.t === 'h'), 'bSabE', '', 'Kira, aidat, internet, kredi'], ['Kredi kartları', kartL().length > 0, 'bKrE', '', 'Adı, kesim ve son ödeme günü yeter']]; };
const adimS = (x, i) => `<button class="adm ${x[1] ? 'ok' : ''}" ${x[1] ? 'disabled' : `data-a="${x[2]}"`}><span class="no">${x[1] ? ic('tick') : i + 1}</span><span class="sp"><span class="ad">${x[0]}</span>${x[1] ? '' : `<span class="mu sm">${x[4]}</span>`}</span>${x[1] ? '' : ic('plus')}</button>`;

function rAy() {
  const ay = B.ay, l = bEnt(ay), G = l.filter(e => e.t === 'k'), H = l.filter(e => e.t === 'h'), k = top2(l, 'k'), h = top2(l, 'h'), kal = k - h, simdi = ay === ayNow(), gecti = ay < ayNow(), t = today(), gun = simdi ? ayGun(ay) - +t.slice(8) + 1 : 0, ad = ayAd(ay, { month: 'long' });
  const bek = simdi ? l.filter(e => e.d > t) : [], bekH = top2(bek, 'h'), ol = simdi ? l.filter(e => e.d <= t) : l, ks = [], O = simdi ? kartOz() : {}, nk = nakit(); if (simdi) { const sn = iso(new Date(Date.now() + 15 * 864e5)); Object.entries(O).forEach(([id, z]) => Object.entries(z.gun).forEach(([g, y]) => { if (g <= sn || g.slice(0, 7) === ay) ks.push({ kid: id, d: g, a: y.a, n: z.c.n, ac: y.k >= t && y.k !== z.c.dt, p: z.c.p, t: 'h' }); })); }
  const not = []; if (!k) not.push(h ? 'Kazancı girince aydan ne kaldığını da gösterir.' : 'Bu ay henüz kayıt yok.'); else if (kal < 0) not.push(`Giderler kazancı ${tl(-kal)} aşıyor.`); else if (simdi) not.push(gun > 1 ? `Ay sonuna bugünle birlikte ${gun} gün var, gün başına ${tl(Math.floor(kal / gun / 100) * 100)} düşüyor.` : 'Ayın son günü.'); if (k && bekH) not.push(`Günü gelmeyen ${tl(bekH)} da düşüldü.`);
  let o = `<div class="pad"><div class="fis" style="margin-top:0"><div class="fb"><button class="ib" data-a="bAy" data-v="-1" aria-label="Önceki ay">${ic('back')}</button><h2>${ayAd(ay)}</h2><button class="ib" data-a="bAy" data-v="1" aria-label="Sonraki ay">${ic('next')}</button></div>
  ${fisS('k', 'Kazanç', G, 'k')}${fisS('s', 'Her ay ödenen', H.filter(e => e.sb), 'h')}${fisS('t', 'Taksitler', H.filter(e => e.no), 'h')}${fisS('d', 'Diğer harcama', H.filter(e => !e.sb && !e.no), 'h')}<hr>
  <div class="ktx">${k ? `${ad} ayından ${gecti ? 'kalan' : simdi ? 'kalan' : 'kalacak'}` : `${ad} gideri`}</div>${kalB(k ? kal : h)}${k ? `<div class="pr" role="img" aria-label="Kazancın yüzde ${Math.round(h / k * 100)} kadarı gider"><b class="${h > k ? 'cok' : ''}" style="width:${Math.min(100, h / k * 100)}%"></b></div>` : ''}${not.length ? `<p class="not">${not.join(' ')}</p>` : ''}</div>
  <div class="row" style="margin-top:14px;gap:10px"><button class="btn p sp" data-a="bEkle" data-x="h">${ic('plus')}Harcama ekle</button><button class="btn sp" data-a="bEkle" data-x="k">${ic('plus')}Kazanç ekle</button></div>`;
  if (simdi) {
    const kr = kartL().filter(c => !c.kp || O[c.id].borc), kb_ = Object.values(O).reduce((s, z) => s + z.borc, 0), uz = x => tl(x).length > 11 ? 'uz' : '';
    const U = kontrol(), A1 = kurulum(), ek = A1.filter(x => !x[1]), kutu = ek.length && !(S.gz || {}).kur;
    if (nk || kr.length || !kutu) o += `<div class="iki2">${!nk && kutu ? '' : `<button class="kt2" data-a="${nk ? 'bNakP' : 'bNak'}"><span>Elinizdeki nakit${ic('next')}</span>${nk ? `<b class="${nk.son < 0 ? 'asim' : ''} ${uz(nk.son)}">${tl(nk.son)}</b>` : '<b class="k">Tutarı gir, takip başlasın</b>'}</button>`}${kr.length ? `<button class="kt2" data-a="bSek" data-x="kart"><span>Kart borcu${ic('next')}</span><b class="${uz(kb_)}">${tl(kb_)}</b></button>` : ''}</div>`;
    if (kutu) o += `<div class="kutu"><div class="row"><b class="sp" style="font-size:17px">${ek.length === A1.length ? 'Dört adımda başlayın' : `${A1.length - ek.length} adım tamam, ${ek.length} kaldı`}</b><button class="more" data-a="bGz" data-x="kur" style="font-size:14px">Gizle</button></div>${A1.map(adimS).join('')}</div>`;
    if (l.length || nk) o += `<button class="dur ${U.length ? 'bak' : ''}" data-a="bKnt">${ic(U.length ? 'uyari' : 'tamam')}<span class="sp">${U.length ? `<b>${U.length} kayda bakman iyi olur</b>İki kez yazılmış ya da yanlış olabilir` : '<b>Hesap tutuyor</b>Nasıl hesaplandığını gör'}</span>${ic('next')}</button>`;
  } else if (!k && ay >= ayAdd(ayNow(), -1)) o += `<button class="warn" data-a="bBas">${ic('elpara')}<div class="sp"><b>${ad} kazançlarını gir</b><div class="mu sm">${gecen(ay).length ? 'Geçen aydan hazır gelir, değişeni düzeltirsin' : 'İkinizin kazancını tek seferde yazın'}</div></div>${ic('next')}</button>`;
  o += '</div>';
  if (bek.length || ks.length) o += sec('Sıradaki ödemeler', [...bek, ...ks].sort((x, y) => x.d.localeCompare(y.d)).map(e => satir(e, gunT(e.d, ndays(e.d) < 4), `<span>${ndays(e.d) < 15 ? inDays(e.d) : ndays(e.d) + ' gün sonra'}</span>${e.ac ? '<i class="rz">kesilmedi</i>' : ''}`)).join(''));
  if (h) {
    const c = {}, say = {}; H.forEach(e => { c[e.c] = (c[e.c] || 0) + e.a; say[e.c] = (say[e.c] || 0) + 1; }); Object.keys(S.bt.lim).forEach(x => { if (S.bt.lim[x] && !c[x]) c[x] = 0; }); const C = Object.entries(c).sort((a, b) => b[1] - a[1]), mx = C[0][1] || 1;
    o += sec('Nereye gitti', `<div class="pad">${C.map(([x, a]) => { const m = S.bt.lim[x], as = m && a > m; return `<button class="kt" data-a="bKat" data-x="${x}"><span class="ta">${ic(HKI[x] || 'nokta')}</span><span class="sp"><span class="row" style="gap:8px"><span class="sp el" style="font-weight:600">${HK[x] || 'Diğer'}</span><b class="${as ? 'asim' : ''}">${tl(a)}</b></span><span class="pr" style="display:block"><b class="${as ? 'as' : m ? 'lim' : ''}" style="width:${Math.min(100, a / (m || mx) * 100)}%"></b></span>${m ? `<span class="sm ${as ? 'asim' : 'mu'}" style="display:block;margin-top:5px">${as ? `Limiti ${tl(a - m)} aştı` : `Limit ${tl(m)}, ${tl(m - a)} kaldı`}</span>` : ''}</span></button>`; }).join('')}</div>`);
    const P = {}; H.forEach(e => { const p = S.n[e.p] ? e.p : 'o'; P[p] = (P[p] || 0) + e.a; }); const sr = Object.keys(S.n).sort(), Pl = [sr[0], 'o', ...sr.slice(1)].filter(p => P[p]).map(p => [p, P[p]]);
    if (Pl.length > 1) o += sec('Kim harcadı', `<div class="pad"><div class="pay">${Pl.map(([p, a]) => `<b style="flex:${a};--k:${p === 'o' ? 'repeating-linear-gradient(115deg,var(--p1) 0 7px,var(--p2) 7px 14px)' : pk(p)}"></b>`).join('')}</div><div class="pyl">${Pl.map(([p, a]) => `<div><span>${kb(p)}${esc(kisi(p))}</span><b>${tl(a)}</b></div>`).join('')}</div></div>`);
    if (simdi) { const g = t.slice(8), ge = top2(bEnt(ayAdd(ay, -1)).filter(e => e.d.slice(8) <= g), 'h'), bu = top2(ol, 'h'); if (ge && bu !== ge) o += `<p class="pad mu sm" style="margin-top:14px">Geçen ay bugüne kadar ${tl(ge)} harcanmıştı, bu ay ${tl(Math.abs(bu - ge))} daha ${bu > ge ? 'fazla' : 'az'}.</p>`; }
  }
  if (ol.length) o += sec('Hareketler', gunlere(ol));
  const A6 = Array.from({ length: 6 }, (_, i) => ayAdd(ay, i - 5)).map(a => { const x = bEnt(a); return [a, top2(x, 'k'), top2(x, 'h')]; });
  if (A6.filter(x => x[1] || x[2]).length > 1) { const mx = Math.max(...A6.map(x => Math.max(x[1], x[2]))); o += sec('Son 6 ay', `<div class="pad"><div class="mu sm"><span class="lj" style="--k:var(--gel)"></span>Kazanç <span class="lj" style="--k:var(--git);margin-left:14px"></span>Gider</div><div class="bars cift">${A6.map(x => `<div><span><b class="kz" style="height:${x[1] / mx * 88}px"></b><b class="hc" style="height:${x[2] / mx * 88}px"></b></span>${ayAd(x[0], { month: 'short' })}</div>`).join('')}</div></div>`); }
  if (l.length) o += `<div class="pad" style="margin-top:28px"><button class="btn c w1" data-a="bCsv">${ic('save')}Bu ayı Excel için indir</button></div>`;
  return o;
}

/* ---------- Kontrol: çelişen ya da yanlış olabilecek kayıtlar ---------- */
function kontrol() {
  const U = [], ay = ayNow(), nk = nakit(), koy = (id, h, m, b, y) => { if (!(S.gz || {})[id]) U.push({ id, h, m, b, y }); }, hz = new Map(), nr = s => { if (!s) return ''; let x = hz.get(s); if (x === undefined) hz.set(s, x = norm(s)); return x; }, ayni = (a, b) => { const x = nr(a.n), y = nr(b.n); return !!x && !!y && (x === y || x.length > 3 && y.includes(x) || y.length > 3 && x.includes(y)); };
  for (const a of [ayAdd(ay, -1), ay, ayAdd(ay, 1)]) { const l = bEnt(a), el = l.filter(e => !e.sb && !e.no); l.filter(e => e.sb).forEach(s => el.forEach(e => {
    if (e.t !== s.t || !(e.a === s.a && e.c === s.c || ayni(e, s) || e.t === 'k' && e.c === 'maas' && s.c === 'maas' && e.p === s.p)) return;
    koy('s' + s.id + e.id, `${isim(s)} iki kez sayılıyor`, `${ayAd(a)} için hem “her ay” listesinde (${tl(s.a)}) hem tek tek girilenlerde (${tl(e.a)}) var. Birini silersen toplam düzelir.`, ['Tek girileni sil', 'bKsil', e.id], 'İkisi de doğru'); })); }
  const bs2 = ayAdd(ay, -2), M = raw(e => !e.tk && e.d >= bs2), gbm = new Map(), gb = d => { let x = gbm.get(d); if (x === undefined) gbm.set(d, x = Math.round(new Date(d + 'T12:00') / 864e5)); return x; };
  M.forEach((e, i) => M.slice(i + 1).forEach(z => { if (e.t === z.t && e.a === z.a && e.c === z.c && e.a >= 5000 && Math.abs(gb(e.d) - gb(z.d)) < 2 && (e.p !== z.p || nr(e.n) === nr(z.n) || !e.n || !z.n)) koy('c' + [e.id, z.id].sort().join(''), `${esc(catN(e))} ${tl(e.a)} iki kez girilmiş olabilir`, `${gAy(z.d)}: ${isim(z)}, ${esc(kisi(z.p))}. ${gAy(e.d)}: ${isim(e)}, ${esc(kisi(e.p))}. Aynı alışverişi ikiniz de yazmış olabilirsiniz.`, ['Sonrakini sil', 'bKsil', (e.ts || 0) >= (z.ts || 0) ? e.id : z.id], 'İkisi de doğru'); }));
  raw(e => e.tk).forEach(e => M.forEach(z => { if (z.t === 'h' && Math.abs(gb(e.d) - gb(z.d)) < 10 && (z.a === e.a || ayni(e, z))) koy('t' + e.id + z.id, `${isim(e)} hem taksitli hem tek çekim`, `Taksitli kayıt ${tl(e.a)}, ayrıca ${tarDe(z.d)} ${tl(z.a)} tek harcama var. Aynı alışverişse tek olanı sil.`, ['Tek harcamayı sil', 'bKsil', z.id], 'İkisi de doğru'); }));
  M.forEach(e => { if (e.t !== 'h' || !['market', 'yemek', 'ulasim', 'fatura', 'eglence', 'abonelik'].includes(e.c) || e.a < 1000000) return; const D = raw(z => z.t === 'h' && z.c === e.c).filter(z => z.id !== e.id).map(z => z.a).sort((a, b) => a - b); if (D.length > 2 && e.a > D[D.length >> 1] * 9) koy('b' + e.id + e.a, `${esc(catN(e))} ${tl(e.a)} fazla görünüyor`, `Aynı türdeki diğer harcamalar ${tl(D[D.length >> 1])} civarında. Fazladan sıfır yazılmış olabilir.`, ['Kaydı aç', 'bDuz', e.id], 'Tutar doğru'); });
  raw(e => e.ts > 1e12 && !e.tk).forEach(e => { if (Math.abs(gb(e.d) - Math.round(e.ts / 864e5)) > 300) koy('y' + e.id + e.d, `${isim(e)} ${e.d.slice(0, 4)} yılına yazılmış`, `Tarihi ${gAy(e.d)} ${e.d.slice(0, 4)}. Yıl yanlış seçilmiş olabilir.`, ['Kaydı aç', 'bDuz', e.id], 'Tarih doğru'); });
  kartL().filter(c => !c.kp).forEach(c => { const k = gunlu(ay, c.ks), g = Math.round((new Date(sonG(c, k) + 'T12:00') - new Date(k + 'T12:00')) / 864e5); if (g < 7 || g > 20) koy('k' + c.id + c.ks + '.' + c.so, `${esc(c.n)} kartının günlerine bak`, `Kesim ayın ${gunI(c.ks)}, son ödeme ${gunI(c.so)} yazıyor, arada ${g} gün var. Bankalarda bu ara çoğunlukla 10 gündür.`, ['Kartı düzenle', 'bKrD', c.id], 'Günler doğru'); });
  Object.entries(S.bt.va).filter(x => x[1].t === 'b').forEach(([id, v]) => { const x = kartL().find(c => ayni(c, v)) || taksitler().find(e => e.kal && ayni(e, v)); if (x) koy('v' + id, `${esc(v.n)} borcu iki kez sayılıyor`, `Bilanço’daki borçlarda ${tl(v.k)} yazıyor, ama aynı borç ${x.tk ? 'taksitlerde' : 'kartlarda'} da var. Oradaki kendiliğinden hesaplanıyor, buradakini silebilirsin.`, ['Borçlardan sil', 'bVarS', id], 'Ayrı borç'); });
  if (nk && nk.son < 0) koy('n' + S.bt.nk.ts, 'Nakit eksiye düştü', `Hesaba göre elinizde ${tl(nk.son)} var. Girilmemiş bir kazanç olabilir ya da nakit tutarı eskimiştir.`, ['Gerçek tutarı yaz', 'bNak', ''], 'Böyle doğru');
  else if (nk && gb(today()) - gb(S.bt.nk.d) > 45) koy('e' + ay, 'Nakdi bir kez daha say', `Tutarı ${tarDe(S.bt.nk.d)} girmiştin. Unutulan küçük harcamalar birikmiş olabilir.`, ['Gerçek tutarı yaz', 'bNak', ''], 'Sonra');
  return U;
}
function rKontrol() {
  const U = kontrol(), ay = ayNow(), l = bEnt(ay), k = top2(l, 'k'), h = top2(l, 'h'), n = nakit(), O = kartOz(), kb_ = Object.values(O).reduce((s, z) => s + z.borc, 0), tk = taksitler(), kt = tk.reduce((s, e) => s + e.kal, 0), H = l.filter(e => e.t === 'h'), sb = Object.values(S.bt.s), say = (a, b) => a ? a + ' ' + b : '', T_ = (x, f) => H.filter(f).reduce((s, e) => s + e.a, 0);
  const d = (a, b, c = '') => `<div class="${c}"><span>${a}</span><b>${b}</b></div>`, ay1 = ayS(ay);
  const env = (ad, ac, i, a, x = '') => `<button class="hr" data-a="${a}" data-x="${x}"><span class="ta">${ic(i)}</span><span class="sp"><span class="ad">${ad}</span><span class="alt">${ac || 'Henüz girilmedi'}</span></span>${ic(ac ? 'next' : 'plus')}</button>`;
  return bar('Hesap kontrolü') + (U.length ? `<div class="pad"><h2 style="margin-top:8px">Bakman iyi olur</h2>${U.map(u => `<div class="kutu"><b style="font-size:17px">${u.h}</b><p class="mu" style="margin-top:6px;font-size:15px">${u.m}</p><div class="row" style="margin:14px 0 8px;gap:10px"><button class="btn p s sp" data-a="${u.b[1]}" data-x="${u.b[2]}">${u.b[0]}</button><button class="btn s sp" data-a="bGz" data-x="${u.id}">${u.y}</button></div></div>`).join('')}</div>` : `<div class="pad"><div class="dur" style="margin-top:8px">${ic('tamam')}<span class="sp"><b>Çelişen kayıt yok</b>İki kez yazılmış ya da tarihi, tutarı şüpheli bir kayıt bulunmadı</span></div></div>`)
  + sec('Rakamlar nasıl çıkıyor', `<div class="pad"><div class="fis dnk" style="margin-top:0"><b>${ay1} ayından kalan</b>${d('Kazanç', tl(k, 1))}${d('Her ay ödenen', tl(-T_(0, e => e.sb)))}${d('Taksitler', tl(-T_(0, e => e.no)))}${d('Diğer harcama', tl(-T_(0, e => !e.sb && !e.no)))}${d('Kalan', tl(k - h), 'tp')}<p class="not" style="margin-top:6px">Ayın bütün giderleri düşülür: kartla yapılanlar da, günü gelmeyenler de.</p></div>
  ${n ? `<div class="fis dnk"><b>Elinizdeki nakit</b>${d(`${gAy(S.bt.nk.d)} girilen`, tl(S.bt.nk.k))}${d('Sonra gelen kazanç', tl(n.k, 1))}${d('Sonra yapılan nakit harcama', tl(-n.h))}${d('Ödenen kart ekstreleri', tl(-n.kk))}${d('Şimdi', tl(n.son), 'tp')}<p class="not" style="margin-top:6px">Kart harcaması burada son ödeme gününde düşer. Bu yüzden iki rakam aynı olmaz.</p></div><button class="btn c w1" style="margin-top:12px" data-a="bNakP">Nakit hareketlerini tek tek gör</button>` : ''}</div>`)
  + sec('Kayıtlı olanlar', env('Bu ayın kazançları', k ? `${say(l.filter(e => e.t === 'k').length, 'kayıt')}, ${tl(k)}` : '', 'canta', k ? 'bGor' : 'bBas', 'k') + env('Elinizdeki nakit', n ? `${gAy(S.bt.nk.d)} girildi` : '', 'para', n ? 'bNakP' : 'bNak') + env('Her ay ödenenler', sb.length ? say(sb.length, 'kayıt') : '', 'takvim', sb.length ? 'bSek' : 'bSabE', 'sabit') + env('Taksitler', tk.length ? `${say(tk.filter(e => e.kal).length || '0', 'devam ediyor')}, kalan ${tl(kt)}` : '', 'dilim', 'bSek', 'taksit') + env('Kredi kartları', kartL().length ? `${say(kartL().length, 'kart')}, borç ${tl(kb_)}` : '', 'kart', kartL().length ? 'bSek' : 'bKrE', 'kart') + env('Bu ay tek tek girilen harcamalar', say(H.filter(e => !e.sb && !e.no).length, 'kayıt'), 'sepet', H.some(e => !e.sb && !e.no) ? 'bGor' : 'bEkle', H.some(e => !e.sb && !e.no) ? 'd' : 'h'));
}
function rNakit() { // nakit defteri
  const n = S.bt.nk, L = nakitL(); if (!n) return bar('Elinizdeki nakit') + empty('Nakit girilmedi', 'Cüzdanda ve hesapta ne olduğunu bir kez yaz, sonrası kendiliğinden hesaplanır.', '<button class="btn p" data-a="bNak">Nakit gir</button>');
  const son = L.length ? L[L.length - 1].son : n.k, kb_ = Object.values(kartOz()).reduce((s, z) => s + z.borc, 0), dis = raw().filter(e => !(e.t === 'h' && kart(e)) && (e.ts || 0) > n.ts && !e.tk && e.d <= today() && !nakdeGirer(e));
  return bar('Elinizdeki nakit') + `<div class="pad"><div class="fis" style="margin-top:6px"><div class="ktx">Hesaba göre şu an</div>${kalB(son)}<p class="not">Cüzdandaki ve hesaptaki parayla tutmuyorsa gerçek tutarı yaz, buradan devam eder.</p></div><button class="btn p w1" style="margin-top:14px" data-a="bNak">${ic('pen')}Gerçek tutarı yaz</button></div>`
  + sec('Nakdi değiştirenler', [...L].reverse().map(x => { const e = x.e || { kid: x.kid, n: S.bt.kr[x.kid].n, p: S.bt.kr[x.kid].p, t: 'h' }; return `<button class="lg" ${acE({ ...e, d: x.d })}>${tasE(e)}<span class="sp"><span class="ad el">${isim(e)}</span><span class="mu sm">${fdate(x.d)}</span></span><span class="sg"><b class="${x.a > 0 ? 'gel' : ''}">${tl(x.a, 1)}</b><span>${tl(x.son)} kaldı</span></span></button>`; }).join('') + `<div class="lg"><span class="ta">${ic('para')}</span><span class="sp"><span class="ad">Girilen nakit</span><span class="mu sm">${fdate(n.d)}</span></span><span class="sg"><b>${tl(n.k)}</b><span>başlangıç</span></span></div>`)
  + (kb_ || dis.length ? sec('Buna dahil olmayanlar', `${kb_ ? `<button class="hr" data-a="bSek" data-x="kart"><span class="ta">${ic('kart')}</span><span class="sp"><span class="ad">Kart borcu</span><span class="alt">Son ödeme günlerinde düşecek</span></span><b>${tl(-kb_)}</b></button>` : ''}${dis.map(e => satir(e)).join('')}${dis.length ? `<p class="pad mu sm" style="margin-top:6px">Bu kayıtların tarihi nakdi girdiğin ${tarDen(n.d)} önce. O parayı sayarken zaten harcanmış olduğu için ayrıca düşülmedi.</p>` : ''}`) : '');
}

/* ---------- Düzenli ödemeler ---------- */
function takvimR(ay) {
  const G = {}, koy = (g, c, e) => { (G[g] = G[g] || []).push([c, e]); }; bEnt(ay).filter(e => e.sb || e.no).forEach(e => koy(+e.d.slice(8), e.t === 'k' ? 'k' : '', e)); Object.entries(kartOz()).forEach(([id, z]) => Object.entries(z.gun).forEach(([g, y]) => { if (g.slice(0, 7) === ay) koy(+g.slice(8), 'e', { kid: id }); }));
  const bo = (new Date(ay + '-01T12:00').getDay() + 6) % 7, bu = ay === ayNow() ? +today().slice(8) : 0;
  return `<div class="pad"><div class="tkv">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(bo)}${Array.from({ length: ayGun(ay) }, (_, i) => { const g = i + 1, x = G[g], c = (g === bu ? 'bg ' : '') + (bu && g < bu ? 'gc' : ''); return x ? `<button class="${c}" data-a="bGun" data-x="${gunlu(ay, g)}" aria-label="${g}, ${x.length} kayıt">${g}<u>${x.slice(0, 4).map(y => `<s class="${y[0]}"></s>`).join('')}</u></button>` : `<i class="${c}">${g}</i>`; }).join('')}</div><div class="mu sm" style="margin-top:12px"><span class="lj" style="--k:var(--git)"></span>Ödeme <span class="lj" style="--k:var(--gel);margin-left:12px"></span>Kazanç <span class="lj" style="--k:var(--sar);margin-left:12px"></span>Kart son ödeme</div></div>`;
}
function rSabit() {
  const ay = ayNow(), L = Object.entries(S.bt.s).map(([id, s]) => ({ id, ...s, bas: Object.keys(s.v).sort()[0] })), ak = L.filter(s => !s.b || s.b > ay).sort((a, b) => a.g - b.g), bi = L.filter(s => s.b && s.b <= ay), tp = t => ak.filter(s => s.t === t).reduce((a, s) => a + sabV(s, ay), 0);
  const tek = s => { const a = sabV({ ...s, x: 0 }, ay), son = Object.keys(s.v).sort().find(m => m > ay); return `<button class="hr" data-a="bSabD" data-x="${s.id}"><span class="ta ${s.t === 'k' ? 'gk' : ''}">${ic(catI(s))}${kb(s.p)}</span><span class="sp"><span class="ad el">${esc(s.n)}</span><span class="alt">${s.b && s.b <= ay ? `${ayDe(s.b)} bitti` : `Ayın ${gunDe(s.g)}`}${s.t === 'h' && kart(s) ? `<i class="rz" style="--k:${pk(kart(s).p)}">${ic('kart')}${esc(kart(s).n)}</i>` : ''}</span>${son && !(s.b && s.b <= ay) ? `<span class="ile">${ic('oksag')}${ayDe(son)} ${tl(s.v[son])} olacak</span>` : ''}${s.b > ay ? `<span class="ile">${ic('oksag')}${ayDe(s.b)} bitiyor</span>` : ''}</span><b class="${s.t === 'k' ? 'gel' : ''}">${s.b && s.b <= ay ? '' : a ? tl(a) : 'Başlamadı'}</b></button>`; };
  const G = ak.filter(s => s.t === 'h'), K = ak.filter(s => s.t === 'k'); let o = duz();
  if (!L.length) return o + empty('Her ay ödenen ne var?', 'Kira, aidat, internet, kredi gibi olanları bir kez gir, her ay kendiliğinden yazılır. Maaş da girebilirsin.', `<button class="btn p" data-a="bSabE">${ic('plus')}İlkini ekle</button>`);
  o += `<div class="pad"><div class="iki2"><div class="kt2"><span>Her ay ödenen</span><b>${tl(tp('h'))}</b></div>${K.length ? `<div class="kt2"><span>Her ay gelen</span><b class="gel">${tl(tp('k'))}</b></div>` : ''}</div><button class="btn p w1" style="margin-top:12px" data-a="bSabE">${ic('plus')}Yeni ekle</button></div>${sec(ayAd(ay) + ' takvimi', takvimR(ay))}`;
  if (G.length) o += sec('Giderler', G.map(tek).join('')); if (K.length) o += sec('Kazançlar', K.map(tek).join('')); if (bi.length) o += sec('Bitenler', `<div style="opacity:.65">${bi.map(tek).join('')}</div>`);
  return o;
}
function yukR() { // önümüzdeki 6 ay
  const G = Array.from({ length: 6 }, (_, i) => ayAdd(ayNow(), i + 1)).map(a => { const l = bEnt(a).filter(e => e.t === 'h'), s = l.reduce((q, e) => q + (e.sb ? e.a : 0), 0), x = l.reduce((q, e) => q + (e.no ? e.a : 0), 0); return [a, s, x]; }), mx = Math.max(...G.map(g => g[1] + g[2])); if (!mx) return '';
  const kis = k => k >= 1e8 ? (k / 1e8).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' mn' : k >= 1e5 ? (k / 1e5).toLocaleString('tr-TR', { maximumFractionDigits: k < 1e7 ? 1 : 0 }) + ' bin' : Math.round(k / 100) + '';
  return sec('Gelecek ayların yükü', `<div class="pad"><div class="mu sm"><span class="lj" style="--k:var(--sar)"></span>Taksit <span class="lj" style="--k:var(--ln);margin-left:14px"></span>Her ay ödenen</div><div class="yuk">${G.map(g => `<div><em>${kis(g[1] + g[2])}</em>${g[2] ? `<b style="height:${Math.max(4, g[2] / mx * 96)}px;background:var(--sar)"></b>` : ''}${g[1] ? `<b style="height:${Math.max(4, g[1] / mx * 96)}px;background:var(--ln)"></b>` : ''}<span style="margin-top:4px">${ayAd(g[0], { month: 'short' })}</span></div>`).join('')}</div></div>`);
}
function rTaksit() {
  const L = taksitler(), ak = L.filter(e => e.kal).sort((a, b) => a.tk - a.od - (b.tk - b.od)), bi = L.filter(e => !e.kal), top_ = ak.reduce((s, e) => s + e.kal, 0), bu = bEnt(ayNow()).filter(e => e.no).reduce((s, e) => s + e.a, 0);
  const tek = e => `<button class="hr" data-a="bDuz" data-x="${e.id}" style="align-items:flex-start;padding-top:13px"><span class="ta">${ic(catI(e))}${kb(e.p)}</span><span class="sp"><span class="row" style="gap:10px"><span class="ad el sp">${isim(e)}</span><b style="font-variant-numeric:tabular-nums">${e.kal ? tl(e.kal) : tl(e.a)}</b></span><span class="alt">${e.kal ? `Ayda ${tl(tkA(e, 1))}, ${ayDe(tkAy(e, e.tk - 1))} biter` : 'Bitti'}${kart(e) ? `<i class="rz" style="--k:${pk(kart(e).p)}">${ic('kart')}${esc(kart(e).n)}</i>` : ''}</span>${e.kal ? `<span class="tks6">${Array.from({ length: e.tk }, (_, i) => `<b class="${i < e.od ? 'w' : ''}"></b>`).join('')}</span><span class="mu sm" style="display:block;margin-top:5px">${e.tk} taksitin ${e.od} tanesi ${kart(e) ? 'ekstreye girdi' : 'ödendi'}</span>` : ''}</span></button>`;
  let o = duz(); if (!L.length) return o + empty('Taksit yok', 'Toplam tutarı ve taksit sayısını yaz, aylara kendiliğinden bölünür. Eskiden başlayanları alışveriş tarihiyle gir, ödenenler sayılır.', `<button class="btn p" data-a="bEkle" data-x="h" data-v="tk">${ic('plus')}Taksitli harcama ekle</button>`);
  o += `<div class="pad"><div class="iki2"><div class="kt2"><span>Kalan taksit</span><b>${tl(top_)}</b></div><div class="kt2"><span>Bu ay düşen</span><b>${tl(bu)}</b></div></div><button class="btn p w1" style="margin-top:12px" data-a="bEkle" data-x="h" data-v="tk">${ic('plus')}Taksitli harcama ekle</button></div>`;
  if (ak.length) o += sec('Devam edenler', ak.map(tek).join('')); o += yukR(); if (bi.length) o += sec('Bitenler', `<div style="opacity:.65">${bi.map(tek).join('')}</div>`);
  return o;
}

/* ---------- Kartlar ---------- */
function rKartlar() {
  const O = kartOz(), L = kartL(), ak = L.filter(c => !c.kp || O[c.id].borc || O[c.id].gel), ay = ayNow(), top_ = ak.reduce((s, c) => s + O[c.id].borc, 0), har = ak.reduce((s, c) => s + O[c.id].ay, 0); let o = bas('Kartlar');
  if (!ak.length) return o + empty('Kendi kartını ekle', 'Kart numarası istenmez. Adı, hesap kesim günü ve son ödeme günü yeter. Harcama eklerken kartı seçersin, tutar nakitten son ödeme gününde düşer.', `<button class="btn p" data-a="bKrE">${ic('plus')}Kart ekle</button>`);
  o += `<div class="pad"><div class="iki2"><div class="kt2"><span>Toplam borç</span><b>${tl(top_)}</b></div><div class="kt2"><span>Bu ay harcanan</span><b>${tl(har)}</b></div></div></div>`;
  [...new Set(ak.map(c => c.p))].forEach(p => { o += `<section class="sec"><div class="hd pad"><h2 class="row" style="gap:9px">${kb(p)}${esc(kisi(p))}</h2></div><div class="pad" style="display:grid;gap:12px">${ak.filter(c => c.p === p).map(c => { const z = O[c.id], g = Object.keys(z.gun).sort()[0], kul = z.borc + z.gel; return `<button class="kr ${c.kp ? 'kp' : ''}" style="--k:${pk(c.p)}" data-a="bKrA" data-x="${c.id}"><span class="row"><span class="bc sp el">${esc(c.n)}${c.kp ? ' (kapalı)' : ''}</span>${ic('next')}</span><span class="bz">${tl(z.borc)}</span><span class="sm" style="margin-top:3px">${g ? `${tarDe(g)} ${tl(z.gun[g].a)} ödenecek` : 'Bekleyen ödeme yok'}</span>${c.lm ? `<span class="krb"><b style="width:${Math.min(100, kul / c.lm * 100)}%"></b></span><span class="sm">${kul > c.lm ? `Limit ${tl(kul - c.lm)} aşıldı` : `${tl(c.lm - kul)} limit boş`}</span>` : ''}</button>`; }).join('')}</div></section>`; });
  return o + `<div class="pad" style="margin-top:18px"><button class="btn w1" data-a="bKrE">${ic('plus')}Kart ekle</button></div>`;
}
function rKart(p) {
  const c = S.bt.kr[p.id]; if (!c) return bar('Kart') + empty('Bu kart silinmiş', ''); const z = kartOz()[p.id], ay = p.ay, L = ekstre(p.id, ay), kd = gunlu(ay, c.ks), sd = sonG(c, kd), ag = c.a0 && sonG(c, c.dt) === sd ? c.a0 : 0, t = today(), top_ = L.reduce((s, e) => s + e.a, 0) + ag, kes = Object.values(z.gun).filter(y => y.k < t || y.k === c.dt).reduce((s, y) => s + y.a, 0);
  return bar(esc(c.n), `<button class="ib" data-a="bKrD" data-x="${p.id}" aria-label="Kartı düzenle">${ic('pen')}</button>`) + `<div class="pad"><div class="row" style="gap:9px;margin-top:2px">${kb(c.p)}<span class="mu">Ayın ${gunDe(c.ks)} kesilir, ${gunDe(c.so)} ödenir</span></div>
  <div class="dnk" style="margin-top:16px"><div><span>Kesilen, ödeme bekleyen</span><b>${tl(kes)}</b></div><div><span>Sıradaki ekstreye yazılan</span><b>${tl(z.borc - kes)}</b></div>${z.gel ? `<div><span>İleriki taksitler</span><b>${tl(z.gel)}</b></div>` : ''}${c.lm ? `<div><span>Limitte boş kalan</span><b class="${c.lm < z.borc + z.gel ? 'asim' : ''}">${tl(c.lm - z.borc - z.gel)}</b></div>` : ''}</div>
  <div class="fis"><div class="fb"><button class="ib" data-a="bKrM" data-v="-1" aria-label="Önceki ekstre">${ic('back')}</button><h2>${ayAd(ay, { month: 'long' })} ekstresi</h2><button class="ib" data-a="bKrM" data-v="1" aria-label="Sonraki ekstre">${ic('next')}</button></div>
  ${ag || L.length ? `<div class="fi" style="border:0;padding:0;margin:0">${ag ? `<button data-a="bKrD" data-x="${p.id}"><span class="g">${+c.dt.slice(8)} ${trt(new Date(c.dt + 'T12:00'), { month: 'short' })}</span><span class="sp">Kart eklenirken yazılan borç</span><b>${tl(ag)}</b></button>` : ''}${[...L].reverse().map(e => `<button ${acE(e)}><span class="g">${+e.d.slice(8)} ${trt(new Date(e.d + 'T12:00'), { month: 'short' })}</span><span class="sp el">${isim(e)}${e.no ? ` ${e.no}/${e.tk}` : ''}</span><b>${tl(e.a)}</b></button>`).join('')}</div>` : '<p class="not" style="text-align:center;padding:14px 0">Bu ekstrede harcama yok</p>'}<hr><div class="ktx">Ekstre toplamı</div>${kalB(top_)}<p class="not">${gAy(kd)} ${kd < t ? 'günü kesildi' : 'günü kesilecek'}. Son ödeme ${gAy(sd)}${sd <= t ? ', ödendi sayıldı' : ''}.</p></div>
  ${c.kp ? '' : `<button class="btn p w1" style="margin-top:14px" data-a="bEkle" data-x="h" data-kr="${p.id}">${ic('plus')}Bu kartla harcama ekle</button>`}</div>`;
}

/* ---------- Bilanço ---------- */
function rBil() {
  const n = nakit(), V = Object.entries(S.bt.va).map(e => ({ id: e[0], ...e[1] })).sort((a, b) => b.k - a.k), tk = taksitler().reduce((s, e) => s + e.kal, 0), kb_ = Object.values(kartOz()).reduce((s, z) => s + z.borc, 0);
  const VR = ['#f4bd45', '#96e6b3', '#dfe57f', '#5fc08f', '#efe3bd', '#b9d94f'], BR = ['#ff8f7c', '#e0668f', '#c78ad8', '#f3a9bd', '#a8506a', '#dcb6ea'];
  const v = [...(n ? [{ n: 'Elinizdeki nakit', k: n.son, a: 'bNakP' }] : []), ...V.filter(x => x.t === 'v').map(x => ({ ...x, a: 'bVar' }))].map((x, i) => ({ ...x, r: VR[i % 6] })), b = [...(kb_ ? [{ n: 'Kart borcu', k: kb_, a: 'bSek', id: 'kart' }] : []), ...(tk ? [{ n: 'Kalan taksitler', k: tk, a: 'bSek', id: 'taksit' }] : []), ...V.filter(x => x.t === 'b').map(x => ({ ...x, a: 'bVar' }))].map((x, i) => ({ ...x, r: BR[i % 6] }));
  const sv = v.reduce((s, x) => s + x.k, 0), sb = b.reduce((s, x) => s + x.k, 0), mx = Math.max(sv, sb, 1), net = sv - sb, yg = l => !l.some(x => x.k > 0) ? '' : `<div class="yg">${l.filter(x => x.k > 0).map(x => `<b style="width:${x.k / mx * 100}%;--k:${x.r}"></b>`).join('')}</div>`, st = (x, i) => `<button class="bs1" data-a="${x.a}" data-x="${x.id || ''}"><span class="rk" style="--k:${x.r}"></span><span class="sp el" style="font-weight:600">${esc(x.n)}</span><b class="${x.k < 0 ? 'asim' : ''}">${tl(x.k)}</b>${ic('next')}</button>`;
  return bas('Bilanço') + `<div class="pad bil"><div class="bb"><span>Varlık<b>${tl(sv)}</b></span>${yg(v)}</div><div class="bb"><span>Borç<b>${tl(sb)}</b></span>${yg(b)}</div><div class="net"><span>Net durum</span><b class="${net < 0 ? 'asim' : ''}">${tl(net)}</b></div><p class="mu sm" style="margin-top:4px">Bütün borçları bugün kapatsanız kalacak olan.</p></div>`
  + sec('Varlıklar', (n ? '' : `<button class="bs1" data-a="bNak"><span class="rk" style="--k:var(--ln)"></span><span class="sp" style="font-weight:600">Elinizdeki nakit<span class="mu sm" style="display:block;font-weight:400">Girilmedi, dokun ve yaz</span></span>${ic('plus')}</button>`) + v.map(st).join('') + (v.length > 1 ? '' : '<p class="pad mu sm">Altın, döviz, birikim gibi nakit dışında olanları ekle.</p>'), `<button class="more" data-a="bVarE" data-x="v">${ic('plus')}Ekle</button>`)
  + sec('Borçlar', b.map(st).join('') + (V.some(x => x.t === 'b') ? '' : '<p class="pad mu sm">Kredi ya da birine olan borcu ekle. Kart borcu ve taksitler kendiliğinden gelir, buraya yazma.</p>'), `<button class="more" data-a="bVarE" data-x="b">${ic('plus')}Ekle</button>`);
}

/* ---------- Giriş pencereleri ---------- */
const E = {}, sil = () => Object.keys(E).forEach(k => delete E[k]);
const chip = (a, x, on, t, bas_ = '') => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-x="${x}">${bas_}${esc(t)}</button>`;
const adim = (a, t, l) => `<div class="adim"><button class="ib" data-a="${a}" data-v="-1" aria-label="${l} azalt">${ic('back')}</button><b>${t}</b><button class="ib" data-a="${a}" data-v="1" aria-label="${l} artır">${ic('next')}</button></div>`;
const paraA = (id, v, yer = '0', x = '') => `<input class="fld" id="${id}" data-para inputmode="decimal" autocomplete="off" placeholder="${yer}" value="${esc(v)}" data-o="${esc(v)}" ${x}>`;
const tutar = v => `<div class="tutar"><span>₺</span><input id="ba" data-para inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(v)}" data-o="${esc(v)}" aria-label="Tutar"></div><p class="oku1" id="oku1">${okunus(para(v))}</p>`;
const etk = t => `<div class="etk">${t}</div>`;
const kimler = () => `<div class="sar">${[...Object.keys(S.n), 'o'].map(p => chip('bP', p, E.p === p, kisi(p), kb(p))).join('')}</div>`;
const krC = () => { const L = kartL().filter(c => !c.kp || c.id === E.kr); return E.t === 'h' && L.length ? `<div><span>Nasıl ödendi</span><div class="sar">${chip('bKr', '', !E.kr, 'Nakit', '')}${L.map(c => chip('bKr', c.id, E.kr === c.id, c.n, kb(c.p))).join('')}</div></div>` : ''; };
const katI = () => { const h = E.t === 'h'; return `<div class="kt4">${Object.entries(h ? HK : KK).map(([k, n]) => `<button class="${E.c === k ? 'on' : ''}" data-a="bC" data-x="${k}">${ic((h ? HKI : KKI)[k])}<span>${n}</span></button>`).join('')}</div>`; };
const gunSec = (id, g, l) => `<label class="sec1"><select class="fld" id="${id}" aria-label="${l}">${g ? '' : '<option value="" selected>Seç</option>'}${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${g === i + 1 ? 'selected' : ''}>Ayın ${gunI(i + 1)}</option>`).join('')}</select>${ic('asagi')}</label>`;
const altK = (d, x = '') => `<div class="altk"><p class="onz" id="onz">${onz()}</p><button class="btn p w1" data-a="${d}" ${x}>${E.id ? 'Kaydet' : 'Ekle'}</button></div>`;
function kayitE() { // penceredeki bilgiler -> kayıt
  const a = para(E.at === undefined ? yaz(E.a) : E.at), n = { t: E.t, a, c: E.c, d: E.d, p: E.p, ts: E.ts || Date.now() }; if (E.n) n.n = E.n; if (E.mod === 'tk') { n.tk = E.tk; if (E.o) n.o = E.o; } if (E.kr && E.t === 'h') n.kr = E.kr; return n;
}
function onz() { // kaydetmeden önce ne olacağını yazar
  const ay3 = a => `<b>${ayS(a)}</b>`; if (E.kart && !(E.ks && E.so)) return 'Günleri seçince harcamanın ne zaman ödeneceği burada görünür.'; if (E.kart) { const k = kesim(E, today()), s = sonG(E, k); return `Bugün yapılan harcama <b>${gAy(k)}</b> ekstresine girer, <b>${tarDe(s)}</b> ödenir.`; }
  const e = kayitE(); if (!e.a) return E.sab ? 'Tutarı yaz, hangi aylara yazılacağı burada görünür.' : 'Tutarı yaz, neyin değişeceği burada görünür.';
  if (E.sab) { const s = E.id && S.bt.s[E.id], eski = s ? sabV({ v: s.v }, ayAdd(E.m, -1)) : 0; return `${ay3(E.m)} ayından başlayıp her ayın ${gunDe(E.g)} <b>${tl(e.a)}</b> ${E.t === 'k' ? 'gelir' : 'gider'} yazılır.${eski && eski !== e.a ? ` Önceki aylar ${tl(eski)} kalır.` : ''}`; }
  if (E.mod === 'ay') return `${ay3(E.d.slice(0, 7))} ayından başlayıp her ayın ${gunDe(+E.d.slice(8))} kendiliğinden yazılır. Sonra Düzenli’den değiştirebilirsin.`;
  if (E.mod === 'tk') { const f = tkAy(e, 0), l = tkAy(e, e.tk - 1); return `${ay3(f)} ile <b>${ayAd(l)}</b> arası, ayda <b>${tl(tkA(e, 1))}</b>. ${esc(nakde(e))}`; }
  const id = E.id || 'yeni', o = nakit(); return dene('g', id, e, () => { const y = olc(e.d.slice(0, 7)), ad = ayS(y.ay), n = y.n; return `${y.k ? `${ad} ayından <b>${tl(y.k - y.h)}</b> kalır.` : `${ad} gideri <b>${tl(y.h)}</b> olur.`} ${o && n !== o.son ? `Nakit <b>${tl(n)}</b> olur.` : esc(nakde(e))}`; });
}
const onzT = () => { const p = $('#onz'); if (p) { al(); p.innerHTML = onz(); } const o = $('#oku1'); if (o) o.textContent = okunus(para($('#ba').value)); };
function girSheet() {
  const h = E.t === 'h', dn = iso(new Date(Date.now() - 864e5)), oz = E.d !== today() && E.d !== dn, on = E.at === undefined ? yaz(E.a) : E.at;
  sheet(`<h2>${E.id ? (E.mod === 'tk' ? 'Taksitli harcama' : h ? 'Harcama' : 'Kazanç') : h ? 'Harcama ekle' : 'Kazanç ekle'}</h2>${tutar(on)}
  <div class="mod">${[['tek', 'Tek sefer'], ...(h ? [['tk', 'Taksitli']] : []), ...(E.id ? [] : [['ay', 'Her ay']])].map(m => `<button class="${E.mod === m[0] ? 'on' : ''}" data-a="bMod" data-x="${m[0]}">${m[1]}</button>`).join('')}</div>
  ${E.mod === 'tk' ? `<div class="ipu">${ic('bilgi')}<span>Yukarıya toplam tutarı yaz, taksitlere biz bölelim.</span></div>${adim('bTk', E.tk + ' taksit', 'Taksit')}<div class="sar">${[2, 3, 6, 9, 12].map(x => chip('bTkS', x, E.tk === x, x)).join('')}</div>${etk('İlk taksit hangi ay?')}<div class="sar">${chip('bIlk', 0, !E.o, ayAd(E.d.slice(0, 7), { month: 'long' }))}${chip('bIlk', 1, E.o === 1, ayAd(ayAdd(E.d.slice(0, 7), 1), { month: 'long' }))}</div>` : ''}
  ${katI()}<input class="fld" id="bn" style="margin-top:10px" maxlength="80" placeholder="${E.mod === 'tek' ? 'Not, istersen' : 'Ne için?'}" value="${esc(E.n || '')}">
  <div class="frm"><div><span>Kim</span>${kimler()}</div>${krC()}<div><span>${E.mod === 'tk' ? 'Alışveriş günü' : 'Ne zaman'}</span><div class="sar">${chip('bGn', today(), E.d === today(), 'Bugün')}${chip('bGn', dn, E.d === dn, 'Dün')}<label class="chip dt ${oz ? 'on' : ''}">${ic('takvim')}${oz ? esc(fdate(E.d)) : 'Tarih seç'}<input id="bd" type="date" value="${E.d}" aria-label="Tarih"></label></div></div></div>
  ${E.id ? `<button class="btn c w1" style="margin-top:12px" data-a="bSil">${ic('trash')}${E.mod === 'tk' ? 'Bütün taksitleri sil' : 'Bu kaydı sil'}</button>` : ''}${altK('bKay')}`);
}
function sabSheet() {
  const s = E.id && S.bt.s[E.id], v = s ? Object.keys(s.v).sort() : [], on = E.at === undefined ? yaz(E.a) : E.at;
  sheet(`<h2>${E.id ? esc(s.n) : 'Her ay tekrarlanan'}</h2>${E.id ? '' : `<div class="mod" style="margin-top:14px">${[['h', 'Gider'], ['k', 'Kazanç']].map(x => `<button class="${E.t === x[0] ? 'on' : ''}" data-a="bSt" data-x="${x[0]}">${x[1]}</button>`).join('')}</div>`}${tutar(on)}<input class="fld" id="bn" maxlength="60" placeholder="${E.t === 'h' ? 'Adı: kira, internet…' : 'Adı: maaş, kira geliri…'}" value="${esc(E.n || '')}">
  ${etk(E.id ? 'Bu tutar hangi aydan itibaren geçerli?' : 'Hangi aydan itibaren yazılsın?')}${adim('bSm', ayAd(E.m), 'Ay')}${v.length ? `<div class="ipu">${ic('bilgi')}<span>${v.map(m => `${ayAd(m)} ayından itibaren ${tl(s.v[m])}`).join('<br>')}</span></div>` : ''}
  ${etk('Ayın kaçında?')}${gunSec('sg', E.g, 'Gün')}${katI()}<div class="frm"><div><span>Kim</span>${kimler()}</div>${krC()}</div>
  ${E.id ? `<div class="row" style="margin-top:12px;gap:10px"><button class="btn c s sp" data-a="bSabB">${ayAd(E.m, { month: 'long' })} ayında bitir</button><button class="btn c s sp" data-a="bSabS">${ic('trash')}Tamamen sil</button></div>` : ''}${altK('bSabK')}`);
}
const al = () => { const q = i => ($('#' + i) || {}).value; if ($('#ba')) E.at = q('ba'); if ($('#bn')) E.n = q('bn').trim(); if (q('bd')) E.d = q('bd'); if (q('sg')) E.g = +q('sg'); if (q('kg')) E.ks = +q('kg'); if (q('og')) E.so = +q('og'); if ($('#l1')) { E.l1 = q('l1'); E.l2 = q('l2'); } };
const tekrar = () => { const y = $('#sheet').scrollTop; E.kart ? krSheet() : E.sab ? sabSheet() : girSheet(); $('#sheet').scrollTop = y; };
function krSheet() {
  const v = (x, k) => x === undefined ? yaz(k) : x, say = E.id && (E.a0 || raw().some(e => e.kr === E.id) || Object.values(S.bt.s).some(s => s.kr === E.id));
  sheet(`<h2>${E.id ? 'Kartı düzenle' : 'Kart ekle'}</h2><input class="fld" id="bn" style="margin-top:14px" maxlength="30" placeholder="Kartın adı: Bonus, Maximum…" value="${esc(E.n || '')}">${etk('Kimin kartı?')}<div class="sar">${Object.keys(S.n).map(p => chip('bP', p, E.p === p, kisi(p), kb(p))).join('')}</div>
  <div class="row" style="align-items:flex-start;gap:10px"><div class="sp">${etk('Hesap kesim günü')}${gunSec('kg', E.ks, 'Hesap kesim günü')}</div><div class="sp">${etk('Son ödeme günü')}${gunSec('og', E.so, 'Son ödeme günü')}</div></div><p class="mu sm" style="margin-top:8px">Son ödeme çoğunlukla kesimden 10 gün sonradır, farklıysa değiştir.</p>
  ${etk('Şu anki borcu')}${paraA('l2', v(E.l2, E.a0))}<p class="mu sm" style="margin-top:8px">Bankanın uygulamasında görünen borç. Devam eden taksitleri katma, onları Taksitler’den ekle.</p>${etk('Limiti, istersen')}${paraA('l1', v(E.l1, E.lm), 'Limit yok')}
  ${E.id ? `<button class="btn c w1" style="margin-top:16px" data-a="bKrS">${say ? E.kp ? 'Kartı yeniden aç' : 'Kartı kapat, geçmişi kalsın' : ic('trash') + 'Kartı sil'}</button>` : ''}${altK('bKrK')}`);
}
let basR = [];
function basSheet() {
  basR = gecen(B.ay); if (!basR.length) basR = Object.keys(S.n).map(p => ({ t: 'k', c: 'maas', p, a: 0, n: '' }));
  sheet(`<h2>${ayAd(B.ay, { month: 'long' })} kazançları</h2><p class="mu" style="margin:6px 0 10px">Bu ay olmayanı boş bırak.</p>${basR.map((e, i) => `<label class="bs">${kb(e.p)}<span class="sp"><span class="ad el">${esc(e.n || kisi(e.p))}</span><span class="mu sm">${esc(catN(e))}${e.n ? ', ' + esc(kisi(e.p)) : ''}</span></span>${paraA('bs' + i, yaz(e.a))}</label>`).join('')}<div class="ipu">${ic('bilgi')}<span>Maaş hep aynıysa Düzenli’ye kazanç olarak ekle, her ay kendiliğinden gelir.</span></div><div class="altk"><button class="btn p w1" data-a="bBasK">Kaydet</button></div>`);
}
function katSheet(x) { const l = bEnt(B.ay).filter(e => e.t === 'h' && e.c === x), t = top2(l, 'h'); sheet(`<h2>${HK[x] || 'Diğer'}</h2><p class="mu" style="margin-top:4px">${ayAd(B.ay)}, ${l.length} harcama, toplam ${tl(t)}</p>${etk('Aylık limit')}<div class="row" style="gap:10px"><div class="sp">${paraA('bl', yaz(S.bt.lim[x]), 'Limit yok')}</div><button class="btn p" data-a="bLim" data-x="${x}">Kaydet</button></div><p class="mu sm" style="margin:8px 0 14px">Aşınca kırmızı görünür. Boş bırakırsan kalkar.</p>${l.map(e => satir(e, gunT(e.d))).join('')}`); }
const bGeri = (id, e, k = 'g') => () => { if (e) S.bt[k][id] = e; else delete S.bt[k][id]; save(); refresh(); };
const kop = o => o ? JSON.parse(JSON.stringify(o)) : null;
const odak = i => setTimeout(() => $(i) && $(i).focus(), 60);
const gizle = id => { S.gz = { ...(S.gz || {}), [id]: 1 }; save(); };
Object.assign(A, {
  butce() { B.ay = ayNow(); B.sek = 'ay'; go('butce'); bUst(); }, izle: () => go('home'), stat: () => push(rStat),
  bSek(e, x) { while (pages.length) pages.pop().el.remove(); B.sek = x; go('butce'); bUst(); }, bAy(e, x, v) { B.ay = ayAdd(B.ay, +v); refresh(); bUst(); },
  bAc(e, x) { AC.has(x) ? AC.delete(x) : AC.add(x); refresh(); }, bGz(e, x) { gizle(x); refresh(); }, bKnt: () => push(rKontrol), bNakP: () => push(rNakit),
  bGor(e, x) { while (pages.length) pages.pop().el.remove(); B.sek = 'ay'; B.ay = ayNow(); AC.add(x); go('butce'); bUst(); },
  bKsil(e, x) { const old = kop(S.bt.g[x]); if (!old) return; const o = olc(old.d.slice(0, 7)); delete S.bt.g[x]; save(); refresh(); toast(`${old.n || catN(old)} silindi`, bGeri(x, old), etki(o)); },
  bGun(e, x) { const l = bEnt(x.slice(0, 7)).filter(z => z.d === x && (z.sb || z.no)), k = Object.entries(kartOz()).filter(([, z]) => z.gun[x]).map(([id, z]) => ({ kid: id, d: x, a: z.gun[x].a, n: z.c.n, p: z.c.p, t: 'h' })); sheet(`<h2>${fdate(x)}</h2><div style="margin-top:10px">${[...k, ...l].map(z => satir(z)).join('')}</div>`); },
  bEkle(e, x, v) { sil(); const son = raw().find(z => z.t === x && z.p === S.me); Object.assign(E, { t: x, mod: v || 'tek', tk: 3, o: 0, c: x === 'k' ? 'maas' : v ? 'diger' : son ? son.c : 'market', p: S.me, kr: e && e.dataset.kr || (x === 'h' && son && son.kr && S.bt.kr[son.kr] && !S.bt.kr[son.kr].kp ? son.kr : ''), d: v || e && e.dataset.kr || pages.length || B.ay === ayNow() ? today() : B.ay + '-01' }); girSheet(); odak('#ba'); },
  bDuz(e, x) { const z = S.bt.g[x]; if (!z) return; sil(); Object.assign(E, z, { id: x, mod: z.tk ? 'tk' : 'tek', tk: z.tk || 3 }); girSheet(); },
  bC(e, x) { al(); E.c = x; tekrar(); }, bKr(e, x) { al(); E.kr = x; tekrar(); }, bP(e, x) { al(); E.p = x; tekrar(); }, bMod(e, x) { al(); E.mod = x; tekrar(); }, bTk(e, x, v) { al(); E.tk = Math.min(60, Math.max(2, E.tk + +v)); tekrar(); }, bTkS(e, x) { al(); E.tk = +x; tekrar(); }, bIlk(e, x) { al(); E.o = +x; tekrar(); }, bGn(e, x) { al(); E.d = x; tekrar(); },
  bKay() {
    al(); const a = para(E.at); if (!a) { odak('#ba'); return toast('Tutarı yaz'); } const ad = E.n || catN(E);
    if (E.mod === 'ay') { const id = bId(), m = E.d.slice(0, 7), o = olc(m); S.bt.s[id] = { t: E.t, n: ad, c: E.c, p: E.p, g: +E.d.slice(8), v: { [m]: a }, ts: Date.now(), ...(E.kr && E.t === 'h' ? { kr: E.kr } : {}) }; save(); N.haptic(1); unsheet(); return toast(`${ad} her aya eklendi`, bGeri(id, null, 's'), etki(o)); }
    const id = E.id || bId(), old = kop(S.bt.g[id]), n = kayitE(), m = n.tk ? tkAy(n, 0) : n.d.slice(0, 7), o = olc(m);
    S.bt.g[id] = n; save(); N.haptic(1); if (B.sek === 'ay' && !pages.length) B.ay = m; unsheet(); toast(n.tk ? `${ad} ${n.tk} aya bölündü` : `${ad} ${tl(a)} ${old ? 'kaydedildi' : 'eklendi'}`, bGeri(id, old), etki(o, n));
  },
  bSil() { const id = E.id, old = kop(S.bt.g[id]), o = olc(old.tk ? tkAy(old, 0) : old.d.slice(0, 7)); delete S.bt.g[id]; save(); unsheet(); toast('Silindi', bGeri(id, old), etki(o)); },
  // her ay ödenenler
  bSabE() { sil(); Object.assign(E, { sab: 1, t: 'h', c: 'ev', p: 'o', g: 1, m: ayNow() }); sabSheet(); odak('#ba'); },
  bSabD(e, x) { const s = S.bt.s[x]; if (!s) return; sil(); const bas = Object.keys(s.v).sort()[0], m = bas > ayNow() ? bas : ayNow(); Object.assign(E, { sab: 1, id: x, t: s.t, c: s.c, p: s.p, g: s.g, n: s.n, kr: s.kr || '', m, a: sabV({ v: s.v }, m) }); sabSheet(); },
  bSt(e, x) { al(); E.t = x; E.c = x === 'h' ? 'ev' : 'maas'; if (x === 'k') E.p = S.me; tekrar(); }, bSm(e, x, v) { al(); E.m = ayAdd(E.m, +v); tekrar(); },
  bSabK() {
    al(); const a = para(E.at || yaz(E.a)); if (!a) { odak('#ba'); return toast('Tutarı yaz'); } if (!E.n) { odak('#bn'); return toast('Adını yaz'); } const id = E.id || bId(), old = kop(S.bt.s[id]), s = old ? kop(old) : { v: {}, ts: Date.now() }, o = olc(E.m);
    Object.assign(s, { t: E.t, n: E.n, c: E.c, p: E.p, g: E.g }); if (E.kr && E.t === 'h') s.kr = E.kr; else delete s.kr; if (!old || sabV({ v: s.v }, E.m) !== a || s.b && s.b <= E.m) { for (const k in s.v) if (k >= E.m) delete s.v[k]; s.v[E.m] = a; if (s.x) { for (const k in s.x) if (k >= E.m) delete s.x[k]; } if (s.b && s.b <= E.m) delete s.b; }
    S.bt.s[id] = s; save(); N.haptic(1); unsheet(); toast(`${E.n}, ${ayAd(E.m)} ayından itibaren ${tl(a)}`, bGeri(id, old, 's'), etki(o) || '<p>Tutarlar değişmedi.</p>');
  },
  bSabB() { const id = E.id, old = kop(S.bt.s[id]), m = E.m, o = olc(m); S.bt.s[id] = { ...kop(old), b: m }; save(); unsheet(); toast(`${old.n} ${ayDe(m)} bitti`, bGeri(id, old, 's'), etki(o)); },
  bSabS() { const id = E.id, old = kop(S.bt.s[id]), o = olc(ayNow()); delete S.bt.s[id]; save(); unsheet(); toast(old.n + ' silindi', bGeri(id, old, 's'), etki(o)); },
  bTekAy(e, x, v) { const s = S.bt.s[x]; if (!s) return; sil(); sheet(`<h2>${esc(s.n)}</h2><p class="mu" style="margin-top:4px">${ayAd(v)}, her ayın ${gunDe(s.g)} ${s.t === 'k' ? 'gelen kazanç' : 'ödenen'}</p>${tutar(yaz(sabV(s, v)))}<button class="btn p w1" data-a="bTekK" data-x="${x}" data-v="${v}">Yalnız bu ay için kaydet</button><button class="btn w1" style="margin-top:10px" data-a="bTekY" data-x="${x}" data-v="${v}">Bu ay yok</button><button class="btn c w1" style="margin-top:10px" data-a="bSabD" data-x="${x}">Bütün ayları düzenle</button>`); },
  bTekK(e, x, v) { const a = para($('#ba').value); if (!a) return toast('Tutarı yaz'); const old = kop(S.bt.s[x]), s = S.bt.s[x], o = olc(v); s.x = { ...(s.x || {}), [v]: a }; if (sabV({ v: s.v }, v) === a) delete s.x[v]; save(); unsheet(); toast(`${s.n}, yalnız ${ayAd(v, { month: 'long' })}: ${tl(a)}`, bGeri(x, old, 's'), etki(o)); },
  bTekY(e, x, v) { const old = kop(S.bt.s[x]), s = S.bt.s[x], o = olc(v); s.x = { ...(s.x || {}), [v]: 0 }; save(); unsheet(); toast(`${s.n} ${ayAd(v, { month: 'long' })} ayından çıkarıldı`, bGeri(x, old, 's'), etki(o)); },
  // kartlar
  bKrA(e, x) { const c = S.bt.kr[x], t = today(); if (c) { unsheet(); const z = kartOz()[x], b = Object.values(z.gun).filter(y => y.k < t && y.k !== c.dt)[0]; push(rKart, { id: x, ay: (b ? b.k : kesim(c, t)).slice(0, 7) }); } }, bKrM(e, x, v) { const p = cur(); p.ay = ayAdd(p.ay, +v); p.redraw(); },
  bKrE() { sil(); Object.assign(E, { kart: 1, p: S.me, ks: 0, so: 0 }); krSheet(); }, bKrD(e, x) { const c = S.bt.kr[x]; sil(); Object.assign(E, c, { kart: 1, id: x, el_: 1 }); krSheet(); },
  bKrK() { al(); if (!E.n) { odak('#bn'); return toast('Kartın adını yaz'); } if (!E.ks) return toast('Hesap kesim gününü seç'); if (!E.so) return toast('Son ödeme gününü seç'); const id = E.id || bId(), old = kop(S.bt.kr[id]), c = { n: E.n, p: E.p, ks: E.ks, so: E.so, ts: E.ts || Date.now() }, lm = para(E.l1 === undefined ? yaz(E.lm) : E.l1), a0 = para(E.l2 === undefined ? yaz(E.a0) : E.l2); if (lm) c.lm = lm; if (a0) { c.a0 = a0; c.dt = E.dt || today(); } if (E.kp) c.kp = 1; S.bt.kr[id] = c; save(); N.haptic(1); unsheet(); toast(`${c.n} kaydedildi`, bGeri(id, old, 'kr')); },
  bKrS() { const id = E.id, old = kop(S.bt.kr[id]), say = raw().filter(e => e.kr === id).length + Object.values(S.bt.s).filter(s => s.kr === id).length; if (say || old.a0) { S.bt.kr[id] = { ...old }; if (old.kp) delete S.bt.kr[id].kp; else S.bt.kr[id].kp = 1; } else { delete S.bt.kr[id]; if (cur() && cur().id === id) pop(); } save(); unsheet(); toast(`${old.n} ${say || old.a0 ? old.kp ? 'yeniden açıldı' : 'kapatıldı' : 'silindi'}`, bGeri(id, old, 'kr')); },
  // bilanço
  bNak() { const n = nakit(); sil(); sheet(`<h2>Elinizdeki nakit</h2><p class="mu" style="margin-top:6px">Cüzdanda ve banka hesaplarında şu an toplam ne var? Kredi kartı limitini katma.</p>${tutar(n ? yaz(Math.max(0, n.son)) : '')}<div class="ipu">${ic('bilgi')}<span>Bundan sonraki kazançlar eklenir, nakit harcamalar düşer. Bugüne kadar yaptığın harcamalar bu tutarın içinde sayılır, ayrıca düşülmez.</span></div><div class="altk"><button class="btn p w1" data-a="bNakK">Kaydet</button></div>`); odak('#ba'); },
  bNakK() { const t = $('#ba').value, a = para(t); if (!a && !/^\s*0/.test(t)) return toast('Tutarı yaz'); const old = kop(S.bt.nk), n = nakit(); S.bt.nk = { k: a, d: today(), ts: Date.now() }; save(); N.haptic(1); unsheet(); toast('Nakit ' + tl(a), () => { S.bt.nk = old; save(); refresh(); }, n && n.son !== a ? `<p>Hesapla arada ${tl(Math.abs(a - n.son))} ${a > n.son ? 'fazla' : 'eksik'} vardı, artık bu tutardan devam eder.</p>` : ''); },
  bVarE(e, x) { sil(); E.vt = x; A.bVar(null, ''); },
  bVar(e, x) { const v = S.bt.va[x], t = v ? v.t : E.vt; E.vt = t; sheet(`<h2>${v ? esc(v.n) : t === 'v' ? 'Varlık ekle' : 'Borç ekle'}</h2><input class="fld" id="bn" style="margin-top:14px" maxlength="60" placeholder="${t === 'v' ? 'Adı: altın, dolar, birikim…' : 'Adı: konut kredisi, aile…'}" value="${esc(v ? v.n : '')}">${tutar(v ? yaz(v.k) : '')}<p class="mu sm">${t === 'v' ? 'Bugünkü TL karşılığını yaz.' : 'Kalan toplam borcu yaz.'} Değiştikçe sen güncellersin.</p>${v ? `<button class="btn c w1" style="margin-top:14px" data-a="bVarS" data-x="${x}">${ic('trash')}Sil</button>` : ''}<div class="altk"><button class="btn p w1" data-a="bVarK" data-x="${x}">Kaydet</button></div>`); },
  bVarK(e, x) { const n = $('#bn').value.trim(), k = para($('#ba').value); if (!n) { odak('#bn'); return toast('Adını yaz'); } if (!k) { odak('#ba'); return toast('Tutarı yaz'); } const id = x || bId(), old = kop(S.bt.va[id]); S.bt.va[id] = { t: E.vt, n, k, ts: Date.now() }; save(); unsheet(); toast(`${n} ${tl(k)}`, bGeri(id, old, 'va')); },
  bVarS(e, x) { const old = kop(S.bt.va[x]); if (!old) return; delete S.bt.va[x]; save(); if (!unsheet()) refresh(); toast(old.n + ' silindi', bGeri(x, old, 'va')); },
  bBas() { if (B.ay !== ayNow() && pages.length) B.ay = ayNow(); basSheet(); }, bBasK() { const ids = [], o = olc(B.ay); basR.forEach((e, i) => { const a = para($('#bs' + i).value); if (!a) return; const id = bId() + i, n = { t: 'k', a, c: e.c, p: e.p, d: B.ay + '-01', ts: Date.now() + i }; if (e.n) n.n = e.n; S.bt.g[id] = n; ids.push(id); }); if (!ids.length) return toast('En az bir tutar yaz'); save(); N.haptic(1); unsheet(); toast(ids.length + ' kazanç eklendi', () => { ids.forEach(i => delete S.bt.g[i]); save(); refresh(); }, etki(o, S.bt.g[ids[0]])); },
  bKat: (e, x) => katSheet(x), bLim(e, x) { const a = para($('#bl').value); if (a) S.bt.lim[x] = a; else delete S.bt.lim[x]; save(); unsheet(); toast(a ? `${HK[x]} limiti ${tl(a)}` : `${HK[x]} limiti kalktı`); },
  bCsv() { const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; N.exportFile('butce-' + B.ay + '.csv', 'text/csv', '\ufeff' + [['Tarih', 'Tür', 'Kategori', 'Not', 'Kişi', 'Şekil', 'Ödeme', 'Tutar'], ...bEnt(B.ay).reverse().map(e => [e.d, e.t === 'k' ? 'Kazanç' : 'Harcama', catN(e), e.n, kisi(e.p), e.no ? `${e.no}/${e.tk} taksit` : e.sb ? 'Her ay' : 'Tek', kart(e) ? kart(e).n : 'Nakit', (e.a / 100).toFixed(2).replace('.', ',')])].map(r => r.map(q).join(';')).join('\r\n')); }
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset.para !== undefined) bicim(t, e.inputType); if (t.id === 'ba') onzT(); });
document.addEventListener('change', e => { // seçim kutuları ve tarih
  const t = e.target; if (t.id === 'bd' && t.value) { al(); tekrar(); } else if (t.id === 'sg') onzT();
  else if (t.id === 'kg') { al(); if (!E.el_ && E.ks) E.so = (E.ks + 9) % 31 + 1; tekrar(); } else if (t.id === 'og') { al(); E.el_ = 1; tekrar(); }
});
document.addEventListener('click', e => { const t = e.target; if (t.id === 'bd' && t.showPicker && matchMedia('(hover:hover)').matches) try { t.showPicker(); } catch (x) { } });
