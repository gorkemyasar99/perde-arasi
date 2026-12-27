'use strict';
/* Uygulamalar sekmesi ve ortak aylık bütçe. Tutarlar kuruş olarak tam sayı saklanır.
   S.bt.g[id] = { t:'h'|'k' (harcama/kazanç), a:kuruş, c:kategori, n:not, d:'YYYY-AA-GG', p:kişi, s:1 her ay tekrarlanır, ts }  S.bt.lim = { kategori: kuruş } */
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
const B = { ay: ayNow() };
const bEnt = ay => Object.entries(S.bt.g).filter(e => !ay || e[1].d.slice(0, 7) === ay).map(e => ({ id: e[0], ...e[1] })).sort((x, y) => y.d.localeCompare(x.d) || (y.ts || 0) - (x.ts || 0));
const top2 = (l, t) => l.reduce((s, e) => s + (e.t === t ? e.a : 0), 0);
const kisi = p => p === 'o' ? 'Ortak' : S.n[p] || 'Ortak';
const bId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function sabit(ay) { // önceki en yakın aydan, bu ayda henüz olmayan kazançlar ve her ay tekrarlananlar
  const once = [...new Set(bEnt().map(e => e.d.slice(0, 7)))].filter(a => a < ay).sort().reverse(), var_ = bEnt(ay), k = e => [e.t, e.c, e.p, norm(e.n)].join('|'), have = new Set(var_.map(k));
  const ka = once.find(a => bEnt(a).some(e => e.t === 'k')), ha = once.find(a => bEnt(a).some(e => e.t === 'h' && e.s)); const seen = new Set();
  return [...(ka ? bEnt(ka).filter(e => e.t === 'k') : []), ...(ha ? bEnt(ha).filter(e => e.t === 'h' && e.s) : [])].filter(e => { const x = k(e); if (have.has(x) || seen.has(x)) return false; seen.add(x); return true; }).reverse();
}

/* ---------- Uygulamalar ---------- */
function rApps() {
  const ay = ayNow(), l = bEnt(ay), k = top2(l, 'k'), h = top2(l, 'h'), n = Object.values(S.sp.b || {}).filter(i => i.type === 'series' && i.st === 'doing' && nextEp(i) && aired(nextEp(i), i)).length;
  const tile = (a, i, t, s, x) => `<button class="app" data-a="${a}">${ic(i)}<div class="bc" style="font-size:25px;margin-top:auto">${t}</div><div class="${x || 'mu'} sm">${s}</div></button>`;
  return `<div class="pad"><h1>Uygulamalar</h1><div class="apps">${tile('butce', 'cuzdan', 'Bütçe', k ? `Kalan ${tl(k - h)}` : h ? `${tl(h)} harcandı` : 'Aylık kazanç ve harcama')}${tile('izle', 'home', 'Film ve dizi', n ? n + ' dizide sıradaki bölüm hazır' : 'Birlikte takip')}</div></div>`;
}

