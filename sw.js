// เก็บเฉพาะไฟล์หน้าแอปไว้ในเครื่องเพื่อให้เปิดเร็ว ข้อมูลทะเบียนดึงสดจากเซิร์ฟเวอร์ทุกครั้ง
const CACHE = 'tidtam-v4';
const CFG = 'tidtam-cfg';
const API_URL = 'https://script.google.com/macros/s/AKfycbz3wZ_MH4pbR3HL8ecbLtW-WH1-nzYjCZnhIcyyAq2lHrj19XquX1aMEJJaNTiaL5UU/exec';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== CFG).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // ถามเซิร์ฟเวอร์ทุกครั้งว่ามีไฟล์ใหม่หรือไม่ เพื่อให้แอปอัปเดตทันทีหลังมีการแก้ไข
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});

// รับสัญญาณแจ้งเตือน แล้วดึงข้อความของเครื่องนี้จากเซิร์ฟเวอร์มาแสดง
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { title: 'ติดตามหนังสือราชการ', body: 'มีรายการที่ควรตรวจสอบ แตะเพื่อเปิดแอป' };
    try {
      const r = await (await caches.open(CFG)).match('token');
      const token = r ? await r.text() : '';
      if (token) {
        const d = await fetch(API_URL + '?n=' + token, { cache: 'no-store' }).then(x => x.json());
        if (d && d.title) m = d;
      }
    } catch (err) {}
    await self.registration.showNotification(m.title, { body: m.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'tidtam' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return clients.openWindow('./');
  }));
});
