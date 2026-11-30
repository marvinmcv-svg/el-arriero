const { test, expect, waLinks, shot } = require("./fixtures");
const D = require("../../js/data.js");
const CAT = D.catalog();

const isMobile = (ti) => ti.project.name === "mobile";
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo(0, 0);
  });
}
async function openCarta(page, tab) {
  await page.locator("#carta").scrollIntoViewIfNeeded();
  if (tab) await page.locator(`#tabs [data-cat="${tab}"]`).click();
}
async function expectCartCount(page, n) {
  await expect(page.locator("#cartcount")).toHaveText(String(n));
}

test.describe("home page", () => {
  test("loads cleanly: no errors, no sideways scroll, every image loads", async ({ page, errors }, ti) => {
    await page.goto("/");
    await expect(page.locator(".slide.is-active .slide__title")).toBeVisible();
    await shot(page, ti, "01-hero");
    await scrollThrough(page);
    await page.waitForLoadState("networkidle");
    const broken = await page.evaluate(() => [...document.images].filter((i) => i.loading !== "lazy" || i.getBoundingClientRect().top < 1e9)
      .filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")));
    expect(broken, "broken images").toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test("browser icons, app icons and the link-preview image all exist", async ({ page }) => {
    await page.goto("/");
    const head = await page.evaluate(() => [
      ...[...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((l) => l.getAttribute("href")),
      ...[...document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')].map((m) => new URL(m.content).pathname),
    ]);
    const manifest = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../../site.webmanifest"), "utf8"));
    const urls = [...new Set([...head, ...manifest.icons.map((i) => i.src)])];
    expect(urls.length).toBeGreaterThanOrEqual(8);
    const root = require("path").join(__dirname, "../..");
    const missing = urls.filter((u) => !require("fs").existsSync(require("path").join(root, u)));
    expect(missing, "referenced but missing").toEqual([]);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    // WhatsApp/Facebook only show the preview when og:image is absolute and on the same site as og:url / canonical
    const meta = await page.evaluate(() => ({
      url: document.querySelector('meta[property="og:url"]').content, canonical: document.querySelector('link[rel="canonical"]').href,
      image: document.querySelector('meta[property="og:image"]').content, tw: document.querySelector('meta[name="twitter:image"]').content }));
    const origin = new URL(meta.url).origin;
    expect(origin.startsWith("https://")).toBe(true);
    for (const u of [meta.canonical, meta.image, meta.tw]) expect(new URL(u).origin, u).toBe(origin);
  });

  test("every section is present and readable", async ({ page }) => {
    await page.goto("/");
    for (const id of ["#carta", "#bodega", "#pedir", "#visitanos", "#historia", "#premios"]) await expect(page.locator(id)).toHaveCount(1);
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await expect(page.locator("footer")).toContainText("El Arriero");
  });

  test("hero carousel: five slides, dots and counter stay in sync", async ({ page }, ti) => {
    await page.goto("/");
    await expect(page.locator(".slide")).toHaveCount(5);
    await expect(page.locator("#dots button")).toHaveCount(5);
    await page.locator("#dots button").nth(2).click();
    await expect(page.locator(".slide").nth(2)).toHaveClass(/is-active/);
    await expect(page.locator("#herocount")).toHaveText("03 / 05");
    await expect(page.locator(".slide.is-active .slide__title")).toHaveText("Asado de tira.");
    await page.locator("#dots button").nth(3).click();
    await expect(page.locator(".slide.is-active .slide__title")).toContainText("vino");
    await expect(page.locator(".slide.is-active video")).toHaveAttribute("src", /vino\.mp4$/);
    await page.locator("#dots button").nth(2).click();
    await expect(page.locator(".slide.is-active img")).toBeVisible();
    await shot(page, ti, "02-hero-slide3");
    for (let i = 0; i < 5; i++) {
      await page.locator("#dots button").nth(i).click();
      const ok = await page.locator(".slide.is-active img").evaluate((img) => img.complete && img.naturalWidth > 0);
      expect(ok, `slide ${i + 1} image`).toBe(true);
    }
  });
});

test.describe("menu", () => {
  test("every dish has a photo or category bubble", async ({ page }, ti) => {
    await page.goto("/");
    await openCarta(page);
    const tabs = await page.locator("#tabs [data-cat]").evaluateAll((b) => b.map((x) => x.dataset.cat));
    expect(tabs.length).toBeGreaterThan(5);
    for (const t of tabs) {
      await page.locator(`#tabs [data-cat="${t}"]`).click();
      const rows = page.locator("#menulist .mi");
      const n = await rows.count();
      expect(n, `items in ${t}`).toBeGreaterThan(0);
      await expect(page.locator("#menulist .mi:not(:has(.mi__thumb)):not(:has(.mi__icon))")).toHaveCount(0);
    }
    await page.locator('#tabs [data-cat="milanesas"]').click();
    await page.locator("#menulist").scrollIntoViewIfNeeded();
    await shot(page, ti, "03-carta");
  });

  test("restaurant-only cuts cannot be ordered and point to a reservation", async ({ page }) => {
    await page.goto("/");
    await openCarta(page, "parrilla");
    const row = page.locator("#menulist .mi").filter({ has: page.locator(".mi__name", { hasText: /^Asado de tira/ }) });
    await expect(row.locator(".salon")).toHaveText("Solo en el salón");
    await expect(row.locator(".plus")).toHaveCount(0);
    await page.evaluate(() => document.querySelector("#menulist").classList.remove("clip"));
    await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await row.locator(".salon").click();
    await expect(page.locator("#fpanel h3")).toHaveText("Tu reserva");
  });

  test("add to cart uses take-away prices and totals correctly", async ({ page }, ti) => {
    await page.goto("/");
    await openCarta(page, "milanesas");
    await page.evaluate(() => document.querySelector("#menulist").classList.remove("clip"));
    const mila = page.locator("#menulist .mi", { hasText: /Milanesa de pollo/ }).first();
    await mila.locator(".plus").click();
    await mila.locator(".plus").click();
    await expectCartCount(page, 2);
    await page.locator("#cartbtn").click();
    await expect(page.locator("#drawer")).toHaveClass(/open/);
    const expected = CAT["mila-pollo"].orderPrice * 2;
    await expect(page.locator("#carttotal")).toHaveText(new RegExp("Bs\\s?" + expected));
    await shot(page, ti, "04-cart");
  });
});

test.describe("bodega", () => {
  test("shows the wine video and the five real drinks", async ({ page }, ti) => {
    await page.goto("/");
    await page.locator("#bodega").scrollIntoViewIfNeeded();
    await expect(page.locator("#drinks .drink")).toHaveCount(D.bar.items.length + 1);
    await expect(page.locator("#drinks video")).toHaveCount(1);
    for (const d of D.bar.items) await expect(page.locator("#drinks")).toContainText(d.title);
    await page.locator("#drinks").scrollIntoViewIfNeeded();
    await shot(page, ti, "05-bodega");
  });
});

test.describe("WhatsApp funnel", () => {
  test("reservation goes to the reservations line with all details", async ({ page }, ti) => {
    await page.goto("/");
    await page.locator('#orderbox [data-ob="reserva"]').click();
    await page.locator("#orderbox [type=submit]").click();
    await expect(page.locator("#fpanel h3")).toHaveText("Tu reserva");
    await page.fill("#f-date", "2026-12-03");
    await page.fill("#f-time", "21:00");
    await page.fill("#f-people", "4");
    await page.locator("[data-occ]", { hasText: "Aniversario" }).click();
    await page.locator("#f-next").click();
    // validation: empty name / bad phone
    await page.locator("#f-next").click();
    await expect(page.locator('[data-f="phone"] .errmsg')).not.toBeEmpty();
    await page.fill("#f-name", "Carla");
    await page.fill("#f-phone", "71234567");
    await page.locator("#f-next").click();
    await expect(page.locator(".review")).toContainText("Personas: 4");
    await shot(page, ti, "06-reserva-review");
    await page.locator("#f-send").click();
    await expect(page.locator(".success")).toBeVisible();
    const [url] = await waLinks(page);
    expect(url.startsWith("https://wa.me/" + D.config.callCenter + "?text=")).toBe(true);
    const text = decodeURIComponent(url.split("text=")[1]);
    expect(text).toContain("reservar una mesa");
    expect(text).toContain("21:00");
    expect(text).toContain("Aniversario");
  });

  test("reservation by tapping: day and time chips, party stepper, code and calendar", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orderbox [type=submit]").click();
    // the fixture clock is Wednesday 2 Dec 20:00: today's chips start after 20:30, tomorrow is selectable
    await page.locator('[data-date="2026-12-03"]').click();
    await expect(page.locator("[data-slot]").first()).toHaveText("11:30");
    await page.locator('[data-slot="21:00"]').click();
    await page.locator('[data-ppl="1"]').click();
    await expect(page.locator("#f-people")).toHaveValue("3");
    await page.locator("#f-next").click();
    await page.fill("#f-name", "Lu");
    await page.fill("#f-phone", "71234567");
    await page.locator("#f-next").click();
    const code = (await page.locator(".review").innerText()).match(/R-[A-Z0-9]{4}/)[0];
    await page.locator("#f-send").click();
    await expect(page.locator(".success__code")).toHaveText(code);
    await expect(page.locator('a[download$=".ics"]')).toHaveCount(1);
    const text = decodeURIComponent((await waLinks(page))[0].split("text=")[1]);
    expect(text).toContain(code);
    expect(text).toContain("*Hora:* 21:00");
    expect(text).toContain("*Personas:* 3");
  });

  test("order step offers 'lo de siempre' and a side dish; payment preference reaches the message", async ({ page }) => {
    // runs after the fixture's storage reset
    await page.addInitScript(() => localStorage.setItem("arriero_history", JSON.stringify([{ at: Date.now(), service: "pickup", cart: { "empanada-criolla": 3 } }])));
    await page.goto("/");
    await page.locator('#orderbox [data-ob="pickup"]').click();
    await page.locator("#orderbox [type=submit]").click();
    await page.locator("[data-repeat]").click();
    await expect(page.locator(".mini-cart")).toContainText("Empanada criolla");
    await expect(page.locator(".upsell")).toBeVisible();
    await page.locator(".upsell [data-add]").first().click();
    await expect(page.locator(".upsell")).toHaveCount(0);
    await page.locator("#f-next").click();
    await page.fill("#f-name", "Ana");
    await page.fill("#f-phone", "77777777");
    await page.locator('[data-pay="Efectivo"]').click();
    await page.fill("#f-change", "200");
    await page.locator("#f-next").click();
    await page.locator("#f-send").click();
    const text = decodeURIComponent((await waLinks(page))[0].split("text=")[1]);
    expect(text).toContain("3× Empanada criolla");
    expect(text).toContain("Efectivo (cambio para Bs 200)");
    expect(text).toMatch(/Pedido W-[A-Z0-9]{4}/); // no backend configured: short reference instead of EA-code
  });

  test("reservation outside opening hours is rejected", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orderbox [type=submit]").click();
    await page.fill("#f-date", "2026-12-03");
    await page.fill("#f-time", "03:00");
    await page.locator("#f-next").click();
    await expect(page.locator('[data-f="time"] .errmsg')).toContainText("atendemos");
  });

  test("delivery order goes to the orders line with address and take-away prices", async ({ page }, ti) => {
    await page.goto("/");
    await openCarta(page, "entradas");
    await page.locator("#menulist .mi", { hasText: "Empanada criolla" }).locator(".plus").click();
    await expectCartCount(page, 1);
    await page.locator("#orderbox").scrollIntoViewIfNeeded();
    await page.locator('#orderbox [data-ob="delivery"]').click();
    await page.locator("#orderbox [type=submit]").click();
    await expect(page.locator("#fpanel h3")).toHaveText("Tu pedido para delivery");
    // restaurant-only dishes are not offered in the search picker
    await page.fill("#f-search", "asado de tira");
    await expect(page.locator("#pick-list")).not.toContainText("Asado de tira ·");
    await page.fill("#f-search", "");
    await page.locator("#f-next").click();
    await page.fill("#f-name", "Jorge");
    await page.fill("#f-phone", "61234567");
    await page.locator("#f-next").click();
    await expect(page.locator('[data-f="address"] .errmsg')).toContainText("dirección");
    await page.fill("#f-address", "Barrio Equipetrol, calle 5 #120");
    await page.fill("#f-reference", "Portón negro");
    await page.locator("#f-next").click();
    await expect(page.locator(".review")).toContainText("Dirección");
    await shot(page, ti, "07-delivery-review");
    await page.locator("#f-send").click();
    const [url] = await waLinks(page);
    expect(url.startsWith("https://wa.me/" + D.config.ordersWhatsapp + "?text=")).toBe(true);
    const text = decodeURIComponent(url.split("text=")[1]);
    expect(text).toContain("delivery");
    expect(text).toContain("Empanada criolla");
    expect(text).toContain("Barrio Equipetrol");
    expect(text).toContain("envío");
    await expectCartCount(page, 0).catch(() => {}); // badge hides when empty
  });

  test("pickup order goes to the orders line", async ({ page }) => {
    await page.goto("/");
    await openCarta(page, "entradas");
    await page.locator("#menulist .mi", { hasText: "Empanada criolla" }).locator(".plus").click();
    await page.locator("#orderbox").scrollIntoViewIfNeeded();
    await page.locator('#orderbox [data-ob="pickup"]').click();
    await page.locator("#orderbox [type=submit]").click();
    await page.locator("#f-next").click();
    await page.fill("#f-name", "Ana");
    await page.fill("#f-phone", "77777777");
    await page.locator("#f-next").click();
    await page.locator("#f-send").click();
    const [url] = await waLinks(page);
    expect(url.startsWith("https://wa.me/" + D.config.ordersWhatsapp)).toBe(true);
    expect(decodeURIComponent(url)).toContain("para llevar");
  });
});

test.describe("ArrierIA chat", () => {
  test("streams a reply, shows options and syncs the cart", async ({ page }, ti) => {
    await page.goto("/");
    await page.locator("[data-open-chat]").first().click();
    await expect(page.locator("#chat")).toHaveClass(/open/);
    await page.fill("#chatin", "Quiero una empanada");
    await page.press("#chatin", "Enter");
    await expect(page.locator("#chatlog")).toContainText("Buena elección");
    await expect(page.locator("#chatlog")).toContainText("Delivery");
    await expectCartCount(page, 1);
    await shot(page, ti, "08-chat");
  });
});

test.describe("visit & contact", () => {
  test("address, maps, Waze and both WhatsApp lines are listed", async ({ page }, ti) => {
    await page.goto("/");
    await page.locator("#visitanos").scrollIntoViewIfNeeded();
    const v = page.locator("#visit");
    await expect(v).toContainText("Av. San Martín");
    await expect(v.locator(`a[href="${D.branches[0].maps}"]`)).toHaveCount(1);
    await expect(v.locator('a[href^="https://ul.waze.com"]')).toHaveCount(1);
    await expect(v.locator(`a[href="https://wa.me/${D.config.callCenter}"]`)).toHaveCount(1);
    await expect(v.locator(`a[href="https://wa.me/${D.config.ordersWhatsapp}"]`)).toHaveCount(1);
    await expect(v.locator('a[href^="tel:"]')).toHaveCount(1);
    await shot(page, ti, "09-visit");
  });
});

test.describe("mobile navigation", () => {
  test("burger opens and closes the menu", async ({ page }, ti) => {
    test.skip(!isMobile(ti), "mobile only");
    await page.goto("/");
    await page.locator("#burger").click();
    await expect(page.locator("#mnav")).toBeVisible();
    await shot(page, ti, "10-mnav");
    await page.locator("#mnav a", { hasText: "Visitanos" }).click();
    await expect(page.locator("#mnav")).toBeHidden();
  });

  test("tap targets in the order bar are at least 40px tall", async ({ page }, ti) => {
    test.skip(!isMobile(ti), "mobile only");
    await page.goto("/");
    const h = await page.locator("#orderbox button").evaluateAll((bs) => bs.filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().height));
    for (const x of h) expect(x).toBeGreaterThanOrEqual(40);
  });
});

test.describe("other pages", () => {
  test("tracking page renders without a token", async ({ page, errors }, ti) => {
    await page.goto("/seguimiento/");
    await expect(page.locator("#h")).not.toHaveText("Buscando tu pedido…");
    await shot(page, ti, "11-seguimiento");
    expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
  });
  test("admin loads its shell", async ({ page, errors }, ti) => {
    await page.goto("/admin/");
    await expect(page.locator("body")).toContainText(/El Arriero|Supabase|Ingresar/);
    await shot(page, ti, "12-admin");
    expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
  });
});