/* ---------- Bütçe sayfası ---------- */
function rButce() {
  const ay = B.ay, l = bEnt(ay), k = top2(l, 'k'), h = top2(l, 'h'), kal = k - h, simdi = ay === ayNow(), gun = simdi ? ayGun(ay) - +today().slice(8) + 1 : 0, ilk = !Object.keys(S.bt.g).length;
  const not = !k ? 'Kazançları girince kalan hesaplanır' : kal < 0 ? `Harcama kazancı ${tl(-kal)} aştı` : simdi && kal > 0 ? (gun > 1 ? `Ay sonuna ${gun} gün var, günde ${tl(Math.floor(kal / gun / 100) * 100)} harcanabilir` : 'Ayın son günü') : kal > 0 ? 'Bu ay artan' : 'Tam denk geldi';
  let o = bar('Bütçe') + `<div class="row pad" style="justify-content:space-between"><button class="ib" data-a="bAy" data-v="-1" aria-label="Önceki ay">${ic('back')}</button><h2 style="font-size:27px">${ayAd(ay)}</h2><button class="ib" data-a="bAy" data-v="1" aria-label="Sonraki ay">${ic('next')}</button></div>
  <div class="pad"><div class="fis"><div class="row"><span class="sp">Kazanç</span><b>${tl(k)}</b></div><div class="row" style="margin-top:4px"><span class="sp">Harcama</span><b>${tl(-h)}</b></div><hr>
  <div style="font-weight:600">${k ? 'Kalan' : 'Harcanan'}</div><div class="kal ${k && kal < 0 ? 'ek' : ''}">${tl(k ? kal : h)}</div>${k ? `<div class="pr" style="background:#2a1a1c24;margin-top:12px"><b style="width:${Math.min(100, h / k * 100)}%"></b></div>` : ''}<div class="sm" style="margin-top:9px;color:var(--inkm)">${not}</div></div>
  <div class="row" style="margin-top:14px"><button class="btn p sp" data-a="bEkle" data-x="h">${ic('plus')}Harcama ekle</button><button class="btn sp" data-a="bEkle" data-x="k">${ic('plus')}Kazanç ekle</button></div>`;
  if (!k && ay >= ayAdd(ayNow(), -1)) o += `<button class="warn" data-a="bBas">${ic('cuzdan')}<div class="sp"><b>${ayAd(ay, { month: 'long' })} kazançlarını gir</b><div class="mu sm">${ilk ? 'İkinizin kazancını tek seferde yazın' : 'Geçen aydan hazır gelir, değişeni düzeltirsin'}</div></div>${ic('next')}</button>`;
  o += '</div>';
  if (h) {
    const c = {}; l.filter(e => e.t === 'h').forEach(e => c[e.c] = (c[e.c] || 0) + e.a); Object.keys(S.bt.lim).forEach(x => { if (S.bt.lim[x] && !c[x]) c[x] = 0; }); const C = Object.entries(c).sort((a, b) => b[1] - a[1]), mx = C[0][1] || 1;
    o += sec('Nereye gitti', `<div class="pad">${C.map(([x, a]) => { const m = S.bt.lim[x], as = m && a > m; return `<button class="kt" data-a="bKat" data-x="${x}"><div class="row"><span class="sp el" style="font-weight:600">${HK[x] || 'Diğer'}</span><b class="${as ? 'asim' : ''}">${tl(a)}${m ? `<span class="mu" style="font-weight:400"> / ${tl(m)}</span>` : ''}</b></div><div class="pr" style="margin-top:7px"><b style="width:${Math.min(100, a / (m || mx) * 100)}%;${m && !as ? 'background:var(--gold)' : ''}"></b></div>${as ? `<div class="sm asim" style="margin-top:5px">Limiti ${tl(a - m)} aştı</div>` : ''}</button>`; }).join('')}</div>`);
    const P = {}; l.filter(e => e.t === 'h').forEach(e => { const n = kisi(e.p); P[n] = (P[n] || 0) + e.a; }); if (Object.keys(P).length > 1) o += `<p class="pad mu sm" style="margin-top:12px">${Object.entries(P).sort((a, b) => b[1] - a[1]).map(x => `${esc(x[0])} ${tl(x[1])}`).join(', ')} harcadı</p>`;
  }
  const eksik = k ? sabit(ay).filter(e => e.t === 'h') : [];
  if (l.length || eksik.length) { let g = ''; o += sec('Hareketler', l.map(e => { const b = e.d !== g ? `<div class="gun pad">${(g = e.d) === today() ? 'Bugün' : fdate(e.d)}</div>` : ''; return b + `<button class="hr" data-a="bDuz" data-x="${e.id}"><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(e.n || catN(e))}</span><span class="mu sm el" style="display:block">${[e.n ? catN(e) : '', kisi(e.p), e.s ? 'her ay' : ''].filter(Boolean).map(esc).join(' · ')}</span></span><b class="${e.t === 'k' ? 'gel' : ''}">${tl(e.t === 'k' ? e.a : -e.a, e.t === 'k')}</b></button>`; }).join(''), eksik.length ? '<button class="more" data-a="bBas">Sabitleri getir</button>' : ''); }
  const A6 = Array.from({ length: 6 }, (_, i) => ayAdd(ay, i - 5)).map(a => { const x = bEnt(a); return [a, top2(x, 'k'), top2(x, 'h')]; });
  if (A6.filter(x => x[1] || x[2]).length > 1) { const mx = Math.max(...A6.map(x => Math.max(x[1], x[2]))); o += sec('Son 6 ay', `<div class="pad"><div class="mu sm"><span class="lj" style="background:var(--gold)"></span>Kazanç <span class="lj" style="background:var(--red);margin-left:12px"></span>Harcama</div><div class="bars cift">${A6.map(x => `<div><span><b style="height:${x[1] / mx * 84}px;background:var(--gold)"></b><b style="height:${x[2] / mx * 84}px"></b></span>${ayAd(x[0], { month: 'short' })}</div>`).join('')}</div></div>`); }
  if (l.length) o += `<div class="pad" style="margin-top:26px"><button class="btn w1" data-a="bCsv">${ic('save')}Bu ayı Excel için indir</button></div>`;
  return o;
}

