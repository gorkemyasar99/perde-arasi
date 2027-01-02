'use strict';
/* Alınacaklar'ın sözlüğü: hangi ürün hangi reyonda, hangi ay neyin mevsimi, yazılan söz ne demek istiyor.
   Ürün adının sonundaki * evde sık biten şeyleri gösterir, Öneriler'de onlar çıkar. İkinci liste yalnız tanımak içindir, hiçbir yerde önerilmez. */
const RY = {
  seb: ['Sebze ve meyve', 'havuc', 'Domates*,Salatalık*,Biber*,Soğan*,Patates*,Limon*,Maydanoz*,Marul*,Sarımsak*,Elma*,Muz*,Portakal,Mandalina,Havuç,Dereotu,Nane,Roka,Taze soğan,Kırmızı biber,Kapya biber,Sivri biber,Dolmalık biber,Patlıcan,Kabak,Bal kabağı,Ispanak,Pırasa,Kereviz,Karnabahar,Brokoli,Lahana,Kırmızı lahana,Brüksel lahanası,Pazı,Pancar,Turp,Kırmızı turp,Yer elması,Enginar,Bakla,Bezelye,Kuşkonmaz,Semizotu,Taze fasulye,Bamya,Börülce,Mısır,Barbunya,Mantar,Avokado,Taze zencefil,Greyfurt,Nar,Ayva,Kivi,Kestane,Trabzon hurması,Armut,Üzüm,İncir,Karpuz,Kavun,Şeftali,Kayısı,Kiraz,Vişne,Çilek,Erik,Dut,Böğürtlen,Ahududu,Yaban mersini,Ananas,Mango,Çağla',
    'hıyar,sebze,meyve,salata,kuru soğan,mor soğan,çeri domates,cherry domates,kiraz domates,salkım domates,nektarin,pomelo,karalahana,asma yaprağı,maydonoz,tere,fesleğen,filiz,taze patates,tatlı patates,zencefil,acur,taze bakla,taze bezelye,iç bakla,kuzu kulağı,muşmula,pazar,manav,yeşillik,çarliston,çarliston biber,jalapeno,limon'],
  fir: ['Fırın', 'kruvasan', 'Ekmek*,Tam buğday ekmeği,Tost ekmeği*,Lavaş*,Simit,Poğaça,Pide,Bazlama,Yufka,Hamburger ekmeği,Galeta,Grissini,Kek,Kurabiye,Börek,Baklava',
    'açma,kruvasan,sandviç ekmeği,çavdar ekmeği,pasta,tatlı,tortilla,tulumba,kadayıf,künefe,lahmacun,pogaca,çörek,gözleme,yaş pasta,hamur,boyoz,ekler'],
  sut: ['Süt ve kahvaltılık', 'sutk', 'Süt*,Yoğurt*,Yumurta*,Beyaz peynir*,Kaşar peyniri*,Tereyağı*,Zeytin*,Ayran,Kefir,Süzme yoğurt,Laktozsuz süt,Labne,Krem peynir,Lor,Tulum peyniri,Hellim,Çökelek,Margarin,Kaymak,Krema,Bal,Reçel,Pekmez,Tahin,Fıstık ezmesi,Fındık ezmesi,Helva',
    'peynir,kaşar,tulum,tere yağı,mozarella,mozzarella,çedar,cheddar,parmesan,rokfor,süt kreması,ezme,tahin pekmez,tahin helvası,nutella,sarelle,çokokrem,quark,siyah zeytin,yeşil zeytin,lor peyniri,yumurtalar,kahvaltılık,sos peynir,ezine peyniri,dil peyniri,örgü peyniri,çiçek balı'],
  et: ['Et, tavuk, balık', 'etk', 'Kıyma*,Tavuk*,Kuşbaşı*,Tavuk göğsü,Tavuk but,Biftek,Antrikot,Pirzola,Köfte,Sucuk*,Salam,Sosis,Pastırma,Kavurma,Hindi,Balık,Hamsi,Somon,Levrek,Çipura,Palamut,Lüfer,İstavrit,Sardalya,Barbun,Karides',
    'et,dana,kuzu,dana eti,kuzu eti,tavuk eti,bonfile,but,baget,kanat,ciğer,jambon,füme,mezgit,uskumru,midye,kalamar,döner,hamburger köftesi,incik,gerdan,kemik,işkembe,pirzola,kasap,tavuk kanat,tavuk pirzola,tavuk baget,bütün tavuk,hindi füme,füme et,göğüs,çinekop,sazan,alabalık'],
  don: ['Dondurulmuş', 'kar', 'Milföy,Mantı,Pizza,Parmak patates,Dondurma', 'milföy hamuru,nugget,patates kızartması,kroket,dondurulmuş,donuk'],
  tem: ['Temel gıda', 'bugday', 'Makarna*,Pirinç*,Bulgur*,Un*,Toz şeker*,Tuz*,Salça*,Ayçiçek yağı*,Zeytinyağı*,Kırmızı mercimek*,Nohut*,Kuru fasulye*,Yeşil mercimek,Şehriye,Erişte,Karabiber,Pul biber,Kimyon,Kekik,Tarçın,Zerdeçal,Sirke,Nar ekşisi,Limon suyu,İrmik,Nişasta,Kakao,Kabartma tozu,Vanilya,Maya,Yulaf ezmesi,Granola,Konserve mısır,Ton balığı,Turşu,Ketçap,Mayonez,Hardal,Hazır çorba,Bulyon,Galeta unu,Chia tohumu',
    'şeker,küp şeker,pudra şekeri,esmer şeker,yağ,sıvı yağ,zeytin yağı,mısırözü yağı,mısır yağı,fındık yağı,hindistan cevizi yağı,baharat,mercimek,fasulye,barbunya pilaki,sos,soya sosu,acı sos,barbekü sos,et suyu,tavuk suyu,kemik suyu,tarhana,kuskus,karabuğday,kinoa,hindistan cevizi,krem şanti,limon tuzu,karbonat,sumak,köri,çörek otu,susam,protein tozu,mısır unu,mısır gevreği,müsli,yulaf,konserve,çorba,puding,jelatin,stevia,tatlandırıcı,keten tohumu,noodle,pizza sosu,makarna sosu,domates püresi,domates sosu,rende domates,domates salçası,biber salçası,aşurelik buğday,buğday,dövme,süt mısır,kapari,isot,defne yaprağı,karanfil,muskat,kuru nane,kuru maya,instant maya,salça,bakliyat,pilavlık bulgur,köftelik bulgur,baldo pirinç,spagetti,arpa şehriye,tel şehriye,ekmek kırıntısı'],
  ati: ['Atıştırmalık', 'kurabiye', 'Ceviz*,Bisküvi*,Kuruyemiş*,Çikolata,Kraker,Gofret,Cips,Fındık,Badem,Antep fıstığı,Yer fıstığı,Kaju,Leblebi,Ay çekirdeği,Kabak çekirdeği,Kuru üzüm,Kuru kayısı,Kuru incir,Hurma,Lokum,Şekerleme,Sakız,Patlamış mısır',
    'çekirdek,fıstık,pamuk şeker,meyve barı,bar,jelibon,bonbon,kuru meyve,pestil,popcorn,kestane şekeri,çerez,burçak,bitter çikolata,sütlü çikolata,cezerye,akide şekeri,bayram şekeri,pötibör,mısır cipsi,patates cipsi,ceviz içi,dut kurusu'],
  ice: ['İçecek', 'bardakp', 'Su*,Maden suyu*,Çay*,Türk kahvesi*,Filtre kahve,Hazır kahve,Bitki çayı,Yeşil çay,Meyve suyu,Kola,Gazoz,Limonata,Şalgam,Soğuk çay,Salep,Boza',
    'soda,sade soda,suyu,kahve,damacana,damacana su,içme suyu,şişe su,pet su,portakal suyu,elma suyu,vişne suyu,nar suyu,havuç suyu,şalgam suyu,enerji içeceği,içecek,bira,şarap,rakı,viski,votka,cin,tonik,ıhlamur,papatya,papatya çayı,ada çayı,kuşburnu,sıcak çikolata,nescafe,espresso,kahve kapsülü,kombucha,siyah çay,demlik çay,poşet çay,bardak poşet çay,buz'],
  ter: ['Temizlik', 'sprey', 'Tuvalet kağıdı*,Kağıt havlu*,Peçete*,Çamaşır deterjanı*,Yumuşatıcı*,Bulaşık deterjanı*,Bulaşık tableti*,Çamaşır suyu*,Çöp poşeti*,Bulaşık süngeri*,Yüzey temizleyici,Parlatıcı,Cam temizleyici,Sarı bez,Mikrofiber bez,Buzdolabı poşeti,Streç film,Alüminyum folyo,Pişirme kağıdı,Kireç çözücü,Arap sabunu,Temizlik eldiveni,Islak mendil',
    'deterjan,sünger,bez,temizleyici,çöp torbası,poşet,folyo,yağlı kağıt,yağ çözücü,lavabo açıcı,oda kokusu,oda spreyi,makine tuzu,bulaşık tuzu,bulaşık makinesi tuzu,bulaşık makinesi tableti,bulaşık makinesi deterjanı,makine temizleyici,çamaşır tozu,çamaşır jeli,leke çıkarıcı,toz bezi,paspas,mop,süpürge,tuz ruhu,eldiven,domestos,cif,fairy,pril,omo,ariel,vernel,yumoş,finish,persil,solo,selpak,kir önleyici,wc blok,tuvalet blok,tuvalet temizleyici,kilitli poşet,sirkeli temizleyici,yer bezi,bulaşık teli,havlu kağıt,mendil,kağıt mendil,kağıt peçete'],
  kis: ['Kişisel bakım', 'sabunluk', 'Diş macunu*,Şampuan*,Duş jeli*,Sıvı sabun*,Deodorant*,Diş fırçası*,Sabun,Saç kremi,Diş ipi,Ağız bakım suyu,Kolonya,Parfüm,El kremi,Nemlendirici,Güneş kremi,Tıraş bıçağı,Tıraş köpüğü,Hijyenik ped,Pamuk,Kulak çubuğu,Saç boyası,Aseton,Oje',
    'krem,yüz kremi,ped,günlük ped,tampon,makyaj,makyaj pamuğu,makyaj temizleme suyu,misel su,maskara,rimel,ruj,fondöten,yüz toniği,serum,losyon,vücut losyonu,lif,duş lifi,tarak,toka,jilet,ağda,jöle,saç spreyi,saç bakım yağı,saç maskesi,yüz maskesi,lens solüsyonu,lens suyu,traş bıçağı,traş köpüğü,tıraş losyonu,diş macunları,ağız suyu,dudak kremi,topuk kremi'],
  bek: ['Bebek ve evcil hayvan', 'bebek', 'Bebek bezi,Bebek maması,Biberon,Kedi maması,Kedi kumu,Köpek maması', 'mama,yaş mama,kuru mama,kuş yemi,balık yemi,yem,emzik,bebek şampuanı,bebek yağı,pişik kremi,kum,alt açma örtüsü,ödül maması'],
  ecz: ['Eczane', 'bant', 'Yara bandı,Ağrı kesici,Vitamin,D vitamini,C vitamini,Magnezyum,Omega 3', 'ilaç,multivitamin,parol,aspirin,majezik,burun spreyi,termometre,ateş ölçer,gazlı bez,sargı bezi,tentürdiyot,batikon,maske,probiyotik,takviye,çinko,demir,biotin,kolajen,şurup,merhem,pastil,reçete,balık yağı,eczane,b12,gebelik testi'],
  evi: ['Ev ve diğer', 'evfis', 'Ampul*,Pil*,Mum,Kibrit,Çakmak,Koli bandı,Yapıştırıcı,Saklama kabı,Askı,Mandal', 'bant,bardak,tabak,tencere,tava,kaşık,çatal,bıçak,kap,havlu,nevresim,çarşaf,yastık,perde,uzatma kablosu,kablo,priz,vida,çivi,tornavida,boya,fırça,kalem,defter,kağıt,zarf,saksı,toprak,çiçek,gübre,hediye,oyuncak,kitap,şarj aleti,kulaklık,kılıf,çorap,tişört,gömlek,pantolon,ayakkabı,terlik,filtre,makine,fincan,kavanoz,sürahi,tepsi,kilim,halı,lamba,battaniye,ütü masası,süpürge torbası,kettle,tost makinesi,anahtarlık,çanta,bez çanta,sepet,kağıt bardak,kağıt tabak,pet bardak,plastik bardak,mangal kömürü,kömür'],
  dig: ['Diğer', 'kutu', '', '']
};
const LN = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '').replace(/(\d)[.,](?=\d)/g, '$1_').replace(/[^a-z0-9%_]+/g, ' ').replace(/_/g, ',').trim(); // karşılaştırma biçimi: küçük harf, Türkçe harfsiz
const RA = new Map(), RU = []; // sözlük: ad -> reyon, ve yazarken önerilecek adlar [ad, biçim, reyon, sık]
for (const r in RY) for (const i of [2, 3]) RY[r][i].split(',').filter(Boolean).forEach(a => { const s = a.endsWith('*'), ad = s ? a.slice(0, -1) : a, k = LN(ad); if (!RA.has(k)) RA.set(k, r); if (i === 2) RU.push([ad, k, r, s]); });
const LEK = ['lari', 'leri', 'lar', 'ler', 'si', 'su', 'yi', 'yu', 'i', 'u'], YUM = { g: 'k', d: 't', b: 'p' };
const lsGov = t => { const r = []; LEK.forEach(e => { if (!t.endsWith(e) || t.length - e.length < 2) return; const k = t.slice(0, -e.length), y = YUM[k.slice(-1)]; r.push(k); if (y) r.push(k.slice(0, -1) + y); }); return r; }; // ekli sözün olası gövdeleri: "peyniri" peynir, "ekmeği" ekmek, "kağıdı" kağıt
const lsKok = t => lsGov(t).find(k => RA.has(k)) || '', RG = new Map(); // RG: iki sözlü adların ek almamış hali, "diş fırçaları" da tanınsın
for (const [k, r] of RA) { const i = k.lastIndexOf(' '); if (i > 0) lsGov(k.slice(i + 1)).forEach(g => { const y = k.slice(0, i + 1) + g; if (!RG.has(y)) RG.set(y, r); }); }
/* miktar: "iki buçuk kilo domates", "süt 2 lt", "3 ekmek", "yumurta 30'lu" */
const LB = { kg: 'kg', kilo: 'kg', kilogram: 'kg', g: 'g', gr: 'g', gram: 'g', l: 'lt', lt: 'lt', litre: 'lt', ml: 'ml', cl: 'cl', adet: 'adet', tane: 'adet', paket: 'paket', pk: 'paket', kutu: 'kutu', sise: 'şişe', kavanoz: 'kavanoz', demet: 'demet', bag: 'bağ', poset: 'poşet', cuval: 'çuval', koli: 'koli', kasa: 'kasa', duzine: 'düzine', dilim: 'dilim', rulo: 'rulo', tepsi: 'tepsi', teneke: 'teneke', bidon: 'bidon', file: 'file', bas: 'baş', cift: 'çift' };
const LR = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
function lsSayi(k, i) { // i. sözden başlayan sayı -> [değer metni, kaç söz, varsa bitişik birim]
  const m = (k[i] || '').match(/^(\d+(?:,\d+)?)([a-z]*)$/); if (m) return !m[2] ? [m[1], 1] : LB[m[2]] ? [m[1], 1, LB[m[2]]] : null;
  if (k[i] === 'yarim' || k[i] === 'ceyrek') return [k[i] === 'yarim' ? 'yarım' : 'çeyrek', 1];
  let n = 0, j = i, bir = 0, on = 0, yuz = 0; for (; j < k.length; j++) { const w = k[j], v = LR[w]; if (w === 'yuz' && !yuz && !on) { n = (bir ? n : 1) * 100; bir = 0; yuz = 1; } else if (v >= 10 && !on && !bir) { n += v; on = 1; } else if (v < 10 && !bir) { n += v; bir = 1; } else if (w === 'bucuk' && n) { n += .5; j++; break; } else break; }
  return n ? [String(n).replace('.', ','), j - i] : null;
}
function lsP(t) { // yazılan metin -> { ad, mik }
  const w = String(t || '').replace(/\s+/g, ' ').trim().replace(/(\d) ?[’']? ?(l[iıuü])$/i, '$1’$2').replace(/[,.;!]+$/, '').split(' '), k = w.map(LN), buyuk = s => s ? s[0].toLocaleUpperCase('tr') + s.slice(1) : s; let a = 0, b = w.length, mik = ''; if (RA.has(k.join(' '))) return { ad: buyuk(w.join(' ')), mik }; // "omega 3"
  const yaz = (s, br) => br ? s + ' ' + br : /^\d/.test(s) ? s + ' adet' : s; let s = lsSayi(k, 0);
  if (s && !/^mevsim/.test(k[s[1]] || '')) { let n = s[1], br = s[2]; if (!br && LB[k[n]]) br = LB[k[n++]]; if (n < w.length) { a = n; mik = yaz(s[0], br); } }
  if (!mik && w.length > 1) { const son = k[b - 1], li = w[b - 1].match(/^(\d+)[’']?l[iıuü]$/i), x = son.match(/^x ?(\d+)$/) || son.match(/^(\d+)x$/); if (li) { mik = li[1] + '’' + w[b - 1].slice(-2).toLocaleLowerCase('tr'); b--; } else if (x) { mik = x[1] + ' adet'; b--; } else { let c = lsSayi(k, b - 1); if (c && c[1] === 1 && !LR[son]) { mik = yaz(c[0], c[2]); b--; } else if (LB[son] && b > 2 && (c = lsSayi(k, b - 2)) && c[1] === 1 && !c[2]) { mik = yaz(c[0], LB[son]); b -= 2; } } }
  return { ad: buyuk(w.slice(a, b).join(' ')), mik };
}
const lsId = t => { const ad = lsP(t).ad, k = LN(ad).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); return k || (/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(ad) ? 'k' + [...ad].reduce((a, c) => a * 31 + c.codePointAt(0) >>> 0, 7).toString(36) : ''); }; // başka alfabe ya da yalnız simge yazılırsa da kimlik çıkar
function lsReyon(t) { // ürünün ne olduğu Türkçede sonda durur: "domates salçası" salçadır, "çilekli süt" süttür
  const k = LN(lsP(t).ad).split(' ').filter(Boolean); if (/^(dondurulmus|donuk)$/.test(k[0]) && k.length > 1) return 'don';
  for (let e = k.length; e; e--) for (let n = Math.min(4, e); n; n--) { const s = k.slice(e - n, e).join(' '), on = n > 1 ? k.slice(e - n, e - 1).join(' ') + ' ' : ''; if (RA.has(s)) return RA.get(s); for (const g of lsGov(k[e - 1])) { const y = on + g; if (RA.has(y)) return RA.get(y); if (on && RG.has(y)) return RG.get(y); } }
  return 'dig';
}
/* söylenerek yazılan liste: "süt ekmek iki kilo domates" üç ayrı şeydir. Yalnız her söz tanınıyorsa ayrılır. */
const LSIF = new Set('yesil,kirmizi,beyaz,siyah,mor,sari,taze,kuru,buyuk,kucuk,orta,organik,light,az,tam,yarim,koy,gunluk,donuk,dondurulmus,rende,dilim,acik,hazir,dogal,sade,ince,kalin,uzun,kisa,ozel,ekstra,aci,tatli,eksi,biraz,birkac,bol'.split(','));
const LLI = new Set('kepekli,cavdarli,tahilli,vitaminli,kokulu,renkli,pilli,sarjli,kapakli,taneli,parfumlu,kafeinli,gazli,dogranmis,cekilmis'.split(',')), lsSif = k => LSIF.has(k) || LLI.has(k) || k.length > 4 && (/(siz|suz|lik|luk)$/.test(k) || /(li|lu)$/.test(k) && (RA.has(k.slice(0, -2)) || !!lsKok(k.slice(0, -2)))); // "çilekli" çilekten gelir, sonraki söze bağlanır; "parçacıklı" ise öncekine, orada bölünmez
const LPAR = new Set('kiyma,kusbasi,biftek,pirzola,kofte,but,baget,kanat,gogus,antrikot,ciger,sucuk,salam,sosis,fume,doner,incik,gerdan,bonfile,jambon,kavurma'.split(','));
function lsAyir(t) {
  t = String(t || '').trim(); const v = t.replace(/(\d),(?=\d)/g, '$1_'); if (/[\n;,]/.test(v)) return v.split(/[\n;,]/).map(s => s.replace(/_/g, ',').trim().replace(/^([-•*]|\d+[.)])\s+/, '').replace(/^(ve|bir de)\s+/i, '')).filter(Boolean);
  const w = t.split(/\s+/), k = w.map(LN), R = []; let i = 0; if (w.length < 2) return t ? [t] : [];
  while (i < w.length) {
    if (R.length && /^(ve|arti|ayrica|sonra)$/.test(k[i])) { i++; continue; } if (R.length && k[i] === 'bir' && k[i + 1] === 'de') { i += 2; continue; }
    let j = i, n = 0; const s = lsSayi(k, j); if (s) { j += s[1]; if (!s[2] && LB[k[j]]) j++; }
    const bul = q => { for (let L = 4; L; L--) if (q + L <= w.length && RA.has(k.slice(q, q + L).join(' ')) && k[q] !== 'suyu') return L; return 0; };
    while (j < w.length && !(n = bul(j)) && lsSif(k[j])) j++; if (!n) return [t];
    if (n === 1 && /^(kuzu|dana|tavuk|hindi)$/.test(k[j]) && LPAR.has(k[j + 1])) n++;
    while (j + n < w.length && !lsSayi(k, j + n) && (k[j + n] === 'suyu' || !RA.has(k[j + n]) && lsKok(k[j + n]))) n++; // "domates salçası" bölünmez
    R.push(w.slice(i, j + n).join(' ')); i = j + n;
  }
  return R;
}
/* mevsim: bollaştığı aylar. İki takvimde de geçen aylar alındı (yemek.com ve doktortakvimi.com) */
const MV = { Sebze: 'Pırasa:10-3,Kereviz:10-3,Karnabahar:10-3,Brokoli:11-3,Lahana:10-2,Brüksel lahanası:12-2,Pazı:11-3,Ispanak:11-3,Havuç:10-4,Pancar:1-3,Yer elması:10-2,Bal kabağı:11-2,Turp:11-3,Enginar:4-6,Bakla:4-5,Bezelye:4-6,Kuşkonmaz:3-5,Semizotu:5-8,Taze soğan:3-6,Marul:3-6,Domates:6-9,Salatalık:6-9,Patlıcan:6-9,Kabak:6-9,Biber:6-10,Taze fasulye:6-9,Bamya:8-9,Börülce:7-9,Mısır:7-9,Barbunya:5-8,Mantar:9-10',
  Meyve: 'Elma:9-3,Portakal:11-2,Mandalina:11-2,Greyfurt:11-2,Nar:10-2,Ayva:10-1,Kivi:11-2,Kestane:10-1,Limon:12-3,Trabzon hurması:10-12,Armut:9-10,Üzüm:8-10,İncir:8-10,Karpuz:7-9,Kavun:7-9,Şeftali:6-9,Kayısı:6-7,Kiraz:6-7,Vişne:6-7,Çilek:5-6,Erik:5-6,Dut:5-6,Böğürtlen:8-8,Çağla:4-4', Balık: 'Hamsi:11-2,Palamut:9-11,Lüfer:10-11,İstavrit:10-11,Sardalya:7-8,Çipura:5-7,Levrek:6-7,Barbun:6-7' };
const MVS = new Map(); for (const g in MV) MV[g].split(',').forEach(x => { const [ad, a] = x.split(':'), [b, s] = a.split('-').map(Number); MVS.set(LN(ad), { ad, g, b, s, var: m => b <= s ? m >= b && m <= s : m >= b || m <= s }); });
/* ürün önerisi: Open Food Facts'ten gelen sonuçlardan gerçekten o ürün olanlar, besin puanına göre */
const LSON = new Set('yagli,yarim,tam,az,yagsiz,light,laktozsuz,sade,dogal,organik,gunluk,uht,pastorize,kaymakli,kaymaksiz,homojenize,geleneksel,klasik,taze,ekstra,sizma,naturel,ince,kepekli,sekersiz,tuzsuz,glutensiz,normal,tr,ve,plus,bio'.split(','));
function lsUrun(ad, l) {
  const q = LN(ad).split(' ').filter(Boolean), son = q[q.length - 1], R = [];
  for (const h of l || []) {
    const ham = (h.product_name_tr || h.product_name || '').replace(/\s+/g, ' ').trim(); if (!ham) continue;
    const t = LN(ham).replace(/%? ?\d+([.,]\d+)? ?%?/g, ' ').split(/[^a-z]+/).filter(x => x && !LB[x] && x !== 'x'); while (t.length > 1 && LSON.has(t[t.length - 1]) && !q.includes(t[t.length - 1])) t.pop();
    const w = t[t.length - 1] || '', es = (a, b) => a === b ? 2 : a.startsWith(b) && a.length - b.length < 4 && lsEs(a, b) ? 1 : 0, g = es(w, son); if (!g || !q.every(x => t.some(y => es(y, x)))) continue;
    const m = ((h.brands || [])[0] || '').replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim(), p = (h.nutriscore_grade || '').toLowerCase(), marka = m.length > 1 && !/^(xyz|marka|unknown|none)$/i.test(m) ? m : '';
    R.push({ ad: ham, marka, mik: (h.quantity || '').trim().slice(0, 20), p: /^[a-e]$/.test(p) ? p : '', n: h.unique_scans_n || 0, g, im: /^https:\/\/images\.openfoodfacts\.org\//.test(h.image_front_thumb_url || '') ? h.image_front_thumb_url : '', kod: h.code || '' });
  }
  const pu = x => x.p ? 'abcde'.indexOf(x.p) : 9; R.sort((a, b) => b.g - a.g || pu(a) - pu(b) || b.n - a.n); const gor = new Set();
  return R.filter(x => { const k = LN(x.marka || x.ad); if (gor.has(k)) return false; gor.add(k); return true; });
}
const lsEs = (a, b) => { const e = a.slice(b.length); return /^(i|u|si|su|yi|yu|lar|ler|lari|leri)$/.test(e); };
