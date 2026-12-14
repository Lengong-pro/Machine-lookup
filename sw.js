/* Machine Lookup — service worker (ให้เปิดแอปได้ตอนไม่มีเน็ต)
   - ไฟล์ของแอปเอง (หน้าเว็บ, ไฟล์ข้อมูลที่เข้ารหัสไว้): ดึงจากเน็ตก่อนเสมอ ถ้าไม่มีเน็ตค่อยใช้ฉบับล่าสุดที่เก็บไว้
   - ไลบรารีจาก CDN (ล็อกเวอร์ชัน + ตรวจ SRI ในหน้าแอป): ใช้ฉบับที่เก็บไว้ก่อน
   - ไม่ยุ่งกับ GitHub API และไฟล์คู่มือ kb/*.bin (ไฟล์คู่มือที่กด “เก็บไว้อ่านออฟไลน์” อยู่ใน IndexedDB แล้ว) */
const APP='ml-app-v1',LIB='ml-lib-v1';
const CDN=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/|unpkg\.com\/)[^/]+@\d/;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==APP&&k!==LIB)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin===location.origin){
    if(!u.pathname.startsWith(new URL('./',self.registration.scope).pathname))return;
    if(/\/kb\/[^/]+\.bin$/.test(u.pathname)||u.pathname.endsWith('/sw.js'))return;
    const key=u.origin+u.pathname; // ตัด ?t=… ออก จะได้เก็บแค่ฉบับล่าสุดไฟล์ละ 1 ชุด
    e.respondWith((async()=>{
      try{const r=await fetch(req);if(r.ok&&r.status===200){const c=await caches.open(APP);await c.put(key,r.clone())}return r}
      catch(err){const c=await caches.open(APP),hit=await c.match(key)||(req.mode==='navigate'?await c.match(new URL('./',self.registration.scope).href)||await c.match(new URL('./index.html',self.registration.scope).href):null);if(hit)return hit;throw err}
    })());
    return;
  }
  if(CDN.test(req.url)){
    e.respondWith((async()=>{
      const c=await caches.open(LIB),hit=await c.match(req.url);if(hit)return hit;
      const r=await fetch(req);if(r.ok&&(r.type==='cors'||r.type==='basic'))await c.put(req.url,r.clone());return r;
    })());
  }
});