/* ---------- Giriş pencereleri ---------- */
const E = {};
const chip = (a, x, on, t) => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-x="${x}">${esc(t)}</button>`;
function girSheet() {
  const h = E.t === 'h', K = h ? HK : KK;
  sheet(`<h2>${E.id ? (h ? 'Harcamayı düzenle' : 'Kazancı düzenle') : h ? 'Harcama' : 'Kazanç'}</h2><div class="tutar"><span>₺</span><input id="ba" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(E.at || yaz(E.a))}" aria-label="Tutar"></div>
  <div class="sar">${Object.entries(K).map(x => chip('bC', x[0], E.c === x[0], x[1])).join('')}</div>
  <input class="fld" id="bn" style="margin-top:14px" maxlength="80" placeholder="Not, istersen" value="${esc(E.n || '')}"><div class="row" style="margin-top:10px"><input class="fld" id="bd" type="date" value="${E.d}" aria-label="Tarih"></div>
  <div class="sar" style="margin-top:12px">${[...Object.keys(S.n), 'o'].map(p => chip('bP', p, E.p === p, kisi(p))).join('')}</div>
  ${h ? `<button class="li" data-a="bS" style="margin-top:4px"><span class="ck ${E.s ? 'on' : ''}">${ic('tick')}</span><span class="sp">Her ay var<br><span class="mu sm">Kira, aidat, abonelik gibi. Ay başında hazır gelir</span></span></button>` : ''}
  <button class="btn p w1" style="margin-top:12px" data-a="bKay">${E.id ? 'Kaydet' : 'Ekle'}</button>${E.id ? `<button class="btn w1" style="margin-top:10px" data-a="bSil">${ic('trash')}Sil</button>` : ''}`);
}
const al = () => { E.at = ($('#ba') || {}).value; E.n = (($('#bn') || {}).value || '').trim(); E.d = ($('#bd') || {}).value || E.d; };
const tekrar = () => { const y = $('#sheet').scrollTop; girSheet(); $('#sheet').scrollTop = y; };
let basR = [];
function basSheet() {
  basR = sabit(B.ay); if (!basR.some(e => e.t === 'k') && !bEnt(B.ay).some(e => e.t === 'k')) basR = Object.keys(S.n).map(p => ({ t: 'k', c: 'maas', p, a: 0, n: '' })).concat(basR);
  const satir = (e, i) => `<label class="bs"><span class="sp"><span class="el" style="display:block;font-weight:600">${esc(e.t === 'k' && !e.n ? kisi(e.p) : e.n || catN(e))}</span><span class="mu sm">${esc(e.t === 'k' && !e.n ? catN(e) : e.n ? catN(e) + ' · ' + kisi(e.p) : kisi(e.p))}</span></span><input class="fld" id="bs${i}" inputmode="decimal" autocomplete="off" placeholder="0" value="${yaz(e.a)}"></label>`;
  const gr = t => { const x = basR.map((e, i) => e.t === t ? satir(e, i) : '').join(''); return x ? `<div style="margin-top:18px;font-weight:700">${t === 'k' ? 'Kazançlar' : 'Her ayki giderler'}</div>${x}` : ''; };
  sheet(`<h2>${ayAd(B.ay, { month: 'long' })} başlangıcı</h2><p class="mu" style="margin-top:4px">Bu ay olmayanı boş bırak.</p>${gr('k')}${gr('h')}<button class="btn p w1" style="margin-top:18px" data-a="bBasK">Kaydet</button>`);
}
function katSheet(x) { const l = bEnt(B.ay).filter(e => e.t === 'h' && e.c === x), t = top2(l, 'h'); sheet(`<h2>${HK[x] || 'Diğer'}</h2><p class="mu" style="margin-top:4px">${ayAd(B.ay)}, ${l.length} harcama, toplam ${tl(t)}</p><label class="mu sm" style="display:block;margin:18px 0 6px">Aylık limit</label><input class="fld" id="bl" inputmode="decimal" autocomplete="off" placeholder="Limit yok" value="${yaz(S.bt.lim[x])}"><p class="mu sm" style="margin-top:7px">Aşınca burada kırmızı görünür. Boş bırakırsan kalkar.</p><button class="btn p w1" style="margin-top:14px" data-a="bLim" data-x="${x}">Kaydet</button>`); }
const bGeri = (id, e) => () => { if (e) S.bt.g[id] = e; else delete S.bt.g[id]; save(); refresh(); };
Object.assign(A, {
  butce() { B.ay = ayNow(); push(rButce); }, izle: () => go('home'), stat: () => push(rStat),
  bAy(e, x, v) { B.ay = ayAdd(B.ay, +v); cur().redraw(); cur().el.scrollTop = 0; },
  bEkle(e, x) { Object.keys(E).forEach(k => delete E[k]); const son = bEnt().find(z => z.t === x && z.p === S.me); Object.assign(E, { t: x, c: x === 'k' ? 'maas' : son ? son.c : 'market', p: S.me, d: B.ay === ayNow() ? today() : B.ay + '-01' }); girSheet(); setTimeout(() => $('#ba') && $('#ba').focus(), 60); },
  bDuz(e, x) { const z = S.bt.g[x]; if (!z) return; Object.keys(E).forEach(k => delete E[k]); Object.assign(E, z, { id: x }); girSheet(); },
  bC(e, x) { al(); E.c = x; tekrar(); }, bP(e, x) { al(); E.p = x; tekrar(); }, bS() { al(); E.s = E.s ? 0 : 1; tekrar(); },
  bKay() { al(); const a = para(E.at); if (!a) return toast('Tutarı yaz'); const id = E.id || bId(), old = S.bt.g[id], n = { t: E.t, a, c: E.c, d: E.d, p: E.p, ts: E.ts || Date.now() }; if (E.n) n.n = E.n; if (E.s) n.s = 1; S.bt.g[id] = n; save(); N.haptic(1); B.ay = E.d.slice(0, 7); unsheet(); toast(`${E.n || catN(n)} ${tl(a)} ${old ? 'kaydedildi' : 'eklendi'}`, bGeri(id, old)); },
  bSil() { const id = E.id, old = S.bt.g[id]; delete S.bt.g[id]; save(); unsheet(); toast('Silindi', bGeri(id, old)); },
  bBas: basSheet, bBasK() { let c = 0; const ids = []; basR.forEach((e, i) => { const a = para($('#bs' + i).value); if (!a) return; const id = bId() + i, n = { t: e.t, a, c: e.c, p: e.p, d: B.ay + '-01', ts: Date.now() + i }; if (e.n) n.n = e.n; if (e.s) n.s = 1; S.bt.g[id] = n; ids.push(id); c++; }); if (!c) return toast('En az bir tutar yaz'); save(); N.haptic(1); unsheet(); toast(c + ' kayıt eklendi', () => { ids.forEach(i => delete S.bt.g[i]); save(); refresh(); }); },
  bKat: (e, x) => katSheet(x), bLim(e, x) { const a = para($('#bl').value); if (a) S.bt.lim[x] = a; else delete S.bt.lim[x]; save(); unsheet(); },
  bCsv() { const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; N.exportFile('butce-' + B.ay + '.csv', 'text/csv', '\ufeff' + [['Tarih', 'Tür', 'Kategori', 'Not', 'Kişi', 'Tutar'], ...bEnt(B.ay).reverse().map(e => [e.d, e.t === 'k' ? 'Kazanç' : 'Harcama', catN(e), e.n, kisi(e.p), (e.a / 100).toFixed(2).replace('.', ',')])].map(r => r.map(q).join(';')).join('\r\n')); }
});
