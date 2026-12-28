// 26.12 Servis Android uygulaması: internet yokken ya da çok yavaşken uygulama son indirilen arayüzle açılır.
// Yalnız Android kabuğu kaydeder (src/kabuk.js); Telegram'daki uygulama bunu kullanmaz. Servis-Mini-App deposunun KÖKÜNE konur.
// Yalnız bu klasördeki dosyalar saklanır (sayfa, yazı tipi, maskot). Sunucuya giden istekler ve hasta verisi SAKLANMAZ.
const AD = 'servis-arayuz-1', CEVAP = 1200, BEKLE = 2500, HAFTA = 6048e5;
// Kurulunca sayfa hemen saklanır: uygulama ilk açılıştan sonra internetsiz de açılır (sayfa az önce indiği için tarayıcının belleğinden gelir)
self.addEventListener('install', (e) => e.waitUntil(caches.open(AD).then((d) => d.add(self.registration.scope)).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((a) => a.startsWith('servis-arayuz-') && a !== AD).map((a) => caches.delete(a)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, kok = new URL(self.registration.scope), u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== kok.origin || !u.pathname.startsWith(kok.pathname) || r.headers.has('range')) return;
  const yol = u.pathname.slice(kok.pathname.length);
  if (r.mode === 'navigate' && (yol === '' || yol === 'index.html')) e.respondWith(sayfa(r, e));
  else if (/^(yazi|maskot)\/[\w.-]+\.(woff2|webp)$/.test(yol)) e.respondWith(varlik(r, e));
});
// Sayfa: önce internet (yüklenen yeni sürüm hemen görünsün). CEVAP süresinde yanıt başlamazsa (28.12) ya da BEKLE süresinde tamamı gelmezse saklanan açılır,
// yenisi arkadan saklanır.
// Sayfa tek dosyadır, tamamı inmeden bir şey çizilmez: gövdenin sonunu beklemek açılışı geciktirmez, yarıda kesilen sayfa da açılmaz.
async function sayfa(r, e) {
  const d = await caches.open(AD), ANAHTAR = self.registration.scope, eski = await d.match(ANAHTAR);
  const ilk = fetch(r), ag = ilk.then(async (c) => {
    if (!c.ok) return c;
    const kopya = c.clone(); await c.clone().arrayBuffer();
    e.waitUntil(d.put(ANAHTAR, kopya).catch(() => {}));   // saklanamazsa (yer yok) da inen sayfa açılır
    return c;
  });
  e.waitUntil(ag.catch(() => {}));
  if (!eski) return ag;
  let t, tc; const sure = new Promise((coz) => { t = setTimeout(() => coz(eski), BEKLE); tc = setTimeout(() => coz(eski), CEVAP); });
  ilk.then(() => clearTimeout(tc), () => {});
  try { const c = await Promise.race([ag, sure]); return c.ok ? c : eski; } catch (x) { return eski; } finally { clearTimeout(t); clearTimeout(tc); }
}
// Yazı tipi ve maskot: saklanan hemen verilir; bir haftadan eskiyse arkadan yenilenir
async function varlik(r, e) {
  const d = await caches.open(AD), v = await d.match(r);
  const al = () => fetch(r).then((c) => { if (c.ok) e.waitUntil(d.put(r, c.clone()).catch(() => {})); return c; });
  if (!v) return al();
  if (Date.now() - Date.parse(v.headers.get('date')) > HAFTA) e.waitUntil(al().catch(() => {}));
  return v;
}
