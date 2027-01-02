'use strict';
/* ---------- Tarayıcı karşılıkları ---------- */
const KEY = 'perde-arasi';
const N = {
  load: () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } },
  save: t => { try { localStorage.setItem(KEY, t); } catch (e) { } },
  haptic: k => { try { navigator.vibrate && navigator.vibrate(k ? 18 : 8); } catch (e) { } },
  url: u => window.open(u, '_blank', 'noopener'),
  exportFile(name, mime, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
  importFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => i.files[0] && i.files[0].text().then(window.onImport); i.click(); }
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => iso(new Date());
const DF = {}, trt = (d, o) => { const k = Object.entries(o).join(); return (DF[k] || (DF[k] = new Intl.DateTimeFormat('tr-TR', o))).format(d); }; // biçimleyici her seferinde yeniden kurulmasın
const fdate = s => { const d = new Date(s + 'T12:00'); if (isNaN(d)) return ''; return trt(d, { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
const ndays = s => Math.round((new Date(s + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
const inDays = s => { const n = ndays(s); return n <= 0 ? 'Bugün' : n === 1 ? 'Yarın' : n < 15 ? n + ' gün sonra' : fdate(s); };
const mins = m => m >= 60 ? Math.floor(m / 60) + ' sa' + (m % 60 ? ' ' + m % 60 + ' dk' : '') : m + ' dk';

const P = {
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M3 9.500V7a1.500 1.500 0 0 1 1.500-1.500h15A1.500 1.500 0 0 1 21 7v2.500a2.500 2.500 0 0 0 0 5V17a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17v-2.500a2.500 2.500 0 0 0 0-5z"/><path d="M14.500 9v1M14.500 14v1"/>',
  find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', lib: '<path d="M5 4v16M10 4v16M14.500 4.500l4.800 15.200"/>', stat: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', plan: '<path d="M7 4h10v16l-5-4-5 4z"/>', play: '<path d="M8 5l11 7-11 7z"/>', drop: '<circle cx="12" cy="12" r="8"/><path d="M6.500 6.500l11 11"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.800"/>', next: '<path d="M9 5l7 7-7 7"/>', warn: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.500h.01"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.600"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.600"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.600"/>', cuzdan: '<path d="M4 8V6.500A1.500 1.500 0 0 1 5.500 5H17v3M4 8h14.500A1.500 1.500 0 0 1 20 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500z"/><path d="M16 13.500h.01" stroke-width="2.800"/>',
  fis: '<path d="M6 3.500h12V20l-2-1.400-2 1.400-2-1.400L10 20l-2-1.400L6 20z"/><path d="M9.500 8.500h5M9.500 12.500h5"/>', tekrar: '<path d="M5 11a7 7 0 0 1 12-4l2 2M19 13a7 7 0 0 1-12 4l-2-2"/><path d="M19 5v4h-4M5 19v-4h4"/>', dilim: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5.700 5.600M12 12H4"/>', terazi: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>',
  kalp: '<path d="M12 20S4 15 4 9.300A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 8 2C20 15 12 20 12 20z"/>', elma: '<path d="M12 8c-2-1.600-7-1.200-7 4.500C5 16.500 7.500 20 9.500 20c1 0 1.500-.5 2.500-.5s1.500.5 2.500.5c2 0 4.500-3.500 4.500-7.500C19 6.800 14 6.400 12 8zM12 8c0-2 .8-3.500 2.500-4.500"/>', hap: '<rect x="2.500" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9.200 9.200l5.600 5.600"/>',
  kart: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M3.500 10h17M7 14.500h3"/>',
  sepet: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  ev: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  simsek: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
  otobus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  catal: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/>',
  tisort: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23"/>',
  nabiz: '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  misir: '<path d="M18 8a2 2 0 0 0 0-4 2 2 0 0 0-4 0 2 2 0 0 0-4 0 2 2 0 0 0-4 0 2 2 0 0 0 0 4"/><path d="M10 22 9 8"/><path d="m14 22 1-14"/><path d="M20 8c.5 0 .9.4.8 1l-2.6 12c-.1.5-.7 1-1.2 1H7c-.6 0-1.1-.4-1.2-1L3.2 9c-.1-.6.3-1 .8-1Z"/>',
  abone: '<path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/>',
  banka: '<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',
  hediye: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  nokta: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  canta: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  madalya: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
  elpara: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
  beyin: '<path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"/><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.465"/><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.465"/><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77"/>',
  kalkan: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  tarti: '<circle cx="12" cy="5" r="3"/><path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z"/>',
  damla: '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05"/><path d="M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
  takvim: '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
  para: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  asagi: '<path d="m6 9 6 6 6-6"/>',
  tamam: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  uyari: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  oksag: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  kumbara: '<path d="M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z"/><path d="M16 10h.01"/><path d="M2 8v1a2 2 0 0 0 2 2h1"/>',
  bilgi: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  defter: '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5"/><path d="M9.5 12H16"/><path d="M9.5 16H14"/>',
  yaprak: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  geri: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  kisiler: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  calar: '<path d="M16 2v3"/><path d="M17 15.5v1.7l1 .625"/><path d="M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935"/><path d="M3 9h9.873"/><path d="M8 2v3"/><circle cx="17" cy="17" r="5"/>',
  filtre: '<path d="M2 5h20"/><path d="M6 12h12"/><path d="M9 19h6"/>',
  kulak: '<path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/><path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/>',
  dongu: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  ay2: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  sofra: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  bagirsak: '<path d="M6 3v3.500A2.500 2.500 0 0 0 8.500 9h7.750a2.625 2.625 0 0 1 0 5.250h-8.500a2.625 2.625 0 0 0 0 5.250H13a2 2 0 0 1 2 1.500"/>', kelebek: '<path d="M12 8v11M12 9.500C10.500 5.500 4 3 3.500 7.200c-.3 3 2.300 4.800 4.500 5-2 .3-3.500 2-3 4.200.6 2.700 5.500 2.400 7-2M12 9.500c1.500-4 8-6.500 8.500-2.300.3 3-2.300 4.800-4.500 5 2 .3 3.500 2 3 4.200-.6 2.700-5.500 2.400-7-2"/>',
  havuc: '<path d="M15 16a1 1 0 0 0-7-7q-4 4-5.987 12.385a.5.5 0 0 0 .602.602Q11 20 15 16l-3-3"/><path d="M15 9q4 4 7 0-3-4-7 0 4-4 0-7-4 3 0 7"/><path d="m8 15-2.58-2.58"/>',
  kruvasan: '<path d="M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487"/><path d="M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132"/><path d="M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42"/><path d="M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14"/><path d="M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676"/>',
  sutk: '<path d="M8 2h8"/><path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/>',
  etk: '<path d="M16.4 13.7A6.5 6.5 0 1 0 6.28 6.6c-1.1 3.13-.78 3.9-3.18 6.08A3 3 0 0 0 5 18c4 0 8.4-1.8 11.4-4.3"/><path d="m18.5 6 1.754 3.5a6.48 6.48 0 0 1-1.854 8.2C15.4 20.2 11 22 7 22a3 3 0 0 1-2.68-1.66L2.4 16.5"/><circle cx="12.5" cy="8.5" r="2.5"/>',
  kar: '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>',
  bugday: '<path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"/><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4"/><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0"/>',
  kurabiye: '<path d="M11 17h.01"/><path d="M11.496 2c.324-.016.558.292.529.615a4 4 0 0 0 4.235 4.368.713.713 0 0 1 .758.757 4 4 0 0 0 4.366 4.237c.323-.03.63.204.614.527a10 10 0 0 1-2.915 6.566A1 1 0 1 1 4.93 4.918 10 10 0 0 1 11.496 2"/><path d="M12 12h.01"/><path d="M16 16h.01"/><path d="M16 3h.01"/><path d="M21 4h.01"/><path d="M21 8h.01"/><path d="M7 14h.01"/><path d="M9 8h.01"/>',
  bardakp: '<path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path d="m12 8 1-6h2"/>',
  sprey: '<path d="m12 19 8-3"/><path d="M14 6h-2"/><path d="M18 8.172V5a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3.172"/><path d="m20 11-8 3"/><path d="M20 20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3z"/><path d="M4 10h.01"/><path d="M4 2h.01"/><path d="M4 6h.01"/><path d="M8 4h.01"/><path d="M8 8h.01"/>',
  sabunluk: '<path d="M10.5 2v4"/><path d="M14 2H7a2 2 0 0 0-2 2"/><path d="M19.29 14.76A6.67 6.67 0 0 1 17 11a6.6 6.6 0 0 1-2.29 3.76c-1.15.92-1.71 2.04-1.71 3.19 0 2.22 1.8 4.05 4 4.05s4-1.83 4-4.05c0-1.16-.57-2.26-1.71-3.19"/><path d="M9.607 21H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h7V7a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
  bebek: '<path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/>',
  bant: '<path d="M10 10.01h.01"/><path d="M10 14.01h.01"/><path d="M14 10.01h.01"/><path d="M14 14.01h.01"/><path d="M18 6v12"/><path d="M6 6v12"/><rect x="2" y="6" width="20" height="12" rx="2"/>',
  evfis: '<path d="M10 12V8.964"/><path d="M14 12V8.964"/><path d="M15 12a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2a1 1 0 0 1 1-1z"/><path d="M8.5 21H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2"/>',
  kutu: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  fikir: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  reyon: '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
  uste: '<path d="M5 3h14"/><path d="m18 13-6-6-6 6"/><path d="M12 7v14"/>',
  disari: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  balik: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6s6.06 2.54 7 6c-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/><path d="m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98"/>',
  save: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16"/>', up: '<path d="M12 16V5M7.500 9.500L12 5l4.500 4.500M4 20h16"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', trash: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// simge: adındaki iki i yan yana, biri başını diğerine yaslamış
const MRK = '<svg class="mrk" viewBox="0 0 512 512" aria-hidden="true"><g stroke="none"><rect width="512" height="512" fill="#93203f"/><g transform="translate(-12 -3)"><g fill="#8fe0d6"><rect x="146" y="216" width="104" height="224" rx="52"/><circle cx="198" cy="136" r="62"/></g><g fill="#ffc09a" transform="rotate(-14 366 440)"><rect x="314" y="236" width="104" height="204" rx="52"/><circle cx="366" cy="156" r="62"/></g></g></g></svg>';

/* ---------- Durum ---------- */
const TYPES = ['movie', 'series', 'book', 'game'], TN = { movie: 'Film', series: 'Dizi', book: 'Kitap', game: 'Oyun' };
const ST = {
  movie: { plan: 'İzleyeceğim', done: 'İzledim', drop: 'Bıraktım' }, series: { plan: 'İzleyeceğim', doing: 'İzliyorum', done: 'Bitirdim', drop: 'Bıraktım' },
  book: { plan: 'Okuyacağım', doing: 'Okuyorum', done: 'Okudum', drop: 'Bıraktım' }, game: { plan: 'Oynayacağım', doing: 'Oynuyorum', done: 'Bitirdim', drop: 'Bıraktım' }
};
const SI = { plan: 'plan', doing: 'play', done: 'tick', drop: 'drop' };
const blank = () => ({ v: 2, sp: { b: {} }, oid: {}, bt: { g: {}, lim: {}, s: {}, va: {}, kr: {}, nk: null }, ls: {}, me: '', n: {}, code: '', last: 0 });
let SP = 'b';
const wrap = o => Object.defineProperty(o, 'items', { get() { return this.sp[SP] || (this.sp[SP] = {}); }, enumerable: false });
let S = wrap(blank());
try { const raw = N.load(); if (raw) { const d = JSON.parse(raw); if (d.v === 2) S = wrap(Object.assign(blank(), d)); } } catch (e) { }
let saveT = 0;
const flush = () => { if (saveT) { clearTimeout(saveT); saveT = 0; N.save(JSON.stringify(S)); window.Sync && Sync.push(); } };
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 250); };
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { document.hidden ? flush() : window.onResume(); });
const my = it => (it.r || {})[S.me] || 0;
const spName = k => k === 'b' ? 'Birlikte' : k === S.me ? 'Sadece ben' : S.n[k] || 'Diğer';
const others = () => Object.keys(S.n).filter(k => k !== S.me);
const spaces = () => ['b', S.me, ...others()].filter(Boolean);
/* kişi işareti: herkesin bir harfi ve rengi var, ortak olan ikisi birden */
const pk = p => /^p[1-4]$/.test(p) ? `var(--${p})` : 'var(--p5,#d9d2c6)';
const harf = p => { const ad = k => (S.n[k] || '?').trim() || '?', b = k => ad(k)[0].toLocaleUpperCase('tr'); return Object.keys(S.n).some(k => k !== p && b(k) === b(p)) ? b(p) + (ad(p)[1] || '') : b(p); };
const kb = p => S.n[p] ? `<span class="kb" style="--k:${pk(p)}" aria-hidden="true">${esc(harf(p))}</span>` : '<span class="kb iki" aria-hidden="true"><i></i><i></i></span>';
const spBar = () => S.me ? `<div class="chips" style="margin:16px 0 2px">${spaces().map(k => `<button class="chip ${SP === k ? 'on' : ''}" data-a="space" data-x="${k}">${kb(k)}${esc(spName(k))}</button>`).join('')}</div>` : '';
const R = new Map();
const reg = o => { if (!S.items[o.id]) R.set(o.id, Object.assign(R.get(o.id) || {}, o)); return o; };
const obj = id => S.items[id] || R.get(id);
const inLib = it => !!S.items[it.id];
const T = it => it.tr || it.title || '';
const sub = it => it.type === 'book' ? it.author || it.year || '' : it.type === 'series' ? it.info || it.year || '' : it.year || '';

/* ---------- Bölüm mantığı ---------- */
const ek = e => e[0] + ':' + e[1];
function aired(e, it) { if (e[3]) return e[3] <= today(); return !!it.ended || !(it.eps || []).some(x => x[3]); }
function nextEp(it) { const E = it.eps || [], w = it.w || {}; let last = -1; E.forEach((e, i) => { if (w[ek(e)]) last = i; }); return E[last + 1] || null; }
const seenN = it => { const w = it.w || {}; return (it.eps || []).filter(e => w[ek(e)]).length; };
const airedN = it => (it.eps || []).filter(e => aired(e, it)).length;
function syncSeries(it) { // izleme durumunu bölümlerden türet
  if (it.type !== 'series' || !it.eps || !it.eps.length || !it.st || it.st === 'drop') return;
  if (it.st === 'done' && !seenN(it)) { it.w = {}; it.eps.forEach(e => { if (aired(e, it)) it.w[ek(e)] = 1; }); }
  const s = seenN(it), n = nextEp(it); if (!s) return;
  if (!n && it.ended) { if (it.st !== 'done') { it.st = 'done'; it.dd = today(); } }
  else if (it.st !== 'done' || !it.ended || (n && aired(n, it))) { if (it.st === 'done') delete it.dd; it.st = 'doing'; }
}
function add(it, st) {
  let o = S.items[it.id];
  if (!o) { o = S.items[it.id] = it; o.add = Date.now(); R.delete(it.id); }
  if (st) { o.st = st; o.act = Date.now(); if (st === 'done') o.dd = o.dd || today(); else delete o.dd; }
  save(); return o;
}
function markEps(it, list, on) {
  it.w = it.w || {}; const t = Date.now(); list.forEach(e => { if (on) it.w[ek(e)] = it.w[ek(e)] || (list.length > 1 ? 1 : t); else delete it.w[ek(e)]; });
  it.act = t; if (!on || it.st !== 'done') { delete it.dd; it.st = seenN(it) ? 'doing' : 'plan'; }
  syncSeries(it); save();
}

/* ---------- Seri mantığı ---------- */
const nk = (t, y) => norm(t) + '|' + y;
const OI = new Map(); ORDERS.forEach((o, i) => o[2].forEach((m, j) => { if (m[2]) OI.set(m[2], [i, j]); for (const d of [0, 1, -1]) if (!OI.has(nk(m[0], m[1] + d))) OI.set(nk(m[0], m[1] + d), [i, j]); }));
const omem = (i, j) => { const m = ORDERS[i][2][j], id = m[2] || S.oid[i + '.' + j]; return { id: id || 'o' + i + '.' + j, o: [i, j], real: !!id, type: 'movie', title: m[0], year: m[1], poster: id ? poster(id) : '' }; };
function ordCol(it) {
  if (it.type !== 'movie') return null;
  let k = OI.get(it.id) || OI.get(nk(it.title, it.year));
  if (!k) for (const a in S.oid) if (S.oid[a] === it.id) k = a.split('.').map(Number);
  if (!k) return null;
  if (/^tt/.test(it.id) && !ORDERS[k[0]][2][k[1]][2]) S.oid[k.join('.')] = it.id;
  return { n: ORDERS[k[0]][0], oi: k[0], m: ORDERS[k[0]][2].map((_, j) => omem(k[0], j)), at: k[1] };
}
function lib(m) { if (S.items[m.id]) return S.items[m.id]; if (m.o && !m.real) { const n = norm(m.title); return Object.values(S.items).find(x => x.type === 'movie' && Math.abs(x.year - m.year) < 2 && norm(x.title) === n); } return null; }
const isDone = m => { const x = lib(m); return !!x && x.st === 'done'; };
const out = m => m.date ? m.date <= today() : !!m.year && m.year <= YEAR;
function cols(it) {
  const a = ordCol(it), l = a ? [a] : [];
  (it.col || []).forEach(c => { const at = c.m.findIndex(m => m.id === it.id); if (at >= 0 && !(a && c.m.filter(m => a.m.some(x => x.id === m.id)).length >= Math.min(c.m.length, a.m.length) * .7)) l.push({ ...c, at }); });
  return l;
}
function nextIn(it) { for (const c of cols(it)) for (let i = c.at + 1; i < c.m.length; i++) if (!isDone(c.m[i]) && out(c.m[i])) return { m: c.m[i], c, i }; return null; }
function prevIn(it) { for (const c of cols(it)) for (let i = 0; i < c.at; i++) if (!isDone(c.m[i]) && out(c.m[i])) return { m: c.m[i], c, i }; return null; }
async function real(m) { // kimliği bilinmeyen liste filmini bul
  if (!m.o || m.real) return m;
  const f = await resolveFilm(m.title, m.year); if (!f) return null;
  S.oid[m.o.join('.')] = f.id; save(); return { ...m, id: f.id, real: true, poster: f.poster };
}
const clean = m => { const c = { ...m }; delete c.o; delete c.real; delete c.ord; return c; };
const fresh = it => /^m/.test(it.id) || it.xt && Date.now() - it.xt < 30 * D * 1000; // seriler ayda bir yeniden bakılır
let xq = Promise.resolve();
function extra(it) { if (fresh(it)) return Promise.resolve(it); const p = xq.then(() => fresh(it) ? it : loadExtra(it)).catch(() => it).then(() => { if (inLib(it)) save(); return it; }); xq = p; return p; }

/* ---------- Parçalar ---------- */
const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const iu = u => u;
const small = u => (u || '').replace('/poster/medium/', '/poster/small/').replace('original_untouched', 'medium_portrait').replace(/(covers\.openlibrary\.org.*)-L\.jpg/, '$1-M.jpg');
window.imgErr = el => { const a = el.dataset.alt; if (a) { el.dataset.alt = ''; el.src = iu(a); } else el.remove(); };
const seenImg = new Set(); window.imgOk = el => { el.classList.add('ok'); seenImg.add(el.getAttribute('src')); };
const imgT = (u, alt) => u ? `<img ${seenImg.has(iu(u)) ? 'class="ok"' : 'loading="lazy" decoding="async"'} referrerpolicy="no-referrer" alt="" src="${esc(iu(u))}" data-alt="${esc(alt || '')}" onload="imgOk(this)" onerror="imgErr(this)">` : '';
function ps(it, o = {}) {
  const x = lib(it) || it, st = S.items[x.id] && x.st; let bar = '';
  if (st === 'doing') { const f = it.type === 'series' ? seenN(x) / (airedN(x) || 1) : x.pages ? (x.pg || 0) / x.pages : 0; if (f) bar = `<div class="bar"><b style="width:${Math.min(100, f * 100)}%"></b></div>`; }
  const pu = it.poster || x.poster;
  return `<div class="ps" style="--h:${hue(it.title || '')}"><div class="gn"><span>${esc(T(it))}</span><i>${esc(sub(it))}</i></div>${imgT(o.big ? pu : small(pu), it.alt)}${o.nomk ? '' : st === 'done' ? `<div class="mk">${ic('tick')}</div>` : st === 'plan' ? `<div class="mk">${ic('plan')}</div>` : ''}${o.nomk ? '' : bar}</div>`;
}
const card = it => { reg(it); return `<button class="card" data-a="open" data-x="${esc(it.id)}">${ps(it)}<div class="t l2">${esc(T(it))}</div><div class="s el">${esc(sub(it))}${it.rating ? ' · ' + it.rating.toFixed(1) : ''}</div></button>`; };
const sec = (h, body, more = '') => `<section class="sec"><div class="hd pad"><h2>${h}</h2>${more}</div>${body}</section>`;
const skel = n => '<div class="sk"></div>'.repeat(n);
const empty = (h, t, b = '') => `<div class="empty"><h2>${h}</h2><p class="mu">${t}</p>${b}</div>`;

/* ---------- Bilet ---------- */
function ticket(it) {
  const e = nextEp(it), se = it.eps.filter(x => x[0] === e[0]), w = it.w || {}, i0 = it.eps.indexOf(e), left = it.eps.filter((x, i) => i >= i0 && aired(x, it)).length;
  return `<article class="tk"><button class="main" data-a="open" data-x="${esc(it.id)}">${ps(it, { nomk: 1 })}<div class="in"><div class="ti l2">${esc(T(it))}</div>
  <div class="cd"><div><small>Sezon</small>${e[0]}</div><div><small>Bölüm</small>${e[1]}</div></div><div class="en l2">${esc(e[2] && !/^(episode|bölüm) \d+$/i.test(e[2]) ? e[2] : e[1] + '. bölüm')}</div>
  <div class="rm">${it.runtime ? mins(it.runtime) + ' · ' : ''}${left > 1 ? left + ' bölüm kaldı' : 'son bölüm'}</div><div class="dots">${se.map(x => `<b class="${w[ek(x)] ? 'w' : ''}"></b>`).join('')}</div></div></button>
  <button class="stub" data-a="tear" data-x="${esc(it.id)}">${ic('tick')}Bu bölümü izledim</button></article>`;
}

/* ---------- Bugün ---------- */
const all = () => Object.values(S.items), by = (t, st) => all().filter(i => (!t || i.type === t) && (!st || i.st === st)).sort((a, b) => (b.act || 0) - (a.act || 0));
function sequels() {
  const seen = new Set(), r = [];
  for (const it of by(0, 'done')) { if (it.type === 'series') continue; const n = nextIn(it); if (!n) continue; const x = lib(n.m), id = (x || n.m).id; if (seen.has(id) || x && (x.st === 'drop' || x.st === 'doing')) continue; seen.add(id); r.push({ ...n, from: it }); }
  return r;
}
let recs = null;
const upcoming = () => all().filter(i => i.type === 'series' && (i.st === 'doing' || i.st === 'plan')).map(i => { const f = (i.eps || []).find(x => x[3] > today()); return f && [f, i]; }).filter(Boolean)
  .concat(by('movie', 'plan').filter(i => i.date > today()).map(i => [[0, 0, '', i.date], i])).sort((a, b) => a[0][3].localeCompare(b[0][3]));
function rHome() {
  const ready = by('series', 'doing').filter(i => { const e = nextEp(i); return e && aired(e, i); }), other = by(0, 'doing').filter(i => i.type === 'book' || i.type === 'game');
  let h = `<div class="pad row"><div class="sp"><div class="mu sm" style="font-weight:600">${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>Sırada ne var?</h1></div><div class="hik"><button class="ib" data-a="stat" aria-label="İstatistik">${ic('stat')}</button><button class="ib" data-a="dice" aria-label="Benim yerime seç">${ic('dice')}</button><button class="ib" data-a="settings" aria-label="Ayarlar">${ic('gear')}</button></div></div>${spBar()}`;
  if (!all().length) h += `<div class="pad" style="margin-top:22px"><div class="tk" style="width:100%;max-width:none"><div class="main" style="display:block;padding:22px 20px"><h2 style="font-size:30px">İlk biletin hazır</h2><p style="margin-top:8px">İzlediğin bir diziyi ara, kaldığın bölümü işaretle. Bundan sonra sıradaki bölüm ve devam filmleri burada seni bekler.</p></div><button class="stub" data-a="goFind">${ic('find')}Dizi veya film ara</button></div><button class="btn w1" style="margin-top:14px" data-a="quick">İzlediğim filmleri hızlıca işaretle</button></div>`;
  if (ready.length) h += `<section style="margin-top:18px"><div class="tks">${ready.slice(0, 15).map(ticket).join('')}</div></section>`;
  const sq = sequels();
  if (sq.length) h += sec('Devamı var', sq.slice(0, 5).map(sqRow).join(''), sq.length > 5 ? '<button class="more" data-a="allSq">Hepsi</button>' : '');
  if (other.length) h += sec('Elindekiler', other.map(it => `<div class="sq"><button class="row sp" data-a="open" data-x="${esc(it.id)}"><div style="width:60px">${ps(it, { nomk: 1 })}</div><div class="sp"><div class="n l2">${esc(T(it))}</div><div class="w">${it.type === 'book' ? it.pages ? `${it.pg || 0} / ${it.pages} sayfa` : `${it.pg || 0}. sayfa` : it.hr ? it.hr + ' saat oynandı' : 'Oynuyorsun'}</div>${it.type === 'book' && it.pages ? `<div class="pr" style="margin-top:8px"><b style="width:${Math.min(100, (it.pg || 0) / it.pages * 100)}%"></b></div>` : ''}</div></button><button class="btn s" data-a="prog" data-x="${esc(it.id)}">${it.type === 'book' ? 'Sayfa' : 'Saat'}</button></div>`).join(''));
  const up = upcoming();
  if (up.length) h += sec('Takvim', up.slice(0, 8).map(([e, i]) => `<button class="sq" data-a="open" data-x="${esc(i.id)}">${ps(i, { nomk: 1 })}<div class="sp"><div class="n el">${esc(T(i))}</div><div class="w el">${e[0] ? `Sezon ${e[0]}, bölüm ${e[1]}` : 'Film'}</div></div><div class="za">${inDays(e[3])}</div></button>`).join(''));
  const pl = by(0, 'plan'); if (pl.length) h += sec('Listende bekleyenler', `<div class="scr">${pl.slice(0, 20).map(card).join('')}</div>`);
  if (recs) { const l = recs.list.filter(o => !S.items[o.id]).slice(0, 20); if (l.length) h += sec(recs.why, `<div class="scr">${l.map(card).join('')}</div>`); }
  return h;
}
const sqRow = q => { const x = lib(q.m) || q.m; reg({ ...q.m }); return `<button class="sq" data-a="openM" data-x="${esc(q.m.id)}">${ps(x, { nomk: 1 })}<div class="sp"><div class="w el">${esc(T(q.from))} bitti, sıradaki</div><div class="n l2">${esc(T(x))}</div><div class="w el">${esc(q.c.n)} · ${q.i + 1} / ${q.c.m.length}</div></div>${ic('next')}</button>`; };
async function loadRecs() {
  const g = {}; all().filter(i => /movie|series/.test(i.type) && i.st !== 'drop' && i.st !== 'plan').forEach(i => (i.genres || []).forEach(x => { if (x !== 'Drama' && GL.includes(x)) g[x] = (g[x] || 0) + (my(i) ? (my(i) - 5) / 2 : 1); }));
  const t2 = Object.entries(g).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
  try {
    if (!t2.length) recs = { why: 'Şu sıralar popüler', list: await catalog('movie', 'top') };
    else { const Q = await Promise.all(t2.flatMap(x => [catalog('movie', 'imdbRating', x), catalog('series', 'imdbRating', x)]).map(p => soft(p, []))), m = new Map(); Q.forEach(l => l.forEach((o, i) => { const e = m.get(o.id) || { s: 0, o }; e.s += 1 / (i + 8); m.set(o.id, e); })); recs = { why: t2.map(genTr).join(' ve ') + ' sevdiğin için', list: [...m.values()].sort((a, b) => b.s - a.s).map(e => e.o) }; }
  } catch (e) { return; }
  quiet();
}

/* ---------- Keşfet ---------- */
const F = { type: 'series', q: '', cat: 'top', list: [], skip: 0, end: false, busy: false, err: false, ended: false, k: 0 };
const GL = ['Action', 'Crime', 'Thriller', 'Sci-Fi', 'Adventure', 'War', 'Drama', 'Comedy', 'Mystery', 'Fantasy', 'Horror', 'Animation', 'Documentary', 'History', 'Biography', 'Family', 'Romance', 'Western'];
function rFind() {
  return `<div class="pad"><h1>Keşfet</h1><div class="srch" style="margin-top:14px">${ic('find')}<input id="q" type="text" enterkeyhint="search" autocomplete="off" placeholder="Türkçe ya da orijinal adı" value="${esc(F.q)}" aria-label="Ara"><button class="ib" data-a="qx" aria-label="Temizle" style="${F.q ? '' : 'visibility:hidden'}">${ic('x')}</button></div></div>
  <div class="seg" style="margin-top:8px">${TYPES.map(t => `<button data-a="ftype" data-x="${t}" class="${F.type === t ? 'on' : ''}">${TN[t]}</button>`).join('')}</div><div id="fb">${fBody()}</div>`;
}
function fBody() {
  const vid = F.type === 'movie' || F.type === 'series'; let h = '';
  if (!F.q && vid) {
    if (F.type === 'movie') h += `<div class="scr" style="margin-top:18px">${ORDERS.map((o, i) => uni(i)).join('')}</div>`;
    h += `<div class="chips" style="margin-top:16px">${[['top', 'Popüler'], ['imdbRating', 'En yüksek puan'], ['year', YEAR + ' çıkışlı'], ...GL.map(g => ['g:' + g, genTr(g)])].map(c => `<button class="chip ${F.cat === c[0] ? 'on' : ''}" data-a="fcat" data-x="${c[0]}">${c[1]}</button>`).join('')}</div>`;
    if (F.type === 'series') h += `<div class="chips" style="margin-top:10px"><button class="chip ${F.ended ? 'on' : ''}" data-a="fend">Sadece bitmiş diziler</button></div>`;
  }
  const l = F.ended && F.type === 'series' && !F.q ? F.list.filter(o => /\d{4}\D+\d{4}/.test(o.info)) : F.list;
  if (F.err && !l.length) return h + empty('Bağlanamadım', 'İnterneti kontrol edip tekrar dene.', '<button class="btn" data-a="retry">Tekrar dene</button>');
  if (!l.length && !F.busy && F.q) return h + empty('Bulunamadı', 'Adını farklı yazmayı dene ya da kendin ekle.', `<button class="btn p" data-a="manual">${ic('plus')}Elle ekle</button>`);
  h += `<div class="gr pad" id="fg" style="margin-top:18px">${l.map(card).join('')}${F.busy ? skel(l.length ? 3 : 9) : ''}</div>`;
  if (F.q && !F.busy && l.length) h += `<div class="pad" style="margin-top:22px"><button class="btn w1" data-a="manual">Aradığım burada yok, elle ekle</button></div>`;
  return h;
}
function uni(i) { const o = ORDERS[i], M = o[2].map((_, j) => omem(i, j)), n = M.filter(isDone).length; return `<button class="uni" data-a="uni" data-x="${i}"><div class="fan">${M.slice(0, 3).map(m => ps(m, { nomk: 1 })).join('')}</div><div class="b"><div class="bc el" style="font-size:19px">${esc(o[0])}</div><div class="mu sm">${n ? `${n} / ${M.length} izlendi` : M.length + ' film'}</div></div></button>`; }
const keepX = (b, f) => { const s = $$('.scr,.chips,.tks', b).map(e => e.scrollLeft); f(); $$('.scr,.chips,.tks', b).forEach((e, i) => { if (s[i]) e.scrollLeft = s[i]; }); };
const drawF = () => { const b = $('#fb'); if (b) keepX(b, () => b.innerHTML = fBody()); };
async function fLoad(reset) {
  if (reset) { F.list = []; F.skip = 0; F.end = false; F.k++; F.busy = false; } if (F.busy || F.end) return;
  const k = F.k; F.busy = true; F.err = false; drawF();
  try {
    if (F.q) { const r = await search(F.type, F.q, l => { if (k === F.k) { F.list = l.slice(0, 60); drawF(); } }); if (k !== F.k) return; F.list = r.slice(0, 60); F.end = true; }
    else if (F.type === 'game') { F.list = GAMES0.map(g => ({ id: 'st' + g[0], type: 'game', title: g[1], poster: steamPoster(g[0]) })); F.end = true; }
    else if (F.type === 'book') { F.list = BOOKS0.map(b => ({ id: 'bk' + norm(b[0]).replace(/ /g, '-'), type: 'book', title: b[0], author: b[1], year: b[2], wtr: b[0] })); F.end = true; F.busy = false; drawF(); await soft(wdCovers(F.list), 0); if (k !== F.k) return; }
    else {
      const c = F.cat, g = c.startsWith('g:'), r = await catalog(F.type, g ? 'top' : c, c === 'year' ? String(YEAR) : g ? c.slice(2) : '', F.skip);
      if (k !== F.k) return; const have = new Set(F.list.map(o => o.id)), f = r.filter(o => !have.has(o.id)); F.list = F.list.concat(f); F.skip += r.length; if (!f.length) F.end = true;
    }
  } catch (e) { if (k !== F.k) return; F.err = true; F.end = !!F.list.length; }
  F.busy = false; drawF(); if (!F.end && !F.err && F.ended && $$('#fg .card').length < 12 && F.skip < 600) fLoad();
}

/* ---------- Kitaplık ---------- */
const L = { type: 'series', st: '', sort: 0 }, SORT = ['Son işlem', 'Ada göre', 'Puanıma göre', 'Yıla göre'];
function rLib() {
  const a = all().filter(i => i.type === L.type), c = {}; a.forEach(i => c[i.st] = (c[i.st] || 0) + 1);
  const l = a.filter(i => !L.st || i.st === L.st).sort([(x, y) => (y.act || y.add || 0) - (x.act || x.add || 0), (x, y) => T(x).localeCompare(T(y), 'tr'), (x, y) => my(y) - my(x), (x, y) => (y.year || 0) - (x.year || 0)][L.sort]);
  return `<div class="pad row"><h1 class="sp">Kitaplığım</h1><button class="ib" data-a="bulk" aria-label="Toplu ekle">${ic('list')}</button><button class="ib" data-a="manual" aria-label="Elle ekle">${ic('plus')}</button></div>${spBar()}<div class="seg" style="margin-top:8px">${TYPES.map(t => `<button data-a="ltype" data-x="${t}" class="${L.type === t ? 'on' : ''}">${TN[t]}</button>`).join('')}</div>
  <div class="chips" style="margin-top:14px"><button class="chip ${L.st ? '' : 'on'}" data-a="lst" data-x="">Hepsi ${a.length}</button>${Object.entries(ST[L.type]).filter(e => c[e[0]]).map(e => `<button class="chip ${L.st === e[0] ? 'on' : ''}" data-a="lst" data-x="${e[0]}">${e[1]} ${c[e[0]]}</button>`).join('')}</div>
  ${l.length ? `<div class="pad"><button class="more" data-a="sort">Sıralama: ${SORT[L.sort].toLowerCase()}</button></div><div class="gr pad">${l.map(card).join('')}</div>` : empty('Burası boş', `${TN[L.type]} ekledikçe burada toplanır.`, '<button class="btn p" data-a="goFind2">Keşfet\'e git</button>')}`;
}

/* ---------- İstatistik ---------- */
function rStat() {
  const Z = all(), mv = Z.filter(i => i.type === 'movie' && i.st === 'done'), se = Z.filter(i => i.type === 'series'), eps = se.reduce((s, i) => s + seenN(i), 0);
  if (!eps && !Z.some(i => i.st === 'done')) return `${bar('İstatistik')}${spBar()}` + empty('Henüz sayacak bir şey yok', 'İzlediklerini işaretledikçe saatlerin ve türlerin burada görünür.');
  const m = mv.reduce((s, i) => s + (i.runtime || 110), 0) + se.reduce((s, i) => s + seenN(i) * (i.runtime || 45), 0), mon = {}, g = {};
  const put = t => { const d = new Date(t), k = d.getFullYear() * 12 + d.getMonth(); mon[k] = (mon[k] || 0) + 1; };
  mv.forEach(i => i.dd && put(i.dd + 'T12:00')); se.forEach(i => Object.values(i.w || {}).filter(t => t > 1).forEach(put));
  Z.filter(i => /movie|series/.test(i.type) && (i.st === 'done' || seenN(i))).forEach(i => (i.genres || []).forEach(x => g[genTr(x)] = (g[genTr(x)] || 0) + 1));
  const now = new Date().getFullYear() * 12 + new Date().getMonth(), M = Array.from({ length: 8 }, (_, i) => now - 7 + i), mx = Math.max(1, ...M.map(k => mon[k] || 0)), G = Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 7), best = Z.filter(my).sort((a, b) => my(b) - my(a) || (b.act || 0) - (a.act || 0)).slice(0, 12), n = t => Z.filter(i => i.type === t && i.st === 'done').length;
  return `${bar('İstatistik')}${spBar()}<div class="pad"><div style="margin-top:22px"><div class="big">${Math.round(m / 60).toLocaleString('tr')}</div><div class="mu" style="margin-top:8px">saat ekran karşısında, ${(m / 1440).toLocaleString('tr', { maximumFractionDigits: 1 })} gün eder</div></div>
  <dl class="kv" style="grid-template-columns:1fr auto;text-align:start;font-size:15px;margin-top:20px"><dt>İzlenen film</dt><dd><b>${mv.length}</b></dd><dt>İzlenen bölüm</dt><dd><b>${eps}</b></dd><dt>Biten dizi</dt><dd><b>${n('series')}</b></dd><dt>Okunan kitap</dt><dd><b>${n('book')}</b></dd><dt>Biten oyun</dt><dd><b>${n('game')}</b></dd></dl></div>
  ${sec('Aylara göre film ve bölüm', `<div class="pad"><div class="bars">${M.map(k => `<div>${mon[k] || ''}<b style="height:${(mon[k] || 0) / mx * 70}%"></b>${new Date(Math.floor(k / 12), k % 12, 1).toLocaleDateString('tr-TR', { month: 'short' })}</div>`).join('')}</div></div>`)}
  ${G.length ? sec('En çok izlediğin türler', `<div class="pad">${G.map(x => `<div class="hb"><span class="el">${esc(x[0])}</span><div class="pr"><b style="width:${x[1] / G[0][1] * 100}%"></b></div><b>${x[1]}</b></div>`).join('')}</div>`) : ''}${best.length ? sec('En sevdiklerin', `<div class="scr">${best.map(i => card(i).replace(/<div class="s el">.*?<\/div>/, `<div class="s">Puanın ${my(i)}</div>`)).join('')}</div>`) : ''}`;
}

/* ---------- Sekmeler ve sayfalar ---------- */
const TABS = [['home', 'Bugün', rHome], ['find', 'Keşfet', rFind], ['lib', 'Kitaplığım', rLib], ['apps', 'Uygulamalar', () => rApps()], ['butce', 'Bütçe', () => rButce()], ['saglik', 'Sağlık', () => rSaglik()], ['liste', 'Alınacaklar', () => rLs()]], UYG = ['butce', 'saglik', 'liste']; let tab = 'home', uyg = 'film'; try { uyg = localStorage.getItem('uyg') || uyg; } catch (e) { }
$('#tabs').innerHTML = TABS.map(t => `<main class="tab" id="t-${t[0]}"></main>`).join('');
// alt çubuk açık uygulamaya göre değişir, en sağdaki Uygulamalar hep durur
const ODA = () => tab === 'apps' ? 'ev' : uyg;
function odaR(o) { const h = document.documentElement; h.dataset.oda = o || ODA(); let m = $('meta[name=theme-color]'); if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); } m.content = getComputedStyle(h).getPropertyValue('--bg').trim(); }
function navR() { odaR(); const b = { butce: [NAVB, 'bSek', navB], saglik: [NAVS, 'hSek', () => HS.sek], liste: [NAVL, 'lsSek', () => LS.sek] }[uyg]; $('#nav').innerHTML = (b ? b[0] : TABS.slice(0, 3).map(t => [t[0], t[1], t[0]])).map(t => `<button data-a="${b ? b[1] : 'tab'}" data-x="${t[0]}" class="${(b ? tab === uyg && b[2]() === t[0] : tab === t[0]) ? 'on' : ''}">${ic(t[2])}${t[1]}</button>`).join('') + `<button data-a="tab" data-x="apps" class="${tab === 'apps' ? 'on' : ''}">${ic('apps')}Uygulamalar</button>`; }
const kok = () => UYG.includes(uyg) ? uyg : 'home', kokte = () => tab === kok() && (tab !== 'butce' || B.sek === 'ay') && (tab !== 'saglik' || HS.sek === 'konu') && (tab !== 'liste' || LS.sek === 'liste'); // uygulamanın ilk ekranı
function draw() { const e = $('#t-' + tab), y = e.scrollTop; keepX(e, () => e.innerHTML = TABS.find(t => t[0] === tab)[2]()); e.scrollTop = y; }
function go(t) { const same = tab === t; if (!same) $('#toast').classList.remove('on'); tab = t; if (t !== 'apps') { uyg = UYG.includes(t) ? t : 'film'; try { localStorage.setItem('uyg', uyg); } catch (e) { } } if (!kokte()) guard(); $$('.tab').forEach(e => e.classList.toggle('on', e.id === 't-' + t)); navR(); draw(); if (same) $('#t-' + t).scrollTo({ top: 0, behavior: 'smooth' }); if (t === 'find' && !F.list.length && !F.busy) fLoad(true); }
$('#t-find').addEventListener('scroll', e => { const t = e.target; if (t.scrollTop + t.clientHeight > t.scrollHeight - 700) fLoad(); }, { passive: true });
let guarded = false; const guard = () => { if (!guarded) { guarded = true; history.pushState({ g: 1 }, '', location.href); } };
window.addEventListener('popstate', () => { guarded = false; if (window.onBack() && (pages.length || !kokte())) guard(); });
const pages = [], cur = () => pages[pages.length - 1];
function push(render, o = {}) { const el = document.createElement('div'); el.className = 'page'; $('#stack').append(el); const p = { el, ...o, redraw() { const y = el.scrollTop; keepX(el, () => el.innerHTML = render(p)); el.scrollTop = y; } }; pages.push(p); p.redraw(); guard(); return p; }
const blur = () => document.activeElement && document.activeElement.blur();
function pop() { const p = pages.pop(); if (!p) return false; blur(); p.el.classList.add('out'); setTimeout(() => p.el.remove(), 190); refresh(); return true; }
const refresh = () => { cur() ? cur().redraw() : draw(); };
const shOn = () => $('#sheet').classList.contains('on');
const quiet = () => { if (!pages.length && tab === 'home' && !shOn() && !$('.tear')) draw(); };
const bar = (h, r = '') => `<div class="top"><button class="ib" data-a="back" aria-label="Geri">${ic('back')}</button><h2 class="sp el">${h}</h2>${r}</div>`;
let shTag = null;
const shK = `<button class="ib kapat" data-a="close" aria-label="Kapat">${ic('x')}</button>`;
function sheet(h, re) { $('#toast').classList.remove('on'); $('#sheet').innerHTML = shK + h; $('#sheet').classList.toggle('alt0', h.includes('"altk"')); $('#sheet').scrollTop = 0; $('#sheet').classList.add('on'); $('#shade').classList.add('on'); shTag = re || null; guard(); }
function unsheet() { if (!shOn()) return false; $('#sheet').classList.remove('on'); $('#shade').classList.remove('on'); blur(); shTag = null; refresh(); return true; }
$('#shade').onclick = unsheet;
let tt = 0, undo = null; function toast(m, u, L) { undo = u || null; $('#toast').innerHTML = `<span class="sp">${esc(m)}</span>${u ? '<button data-a="undo">Geri al</button>' : ''}${L ? `<div class="et">${L}</div>` : ''}`; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), L ? 9000 : u ? 5000 : 2600); }
$('#toast').addEventListener('click', e => { if (!e.target.closest('button')) $('#toast').classList.remove('on'); });
/* klavye açılınca pencere üstünde kalsın (iPhone) */
const vv = window.visualViewport; if (vv) { const k = () => { const h = vv.scale > 1.05 ? 0 : innerHeight - vv.height - vv.offsetTop; document.documentElement.style.setProperty('--kb', h > 80 ? Math.round(h) + 'px' : '0px'); }; vv.addEventListener('resize', k); vv.addEventListener('scroll', k); }
window.onBack = () => { if (unsheet() || pop()) return true; if (!kokte()) { if (tab !== 'apps') { B.sek = 'ay'; HS.sek = 'konu'; LS.sek = 'liste'; } go(kok()); return true; } flush(); return false; };

