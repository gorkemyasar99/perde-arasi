'use strict';
/* Alınacaklar: ikinizin ortak alışveriş listesi.
   S.ls[id] = { n: yazılan söz, m: not, p: yazan, ts: yazıldığı an, b: alan, bt: alındığı an, h: [alındığı günler], g: 1 listeden çıktı, r: elle seçilen reyon }
   id ürün adından türer (reyon.js, lsId): "2 kg domates" ile "Domates" aynı kayıttır, iki telefondan aynı anda yazılsa da tek kalır.
   Yazı yazanın rengindedir, üstündeki çizgi alanın rengindedir. */
const LS = { sek: 'liste', f: 'hep', t: Date.now(), yz: '', git: new Set(), dok: 0, giz: 0 }, NAVL = [['liste', 'Liste', 'list'], ['oner', 'Öneriler', 'fikir']];
const lsHep = () => Object.entries(S.ls).filter(e => !e[1].g).map(([id, e]) => ({ ...e, id }));
const lsKal = () => lsHep().filter(e => !e.bt).sort((a, b) => b.ts - a.ts);
const lsAd = e => lsP(e.n).ad, lsR = e => e.r && RY[e.r] ? e.r : lsReyon(e.n), lsInk = p => /^p[1-4]$/.test(p) ? `var(--i${p[1]})` : 'var(--kin)';
const lsG = ms => iso(new Date(ms)), lsGn = d => Math.round(new Date(d + 'T12:00') / 864e5), lsDun = () => new Date(today() + 'T00:00').getTime() - 864e5, lsVar = ad => { const e = S.ls[lsId(ad)]; return !!e && !e.g && !e.bt; };
const lsZam = ms => { const d = lsG(ms), x = new Date(ms); return (d === today() ? 'bugün ' : d === lsG(Date.now() - 864e5) ? 'dün ' : fdate(d) + ' ') + pad2(x.getHours()) + ':' + pad2(x.getMinutes()); };

/* ---------- Kayıtlar ---------- */
function lsEkle(l) { // [söz] -> listeye yazar. Alınacaklarda duran bir şey ikinci kez yazılmaz, yalnız miktarı değişir
  const t = Date.now(), on = {}, R = { yeni: [], var: [], mik: [] };
  l.map(n => n.replace(/\s+/g, ' ').trim().slice(0, 80)).forEach((n, i) => {
    const id = lsId(n), o = S.ls[id]; if (!id || R.yeni.includes(id)) return; if (!(id in on)) on[id] = kop(o);
    if (o && !o.g && !o.bt) { const m = lsP(n).mik; if (m && m !== lsP(o.n).mik) { S.ls[id] = { ...o, n }; R.mik.push(id); } else R.var.push(id); return; }
    const e = { n, p: S.me, ts: t + l.length - i }; if (o) ['m', 'h', 'r'].forEach(k => { if (o[k]) e[k] = o[k]; }); S.ls[id] = e; R.yeni.push(id);
  });
  save(); R.geri = () => { for (const id in on) if (on[id]) S.ls[id] = on[id]; else delete S.ls[id]; save(); refresh(); }; return R;
}
function lsTik(id) { // tik: alan ve an yazılır. Az önce konmuş tik kalkarsa hiç alınmamış sayılır, eskiden alınan ise yeniden listeye yazılır
  const o = S.ls[id]; if (!o) return; const t = Date.now(), e = { ...o }, h = e.h || [], bu = lsGn(today());
  if (o.bt) { if (t - o.bt < 432e5) { if (h[h.length - 1] === lsGn(lsG(o.bt))) e.h = h.slice(0, -1); } else { e.ts = t; e.p = S.me; } delete e.bt; delete e.b; } else { e.bt = t; e.b = S.me; if (h[h.length - 1] !== bu) e.h = [...h, bu].slice(-20); }
  if (e.h && !e.h.length) delete e.h; S.ls[id] = e; save();
}
const lsSay = n => n + ' şey';

