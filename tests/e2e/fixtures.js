// Shared fixture: serves the static site from disk, mocks /api/arrieria, freezes the clock
// at a time the restaurant is open, captures WhatsApp hand-offs and collects console errors.
const base = require("@playwright/test");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".json": "application/json", ".webmanifest": "application/manifest+json", ".mp4": "video/mp4", ".xml": "application/xml", ".txt": "text/plain" };
// Wednesday 2 Dec 2026, 20:00 in Santa Cruz (UTC-4): open until 23:00.
const OPEN_AT = new Date("2026-12-03T00:00:00Z");

exports.chatTurns = [
  [{ type: "text", text: "¡Buena elección! Te sumé una **empanada criolla**. " }, { type: "cart", cart: { "empanada-criolla": 1 } }, { type: "options", options: ["Para llevar", "Delivery"] }],
];

exports.test = base.test.extend({
  errors: async ({}, use) => { await use([]); },
  page: async ({ page, errors }, use) => {
    let turn = 0;
    await page.clock.setFixedTime(OPEN_AT);
    await page.addInitScript(() => {
      window.__wa = [];
      window.open = () => ({ close() {}, location: { set href(v) { window.__wa.push(v); } } });
      try { localStorage.clear(); sessionStorage.clear(); } catch (_) {}
    });
    await page.route("http://site.local/**", (route) => {
      let u = decodeURIComponent(new URL(route.request().url()).pathname);
      if (u === "/api/arrieria") {
        const ev = exports.chatTurns[Math.min(turn++, exports.chatTurns.length - 1)];
        return route.fulfill({ contentType: "application/x-ndjson", body: ev.map((e) => JSON.stringify(e)).join("\n") + "\n" });
      }
      if (u.endsWith("/")) u += "index.html";
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: "not found" });
      route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || "application/octet-stream" });
    });
    // Google Fonts and other third parties are not needed for behaviour checks.
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({ status: 200, body: "", contentType: "text/css" }));
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
    await use(page);
  },
});
exports.expect = base.expect;
exports.waLinks = (page) => page.evaluate(() => window.__wa);
exports.shot = async (page, testInfo, name) => {
  const dir = path.join(ROOT, "test-results", "screens"); fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, `${testInfo.project.name}-${name}.png`) });
};