/* ---------- Ayrıntı ---------- */
function openItem(it) {
  const p = push(rDetail, { id: it.id, open: {}, load: !it.upd });
  (async () => {
    if (!it.upd || Date.now() - it.upd > (it.type === 'series' ? 8 : 24 * 14) * H * 1000) { await soft(loadMain(it), 0); if (inLib(it)) { syncSeries(it); save(); } }
    p.load = false; if (pages.includes(p)) p.redraw();
    if (!fresh(it)) { await extra(it); if (pages.includes(p)) p.redraw(); }
  })();
}
const gist = (it, o) => { const s = JSON.stringify(it); return () => { const b = JSON.parse(s); if (o) S.items[b.id] = b; else { delete S.items[b.id]; R.set(b.id, b); if (SP === 'b') Sync.undone.add(b.id); } save(); refresh(); }; }; // geri alma
function rDetail(p) {
  const it = obj(p.id); if (!it) return bar('');
  const st = inLib(it) ? it.st : '', s = ST[it.type], ks = Object.keys(s), meta = [it.type === 'book' ? it.year : sub(it), it.type !== 'game' && it.runtime ? mins(it.runtime) + (it.type === 'series' ? ' / bölüm' : '') : '', it.type === 'book' && it.pages ? it.pages + ' sayfa' : ''].filter(Boolean).join(' · ');
  const desc = it.descTr || it.desc, pr = it.type !== 'series' && st !== 'done' ? prevIn(it) : null, nx = it.type !== 'series' && st === 'done' ? nextIn(it) : null;
  let h = `<div class="fl"><button class="ib" data-a="back" aria-label="Geri">${ic('back')}</button>${st ? `<button class="ib" data-a="itemMenu" data-x="${esc(it.id)}" aria-label="Not ve düzenle">${ic('pen')}</button>` : ''}</div>
  <div class="hero" style="--h:${hue(it.title || '')}"><div class="bg">${imgT(it.bg)}</div><div class="f">${ps(it, { nomk: 1, big: 1 })}<div class="sp"><h1>${esc(T(it))}</h1>${it.tr && it.tr !== it.title ? `<div class="mu" style="margin-top:4px">${esc(it.title)}</div>` : ''}${it.author ? `<div style="margin-top:4px;font-weight:600">${esc(it.author)}</div>` : ''}<div class="mu sm" style="margin-top:6px">${esc(meta)}</div>${it.rating ? `<div class="pu">${/^tt/.test(it.id) ? 'IMDb ' : ''}${it.rating.toFixed(1)}</div>` : it.meta ? `<div class="pu">Metacritic ${it.meta}</div>` : ''}</div></div></div><div class="pad">
  ${S.me && !st ? `<p class="mu sm" style="margin-top:16px">${SP === 'b' ? 'Birlikte listesine eklenir, izledikçe ikinizin özel listesine de işlenir' : SP === S.me ? 'Kendi listene eklenir' : esc(spName(SP)) + ' listesine eklenir'}</p>` : ''}<div class="st4 ${ks.length === 3 ? 'n3' : ''}">${ks.map(k => `<button class="${st === k ? 'on' : ''}" data-a="st" data-x="${esc(it.id)}" data-v="${k}">${ic(SI[k])}${s[k]}</button>`).join('')}</div>`;
  if (st && it.tg && SP !== 'b') h += `<p class="mu sm" style="margin-top:14px">Birlikte listesinden geldi</p>`;
  if (pr) h += memBtn(pr.m, 'Önce bu var', 'warn');
  if (nx) h += memBtn(nx.m, 'Devamı', 'play');
  if (it.eps && it.eps.length) { const a = airedN(it), n = seenN(it), e = nextEp(it); h += `<div style="margin-top:20px"><div class="pr"><b style="width:${a ? n / a * 100 : 0}%"></b></div><div class="mu sm" style="margin-top:7px">${n} / ${a} bölüm${it.ended ? ', dizi tamamlandı' : e && !aired(e, it) && e[3] ? ', yenisi ' + inDays(e[3]).toLocaleLowerCase('tr') : ''}</div></div>${e && aired(e, it) ? `<button class="btn p w1" style="margin-top:12px" data-a="epNext" data-x="${esc(it.id)}">${ic('tick')}Sezon ${e[0]}, bölüm ${e[1]} izledim</button>` : ''}`; }
  if (it.type === 'book' && st === 'doing') h += `<button class="btn w1" style="margin-top:14px" data-a="prog" data-x="${esc(it.id)}">${it.pg || 0}${it.pages ? ' / ' + it.pages : ''}. sayfadasın, güncelle</button>`;
  if (it.type === 'game' && st && st !== 'plan') h += `<button class="btn w1" style="margin-top:14px" data-a="prog" data-x="${esc(it.id)}">${it.hr ? it.hr + ' saat oynandı' : 'Oynama süresi gir'}</button>`;
  if (st && st !== 'plan') h += `<div style="margin-top:22px;font-weight:700">Puanın</div>${pn(it)}`;
  h += '</div>';
  if (p.load) h += `<div class="pad mu" style="margin-top:22px">Bilgiler geliyor…</div>`;
  if (desc) h += `<div class="pad" style="margin-top:22px"><p class="txt ${p.full ? '' : 'l6'}" data-a="full">${esc(desc)}</p></div>`;
  const kv = [['Tür', (it.genres || []).map(genTr).join(', ')], [it.type === 'game' ? 'Stüdyo' : 'Yönetmen', (it.director || []).join(', ')], ['Oyuncular', (it.cast || []).join(', ')], ['Vizyon', it.type === 'movie' && it.date ? fdate(it.date) : ''], ['Bitirdiğin gün', it.dd ? fdate(it.dd) : '']].filter(x => x[1]);
  if (kv.length) h += `<dl class="kv pad">${kv.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>`;
  if (it.note) h += `<div class="pad" style="margin-top:18px"><div style="font-weight:700">Notun</div><p class="txt" style="white-space:pre-wrap;margin-top:4px">${esc(it.note)}</p></div>`;
  if (it.trailer) h += `<div class="pad" style="margin-top:18px"><button class="btn w1" data-a="trailer" data-x="${esc(it.trailer)}">${ic('play')}Fragmanı izle</button></div>`;
  if (it.eps && it.eps.length) h += seasons(it, p); else if (it.type === 'series' && !p.load) h += `<div class="pad mu" style="margin-top:22px">Bölüm listesi gelmedi. İnternetin varsa bu dizinin bölümleri kaynaklarda yok demektir, durumunu yukarıdan işaretleyebilirsin.</div>`;
  cols(it).forEach(c => h += sec(esc(c.n) + ` <span class="mu" style="font-size:18px">${c.m.filter(isDone).length} / ${c.m.length}</span>`, `<div class="scr">${c.m.map(cardM).join('')}</div>`, c.oi != null ? `<button class="more" data-a="uni" data-x="${c.oi}">Sırayı aç</button>` : ''));
  return h;
}
const memBtn = (m, l, i) => { reg({ ...m }); return `<button class="warn" data-a="openM" data-x="${esc(m.id)}">${ic(i)}<div class="sp"><div class="mu sm">${l}</div><b>${esc(T(lib(m) || m))}</b> <span class="mu">${m.year || ''}</span></div>${ic('next')}</button>`; };
const cardM = m => card({ ...m, tr: (lib(m) || m).tr }).replace('data-a="open"', 'data-a="openM"').replace('<div class="s el">', out(m) ? '<div class="s el">' : '<div class="s el">Yakında ');
const pn = it => `<div class="pn">${Array.from({ length: 10 }, (_, i) => `<button class="${my(it) >= i + 1 ? 'on' : ''}" data-a="rate" data-x="${esc(it.id)}" data-v="${i + 1}" aria-label="${i + 1} puan">${i + 1}</button>`).join('')}</div>${others().filter(k => it.r && it.r[k]).map(k => `<p class="row" style="gap:8px;margin-top:11px">${kb(k)}<span class="mu">${esc(S.n[k])} ${it.r[k]} verdi</span></p>`).join('')}`;
function seasons(it, p) {
  const g = {}, w = it.w || {}, n = nextEp(it); it.eps.forEach(e => (g[e[0]] = g[e[0]] || []).push(e));
  return `<section class="sec pad"><h2>Bölümler</h2>${Object.keys(g).map(s => {
    const E = g[s], c = E.filter(e => w[ek(e)]).length, a = E.filter(e => aired(e, it)), op = p.open[s] == null ? !!n && +s === n[0] : p.open[s], full = a.length && a.every(e => w[ek(e)]);
    return `<div class="sn"><div class="sh"><button class="row sp" style="min-height:44px" data-a="sOpen" data-x="${s}" data-v="${op ? 0 : 1}"><span class="bc">${s}. sezon</span><span class="mu sm">${c} / ${E.length}</span></button><button class="ib" data-a="sAll" data-x="${esc(it.id)}" data-v="${s}" aria-label="${s}. sezonun tamamı"><span class="ck ${full ? 'on' : ''}">${ic('tick')}</span></button></div>${op ? E.map(e => { const o = w[ek(e)], f = !aired(e, it); return `<button class="ep ${f ? 'fu' : ''} ${n === e ? 'nx' : ''}" data-a="${f ? 'fut' : 'ep'}" data-x="${esc(it.id)}" data-v="${ek(e)}"><span class="no">${e[1]}</span><span class="sp"><span class="l2" style="font-weight:600">${esc(e[2] || e[1] + '. bölüm')}</span>${e[3] ? `<span class="mu sm">${f ? inDays(e[3]) : fdate(e[3])}</span>` : ''}</span>${f ? '' : `<span class="ck ${o ? 'on' : ''}">${ic('tick')}</span>`}</button>`; }).join('') : ''}</div>`;
  }).join('')}</section>`;
}
/* bitirince: puan + sıradaki */
async function doneSheet(it) {
  const body = () => { const n = it.type === 'series' ? null : nextIn(it), x = n && lib(n.m); if (n) reg({ ...n.m }); return `<h2 style="font-size:28px">${esc(T(it))}</h2><p class="mu" style="margin-top:4px">${it.type === 'book' ? 'Okudun.' : it.type === 'movie' ? 'İzledin.' : 'Bitirdin.'} Kaç puan verirsin?</p>${pn(it)}
  ${n ? `<div style="margin-top:22px;font-weight:700">${esc(n.c.n)}, sıradaki</div><div class="sq">${ps(x || n.m, { nomk: 1 })}<div class="sp"><div class="n l2">${esc(T(x || n.m))}</div><div class="w">${n.m.year || ''} · ${n.i + 1} / ${n.c.m.length}</div></div></div><div class="row"><button class="btn p sp" data-a="addM" data-x="${esc(n.m.id)}">${x ? 'Listende, aç' : 'Listeme ekle'}</button><button class="btn" data-a="close">Kapat</button></div>` : `<button class="btn w1" style="margin-top:22px" data-a="close">Tamam</button>`}`; };
  const re = () => { if (shTag === re) $('#sheet').innerHTML = shK + body(); }; sheet(body(), re);
  if (!it.upd) { await soft(loadMain(it), 0); save(); } await extra(it); re();
}

