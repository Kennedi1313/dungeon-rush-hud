const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { readdirSync } = require("node:fs");
const { join } = require("node:path");

const base = process.argv[2] || "http://127.0.0.1:8097";
const folder = join(__dirname, "../shared/heroes");
const heroes = readdirSync(folder).filter(file => file.endsWith(".json")).map(file => require(join(folder, file)));

(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(base + "/cards/");
    await page.waitForLoadState("networkidle");
    for (const hero of heroes) {
      await page.locator(".catalog-card").filter({ has: page.getByText(hero.name, { exact: true }) }).click();
      const back = page.locator(".card-plane-back");
      await back.waitFor();
      assert.equal(await back.locator(".game-card-ability").count(),
        hero.groups.flatMap(group => group.abilities).length, hero.name);
      await page.getByLabel("Ver frente").click();
      const img = page.locator(".card-plane-front .game-card-art img");
      await img.evaluate(image => image.decode());
      assert.equal(new URL(await img.getAttribute("src"), base).pathname, hero.art);
      await page.getByLabel("Fechar carta").click();
    }
    assert.deepEqual(errors, []);
    console.log(heroes.length, "hero cards, both faces and artwork OK");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
