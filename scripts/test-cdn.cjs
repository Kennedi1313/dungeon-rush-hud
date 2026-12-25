const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const cdn = "https://dungeon-rush-hud-art.pages.dev";
const base = process.argv[2] || "http://127.0.0.1:8097";

(async () => {
  const browser = await chromium.launch();
  try {
    for (const blocked of [false, true]) {
      const page = await browser.newPage();
      const errors = [];
      const images = [];
      page.on("pageerror", err => errors.push(err.message));
      page.on("response", response => {
        if (response.ok() && response.request().resourceType() === "image") images.push(response.url());
      });
      if (blocked) await page.route(cdn + "/**", route => route.abort());
      await page.goto(base, { waitUntil: "domcontentloaded" });
      const expected = blocked ? new URL(base).origin : cdn;
      await page.waitForFunction(host => {
        const el = document.querySelector(".champion");
        return el && getComputedStyle(el).backgroundImage.includes(host)
          && getComputedStyle(document.querySelector(".tavern"), "::before").backgroundImage.includes(host);
      }, expected, { timeout: 15000 });
      await page.waitForLoadState("networkidle");
      for (const part of ["characters/", "sala-de-tortura.webp"]) {
        assert(images.some(url => url.startsWith(expected + "/art/") && url.includes(part) && /\?v=[a-f0-9]{12}$/.test(url)), images.join(","));
      }
      await page.getByRole("button", { name: "Cartas", exact: true }).click();
      await page.locator(".catalog-card").first().click();
      await page.waitForFunction(host => Array.from(document.images).some(img =>
        img.src.startsWith(host + "/art/") && img.naturalWidth > 0), expected, { timeout: 15000 });
      assert.deepEqual(errors, []);
      console.log(expected, "OK", images.length);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