/* ---------- Diğer sayfalar ---------- */
function openUni(i) {
  const p = push(() => {
    const o = ORDERS[i], M = o[2].map((_, j) => omem(i, j)), n = M.filter(isDone).length, nx = M.findIndex(m => !isDone(m) && out(m));
    return bar(esc(o[0])) + `<div class="pad"><p class="mu">${esc(o[1])}</p><div class="pr" style="margin-top:14px"><b style="width:${n / M.length * 100}%"></b></div><div class="mu sm" style="margin:7px 0 10px">${n} / ${M.length} izlendi</div></div>${M.map((m, j) => { const x = lib(m), f = !out(m); reg({ ...m }); return `<div class="sq" ${f ? 'style="opacity:.6"' : ''}><button class="row sp" data-a="openM" data-x="${esc(m.id)}"><div style="width:60px">${ps(x || m, { nomk: 1 })}</div><div class="sp"><div class="w">${j === nx ? '<b style="color:var(--sar)">Sırada bu var</b>' : j + 1 + '. film'}</div><div class="n l2">${esc(T(x || m))}</div><div class="w">${m.year}${f ? ', henüz çıkmadı' : ''}</div></div></button>${f ? '' : `<button class="ib" data-a="uTick" data-x="${i}.${j}" aria-label="${esc(m.title)} izlendi"><span class="ck ${isDone(m) ? 'on' : ''}">${ic('tick')}</span></button>`}</div>`; }).join('')}`;
  });
  (async () => { for (let j = 0; j < ORDERS[i][2].length; j++) { if (!pages.includes(p)) return; const m = omem(i, j); if (!m.real && await soft(real(m), null) && cur() === p) p.redraw(); } })();
}
const p0 = { list: [] };
function openQuick() {
  const p = push(() => bar('Hangilerini izledin?') + `<p class="mu pad">Dokunduğun film izlendi olarak eklenir. Tekrar dokunursan çıkar.</p><div class="gr pad" style="margin-top:16px">${p0.list.map(o => { reg(o); return `<button class="card" data-a="qTick" data-x="${esc(o.id)}">${ps(o)}<div class="t l2">${esc(T(o))}</div></button>`; }).join('') || skel(12)}</div>${p0.list.length ? '<div class="pad" style="margin-top:20px"><button class="btn w1" data-a="qMore">Daha fazla göster</button></div>' : ''}`);
  p.more = async () => { try { const l = await catalog('movie', 'top', '', p0.list.length), h = new Set(p0.list.map(o => o.id)); p0.list.push(...l.filter(o => !h.has(o.id))); if (pages.includes(p)) p.redraw(); } catch (e) { toast('Bağlanamadım. İnterneti kontrol et.'); } };
  if (!p0.list.length) p.more();
}
function openSettings() {
  push(() => {
    const li = (a, c, t, s) => `<button class="li" data-a="${a}">${ic(c)}<span class="sp">${t}<br><span class="mu sm">${s}</span></span></button>`;
    return bar('Ayarlar') + `<div class="pad"><h2 style="margin-top:14px">Ortak liste</h2><p class="mu" style="margin-top:6px">${esc([S.me].concat(others()).map(k => S.n[k]).filter(Boolean).join(' ve '))}. ${window.Sync ? Sync.text() : ''}</p>
  ${li('invite', 'plus', 'Eşini davet et', 'Linki gönder, açınca aynı listeyi görür')}
  <h2 style="margin-top:22px">Liste</h2>${li('bulk', 'list', 'Toplu ekle', 'Adları alt alta yapıştır, hepsi bulunup eklensin')}${li('bImp', 'up', 'Yedekten ekle', 'Eski uygulamanın yedek dosyasını seç')}${li('bExp', 'save', 'Yedek indir', 'Listeler, bütçe ve alınacaklar tek dosyada')}${li('csv', 'list', 'Excel için dışa aktar', esc(spName(SP)) + ' listesi, CSV olarak')}
  <h2 style="margin-top:22px">Kaynaklar</h2><p class="mu sm" style="margin-top:8px;line-height:1.6">Film ve dizi bilgisi Cinemeta, ek dizi ve bölüm bilgisi <a href="https://www.tvmaze.com" target="_blank" rel="noopener" style="color:inherit">TVmaze</a> (CC BY-SA), Türkçe adlar ve seri sıraları Wikidata ve Vikipedi (CC BY-SA), oyunlar Steam ve Wikidata, kitaplar Wikidata ve Open Library, market ürünleri <a href="https://tr.openfoodfacts.org" target="_blank" rel="noopener" style="color:inherit">Open Food Facts</a> (ODbL, görseller CC BY-SA). Simgelerin bir kısmı <a href="https://lucide.dev" target="_blank" rel="noopener" style="color:inherit">Lucide</a> (ISC).</p></div>`;
  });
}
function openBulk() {
  const b = { type: 'movie', st: 'done', res: null, i: 0, n: 0, txt: '' };
  push(() => bar('Toplu ekle') + `<div class="chips">${TYPES.map(t => `<button class="chip ${b.type === t ? 'on' : ''}" data-a="bType" data-x="${t}">${TN[t]}</button>`).join('')}</div><div class="chips" style="margin-top:10px">${Object.entries(ST[b.type]).filter(e => e[0] !== 'drop').map(e => `<button class="chip ${b.st === e[0] ? 'on' : ''}" data-a="bSt" data-x="${e[0]}">${e[1]}</button>`).join('')}</div><div class="pad" style="margin-top:14px">
  ${b.res ? `<p class="mu">${b.i < b.n ? `${b.i} / ${b.n} arandı…` : 'Yanlış eşleşenin işaretini kaldır, sonra ekle.'}</p>${b.res.map((r, i) => `<button class="sq" style="padding:9px 0" data-a="bTog" data-x="${i}" ${r.o ? '' : 'disabled'}>${r.o ? ps(r.o, { nomk: 1 }) : ''}<div class="sp"><div class="w el">${esc(r.q)}</div><div class="n l2">${r.o ? esc(T(r.o)) : 'Bulunamadı'}</div><div class="w">${r.o ? esc(sub(r.o)) : ''}</div></div>${r.o ? `<span class="ck ${r.on ? 'on' : ''}">${ic('tick')}</span>` : ''}</button>`).join('')}${b.i === b.n ? `<button class="btn p w1" style="margin-top:14px" data-a="bAdd">${b.res.filter(r => r.on).length} tanesini ekle</button>` : ''}` : `<textarea class="fld" id="btxt" rows="11" placeholder="Her satıra bir ad yaz&#10;Yüzüklerin Efendisi&#10;John Wick&#10;Gladyatör">${esc(b.txt)}</textarea><button class="btn p w1" style="margin-top:14px" data-a="bGo">Bul</button>`}</div>`, { b });
}
function progSheet(it) {
  const bk = it.type === 'book'; sheet(`<h2>${esc(T(it))}</h2><label class="mu sm" style="display:block;margin:16px 0 6px">${bk ? 'Kaçıncı sayfadasın?' : 'Toplam kaç saat oynadın?'}</label><input class="fld" id="pg" type="number" inputmode="numeric" value="${(bk ? it.pg : it.hr) || ''}">${bk ? `<label class="mu sm" style="display:block;margin:14px 0 6px">Kitap kaç sayfa?</label><input class="fld" id="pt" type="number" inputmode="numeric" value="${it.pages || ''}">` : ''}<button class="btn p w1" style="margin-top:18px" data-a="pSave" data-x="${esc(it.id)}">Kaydet</button>`);
}
const mf = { type: 'movie' };
function manualSheet() { sheet(`<h2>Elle ekle</h2><div class="chips" style="margin:14px -18px 0">${TYPES.map(t => `<button class="chip ${mf.type === t ? 'on' : ''}" data-a="mType" data-x="${t}">${TN[t]}</button>`).join('')}</div><input class="fld" id="mt" style="margin-top:14px" placeholder="Adı" value="${esc(mf.t || '')}"><div class="row" style="margin-top:10px"><input class="fld" id="my" type="number" inputmode="numeric" placeholder="Yılı" value="${esc(mf.y || '')}">${mf.type === 'book' ? '<input class="fld" id="ma" placeholder="Yazarı">' : ''}</div>${mf.type === 'series' ? '<input class="fld" id="ms" style="margin-top:10px" placeholder="Sezon başına bölüm: 13, 13, 10">' : ''}<button class="btn p w1" style="margin-top:16px" data-a="mSave">Ekle</button>`); }
const keepM = () => { mf.t = ($('#mt') || {}).value; mf.y = ($('#my') || {}).value; };
function itemMenu(it) { sheet(`<h2>${esc(T(it))}</h2><label class="mu sm" style="display:block;margin:16px 0 6px">Notun</label><textarea class="fld" id="nt" rows="4" placeholder="Aklında kalsın istediğin şey">${esc(it.note || '')}</textarea>${it.st === 'done' ? `<label class="mu sm" style="display:block;margin:14px 0 6px">Bitirdiğin gün</label><input class="fld" id="dd" type="date" max="${today()}" value="${it.dd || ''}">` : ''}${S.me ? `<label class="mu sm" style="display:block;margin:14px 0 6px">Hangi listede dursun?</label><div class="chips" style="margin:0 -18px">${spaces().map(k => `<button class="chip ${SP === k ? 'on' : ''}" data-a="move" data-x="${esc(it.id)}" data-v="${k}">${esc(spName(k))}</button>`).join('')}</div>` : ''}<button class="btn p w1" style="margin-top:16px" data-a="nSave" data-x="${esc(it.id)}">Kaydet</button><button class="btn w1" style="margin-top:10px" data-a="del" data-x="${esc(it.id)}">${ic('trash')}Kitaplığımdan çıkar</button>`); }

