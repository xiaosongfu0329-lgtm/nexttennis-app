// Nexttennis V101 Service Worker — app shell cache for offline PWA
const CACHE = "nexttennis-v115";  // v115：B176 App 轨迹页 R-01~R-10 改造（shot 契约、降级徽标、真实时间轴、航向、捕获接口、QA 面板、回归工具）
const SHELL = [
  "./",
  "./index.html",
  "./traj3d.html",
  "./shot.schema.json",
  "./training.html",
  "./training.html?embed=1&v=20261220a",
  "./training.html?embed=1&v=20261220b",
  "./training.html?embed=1&v=20261220c",
  "./training.html?embed=1&v=20261220d",
  "./training.html?embed=1&v=20261220e",
  "./training.html?embed=1&v=20261220f",
  "./training.html?embed=1&v=20261220g",
  "./training.html?embed=1&v=20261220h",
  "./training.html?embed=1&v=20261220i",
  "./training.html?embed=1&v=20261220j",
  "./training.html?embed=1&v=20261220k",
  "./training.html?embed=1&v=20261220l",
  "./training.html?embed=1&v=20261220m",
  "./training.html?embed=1&v=20261226a",
  "./training.html?embed=1&v=20261226b",
  "./training.html?embed=1&v=20261227a",
  "./training.html?embed=1&v=20261229a",
  "./training.html?embed=1&v=20261230a",
  "./training.html?embed=1&v=20261231a",
  "./racket_model.js",
  "./vendor/three.min.js",
  "./vendor/GLTFLoader.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-192-maskable.png",
  "./icon-512-maskable.png",
  "./favicon.png",
  "https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      // 逐项预缓存：单个资源缺失（如未上传的图标）不应让整份离线缓存失效
      Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  // 数据文件（门限 JSON 等）走网络优先：分析侧回填后手机必须立刻拿到新版；
  // 这类文件被 cache-first 永久缓存会一直跑旧门限（页面上的 cache:"no-store" 挡不住 SW）。
  const path = new URL(req.url).pathname;
  if (path.includes("/data/") && path.endsWith(".json")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }
  // 导航请求走网络优先：更新 HTML 后刷新一次就生效（缓存优先会导致手机一直跑旧版）
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