/* ---------- Liste ekranı ---------- */
function lsDiz() { // ekrandaki sıra. Son dizilişten (LS.t) sonra alınanlar yerinde üstü çizili durur ki parmağın altından satır kaçmasın
  const L = lsHep(), G = new Map(), r = [];
  if (LS.f === 'al') { L.filter(e => e.bt).sort((a, b) => b.bt - a.bt).forEach(e => { const d = lsG(e.bt); if (!G.has(d)) G.set(d, []); G.get(d).push(e); }); const dn = lsG(Date.now() - 864e5); return [...G].map(([d, l]) => ({ h: d === today() ? 'Bugün' : d === dn ? 'Dün' : fdate(d), ic: 'tick', l })); }
  const A = L.filter(e => !e.bt || (LS.f === 'kal' ? LS.git.has(e.id) : e.bt > LS.t)).sort((a, b) => b.ts - a.ts), B = LS.f === 'hep' ? L.filter(e => e.bt && e.bt <= LS.t && e.bt >= lsDun()).sort((a, b) => b.bt - a.bt) : [];
  if (S.lsr) Object.keys(RY).forEach(k => { const l = A.filter(e => lsR(e) === k); if (l.length) r.push({ h: RY[k][0], ic: RY[k][1], l }); }); else if (A.length) r.push({ l: A });
  if (B.length) r.push({ h: 'Alınanlar', ic: 'tick', l: B }); return r;
}
const lsDagin = () => { // alınacaklar ile alınanlar karışmış mı
  if (LS.f !== 'hep') return false; const A = lsHep().filter(e => !e.bt || e.bt > LS.t).sort((a, b) => b.ts - a.ts), i = A.findIndex(e => e.bt); return i >= 0 && (S.lsr ? A : A.slice(i)).some(e => !e.bt);
};
function lsSat(e) {
  const q = lsP(e.n), al = !!e.bt;
  return `<div class="yz${al ? ' al' : ''}" id="ls-${e.id}" style="--k:${lsInk(e.p)};--a:${lsInk(e.b)}"><button class="is" data-a="lsT" data-x="${e.id}" aria-pressed="${al}"><span class="kc"><i>${ic('tick')}</i></span><span class="sp"><span class="tx">${esc(q.ad)}</span>${e.m ? `<span class="nt">${esc(e.m)}</span>` : ''}</span>${q.mik ? `<b>${esc(q.mik)}</b>` : ''}<span class="gz">${esc(kisi(e.p))} yazdı${al ? ', ' + esc(kisi(e.b)) + ' aldı' : ''}</span></button><button class="dz" data-a="lsD" data-x="${e.id}" aria-label="${esc(q.ad)}, düzenle">${ic('nokta')}</button></div>`;
}
function lsYaz() {
  const D = lsDiz(), n = D.reduce((s, x) => s + x.l.length, 0), iki = others().length > 0, bos = { hep: `Liste boş. ${iki ? 'Yazdıklarınız ikinizde de görünür, herkes kendi rengiyle yazar.' : 'Yukarıya yazıp eklemeye başla.'}`, kal: 'Alınacak bir şey kalmadı.', al: 'Henüz alınan bir şey yok.' }[LS.f];
  return D.map(x => (x.h ? `<div class="bsl">${ic(x.ic)}${x.h}</div>` : '') + x.l.map(lsSat).join('')).join('') + (n ? '' : `<div class="bsz">${bos}</div>`) + (n < 5 ? `<div class="bst" style="height:${(5 - n) * 54}px"></div>` : '');
}
function lsCip() {
  const L = lsHep(), k = L.filter(e => !e.bt).length, c = (f, t, n) => `<button class="${LS.f === f ? 'on' : ''}" data-a="lsF" data-x="${f}" aria-pressed="${LS.f === f}">${t}${n ? `<i>${n}</i>` : ''}</button>`;
  return c('hep', 'Hepsi') + c('kal', 'Alınacak', k) + c('al', 'Alınan');
}
const lsRyD = () => `<button class="chip ${S.lsr ? 'on' : ''}" data-a="lsRy" aria-pressed="${!!S.lsr}" ${LS.f === 'al' ? 'style="visibility:hidden"' : ''}>${ic('reyon')}Reyona göre</button>`;
function lsAlt() {
  const L = lsHep(), kal = L.filter(e => !e.bt).length, bu = L.filter(e => e.bt && lsG(e.bt) === today()).length, es = L.filter(e => e.bt && e.bt < lsDun()).length, yazili = raw(e => e.t === 'h' && e.c === 'market' && e.d === today()).length, dag = lsDagin(); let h = '';
  if (dag) h += `<div class="ust"><button class="btn p" data-a="lsU">${ic('uste')}Kalanları üste al</button></div><div style="height:62px"></div>`;
  if (LS.f === 'hep' && es) h += `<div class="pad"><button class="more" data-a="lsF" data-x="al">Daha önce alınan ${lsSay(es)}${ic('next')}</button></div>`;
  if (bu && !yazili && !dag) h += `<div class="pad"><button class="dur" data-a="lsB">${ic('fis')}<span class="sp"><b>${kal ? `Bugün ${lsSay(bu)} alındı` : 'Listedekilerin hepsi alındı'}</b>Market harcamasını bütçeye yaz</span>${ic('next')}</button></div>`;
  return h;
}
function lsIpu() { // yazarken: önce kendi aldıklarınız, sonra sözlük
  const v = LS.yz, k = LN(lsP(v).ad); if (k.length < 2 || /[\n,;]/.test(v)) return ''; const A = lsAyir(v); if (A.length > 1) return `<div class="onr"><button data-a="lsAy" data-kal>${ic('plus')}${A.length} ayrı şey: ${esc(A.map(x => lsP(x).ad).join(', '))}</button><button data-a="lsS" data-x="${esc(v.trim())}" data-kal>Tek satırda kalsın</button></div>`;
  const m = v.slice(0, v.length - v.trimStart().length), q = lsP(v), on = q.mik ? v.trim().slice(0, v.trim().toLocaleLowerCase('tr').lastIndexOf(q.ad.toLocaleLowerCase('tr'))) : '', gor = new Set([k]), R = [];
  const ek = (ad, n) => { const y = LN(ad); if (!gor.has(y) && (y.startsWith(k) || k.length > 2 && (' ' + y).includes(' ' + k)) && !lsVar(ad)) { gor.add(y); R.push([ad, n + (y.startsWith(k) ? 100 : 0)]); } };
  Object.values(S.ls).forEach(e => ek(lsAd(e), 50 + (e.h || []).length)); RU.forEach(u => ek(u[0], u[3] ? 20 : 10)); R.sort((a, b) => b[1] - a[1] || a[0].length - b[0].length);
  return R.length ? `<div class="onr">${R.slice(0, 6).map(x => `<button data-a="lsS" data-x="${esc((m + on + x[0]).trim())}" data-kal>${esc(x[0])}</button>`).join('')}</div>` : '';
}
const rLsL = () => `<div class="pad row"><h1 class="sp">Alınacaklar</h1><span id="lsg">${lsRyD()}</span></div><div class="pad"><div class="mod suz" id="lsc">${lsCip()}</div></div>
  <div class="dft" style="--ben:${lsInk(S.me)}"><form class="yz yb" id="lsf"><label class="kc" for="lsi">${ic('plus')}</label><input id="lsi" type="text" maxlength="300" placeholder="Ne lazım?" aria-label="Ne lazım?" autocomplete="off" autocapitalize="sentences" enterkeyhint="enter" value="${esc(LS.yz)}">${others().length ? `<span class="lej" ${LS.yz.trim() ? 'hidden' : ''}>${[S.me, ...others()].map(p => `<i style="--k:${lsInk(p)}" title="${esc(kisi(p))}">${esc(harf(p))}</i>`).join('')}</span>` : ''}<button class="ekl" data-kal ${LS.yz.trim() ? '' : 'hidden'}>Ekle</button></form><div id="lso">${lsIpu()}</div><div id="lsl">${lsYaz()}</div></div><div id="lsa">${lsAlt()}</div>`;