/* ---------- Eylemler ---------- */
function setSt(it, st) {
  if (inLib(it) && it.st === st) return itemMenu(it);
  const back = gist(it, inLib(it));
  if (it.type === 'series' && st === 'done' && it.eps && it.eps.length) markEps(add(it), it.eps.filter(e => aired(e, it)), true); else add(it, st);
  N.haptic(1); refresh();
  if (st === 'done' && it.st === 'done') doneSheet(it); else toast(st === 'done' ? 'Yayınlanan tüm bölümler işaretlendi' : `${T(it)}: ${ST[it.type][st]}`, back);
  if (!it.upd) soft(loadMain(it), 0).then(() => { syncSeries(it); save(); if (!shOn()) refresh(); });
}
function epDone(it, e) { const back = gist(it, inLib(it)); markEps(add(it), [e], true); N.haptic(1); toast(`${T(it)} S${e[0]} B${e[1]} izlendi`, back); return it.st === 'done'; }
const OFF = 'Şu an ulaşamadım. İnterneti kontrol et.';
const A = {
  tab: (e, x) => go(x), back: pop, close: unsheet, undo: () => { const u = undo; $('#toast').classList.remove('on'); u && u(); }, goFind: () => { go('find'); $('#q').focus(); }, goFind2: () => { F.type = L.type; F.q = ''; F.list = []; F.busy = false; go('find'); },
  open: (e, x) => { const o = obj(x); o && openItem(o); },
  async openM(e, x) { let m = obj(x); const l = lib(m); if (l) return openItem(l); if (m.o && !m.real) { m = await soft(real(m), null); if (!m) return toast(OFF); } reg(clean(m)); openItem(obj(m.id)); },
  async addM(e, x) { let m = obj(x); const l = lib(m); if (l) { unsheet(); return openItem(l); } m = await soft(real(m), null); if (!m) return toast(OFF); reg(clean(m)); const o = add(obj(m.id), 'plan'); unsheet(); toast(T(o) + ' listene eklendi'); soft(loadMain(o), 0).then(save); },
  tear(e, x) { const it = S.items[x], n = it && nextEp(it); if (!n || e.classList.contains('tear')) return; const fin = epDone(it, n), tk = e.closest('.tk'); e.classList.add('tear'); setTimeout(() => { const nn = nextEp(it); if (nn && aired(nn, it) && tk.isConnected) { const d = document.createElement('div'); d.innerHTML = ticket(it); const t = d.firstElementChild; t.classList.add('swap'); tk.replaceWith(t); } else draw(); if (fin) doneSheet(it); }, 430); },
  epNext(e, x) { const it = obj(x), n = nextEp(it); if (!n) return; const f = epDone(it, n); refresh(); if (f) doneSheet(it); },
  ep(e, x, v) { const it = obj(x), E = it.eps, i = E.findIndex(z => ek(z) === v), w = it.w || {}; if (w[v]) { markEps(it, [E[i]], false); return refresh(); } const miss = E.slice(0, i).filter(z => !w[ek(z)]); const f = epDone(it, E[i]); refresh(); if (miss.length) sheet(`<h2>Önceki ${miss.length} bölümü de izledin mi?</h2><p class="mu" style="margin-top:6px">Sezon ${E[i][0]}, bölüm ${E[i][1]} öncesinde işaretlenmemiş bölümler var.</p><button class="btn p w1" style="margin-top:18px" data-a="epPrev" data-x="${esc(x)}" data-v="${v}">Evet, hepsini işaretle</button><button class="btn w1" style="margin-top:10px" data-a="close">Hayır, sadece bunu</button>`); else if (f) doneSheet(it); },
  epPrev(e, x, v) { const it = obj(x), i = it.eps.findIndex(z => ek(z) === v); markEps(it, it.eps.slice(0, i), true); unsheet(); if (it.st === 'done') doneSheet(it); }, fut: () => toast('Bu bölüm henüz yayınlanmadı'),
  sOpen(e, x, v) { cur().open[x] = v === '1'; cur().redraw(); },
  sAll(e, x, v) { const it = obj(x), E = it.eps.filter(z => z[0] === +v && aired(z, it)), on = !E.every(z => (it.w || {})[ek(z)]); if (!E.length) return toast('Bu sezon henüz başlamadı'); const back = gist(it, inLib(it)), st = it.st; markEps(add(it), E, on); N.haptic(1); refresh(); if (it.st === 'done' && st !== 'done') return doneSheet(it); toast(`${v}. sezon ${on ? 'izlendi' : 'işareti kaldırıldı'}`, back); },
  st: (e, x, v) => setSt(obj(x), v), rate(e, x, v) { const it = S.items[x]; if (!it) return; it.r = it.r || {}; if (my(it) === +v) delete it.r[S.me]; else it.r[S.me] = +v; save(); N.haptic(0); shTag ? shTag() : refresh(); },
  full() { cur().full = !cur().full; cur().redraw(); }, trailer: (e, x) => N.url('https://www.youtube.com/watch?v=' + enc(x)), itemMenu: (e, x) => itemMenu(S.items[x]),
  nSave(e, x) { const it = S.items[x]; it.note = $('#nt').value.trim(); if ($('#dd')) it.dd = $('#dd').value; save(); unsheet(); }, del(e, x) { const it = S.items[x], back = gist(it, true); delete S.items[x]; ['st', 'w', 'r', 'by', 'dd', 'note', 'pg', 'hr'].forEach(k => delete it[k]); R.set(x, it); save(); unsheet(); toast(T(it) + ' çıkarıldı', back); },
  prog: (e, x) => progSheet(S.items[x]), pSave(e, x) { const it = S.items[x], v = Math.max(0, +$('#pg').value || 0); if (it.type === 'book') { it.pages = +$('#pt').value || 0; it.pg = it.pages ? Math.min(v, it.pages) : v; } else it.hr = v; it.act = Date.now(); save(); unsheet(); if (it.type === 'book' && it.pages && it.pg >= it.pages && it.st !== 'done') setSt(it, 'done'); },
  settings: openSettings, uni: (e, x) => openUni(+x), async uTick(e, x) { const [i, j] = x.split('.').map(Number); let m = omem(i, j); const l = lib(m); if (l && l.st === 'done') { l.st = 'plan'; delete l.dd; save(); return refresh(); } if (!l) { m = await soft(real(m), null); if (!m) return toast(OFF); reg(clean(m)); } const o = add(l || obj(m.id), 'done'); N.haptic(1); refresh(); if (!o.upd) soft(loadMain(o), 0).then(save); },
  allSq: () => push(() => bar('Devamı var') + sequels().map(sqRow).join('')), quick: openQuick, qMore: () => cur().more(), qTick(e, x) { if (S.items[x]) { R.set(x, S.items[x]); delete S.items[x]; save(); } else delete add(R.get(x), 'done').dd; N.haptic(0); refresh(); },
  dice() { const l = by(0, 'plan').filter(i => /movie|series/.test(i.type) && !(i.date > today())); if (!l.length) return toast('Önce listene izleyeceğin bir şey ekle'); const o = l[Math.floor(Math.random() * l.length)]; sheet(`<p class="mu">Bugünlük seçim</p><h2 style="font-size:32px;margin-top:2px">${esc(T(o))}</h2><div style="width:150px;margin:18px auto">${ps(o, { nomk: 1, big: 1 })}</div><p class="mu" style="text-align:center">${esc([TN[o.type], o.runtime ? mins(o.runtime) : '', (o.genres || []).slice(0, 2).map(genTr).join(', ')].filter(Boolean).join(' · '))}</p><div class="row" style="margin-top:18px"><button class="btn sp" data-a="dice">Başka seç</button><button class="btn p sp" data-a="diceGo" data-x="${esc(o.id)}">Aç</button></div>`); }, diceGo(e, x) { unsheet(); openItem(S.items[x]); },
  ftype(e, x) { F.type = x; F.cat = 'top'; draw(); fLoad(true); }, fcat(e, x) { F.cat = x; fLoad(true); }, fend() { F.ended = !F.ended; drawF(); if (F.ended) fLoad(); }, qx() { F.q = ''; draw(); fLoad(true); }, retry: () => fLoad(true),
  ltype(e, x) { L.type = x; L.st = ''; draw(); }, lst(e, x) { L.st = x; draw(); }, sort() { L.sort = (L.sort + 1) % 4; draw(); },
  manual() { mf.t = tab === 'find' ? F.q : ''; mf.y = ''; mf.type = tab === 'lib' ? L.type : F.type; manualSheet(); }, mType(e, x) { keepM(); mf.type = x; manualSheet(); },
  mSave() { keepM(); const t = (mf.t || '').trim(); if (!t) return toast('Bir ad yaz'); const it = { id: 'm' + Date.now(), type: mf.type, title: t, year: +mf.y || 0, upd: 9e15, xt: 1 }; if ($('#ma')) it.author = $('#ma').value.trim(); if ($('#ms')) { const n = $('#ms').value.split(/\D+/).map(Number).filter(Boolean); it.ended = true; it.eps = n.slice(0, 60).flatMap((c, s) => Array.from({ length: Math.min(c, 1500) }, (_, i) => [s + 1, i + 1, '', ''])); } add(it, 'plan'); unsheet(); openItem(it); },
  bulk: openBulk, bType(e, x) { const b = cur().b; if ($('#btxt')) b.txt = $('#btxt').value; if (b.res && b.i < b.n) return; b.type = x; b.res = null; if (!ST[x][b.st]) b.st = 'done'; cur().redraw(); }, bSt(e, x) { const b = cur().b; if ($('#btxt')) b.txt = $('#btxt').value; b.st = x; cur().redraw(); }, bTog(e, x) { const r = cur().b.res[x]; r.on = !r.on; cur().redraw(); },
  async bGo() { const p = cur(), b = p.b; b.txt = $('#btxt').value; const q = [...new Set(b.txt.split('\n').map(s => s.trim()).filter(Boolean))].slice(0, 300); if (!q.length) return toast('Önce birkaç ad yaz'); b.res = []; b.n = q.length; b.i = 0; p.redraw(); for (const s of q) { const y = (s.match(/\s\(?(19|20)\d\d\)?$/) || [''])[0], n = y ? s.slice(0, -y.length).trim() : s; let l = await soft(search(b.type, n, () => { }), []); if (y) l = [...l.filter(o => Math.abs(o.year - yr(y)) < 2), ...l]; b.res.push({ q: s, o: l[0] || null, on: !!l[0] }); b.i++; if (!pages.includes(p)) return; if (cur() === p) p.redraw(); } },
  bAdd() { const b = cur().b, l = b.res.filter(r => r.on && r.o).map(r => r.o); pop(); l.forEach(o => { const h = S.items[o.id]; if (!h) { add(o, b.st); delete o.dd; } else if (h.st === 'plan') add(h, b.st); }); refresh(); toast(l.length + ' tane eklendi'); warm(); },
  bExp() { flush(); N.exportFile('ikimiz-yedek-' + today() + '.json', 'application/json', JSON.stringify(S)); }, bImp: () => N.importFile(),
  csv() { const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; N.exportFile('ikimiz-film-listesi-' + today() + '.csv', 'text/csv', '\ufeff' + [['Tür', 'Ad', 'Orijinal ad', 'Yazar', 'Yıl', 'Durum', 'Puanım', 'Kaldığım yer', 'Bitirme tarihi', 'Not'], ...all().map(i => { const n = i.type === 'series' && nextEp(i); return [TN[i.type], T(i), i.title, i.author, i.year || '', ST[i.type][i.st], my(i) || '', n ? `S${n[0]} B${n[1]}` : i.pg || i.hr || '', i.dd, i.note]; })].map(r => r.map(q).join(';')).join('\r\n')); },
  space(e, x) { flush(); SP = x; R.clear(); recs = null; $$('.tab').forEach(t => t.scrollTop = 0); draw(); if (cur()) cur().redraw(); loadRecs(); warm(); },
  move(e, x, v) { if (v === SP) return; const it = S.items[x], from = SP; it.note = $('#nt') ? $('#nt').value.trim() : it.note; const t = S.sp[v] || (S.sp[v] = {}); flush();
    if (from === 'b') for (const k in S.sp) if (k !== 'b' && k !== v && S.sp[k][x] && S.sp[k][x].tg) delete S.sp[k][x];
    delete it.tg; if (t[x]) { const o = t[x]; o.w = { ...(it.w || {}), ...(o.w || {}) }; o.r = { ...(it.r || {}), ...(o.r || {}) }; delete o.tg; if (it.st === 'done' && o.type !== 'series') o.st = 'done'; if (o.type === 'series' && Object.keys(o.w).length && o.st === 'plan') o.st = 'doing'; syncSeries(o); } else t[x] = it;
    delete S.sp[from][x]; save(); $('#sheet').classList.remove('on'); $('#shade').classList.remove('on'); shTag = null; while (pages.length) pages.pop().el.remove(); draw(); toast(T(it) + ' taşındı: ' + spName(v)); },
  async invite() { const u = Sync.link(); try { if (navigator.share) { await navigator.share({ title: 'İkimiz', text: 'İkimizin ortak uygulaması. Linki aç, adını yaz.', url: u }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); toast('Davet linki kopyalandı'); } catch (e) { sheet(`<h2>Davet linki</h2><textarea class="fld" rows="4" readonly style="margin-top:14px">${esc(u)}</textarea><button class="btn p w1" style="margin-top:14px" data-a="close">Tamam</button>`); } }
};
window.onImport = t => {
  let d; try { d = JSON.parse(t); } catch (e) { }
  const src = d && d.sp ? d.sp : d && d.items && typeof d.items === 'object' ? { [SP]: d.items } : null;
  if (!src) return toast('Bu dosya İkimiz yedeği değil');
  const n = Object.values(src).reduce((a, x) => a + Object.keys(x || {}).length, 0);
  sheet(`<h2>${n} kayıt bulundu</h2><p class="mu" style="margin-top:6px">${d.sp ? 'Kendi listelerine' : esc(spName(SP)) + ' listesine'} eklenecek. Zaten olanlara dokunulmaz.</p><button class="btn p w1" style="margin-top:18px" id="imp">Ekle</button><button class="btn w1" style="margin-top:10px" data-a="close">Vazgeç</button>`);
  $('#imp').onclick = () => { let c = 0; for (const k in src) { const to = S.sp[k] || (S.sp[k] = {}); for (const id in src[k]) { const it = src[k][id]; if (to[id] || !it || !it.title || !TYPES.includes(it.type)) continue; if (it.my) it.r = { [S.me]: it.my }; delete it.my; to[id] = it; c++; } } if (d.bt && d.bt.g) for (const i in d.bt.g) if (!S.bt.g[i]) { S.bt.g[i] = d.bt.g[i]; c++; } if (d.bt) { ['s', 'va', 'kr', 'lim'].forEach(k => { for (const i in d.bt[k] || {}) if (!S.bt[k][i]) { S.bt[k][i] = d.bt[k][i]; c++; } }); if (d.bt.nk && !S.bt.nk) S.bt.nk = d.bt.nk; } for (const i in d.ls || {}) if (!S.ls[i]) { S.ls[i] = d.ls[i]; c++; } save(); unsheet(); toast(c + ' kayıt eklendi'); warm(); };
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b, b.dataset.x, b.dataset.v); });
let qt = 0; document.addEventListener('input', e => { if (e.target.id !== 'q') return; F.q = e.target.value.trim(); $('[data-a=qx]').style.visibility = F.q ? '' : 'hidden'; clearTimeout(qt); qt = setTimeout(() => fLoad(true), F.q ? 450 : 0); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); });

/* ---------- Arka plan güncellemesi ---------- */
let warming = false;
async function warm() { // yeni bölümler + bitenlerin devamı
  if (warming) return; warming = true; let ch = 0;
  const old = i => !i.upd || Date.now() - i.upd > (i.ended ? 240 : 12) * H * 1000;
  try {
    for (const it of by('series').filter(i => i.st !== 'drop' && old(i)).slice(0, 40)) { const c = JSON.stringify([it.eps, it.st]); await soft(loadMain(it), 0); syncSeries(it); save(); if (c !== JSON.stringify([it.eps, it.st])) quiet(); }
    for (const it of all().filter(i => i.type !== 'series' && i.st !== 'drop' && !i.upd).slice(0, 80)) { await soft(loadMain(it), 0); save(); }
    for (const it of all().filter(i => !fresh(i) && i.st !== 'plan' && i.st !== 'drop').slice(0, 40)) { await extra(it); if (++ch % 5 === 0) quiet(); } if (ch) quiet();
  } finally { warming = false; }
}
window.onResume = () => { quiet(); warm(); };
document.addEventListener('touchstart', () => { }, { passive: true });
const boot = () => { go(kok()); loadRecs(); setTimeout(warm, 1200); };
