/* Horarios en la zona horaria del restaurante. UMD: window.ARRIERO_HOURS / module.exports.
 * Compartido por el sitio y por las herramientas de ArrierIA, para que nunca discrepen. */
(function (root, factory) {
  const m = factory();
  if (typeof module === "object" && module.exports) module.exports = m;
  else root.ARRIERO_HOURS = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const TZ = "America/La_Paz";
  const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  /** { day 0-6, minutes since midnight, hhmm, ymd } in the restaurant's timezone. */
  function localNow(date, tz) {
    const d = date || new Date();
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz || TZ, weekday: "short", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
    const g = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday"));
    const h = parseInt(g("hour"), 10) % 24, mi = parseInt(g("minute"), 10);
    return { day, min: h * 60 + mi, hhmm: pad(h) + ":" + pad(mi), ymd: g("year") + "-" + g("month") + "-" + g("day") };
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function toMin(hhmm) { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + m; }

  function hoursFor(branch, day) {
    if (branch.hours && branch.hours[day]) return branch.hours[day];
    if (branch.open && branch.close) return [branch.open, branch.close];
    return null;
  }

  /** Status of a branch at a moment: open | closing | opens_later | closed (+ next opening). */
  function status(branch, date) {
    const now = localNow(date);
    const today = hoursFor(branch, now.day);
    if (today) {
      const o = toMin(today[0]), c = toMin(today[1]);
      if (now.min >= o && now.min < c) {
        return { state: c - now.min <= 30 ? "closing" : "open", open: true, until: today[1], now };
      }
      if (now.min < o) return { state: "opens_later", open: false, opensAt: today[0], opensDay: "hoy", now };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (now.day + i) % 7, h = hoursFor(branch, d);
      if (h) return { state: "closed", open: false, opensAt: h[0], opensDay: i === 1 ? "mañana" : DAYS[d], now };
    }
    return { state: "closed", open: false, now };
  }

  /** Is the branch open at HH:MM today (local)? */
  function openAt(branch, hhmm, date) {
    const now = localNow(date), h = hoursFor(branch, now.day);
    if (!h) return false;
    const t = toMin(hhmm);
    return t >= toMin(h[0]) && t < toMin(h[1]);
  }

  function weekLabel(branch) {
    const h = branch.hours || {};
    const same = [1, 2, 3, 4, 5].every((d) => h[d] && h[d].join() === (h[1] || []).join());
    const out = [];
    if (same && h[1]) out.push(["Lunes a viernes", h[1][0] + " a " + h[1][1]]);
    if (h[6]) out.push(["Sábado", h[6][0] + " a " + h[6][1]]);
    if (h[0]) out.push(["Domingo", h[0][0] + " a " + h[0][1]]);
    return out;
  }

  return { TZ, DAYS, localNow, status, openAt, toMin, weekLabel, hoursFor };
});