const lsUst = () => { const c = $('#lsc'), a = $('#lsa'); if (c) { c.innerHTML = lsCip(); $('#lsg').innerHTML = lsRyD(); } if (a) { const h = lsAlt(); if (a.dataset.h !== h) { a.innerHTML = h; a.dataset.h = h; } } };
function lsCiz(vur, kay) { // listeyi tazeler: yazı alanına dokunmaz, yeri değişmeyen satırı da yeniden kurmaz ki çizgi çekilirken görünsün
  const L = $('#lsl'); if (!L) return; const k = document.createElement('div'), ust = new Map(); k.innerHTML = lsYaz(); const A = [...L.children], B = [...k.children];
  if (kay) A.forEach(x => x.id && ust.set(x.id, x.getBoundingClientRect().top));
  if (A.length === B.length && A.every((x, i) => x.id === B[i].id)) A.forEach((x, i) => {
    const y = B[i], s = x.firstElementChild, z = y.firstElementChild; if (x.outerHTML === y.outerHTML) return; if (!x.id || s.innerHTML !== z.innerHTML && s.textContent.replace(/ yazdı.*$/, '') !== z.textContent.replace(/ yazdı.*$/, '')) return x.replaceWith(y);
    x.className = y.className; x.style.cssText = y.style.cssText; s.setAttribute('aria-pressed', z.getAttribute('aria-pressed')); s.querySelector('.gz').textContent = z.querySelector('.gz').textContent;
  }); else L.replaceChildren(...B);
  if (kay && !matchMedia('(prefers-reduced-motion:reduce)').matches) $$('.yz', L).forEach(x => { const d = ust.has(x.id) && ust.get(x.id) - x.getBoundingClientRect().top; if (d) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  (vur || []).forEach(i => { const r = document.getElementById('ls-' + i); if (r) { r.classList.add('vur'); setTimeout(() => r.classList.remove('vur'), 1500); } }); lsUst();
}
let lsZ = 0; function lsSuz() { // "Alınacak" süzgecinde tiklenen satır biraz durur, sonra çekilir; art arda tiklerken hiçbir şey kaymaz
  clearTimeout(lsZ); lsZ = setTimeout(() => { LS.git.forEach(i => { const r = document.getElementById('ls-' + i); if (r && r.classList.contains('al')) { r.style.height = r.offsetHeight + 'px'; void r.offsetHeight; r.classList.add('cik'); } }); lsZ = setTimeout(() => { LS.git.clear(); lsCiz(); }, 260); }, 1100);
}
function lsUzak(ids) { // öteki telefondan gelen değişiklik: o sırada dokunuyorsan azıcık bekler
  if (Date.now() - LS.dok < 700) return setTimeout(() => lsUzak(ids), 500); if (tab === 'liste' && LS.sek === 'liste' && !pages.length && !shOn()) { ids.forEach(i => { if (LS.f === 'kal' && S.ls[i] && S.ls[i].bt) { LS.git.add(i); lsSuz(); } }); lsCiz(ids); }
}
const lsGir = () => { LS.t = Date.now(); LS.git.clear(); LS.f = 'hep'; }, lsUstB = () => { $('#t-liste').scrollTop = 0; };
function lsGonder(l) { // yazı alanından ekleme: klavye açık kalır, hemen yenisi yazılır
  const R = lsEkle(l), i = $('#lsi'), ad = id => lsAd(S.ls[id]); if (!R.yeni.length && !R.var.length && !R.mik.length) return; LS.yz = ''; if (i) { i.value = ''; i.focus({ preventScroll: true }); lsYD(); } N.haptic(0);
  if (LS.f === 'al') LS.f = 'hep'; lsCiz([...R.yeni, ...R.var, ...R.mik]); if (R.yeni.length > 1) toast(lsSay(R.yeni.length) + ' eklendi', R.geri); else if (R.mik.length) toast(`${ad(R.mik[0])} listedeydi, ${lsP(S.ls[R.mik[0]].n).mik} oldu`, R.geri); else if (!R.yeni.length) toast(ad(R.var[0]) + ' zaten listede'); else if (S.lsr) toast(`${ad(R.yeni[0])}, ${RY[lsR(S.ls[R.yeni[0]])][0]} altına eklendi`);
}

/* ---------- Öneriler ---------- */
function lsAlis() { // geçmiş: ne sıklıkta alınıyor, vakti geldi mi
  const bu = lsGn(today()), R = []; for (const id in S.ls) { const e = S.ls[id], h = e.h || []; if (!h.length || !e.g && !e.bt) continue; const ar = h.slice(1).map((x, i) => x - h[i]).sort((a, b) => a - b), or = ar[ar.length >> 1] || 0, son = bu - h[h.length - 1]; R.push({ id, ad: lsAd(e), r: lsR(e), say: h.length, son, or, vakit: h.length > 2 && or > 1 && son >= or * .9 && son <= or * 4 }); } return R;
}
const lsEk = ad => { const v = lsVar(ad); return `<button class="chip ek ${v ? 'var' : ''}" data-a="lsE" data-x="${esc(ad)}" aria-pressed="${v}">${ic(v ? 'tick' : 'plus')}${esc(ad)}</button>`; };
function rLsO() {
  const kal = lsKal(), A = lsAlis(), V = A.filter(x => x.vakit).sort((a, b) => b.son / b.or - a.son / a.or).slice(0, 8), K = A.filter(x => !x.vakit && x.say > 1 && x.son > 0).sort((a, b) => b.say - a.say || a.son - b.son).slice(0, 14), ay = +today().slice(5, 7), M = [...MVS.values()].filter(m => m.var(ay)), sl = (h, i, l) => `<div class="ryb">${ic(i)}${h}</div><div class="chips">${l.map(lsEk).join('')}</div>`;
  return `<div class="pad"><h1>Öneriler</h1></div>
  ${kal.length ? sec('Listenizdekiler için', `<p class="pad mu sm" style="margin:-6px 0 12px">Birine dokun, en ucuz marketi ve besin puanı iyi olan ürünleri gör.</p><div class="chips">${kal.map(e => `<button class="chip" data-a="lsO" data-x="${e.id}">${esc(lsAd(e))}</button>`).join('')}</div>`) : ''}
  ${V.length ? sec('Vakti gelmiş olabilir', V.map(x => `<button class="hr" data-a="lsE" data-x="${esc(x.ad)}"><span class="ta">${ic(RY[x.r][1])}</span><span class="sp"><span class="ad el">${esc(x.ad)}</span><span class="alt">${x.or} günde bir, son alış ${x.son} gün önce</span></span><span class="art">${ic('plus')}</span></button>`).join('')) : ''}
  ${K.length ? sec('Sık aldıklarınız', `<div class="pad sar">${K.map(x => lsEk(x.ad)).join('')}</div>`) : ''}
  ${sec(`${ayDe(ayNow())} mevsiminde olanlar`, Object.keys(MV).map(g => { const l = M.filter(m => m.g === g); return l.length ? sl(g, { Sebze: 'havuc', Meyve: 'elma', 'Balık': 'balik' }[g], l.map(m => m.ad)) : ''; }).join(''))}
  ${sec('Evde bitmiş olabilir', Object.keys(RY).map(r => { const l = RU.filter(u => u[2] === r && u[3]).map(u => u[0]); return l.length ? sl(RY[r][0], RY[r][1], l) : ''; }).join(''))}
  ${A.length < 4 ? '<p class="pad mu sm" style="margin-top:26px">Listeyi kullandıkça neyi ne sıklıkta aldığınız burada birikir, vakti gelenler en üste çıkar.</p>' : ''}`;
}
/* bir ürün için öneri: fiyat bağlantısı + Open Food Facts'ten besin puanı */
const OFK = new Map(), YIY = new Set(['fir', 'sut', 'et', 'don', 'tem', 'ati', 'ice', 'dig']);
async function lsBul(ad) {
  if (OFK.has(ad)) return OFK.get(ad); const al = async s => { const c = new AbortController(), z = setTimeout(() => c.abort(), 9000); try { const r = await fetch('https://search.openfoodfacts.org/search?page_size=60&langs=tr&fields=code,product_name,product_name_tr,brands,quantity,nutriscore_grade,unique_scans_n,image_front_thumb_url&q=' + encodeURIComponent(s + ' countries:"en:turkey"'), { signal: c.signal }); if (!r.ok) throw 0; return lsUrun(s, (await r.json()).hits); } finally { clearTimeout(z); } };
  const s = LN(ad).replace(/[^a-z0-9 ]/g, ' ').trim(), ham = ad.replace(/[^\p{L}\p{N} ]/gu, ' ').trim(), w = ham.split(' '); let l = s ? await al(ham) : []; if (l.length < 3 && w.length > 1) { const x = await al(w.slice(-1)[0]); const k = LN(w[0]); l = [...l, ...x.filter(u => !l.some(y => y.kod === u.kod) && LN(u.ad).includes(k))]; } const ii = l.filter(u => /^[a-c]$/.test(u.p)); l = (ii.length > 2 ? ii : l).slice(0, 7); OFK.set(ad, l); return l;
}
const lsSus = s => s.split(' ').map(x => x.length > 2 && x === x.toLocaleUpperCase('tr') && /\p{L}/u.test(x) ? x[0] + x.slice(1).toLocaleLowerCase('tr') : x).join(' ');
const lsMik = s => { if (!/[a-z]/i.test(s)) return ''; const m = s.match(/^(\d+)\s*(g|gr|ml)\.?$/i); if (m && +m[1] >= 1000) return String(m[1] / 1000).replace('.', ',') + (/m/i.test(m[2]) ? '\u00a0lt' : '\u00a0kg'); return s.replace(/\s*x\s*/gi, ' x ').replace(/(\d)\s*([a-zA-Z]+)$/, (_, x, y) => x + '\u00a0' + (LB[LN(y)] || y)); }; // "2000 g" -> 2 kg
function lsUAd(u) { // "YÖRSAN | Yörsan Tereyağı 700 G | 700 g" -> marka Yörsan, ad Tereyağı, miktar 700 g
  const b = s => s ? s[0].toLocaleUpperCase('tr') + s.slice(1) : s; let a = lsSus(u.ad).replace(/[\s,-]*\d+([.,]\d+)?\s*(x\s*\d+\s*)?(kg|gr?|lt|l|litre|ml|cl|adet)\.?$/i, '').trim(); let m = b(lsSus(u.marka)); if (m && LN(a).startsWith(LN(m) + ' ')) { const n = a.split(' ').slice(0, m.split(' ').length).join(' '); a = a.slice(n.length).replace(/^[\s-]+/, ''); m = b(n); } return { m, a: b(a), q: lsMik(u.mik) };
}
function lsOner(id) {
  const e = S.ls[id]; if (!e) return; const ad = lsAd(e), r = lsR(e), p = push(rLsU, { id, ad, r, l: null, er: 0 });
  p.bak = async () => { p.er = 0; p.l = null; p.redraw(); try { p.l = await lsBul(ad); } catch (x) { p.er = 1; } if (pages.includes(p)) p.redraw(); }; if (YIY.has(r)) p.bak();
}
function rLsU(p) {
  const e = S.ls[p.id], mv = MVS.get(LN(p.ad)) || MVS.get(lsGov(LN(p.ad)).find(g => MVS.has(g))), ay = m => ayAd('2027-' + pad2(m), { month: 'long' }), mar = !/^(evi|ecz)$/.test(p.r), ci = /^(evi|dig|bek|kis)$/.test(p.r), L = p.l || [], iyi = L.some(u => u.p), hos = /^[a-c]$/.test((L[0] || {}).p);
  let h = bar(esc(p.ad)) + '<div class="pad">';
  if (p.r === 'ecz') return h + `<div class="kutu" style="padding-bottom:16px">Takviye ve ilaç için uygulama öneri vermez. Hangisinin uygun olduğunu doktoruna ya da eczacına sor.</div></div>`;
  if (mv) { const v = mv.var(+today().slice(5, 7)); h += `<div class="dur" style="margin-top:6px;cursor:default">${ic(v ? 'tamam' : 'takvim')}<span class="sp"><b>${v ? 'Şu an mevsiminde' : 'Şu an mevsimi değil'}</b>${mv.b === mv.s ? ay(mv.b) + ' ayında' : ay(mv.b) + ' ile ' + ay(mv.s) + ' arasında'} bollaşır.</span></div>`; }
  h += `<div class="kutu" style="padding-bottom:16px"><h2>${mar ? 'En ucuz hangi markette?' : 'En ucuz nerede?'}</h2><p class="mu sm" style="margin:7px 0 14px">${mar ? 'TÜBİTAK’ın Market Fiyatı sitesi açılır. Konumunu bir kez seçersin, yakınındaki zincir marketlerin fiyatlarını yan yana gösterir.' : 'Cimri açılır, satıcıların fiyatlarını yan yana gösterir.'}</p>${mar ? `<button class="btn p w1" data-a="lsM" data-x="${esc(p.ad)}">Market Fiyatı’nda bak${ic('disari')}</button>` : ''}${ci ? `<button class="btn ${mar ? '' : 'p'} w1" ${mar ? 'style="margin-top:10px"' : ''} data-a="lsC" data-x="${esc(p.ad)}">Cimri’de bak${ic('disari')}</button>` : ''}</div>`;
  if (YIY.has(p.r) && !(p.l && !L.length)) h += `<h2 style="margin-top:30px">${!p.l || hos ? 'Besin puanı iyi olanlar' : iyi ? 'Besin puanına göre' : 'Bilinen ürünler'}</h2>${p.er ? `<p class="mu" style="margin:10px 0 14px">Ürünlere şu an bakılamadı. İnterneti kontrol edip tekrar dene.</p><button class="btn s" data-a="lsYn">Tekrar dene</button>` : !p.l ? '<div class="bky"></div><div class="bky"></div><div class="bky"></div>' : `${iyi ? '<p class="mu sm" style="margin:7px 0 6px">A en iyi, E en düşük. Puan şeker, tuz, yağ ve lif gibi değerlerden çıkar (Nutri-Score).</p>' : ''}${L.map((u, i) => { const x = lsUAd(u), sc = e && e.m && e.m === lsNot(x); return `<div class="urn"><span class="rs">${u.im ? imgT(u.im) : ic(RY[p.r][1])}${u.p ? `<i class="pu-${u.p}">${u.p.toUpperCase()}</i>` : ''}</span><span class="sp"><b>${esc(x.m || x.a)}</b><span class="mu sm">${esc([x.m ? x.a : '', x.q].filter(Boolean).join(', '))}</span></span><button class="btn s ${sc ? 'p' : ''}" data-a="lsN" data-x="${i}">${sc ? ic('tick') + 'Seçildi' : 'Bunu seç'}</button></div>`; }).join('')}<p class="mu sm" style="margin-top:16px;line-height:1.5">Seçtiğin ürün listede ${esc(p.ad)} satırının altına not olarak yazılır. Bilgiler gönüllülerin doldurduğu <a href="https://tr.openfoodfacts.org" target="_blank" rel="noopener" style="color:inherit">Open Food Facts</a>’ten gelir (ODbL), eksik olabilir.</p>`}`;
  return h + '</div>';
}
const lsNot = x => [x.m, x.a].filter(Boolean).join(' ') + (x.q ? ', ' + x.q : '');
const lsYD = () => { const d = !!LS.yz.trim(), e = $('#lsf .ekl'), l = $('#lsf .lej'); if (e) e.hidden = !d; if (l) l.hidden = d; $('#lso').innerHTML = lsIpu(); }; // yazı varken düğme, yokken kimin hangi renk olduğu
const rLs = () => LS.sek === 'oner' ? rLsO() : rLsL();

/* ---------- Pencere ve düğmeler ---------- */
function lsSheet(id) {
  const e = S.ls[id]; if (!e) return; const r = lsR(e);
  sheet(`<h2>${esc(lsAd(e))}</h2><p class="mu sm" style="margin:6px 0 14px">${esc(kisi(e.p))} yazdı, ${lsZam(e.ts)}.${e.bt ? ` ${esc(kisi(e.b))} aldı, ${lsZam(e.bt)}.` : ''}</p><input class="fld" id="lsn" maxlength="80" aria-label="Ne alınacak" value="${esc(e.n)}"><input class="fld" id="lsm" style="margin-top:10px" maxlength="80" placeholder="Not: marka, çeşit, nereden" value="${esc(e.m || '')}">
  ${etk('Reyon')}<label class="sec1"><select class="fld" id="lsy" aria-label="Reyon">${Object.keys(RY).map(k => `<option value="${k}" ${k === r ? 'selected' : ''}>${RY[k][0]}</option>`).join('')}</select>${ic('asagi')}</label>
  ${e.bt ? '' : `<button class="btn w1" style="margin-top:16px" data-a="lsO" data-x="${id}">${ic('fikir')}Öneri al</button>`}<button class="btn c w1" style="margin-top:10px" data-a="lsX" data-x="${id}">${ic('trash')}Listeden sil</button><div class="altk"><button class="btn p w1" data-a="lsK" data-x="${id}">Kaydet</button></div>`);
}
Object.assign(A, {
  liste() { LS.sek = 'liste'; lsGir(); go('liste'); lsUstB(); }, lsSek(e, x) { while (pages.length) pages.pop().el.remove(); if (x === 'liste' && (LS.sek !== x || tab !== 'liste')) lsGir(); LS.sek = x; go('liste'); lsUstB(); },
  lsF(e, x) { LS.f = x; LS.t = Date.now(); LS.git.clear(); lsCiz(); lsUstB(); }, lsRy() { S.lsr = S.lsr ? 0 : 1; LS.t = Date.now(); save(); lsCiz(null, 1); }, lsU() { LS.t = Date.now(); N.haptic(0); lsUstB(); lsCiz(null, 1); },
  lsT(e, x) {
    const o = S.ls[x]; if (!o) return; const es = kop(o); blur(); lsTik(x); N.haptic(S.ls[x].bt ? 1 : 0);
    if (LS.f === 'kal') { S.ls[x].bt ? LS.git.add(x) : LS.git.delete(x); lsSuz(); } lsCiz();
    if (es.bt && (LS.f === 'al' || es.bt <= LS.t)) { toast(lsAd(es) + ' yeniden alınacaklarda', () => { S.ls[x] = es; save(); refresh(); }); }
  },
  lsD: (e, x) => lsSheet(x), lsAy: () => lsGonder(lsAyir(LS.yz)), lsS: (e, x) => lsGonder([x]),
  lsK(e, x) {
    const o = S.ls[x], n = $('#lsn').value.replace(/\s+/g, ' ').trim(), m = $('#lsm').value.trim(), r = $('#lsy').value, y = lsId(n); if (!o) return unsheet(); if (!y) return toast('Ne alınacağını yaz');
    const c = { ...o, n }; if (m) c.m = m; else delete c.m; if (r === lsReyon(n)) delete c.r; else c.r = r;
    if (y !== x) { const z = S.ls[y] || {}, h = [...(z.h || []), ...(o.bt ? [lsGn(lsG(o.bt))] : [])].slice(-20); if (h.length) c.h = h; else delete c.h; const k = (o.h || []).slice(0, o.bt ? -1 : undefined); if (k.length) { S.ls[x] = { ...o, h: k, g: 1 }; delete S.ls[x].bt; delete S.ls[x].b; } else delete S.ls[x]; } // adı değişti: geçmişi eski adında kalır
    S.ls[y] = c; save(); unsheet();
  },
  lsX(e, x) { const o = S.ls[x]; if (!o) return unsheet(); const es = kop(o); if (!o.bt && (o.h || []).length) S.ls[x] = { ...o, g: 1 }; else delete S.ls[x]; save(); unsheet(); toast(lsAd(es) + ' silindi', () => { S.ls[x] = es; save(); refresh(); }); },
  lsE(e, x) { if (lsVar(x)) return toast(x + ' zaten listede'); const R = lsEkle([x]); N.haptic(1); if (e.classList.contains('ek')) $$('.ek').forEach(b => { if (b.dataset.x === x) b.outerHTML = lsEk(x); }); else refresh(); toast(x + ' listeye eklendi', R.geri); },
  lsO(e, x) { if (shOn()) unsheet(); lsOner(x); }, lsYn: () => cur().bak(), lsM: (e, x) => N.url('https://marketfiyati.org.tr/ara?q=' + encodeURIComponent(x)), lsC: (e, x) => N.url('https://www.cimri.com/arama?q=' + encodeURIComponent(x)),
  lsN(e, x) { const p = cur(), o = S.ls[p.id]; if (!o) return; const es = kop(o), u = lsUAd(p.l[x]), m = lsNot(u).slice(0, 80); if (o.m === m) { S.ls[p.id] = { ...o }; delete S.ls[p.id].m; } else S.ls[p.id] = { ...o, m }; save(); p.redraw(); toast(o.m === m ? 'Not kaldırıldı' : `${u.m || u.a}, ${p.ad} satırına not edildi`, () => { S.ls[p.id] = es; save(); refresh(); }); },
  lsB() { B.ay = ayNow(); A.bEkle(null, 'h'); E.c = 'market'; E.n = ''; E.mod = 'tek'; tekrar(); odak('#ba'); }
});
document.addEventListener('input', e => { if (e.target.id !== 'lsi') return; LS.yz = e.target.value; lsYD(); });
document.addEventListener('focusin', e => { if (e.target.id === 'lsi') setTimeout(() => { const t = $('#t-liste'), d = $('.dft', t); if (d && document.activeElement === e.target && t.scrollTop < d.offsetTop - 12) t.scrollTo({ top: d.offsetTop - 12, behavior: 'smooth' }); }, 180); }); // klavye açıkken yazılanlar görünsün
document.addEventListener('submit', e => { if (e.target.id !== 'lsf') return; e.preventDefault(); if (LS.yz.trim()) lsGonder(lsAyir(LS.yz)); });
document.addEventListener('paste', e => { if (e.target.id !== 'lsi') return; const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (/\n/.test(t.trim())) { e.preventDefault(); lsGonder(lsAyir(t).slice(0, 60)); } }); // başka yerden yapıştırılan liste satır satır eklenir
document.addEventListener('mousedown', e => { if (e.target.closest('[data-kal]')) e.preventDefault(); }); // klavye kapanmasın
document.addEventListener('pointerdown', e => { if (e.target.closest('#lsl')) LS.dok = Date.now(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) LS.giz = Date.now(); else if (tab === 'liste' && LS.sek === 'liste' && !pages.length && !shOn() && LS.giz && Date.now() - LS.giz > 18e5) { LS.t = Date.now(); lsCiz(); } });
