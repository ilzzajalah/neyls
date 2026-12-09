/*
  Nelys Downloader Universal - situs + lapisan keamanan server (Dev by ilzz)

  - Menyajikan situs dari folder public/
  - Halaman hanya memanggil /api/dl. Alamat server, nama endpoint per platform,
    dan layanan di belakangnya tidak ada di kode halaman.
  - Endpoint asli /api/<platform>/download ditutup dari luar (404).
  - Maksimal 20 permintaan per menit per IP (tanpa paket tambahan).
  - Hanya permintaan dari halaman milikmu sendiri yang dilayani.
    Jika situs di-hosting di domain lain, isi env ALLOWED_ORIGINS
    (pisahkan dengan koma), contoh: ALLOWED_ORIGINS=https://nelys.example.com
  - Pesan error dari layanan pihak ketiga disamarkan.

  Dipasang dari index.js dengan:  require("./secure")(app);
*/
const path = require("path");
const express = require("express");

const PLATFORMS = {
  youtube: ["youtube.com", "youtu.be"],
  tiktok: ["tiktok.com"],
  meta: ["instagram.com", "facebook.com", "fb.watch", "fb.com"],
  spotify: ["spotify.com"],
  soundcloud: ["soundcloud.com"],
  twitter: ["twitter.com", "x.com"],
  threads: ["threads.net", "threads.com"],
  pinterest: ["pinterest.com", "pin.it"],
  reddit: ["reddit.com", "redd.it"],
  douyin: ["douyin.com"],
  kuaishou: ["kuaishou.com", "kwai.com"],
  linkedin: ["linkedin.com"],
  snapchat: ["snapchat.com"],
  tumblr: ["tumblr.com"],
  bluesky: ["bsky.app"],
  capcut: ["capcut.com"],
  dailymotion: ["dailymotion.com", "dai.ly"],
  terabox: ["terabox.com", "1024terabox.com", "teraboxapp.com", "terabox.app"],
};

const ALLOWED = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
const LIMIT = 20, WINDOW = 60 * 1000;
const hits = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, t] of hits) if (!t.some((x) => now - x < WINDOW)) hits.delete(ip);
}, WINDOW).unref();

const fail = (res, code, error) => res.status(code).json({ success: false, error });

function limiter(req, res, next) {
  const now = Date.now();
  const t = (hits.get(req.ip) || []).filter((x) => now - x < WINDOW);
  if (t.length >= LIMIT) return fail(res, 429, "Terlalu banyak permintaan. Coba lagi sebentar.");
  t.push(now);
  hits.set(req.ip, t);
  next();
}

module.exports = function secure(app) {
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "same-origin",
    });
    next();
  });

  // Situs
  app.use(express.static(path.join(__dirname, "public")));

  // Preflight untuk situs di domain lain yang diizinkan
  app.options("/api/dl", (req, res) => {
    const o = req.get("origin");
    if (o && ALLOWED.includes(o)) {
      res.set({ "Access-Control-Allow-Origin": o, "Access-Control-Allow-Methods": "GET", Vary: "Origin" });
      return res.sendStatus(204);
    }
    res.sendStatus(403);
  });

  // Satu-satunya pintu masuk publik
  app.get("/api/dl", limiter, (req, res, next) => {
    const origin = req.get("origin");
    let ok = false;
    try {
      const u = new URL(origin || req.get("referer") || "");
      ok = u.host === req.get("host") || ALLOWED.includes(u.origin);
    } catch {}
    if (!ok) return fail(res, 403, "Akses ditolak.");
    if (origin && ALLOWED.includes(origin)) res.set({ "Access-Control-Allow-Origin": origin, Vary: "Origin" });

    let host;
    try {
      const u = new URL(String(req.query.url || ""));
      if (!/^https?:$/.test(u.protocol)) throw new Error();
      host = u.hostname.toLowerCase();
    } catch {
      return fail(res, 400, "Tautan tidak valid.");
    }
    const key = Object.keys(PLATFORMS).find((k) =>
      PLATFORMS[k].some((d) => host === d || host.endsWith("." + d))
    );
    if (!key) return fail(res, 400, "Platform belum didukung.");

    // Samarkan pesan error dari layanan pihak ketiga
    const send = res.json.bind(res);
    res.json = (body) => {
      if (body && body.success === false) {
        console.error("[dl]", key, body.error);
        res.status(res.statusCode >= 400 ? res.statusCode : 502);
        body = { success: false, error: "Gagal mengambil media. Pastikan tautan publik dan benar, lalu coba lagi." };
      }
      return send(body);
    };

    // Teruskan ke router asli secara internal
    req.internal = true;
    req.url = `/api/${key}/download?url=${encodeURIComponent(req.query.url)}`;
    next();
  });

  // Tutup endpoint asli dari akses langsung
  app.use("/api", (req, res, next) =>
    req.internal ? next() : fail(res, 404, "Endpoint not found")
  );
};
