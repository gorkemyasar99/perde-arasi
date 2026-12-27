'use strict';
/* Uygulamalar sekmesi ve ortak aylık bütçe. Tutarlar kuruş olarak tam sayı saklanır.
   g[id] = { t:'h'|'k' (harcama/kazanç), a:kuruş, c:kategori, n:not, d:'YYYY-AA-GG', p:kişi, ts, tk:taksit sayısı (a toplamdır), o:ilk taksit kaç ay sonra }
   s[id] = { t, n, c, p, g:ayın günü, v:{ 'YYYY-AA': o aydan itibaren kuruş }, x:{ 'YYYY-AA': sadece o ay, 0 = yok }, b:bittiği ay, ts }  sabitler; aylara yazılmaz, bEnt hesaplar
   va[id] = { t:'v'|'b' (varlık/borç), n, k:kuruş, ts }   nk = { k:kuruş, d, ts } girilen nakit   lim = { kategori: kuruş } */
const HK = { market: 'Market', ev: 'Kira ve ev', fatura: 'Faturalar', ulasim: 'Ulaşım', yemek: 'Dışarıda yemek', giyim: 'Giyim', saglik: 'Sağlık', eglence: 'Eğlence', abonelik: 'Abonelik', borc: 'Kredi ve borç', hediye: 'Hediye', diger: 'Diğer' };
const KK = { maas: 'Maaş', prim: 'Prim ve ikramiye', ek: 'Ek gelir', diger: 'Diğer' };
const catN = e => (e.t === 'k' ? KK : HK)[e.c] || 'Diğer';
const tl = (k, sign) => { const n = Math.abs(k) / 100; return (k < 0 ? '−' : sign ? '+' : '') + '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: k % 100 ? 2 : 0, maximumFractionDigits: 2 }); };
function para(s) { // "1.250,50", "1250.5", "1250" -> kuruş
  s = String(s || '').replace(/[^\d.,]/g, ''); if (!/\d/.test(s)) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.').replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Math.round(parseFloat(s) * 100); return n > 0 && n < 1e12 ? n : 0;
}
const yaz = k => k ? (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: k % 100 ? 2 : 0, maximumFractionDigits: 2 }) : '';
const ayNow = () => today().slice(0, 7);
const ayAdd = (a, n) => { const [y, m] = a.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); };
const ayAd = (a, o) => new Date(a + '-01T12:00').toLocaleDateString('tr-TR', o || { month: 'long', year: 'numeric' });
const ayGun = a => { const [y, m] = a.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const B = { ay: ayNow(), sek: 'ay' };
const btNorm = () => { S.bt = { ...{ g: {}, lim: {}, s: {}, va: {}, nk: null }, ...(S.bt || {}) }; return S.bt; }; btNorm();
const raw = () => Object.entries(S.bt.g).map(e => ({ id: e[0], ...e[1] })).sort((x, y) => y.d.localeCompare(x.d) || (y.ts || 0) - (x.ts || 0));
const gunlu = (ay, g) => ay + '-' + pad2(Math.min(Math.max(1, g || 1), ayGun(ay)));
const tkA = (e, i) => { const b = Math.floor(e.a / e.tk); return i ? b : e.a - b * (e.tk - 1); };
const tkAy = (e, i) => ayAdd(e.d.slice(0, 7), (e.o || 0) + i);
const tkGun = (e, i) => gunlu(tkAy(e, i), +e.d.slice(8));
function sabV(s, ay) { if (s.x && ay in s.x) return s.x[ay]; if (s.b && ay >= s.b) return 0; let r = 0, m = ''; for (const k in s.v) if (k <= ay && k > m) { m = k; r = s.v[k]; } return r; }
function bEnt(ay) { // bir ayın bütün hareketleri: elle girilenler + o aya düşen taksitler + sabitler
  const r = [];
  for (const id in S.bt.g) { const e = S.bt.g[id]; if (!e.tk) { if (e.d.slice(0, 7) === ay) r.push({ ...e, id }); continue; } const f = tkAy(e, 0), i = (+ay.slice(0, 4) - +f.slice(0, 4)) * 12 + +ay.slice(5) - +f.slice(5); if (i >= 0 && i < e.tk) r.push({ ...e, id, a: tkA(e, i), d: tkGun(e, i), no: i + 1 }); }
  for (const id in S.bt.s) { const s = S.bt.s[id], a = sabV(s, ay); if (a > 0) r.push({ id, sb: 1, t: s.t, a, c: s.c, n: s.n, p: s.p, d: gunlu(ay, s.g), ts: 0 }); }
  return r.sort((x, y) => y.d.localeCompare(x.d) || (y.ts || 0) - (x.ts || 0));
}
const top2 = (l, t) => l.reduce((s, e) => s + (e.t === t ? e.a : 0), 0);
const kisi = p => p === 'o' ? 'Ortak' : S.n[p] || 'Ortak';
const bId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function gecen(ay) { // önceki en yakın ayın elle girilmiş kazançları, bu ayda henüz olmayanlar
  const l = raw().filter(e => e.t === 'k' && e.d.slice(0, 7) < ay); if (!l.length) return []; const a = l[0].d.slice(0, 7), k = e => [e.c, e.p, norm(e.n)].join('|'), have = new Set(bEnt(ay).filter(e => e.t === 'k').map(k));
  return l.filter(e => e.d.slice(0, 7) === a && !have.has(k(e))).reverse();
}
function nakit() { // girilen tutar + o andan bugüne kadarki hareketler
  const n = S.bt.nk; if (!n) return null; const t = today(); let k = 0, h = 0;
  for (let a = n.d.slice(0, 7); a <= t.slice(0, 7); a = ayAdd(a, 1)) for (const e of bEnt(a)) if (e.d <= t && (e.d > n.d || e.d === n.d && (e.ts || 0) > n.ts && !(e.no > 1))) e.t === 'k' ? k += e.a : h += e.a;
  return { k, h, son: n.k + k - h };
}
const taksitler = () => raw().filter(e => e.tk).map(e => { const t = today(); let od = 0, kal = 0; for (let i = 0; i < e.tk; i++) if (tkGun(e, i) <= t) od++; else kal += tkA(e, i); return { ...e, od, kal }; });
function btMig() { // ilk sürümde "her ay var" işaretlenen harcamalar sabite dönüşür
  const G = {}; let c = 0; raw().filter(e => e.s).forEach(e => { const k = [e.t, e.c, e.p, norm(e.n)].join('|'); if (!G[k]) G[k] = e; });
  for (const k in G) { const e = G[k], id = 'm' + e.id; if (!S.bt.s[id]) { S.bt.s[id] = { t: e.t, n: e.n || catN(e), c: e.c, p: e.p, g: +e.d.slice(8), v: { [ayAdd(e.d.slice(0, 7), 1)]: e.a }, ts: e.ts || 1 }; c++; } }
  for (const id in S.bt.g) if (S.bt.g[id].s) { delete S.bt.g[id].s; c++; } if (c) { save(); refresh(); }
}

/* ---------- Uygulamalar ---------- */
function rApps() {
  const l = bEnt(ayNow()), k = top2(l, 'k'), h = top2(l, 'h'), nk = nakit(), n = Object.values(S.sp.b || {}).filter(i => i.type === 'series' && i.st === 'doing' && nextEp(i) && aired(nextEp(i), i)).length;
  const tile = (a, i, t, s) => `<button class="app" data-a="${a}">${ic(i)}<div class="bc" style="font-size:25px;margin-top:auto">${t}</div><div class="mu sm">${s}</div></button>`;
  return `<div class="pad"><h1>Uygulamalar</h1><div class="apps">${tile('butce', 'cuzdan', 'Bütçe', k ? `Bu ay kalan ${tl(k - h)}` : h ? `Bu ay ${tl(h)} gider` : nk ? `Nakit ${tl(nk.son)}` : 'Aylık kazanç ve harcama')}${tile('izle', 'home', 'Film ve dizi', n ? n + ' dizide sıradaki bölüm hazır' : 'Birlikte takip')}</div></div>`;
}

/* ---------- Bütçe: dört sekme ---------- */
const SEK = [['ay', 'Ay', 'fis'], ['sabit', 'Sabitler', 'tekrar'], ['taksit', 'Taksitler', 'dilim'], ['bilanco', 'Bilanço', 'terazi']];
const rButce = () => `<div class="bsay">${{ ay: rAy, sabit: rSabit, taksit: rTaksit, bilanco: rBil }[B.sek]()}</div><nav class="bnav">${SEK.map(x => `<button data-a="bSek" data-x="${x[0]}" class="${B.sek === x[0] ? 'on' : ''}">${ic(x[2])}${x[1]}</button>`).join('')}</nav>`;
const satir = e => `<button class="hr" data-a="${e.sb ? 'bTekAy' : 'bDuz'}" data-x="${e.id}" data-v="${e.d.slice(0, 7)}"><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(e.n || catN(e))}</span><span class="mu sm el" style="display:block">${[e.n ? catN(e) : '', e.no ? `${e.no}/${e.tk} taksit` : e.sb ? 'sabit' : '', kisi(e.p)].filter(Boolean).map(esc).join(' · ')}</span></span><b class="${e.t === 'k' ? 'gel' : ''}">${tl(e.t === 'k' ? e.a : -e.a, e.t === 'k')}</b></button>`;
const gunlere = l => { let g = ''; return l.map(e => (e.d !== g ? `<div class="gun pad">${(g = e.d) === today() ? 'Bugün' : fdate(e.d)}</div>` : '') + satir(e)).join(''); };
const satirK = (t, v, x = '') => `<div class="row" style="margin-top:4px"><span class="sp">${t}</span><b class="${x}">${v}</b></div>`;

function rAy() {
  const ay = B.ay, l = bEnt(ay), k = top2(l, 'k'), h = top2(l, 'h'), kal = k - h, simdi = ay === ayNow(), t = today(), gun = simdi ? ayGun(ay) - +t.slice(8) + 1 : 0, bek = simdi ? l.filter(e => e.d > t) : [], bekH = top2(bek, 'h'), ol = simdi ? l.filter(e => e.d <= t) : l;
  const not = !k ? 'Kazançları girince kalan hesaplanır' : kal < 0 ? `Harcama kazancı ${tl(-kal)} aşıyor` : simdi && kal > 0 ? (gun > 1 ? `Ay sonuna ${gun} gün var, günde ${tl(Math.floor(kal / gun / 100) * 100)} harcanabilir` : 'Ayın son günü') : kal > 0 ? 'Bu ay artan' : 'Tam denk geldi';
  let o = bar('Bütçe') + `<div class="row pad" style="justify-content:space-between"><button class="ib" data-a="bAy" data-v="-1" aria-label="Önceki ay">${ic('back')}</button><h2 style="font-size:27px">${ayAd(ay)}</h2><button class="ib" data-a="bAy" data-v="1" aria-label="Sonraki ay">${ic('next')}</button></div>
  <div class="pad"><div class="fis">${satirK('Kazanç', tl(k))}${satirK('Harcama', tl(-h))}<hr>
  <div style="font-weight:600">${k ? 'Kalan' : 'Harcanan'}</div><div class="kal ${k && kal < 0 ? 'ek' : ''}">${tl(k ? kal : h)}</div>${k ? `<div class="pr" style="background:#2a1a1c24;margin-top:12px"><b style="width:${Math.min(100, h / k * 100)}%"></b></div>` : ''}<div class="sm" style="margin-top:9px;color:var(--inkm)">${not}${bekH ? `. Henüz ödenmeyen ${tl(bekH)} düşülmüş hali` : ''}</div></div>
  <div class="row" style="margin-top:14px"><button class="btn p sp" data-a="bEkle" data-x="h">${ic('plus')}Harcama ekle</button><button class="btn sp" data-a="bEkle" data-x="k">${ic('plus')}Kazanç ekle</button></div>`;
  if (!k && ay >= ayAdd(ayNow(), -1)) o += `<button class="warn" data-a="bBas">${ic('cuzdan')}<div class="sp"><b>${ayAd(ay, { month: 'long' })} kazançlarını gir</b><div class="mu sm">${gecen(ay).length ? 'Geçen aydan hazır gelir, değişeni düzeltirsin' : 'İkinizin kazancını tek seferde yazın'}</div></div>${ic('next')}</button>`;
  o += '</div>';
  if (bek.length) o += sec('Yaklaşan ödemeler', [...bek].reverse().map(e => satir(e).replace(/<span class="mu sm el" style="display:block">/, m => m + `<b style="color:var(--gold)">${inDays(e.d)}</b> · `)).join(''));
  if (h) {
    const c = {}; l.filter(e => e.t === 'h').forEach(e => c[e.c] = (c[e.c] || 0) + e.a); Object.keys(S.bt.lim).forEach(x => { if (S.bt.lim[x] && !c[x]) c[x] = 0; }); const C = Object.entries(c).sort((a, b) => b[1] - a[1]), mx = C[0][1] || 1;
    o += sec('Nereye gitti', `<div class="pad">${C.map(([x, a]) => { const m = S.bt.lim[x], as = m && a > m; return `<button class="kt" data-a="bKat" data-x="${x}"><div class="row"><span class="sp el" style="font-weight:600">${HK[x] || 'Diğer'}</span><b class="${as ? 'asim' : ''}">${tl(a)}${m ? `<span class="mu" style="font-weight:400"> / ${tl(m)}</span>` : ''}</b></div><div class="pr" style="margin-top:7px"><b style="width:${Math.min(100, a / (m || mx) * 100)}%;${m && !as ? 'background:var(--gold)' : ''}"></b></div>${as ? `<div class="sm asim" style="margin-top:5px">Limiti ${tl(a - m)} aştı</div>` : ''}</button>`; }).join('')}</div>`);
    const P = {}; l.filter(e => e.t === 'h').forEach(e => { const n = kisi(e.p); P[n] = (P[n] || 0) + e.a; }); const alt = []; if (Object.keys(P).length > 1) alt.push(Object.entries(P).sort((a, b) => b[1] - a[1]).map(x => `${esc(x[0])} ${tl(x[1])}`).join(', ') + ' harcadı.');
    if (simdi) { const g = t.slice(8), ge = top2(bEnt(ayAdd(ay, -1)).filter(e => e.d.slice(8) <= g), 'h'), bu = top2(ol, 'h'); if (ge && bu !== ge) alt.push(`Geçen ay bugüne kadar ${tl(ge)} harcanmıştı, bu ay ${tl(Math.abs(bu - ge))} daha ${bu > ge ? 'fazla' : 'az'}.`); }
    if (alt.length) o += `<p class="pad mu sm" style="margin-top:12px">${alt.join('<br>')}</p>`;
  }
  if (ol.length) o += sec('Hareketler', gunlere(ol));
  const A6 = Array.from({ length: 6 }, (_, i) => ayAdd(ay, i - 5)).map(a => { const x = bEnt(a); return [a, top2(x, 'k'), top2(x, 'h')]; });
  if (A6.filter(x => x[1] || x[2]).length > 1) { const mx = Math.max(...A6.map(x => Math.max(x[1], x[2]))); o += sec('Son 6 ay', `<div class="pad"><div class="mu sm"><span class="lj" style="background:var(--gold)"></span>Kazanç <span class="lj" style="background:var(--red);margin-left:12px"></span>Harcama</div><div class="bars cift">${A6.map(x => `<div><span><b style="height:${x[1] / mx * 84}px;background:var(--gold)"></b><b style="height:${x[2] / mx * 84}px"></b></span>${ayAd(x[0], { month: 'short' })}</div>`).join('')}</div></div>`); }
  if (l.length) o += `<div class="pad" style="margin-top:26px"><button class="btn w1" data-a="bCsv">${ic('save')}Bu ayı Excel için indir</button></div>`;
  return o;
}

function rSabit() {
  const ay = ayNow(), L = Object.entries(S.bt.s).map(([id, s]) => ({ id, ...s, bas: Object.keys(s.v).sort()[0] })), ak = L.filter(s => !s.b || s.b > ay).sort((a, b) => a.g - b.g), bi = L.filter(s => s.b && s.b <= ay), tp = t => ak.filter(s => s.t === t).reduce((a, s) => a + sabV(s, ay), 0);
  const tek = s => { const a = sabV({ ...s, x: 0 }, ay), v = Object.keys(s.v).sort(), son = v.find(m => m > ay); return `<button class="hr" data-a="bSabD" data-x="${s.id}"><span class="gn2">${s.g}</span><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(s.n)}</span><span class="mu sm" style="display:block">${esc(catN(s))} · ${esc(kisi(s.p))}${s.b ? ` · ${ayAd(s.b)} itibarıyla bitti` : son ? ` · ${ayAd(son, { month: 'long' })} ayından itibaren ${tl(s.v[son])}` : ''}</span></span><b class="${s.t === 'k' ? 'gel' : ''}">${s.b && s.b <= ay ? '' : a ? tl(a) : 'Başlamadı'}</b></button>`; };
  let o = bar('Sabitler') + `<div class="pad"><div class="fis">${satirK('Sabit kazanç', tl(tp('k')))}<hr><div style="font-weight:600">Her ay sabit gider</div><div class="kal">${tl(tp('h'))}</div><div class="sm" style="margin-top:9px;color:var(--inkm)">Günü gelince o aya kendiliğinden işlenir</div></div><button class="btn p w1" style="margin-top:14px" data-a="bSabE">${ic('plus')}Sabit ekle</button></div>`;
  const G = ak.filter(s => s.t === 'h'), K = ak.filter(s => s.t === 'k'); if (!L.length) o += empty('Henüz sabit yok', 'Kira, aidat, internet, kredi gibi her ay olanları bir kez gir. Maaş da girebilirsin.');
  if (G.length) o += sec('Giderler', G.map(tek).join('')); if (K.length) o += sec('Kazançlar', K.map(tek).join('')); if (bi.length) o += sec('Bitenler', `<div style="opacity:.65">${bi.map(tek).join('')}</div>`);
  return o;
}

function rTaksit() {
  const L = taksitler(), ak = L.filter(e => e.kal).sort((a, b) => a.tk - a.od - (b.tk - b.od)), bi = L.filter(e => !e.kal), top_ = ak.reduce((s, e) => s + e.kal, 0), bu = bEnt(ayNow()).filter(e => e.no).reduce((s, e) => s + e.a, 0);
  const tek = e => `<button class="hr" data-a="bDuz" data-x="${e.id}" style="align-items:flex-start"><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(e.n || catN(e))}</span><span class="mu sm" style="display:block">${e.kal ? `Ayda ${tl(tkA(e, 1))} · ${e.od}/${e.tk} ödendi · son ${ayAd(tkAy(e, e.tk - 1), { month: 'long', year: 'numeric' })}` : `${tl(e.a)}, bitti`}</span>${e.kal ? `<span class="dots" style="--o:1">${Array.from({ length: e.tk }, (_, i) => `<b class="${i < e.od ? 'w' : ''}" style="${i < e.od ? '' : 'background:var(--s2)'}"></b>`).join('')}</span>` : ''}</span><b>${e.kal ? tl(e.kal) : ''}</b></button>`;
  let o = bar('Taksitler') + `<div class="pad"><div class="fis">${satirK('Bu ayın taksitleri', tl(bu))}<hr><div style="font-weight:600">Kalan taksit borcu</div><div class="kal">${tl(top_)}</div></div><button class="btn p w1" style="margin-top:14px" data-a="bEkle" data-x="h" data-v="tk">${ic('plus')}Taksitli harcama ekle</button></div>`;
  if (!L.length) o += empty('Taksit yok', 'Toplam tutarı ve taksit sayısını gir, aylara kendiliğinden bölünür.'); if (ak.length) o += sec('Devam edenler', ak.map(tek).join('')); if (bi.length) o += sec('Bitenler', `<div style="opacity:.65">${bi.map(tek).join('')}</div>`);
  return o;
}

function rBil() {
  const n = nakit(), V = Object.entries(S.bt.va).map(e => ({ id: e[0], ...e[1] })).sort((a, b) => b.k - a.k), va = V.filter(x => x.t === 'v'), bo = V.filter(x => x.t === 'b'), sv = va.reduce((s, x) => s + x.k, 0), sb = bo.reduce((s, x) => s + x.k, 0), tk = taksitler().reduce((s, e) => s + e.kal, 0), net = (n ? n.son : 0) + sv - sb - tk;
  let o = bar('Bilanço') + '<div class="pad">';
  if (!n) o += `<div class="fis"><div style="font-weight:600">Elinizdeki nakit</div><p style="margin-top:6px">Şu an elinizde ve hesabınızda ne kadar olduğunu bir kez girin. Bundan sonra her kazanç ve harcamada kendiliğinden güncellenir.</p></div><button class="btn p w1" style="margin-top:14px" data-a="bNak">${ic('plus')}Nakit gir</button>`;
  else o += `<div class="fis"><div style="font-weight:600">Elinizdeki nakit</div><div class="kal ${n.son < 0 ? 'ek' : ''}">${tl(n.son)}</div><hr>${satirK(`${fdate(S.bt.nk.d)} girilen`, tl(S.bt.nk.k))}${satirK('O günden beri kazanç', tl(n.k, 1))}${satirK('O günden beri harcama', tl(-n.h))}</div><button class="btn w1" style="margin-top:14px" data-a="bNak">${ic('pen')}Gerçek tutara eşitle</button>`;
  o += '</div>' + sec('Genel durum', `<div class="pad bl">${satirK('Nakit', n ? tl(n.son) : 'Girilmedi')}${satirK('Varlıklar', tl(sv, 1))}${satirK('Borçlar', tl(-sb))}${satirK('Kalan taksitler', tl(-tk))}<div class="row net"><span class="sp">Net durum</span><b class="${net < 0 ? 'asim' : ''}">${tl(net)}</b></div></div>`);
  const ls = (l, t) => l.map(x => `<button class="hr" data-a="bVar" data-x="${x.id}"><span class="sp el" style="font-weight:600">${esc(x.n)}</span><b>${tl(t === 'b' ? -x.k : x.k)}</b></button>`).join(''), ek = t => `<button class="more" data-a="bVarE" data-x="${t}">Ekle</button>`;
  o += sec('Varlıklar', ls(va, 'v') || '<p class="pad mu">Altın, döviz, birikim gibi nakit dışında olanlar.</p>', ek('v')) + sec('Borçlar', ls(bo, 'b') || '<p class="pad mu">Kredi, kart borcu ya da birine olan borç. Taksitler buraya ayrıca yazılmaz.</p>', ek('b'));
  const G = Array.from({ length: 6 }, (_, i) => ayAdd(ayNow(), i + 1)).map(a => { const l = bEnt(a), s = top2(l.filter(e => e.sb), 'h'), x = l.reduce((q, e) => q + (e.no ? e.a : 0), 0); return [a, s, x, top2(l, 'h')]; }), mx = Math.max(...G.map(g => g[3]));
  if (mx) o += sec('Gelecek ayların yükü', `<div class="pad">${G.map(g => `<div style="padding:8px 0"><div class="row"><span class="sp" style="font-weight:600">${ayAd(g[0])}</span><b style="font-variant-numeric:tabular-nums">${tl(g[3])}</b></div><div class="pr yk"><b style="width:${g[1] / mx * 100}%"></b><b style="width:${g[2] / mx * 100}%;background:var(--gold)"></b></div></div>`).join('')}<div class="mu sm" style="margin-top:6px"><span class="lj" style="background:var(--red)"></span>Sabit <span class="lj" style="background:var(--gold);margin-left:12px"></span>Taksit</div></div>`);
  return o;
}

/* ---------- Giriş pencereleri ---------- */
const E = {}, sil = () => Object.keys(E).forEach(k => delete E[k]);
const chip = (a, x, on, t) => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-x="${x}">${esc(t)}</button>`;
const adim = (a, t, l) => `<div class="adim"><button class="ib" data-a="${a}" data-v="-1" aria-label="${l} azalt">${ic('back')}</button><b>${t}</b><button class="ib" data-a="${a}" data-v="1" aria-label="${l} artır">${ic('next')}</button></div>`;
const tutar = v => `<div class="tutar"><span>₺</span><input id="ba" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(v)}" aria-label="Tutar"></div>`;
const kimler = () => `<div class="sar" style="margin-top:12px">${[...Object.keys(S.n), 'o'].map(p => chip('bP', p, E.p === p, kisi(p))).join('')}</div>`;
const etk = (t, m = 16) => `<div class="mu sm" style="margin:${m}px 0 7px">${t}</div>`;
const tkOz = () => { const a = para(($('#ba') || {}).value || E.at || yaz(E.a)), e = { a, tk: E.tk, d: E.d, o: E.o || 0 }; return a ? `Ayda ${tl(tkA(e, 1))}, ${ayAd(tkAy(e, 0))} ile ${ayAd(tkAy(e, E.tk - 1))} arası` : 'Üstteki tutar toplam tutardır, aylara bölünür'; };
function girSheet() {
  const h = E.t === 'h', K = h ? HK : KK;
  sheet(`<h2>${E.id ? (E.mod === 'tk' ? 'Taksitli harcamayı düzenle' : h ? 'Harcamayı düzenle' : 'Kazancı düzenle') : h ? 'Harcama' : 'Kazanç'}</h2>${tutar(E.at || yaz(E.a))}
  <div class="sar">${[['tek', 'Tek sefer'], ...(h ? [['tk', 'Taksitli']] : []), ...(E.id ? [] : [['ay', 'Her ay']])].map(m => chip('bMod', m[0], E.mod === m[0], m[1])).join('')}</div>
  ${E.mod === 'tk' ? `${adim('bTk', E.tk + ' taksit', 'Taksit')}<div class="sar">${[2, 3, 6, 9, 12].map(x => chip('bTkS', x, E.tk === x, x)).join('')}</div>${etk('İlk taksit')}<div class="sar">${chip('bIlk', 0, !E.o, ayAd(E.d.slice(0, 7), { month: 'long' }))}${chip('bIlk', 1, E.o === 1, ayAd(ayAdd(E.d.slice(0, 7), 1), { month: 'long' }))}</div><p id="tkoz" class="sm" style="margin-top:12px;color:var(--gold);font-weight:600">${tkOz()}</p>` : E.mod === 'ay' ? '<p class="mu sm" style="margin-top:10px">Sabitlere eklenir, seçtiğin tarihten itibaren her ay aynı gün işlenir.</p>' : ''}
  ${etk('Kategori')}<div class="sar">${Object.entries(K).map(x => chip('bC', x[0], E.c === x[0], x[1])).join('')}</div>
  <input class="fld" id="bn" style="margin-top:14px" maxlength="80" placeholder="${E.mod === 'tek' ? 'Not, istersen' : 'Ne için?'}" value="${esc(E.n || '')}"><input class="fld" id="bd" style="margin-top:10px" type="date" value="${E.d}" aria-label="Tarih">${kimler()}
  <button class="btn p w1" style="margin-top:16px" data-a="bKay">${E.id ? 'Kaydet' : 'Ekle'}</button>${E.id ? `<button class="btn w1" style="margin-top:10px" data-a="bSil">${ic('trash')}${E.mod === 'tk' ? 'Bütün taksitleri sil' : 'Sil'}</button>` : ''}`);
}
function sabSheet() {
  const K = E.t === 'h' ? HK : KK, s = E.id && S.bt.s[E.id], v = s ? Object.keys(s.v).sort() : [];
  sheet(`<h2>${E.id ? 'Sabiti düzenle' : 'Yeni sabit'}</h2>${E.id ? '' : `<div class="sar" style="margin-top:14px">${chip('bSt', 'h', E.t === 'h', 'Gider')}${chip('bSt', 'k', E.t === 'k', 'Kazanç')}</div>`}<input class="fld" id="bn" style="margin-top:14px" maxlength="60" placeholder="${E.t === 'h' ? 'Adı: kira, internet…' : 'Adı: maaş, kira geliri…'}" value="${esc(E.n || '')}">${tutar(E.at || yaz(E.a))}
  ${etk(E.id ? 'Bu tutar hangi aydan itibaren geçerli?' : 'Hangi aydan itibaren?', 4)}${adim('bSm', ayAd(E.m), 'Ay')}${v.length > 1 || v[0] && s ? `<p class="mu sm" style="margin-top:8px">Önceki aylar değişmez. Kayıtlı: ${v.map(m => `${ayAd(m)} itibarıyla ${tl(s.v[m])}`).join(', ')}</p>` : ''}
  ${etk('Ayın kaçında?')}${adim('bSg', 'Ayın ' + E.g + '. günü', 'Gün')}${etk('Kategori')}<div class="sar">${Object.entries(K).map(x => chip('bC', x[0], E.c === x[0], x[1])).join('')}</div>${kimler()}
  <button class="btn p w1" style="margin-top:16px" data-a="bSabK">Kaydet</button>${E.id ? `<button class="btn w1" style="margin-top:10px" data-a="bSabB">${ayAd(E.m)} itibarıyla bitir</button><button class="btn w1" style="margin-top:10px" data-a="bSabS">${ic('trash')}Geçmişiyle birlikte sil</button>` : ''}`);
}
const al = () => { const q = i => ($('#' + i) || {}).value; if ($('#ba')) E.at = q('ba'); if ($('#bn')) E.n = q('bn').trim(); if (q('bd')) E.d = q('bd'); };
const tekrar = () => { const y = $('#sheet').scrollTop; E.sab ? sabSheet() : girSheet(); $('#sheet').scrollTop = y; };
let basR = [];
function basSheet() {
  basR = gecen(B.ay); if (!basR.length) basR = Object.keys(S.n).map(p => ({ t: 'k', c: 'maas', p, a: 0, n: '' }));
  sheet(`<h2>${ayAd(B.ay, { month: 'long' })} kazançları</h2><p class="mu" style="margin:4px 0 10px">Bu ay olmayanı boş bırak.</p>${basR.map((e, i) => `<label class="bs"><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(e.n || kisi(e.p))}</span><span class="mu sm">${esc(catN(e))}${e.n ? ' · ' + esc(kisi(e.p)) : ''}</span></span><input class="fld" id="bs${i}" inputmode="decimal" autocomplete="off" placeholder="0" value="${yaz(e.a)}"></label>`).join('')}<button class="btn p w1" style="margin-top:18px" data-a="bBasK">Kaydet</button><p class="mu sm" style="margin-top:12px">Maaş hep aynıysa Sabitler'e kazanç olarak ekle, her ay kendiliğinden gelir.</p>`);
}
function katSheet(x) { const l = bEnt(B.ay).filter(e => e.t === 'h' && e.c === x), t = top2(l, 'h'); sheet(`<h2>${HK[x] || 'Diğer'}</h2><p class="mu" style="margin-top:4px">${ayAd(B.ay)}, ${l.length} harcama, toplam ${tl(t)}</p><label class="mu sm" style="display:block;margin:18px 0 6px">Aylık limit</label><input class="fld" id="bl" inputmode="decimal" autocomplete="off" placeholder="Limit yok" value="${yaz(S.bt.lim[x])}"><p class="mu sm" style="margin-top:7px">Aşınca burada kırmızı görünür. Boş bırakırsan kalkar.</p><button class="btn p w1" style="margin-top:14px" data-a="bLim" data-x="${x}">Kaydet</button>`); }
const bGeri = (id, e, k = 'g') => () => { if (e) S.bt[k][id] = e; else delete S.bt[k][id]; save(); refresh(); };
const kop = o => o ? JSON.parse(JSON.stringify(o)) : null;
Object.assign(A, {
  butce() { B.ay = ayNow(); B.sek = 'ay'; push(rButce); }, izle: () => go('home'), stat: () => push(rStat),
  bSek(e, x) { B.sek = x; cur().redraw(); cur().el.scrollTop = 0; }, bAy(e, x, v) { B.ay = ayAdd(B.ay, +v); cur().redraw(); cur().el.scrollTop = 0; },
  bEkle(e, x, v) { sil(); const son = raw().find(z => z.t === x && z.p === S.me); Object.assign(E, { t: x, mod: v || 'tek', tk: 3, o: 0, c: x === 'k' ? 'maas' : v ? 'diger' : son ? son.c : 'market', p: S.me, d: v || B.ay === ayNow() ? today() : B.ay + '-01' }); girSheet(); setTimeout(() => $('#ba') && $('#ba').focus(), 60); },
  bDuz(e, x) { const z = S.bt.g[x]; if (!z) return; sil(); Object.assign(E, z, { id: x, mod: z.tk ? 'tk' : 'tek', tk: z.tk || 3 }); girSheet(); },
  bC(e, x) { al(); E.c = x; tekrar(); }, bP(e, x) { al(); E.p = x; tekrar(); }, bMod(e, x) { al(); E.mod = x; tekrar(); }, bTk(e, x, v) { al(); E.tk = Math.min(60, Math.max(2, E.tk + +v)); tekrar(); }, bTkS(e, x) { al(); E.tk = +x; tekrar(); }, bIlk(e, x) { al(); E.o = +x; tekrar(); },
  bKay() {
    al(); const a = para(E.at); if (!a) return toast('Tutarı yaz'); const ad = E.n || catN(E);
    if (E.mod === 'ay') { const id = bId(); S.bt.s[id] = { t: E.t, n: ad, c: E.c, p: E.p, g: +E.d.slice(8), v: { [E.d.slice(0, 7)]: a }, ts: Date.now() }; save(); N.haptic(1); unsheet(); return toast(`${ad} her aya eklendi`, bGeri(id, null, 's')); }
    const id = E.id || bId(), old = kop(S.bt.g[id]), n = { t: E.t, a, c: E.c, d: E.d, p: E.p, ts: E.ts || Date.now() }; if (E.n) n.n = E.n; if (E.mod === 'tk') { n.tk = E.tk; if (E.o) n.o = E.o; }
    S.bt.g[id] = n; save(); N.haptic(1); if (B.sek === 'ay') B.ay = n.tk ? tkAy(n, 0) : E.d.slice(0, 7); unsheet(); toast(n.tk ? `${ad} ${n.tk} aya bölündü` : `${ad} ${tl(a)} ${old ? 'kaydedildi' : 'eklendi'}`, bGeri(id, old));
  },
  bSil() { const id = E.id, old = kop(S.bt.g[id]); delete S.bt.g[id]; save(); unsheet(); toast('Silindi', bGeri(id, old)); },
  // sabitler
  bSabE() { sil(); Object.assign(E, { sab: 1, t: 'h', c: 'ev', p: 'o', g: 1, m: ayNow() }); sabSheet(); },
  bSabD(e, x) { const s = S.bt.s[x]; if (!s) return; sil(); const bas = Object.keys(s.v).sort()[0], m = bas > ayNow() ? bas : ayNow(); Object.assign(E, { sab: 1, id: x, t: s.t, c: s.c, p: s.p, g: s.g, n: s.n, m, a: sabV({ v: s.v }, m) }); sabSheet(); },
  bSt(e, x) { al(); E.t = x; E.c = x === 'h' ? 'ev' : 'maas'; if (x === 'k') E.p = S.me; tekrar(); }, bSm(e, x, v) { al(); E.m = ayAdd(E.m, +v); tekrar(); }, bSg(e, x, v) { al(); E.g = (E.g - 1 + +v + 31) % 31 + 1; tekrar(); },
  bSabK() {
    al(); const a = para(E.at || yaz(E.a)); if (!E.n) return toast('Adını yaz'); if (!a) return toast('Tutarı yaz'); const id = E.id || bId(), old = kop(S.bt.s[id]), s = old ? kop(old) : { v: {}, ts: Date.now() };
    Object.assign(s, { t: E.t, n: E.n, c: E.c, p: E.p, g: E.g }); if (!old || sabV({ v: s.v }, E.m) !== a || s.b && s.b <= E.m) { for (const k in s.v) if (k >= E.m) delete s.v[k]; s.v[E.m] = a; if (s.x) { for (const k in s.x) if (k >= E.m) delete s.x[k]; } if (s.b && s.b <= E.m) delete s.b; }
    S.bt.s[id] = s; save(); N.haptic(1); unsheet(); toast(`${E.n}: ${ayAd(E.m)} itibarıyla ${tl(a)}`, bGeri(id, old, 's'));
  },
  bSabB() { const id = E.id, old = kop(S.bt.s[id]), m = E.m; S.bt.s[id] = { ...kop(old), b: m }; save(); unsheet(); toast(`${old.n} ${ayAd(m)} itibarıyla bitti`, bGeri(id, old, 's')); },
  bSabS() { const id = E.id, old = kop(S.bt.s[id]); delete S.bt.s[id]; save(); unsheet(); toast(old.n + ' silindi', bGeri(id, old, 's')); },
  bTekAy(e, x, v) { const s = S.bt.s[x]; if (!s) return; sheet(`<h2>${esc(s.n)}</h2><p class="mu" style="margin-top:4px">${ayAd(v)}, sabit ${s.t === 'k' ? 'kazanç' : 'gider'}</p>${tutar(yaz(sabV(s, v)))}<button class="btn p w1" data-a="bTekK" data-x="${x}" data-v="${v}">Sadece bu ay için kaydet</button><button class="btn w1" style="margin-top:10px" data-a="bTekY" data-x="${x}" data-v="${v}">Bu ay yok</button><button class="btn w1" style="margin-top:10px" data-a="bSabD" data-x="${x}">Sabiti düzenle</button>`); },
  bTekK(e, x, v) { const a = para($('#ba').value); if (!a) return toast('Tutarı yaz'); const old = kop(S.bt.s[x]), s = S.bt.s[x]; s.x = { ...(s.x || {}), [v]: a }; if (sabV({ v: s.v }, v) === a) delete s.x[v]; save(); unsheet(); toast(`${s.n}, sadece ${ayAd(v, { month: 'long' })}: ${tl(a)}`, bGeri(x, old, 's')); },
  bTekY(e, x, v) { const old = kop(S.bt.s[x]), s = S.bt.s[x]; s.x = { ...(s.x || {}), [v]: 0 }; save(); unsheet(); toast(`${s.n} ${ayAd(v, { month: 'long' })} ayından çıkarıldı`, bGeri(x, old, 's')); },
  // bilanço
  bNak() { const n = nakit(); sheet(`<h2>Elinizdeki nakit</h2><p class="mu" style="margin-top:4px">Cüzdan ve hesaplarda şu an toplam ne var? Bundan sonraki hareketler bu tutarın üstüne işlenir.</p>${tutar(n ? yaz(Math.max(0, n.son)) : '')}<button class="btn p w1" data-a="bNakK">Kaydet</button>`); setTimeout(() => $('#ba') && $('#ba').focus(), 60); },
  bNakK() { const t = $('#ba').value, a = para(t); if (!a && !/^\s*0/.test(t)) return toast('Tutarı yaz'); const old = kop(S.bt.nk); S.bt.nk = { k: a, d: today(), ts: Date.now() }; save(); N.haptic(1); unsheet(); toast('Nakit ' + tl(a), () => { S.bt.nk = old; save(); refresh(); }); },
  bVarE(e, x) { sil(); E.vt = x; A.bVar(null, ''); },
  bVar(e, x) { const v = S.bt.va[x], t = v ? v.t : E.vt; E.vt = t; sheet(`<h2>${v ? esc(v.n) : t === 'v' ? 'Yeni varlık' : 'Yeni borç'}</h2><input class="fld" id="bn" style="margin-top:14px" maxlength="60" placeholder="${t === 'v' ? 'Adı: altın, dolar, birikim…' : 'Adı: kredi, kart borcu…'}" value="${esc(v ? v.n : '')}">${tutar(v ? yaz(v.k) : '')}<p class="mu sm" style="margin-top:-6px">${t === 'v' ? 'Bugünkü TL karşılığı.' : 'Kalan toplam borç.'} Değiştikçe sen güncellersin.</p><button class="btn p w1" style="margin-top:14px" data-a="bVarK" data-x="${x}">Kaydet</button>${v ? `<button class="btn w1" style="margin-top:10px" data-a="bVarS" data-x="${x}">${ic('trash')}Sil</button>` : ''}`); },
  bVarK(e, x) { const n = $('#bn').value.trim(), k = para($('#ba').value); if (!n) return toast('Adını yaz'); if (!k) return toast('Tutarı yaz'); const id = x || bId(), old = kop(S.bt.va[id]); S.bt.va[id] = { t: E.vt, n, k, ts: Date.now() }; save(); unsheet(); toast(`${n} ${tl(k)}`, bGeri(id, old, 'va')); },
  bVarS(e, x) { const old = kop(S.bt.va[x]); delete S.bt.va[x]; save(); unsheet(); toast(old.n + ' silindi', bGeri(x, old, 'va')); },
  bBas: basSheet, bBasK() { const ids = []; basR.forEach((e, i) => { const a = para($('#bs' + i).value); if (!a) return; const id = bId() + i, n = { t: 'k', a, c: e.c, p: e.p, d: B.ay + '-01', ts: Date.now() + i }; if (e.n) n.n = e.n; S.bt.g[id] = n; ids.push(id); }); if (!ids.length) return toast('En az bir tutar yaz'); save(); N.haptic(1); unsheet(); toast(ids.length + ' kazanç eklendi', () => { ids.forEach(i => delete S.bt.g[i]); save(); refresh(); }); },
  bKat: (e, x) => katSheet(x), bLim(e, x) { const a = para($('#bl').value); if (a) S.bt.lim[x] = a; else delete S.bt.lim[x]; save(); unsheet(); },
  bCsv() { const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; N.exportFile('butce-' + B.ay + '.csv', 'text/csv', '\ufeff' + [['Tarih', 'Tür', 'Kategori', 'Not', 'Kişi', 'Şekil', 'Tutar'], ...bEnt(B.ay).reverse().map(e => [e.d, e.t === 'k' ? 'Kazanç' : 'Harcama', catN(e), e.n, kisi(e.p), e.no ? `${e.no}/${e.tk} taksit` : e.sb ? 'Sabit' : 'Tek', (e.a / 100).toFixed(2).replace('.', ',')])].map(r => r.map(q).join(';')).join('\r\n')); }
});
document.addEventListener('input', e => { if ((e.target.id === 'ba' || e.target.id === 'bd') && $('#tkoz')) { if (e.target.id === 'bd' && e.target.value) E.d = e.target.value; $('#tkoz').textContent = tkOz(); } });
