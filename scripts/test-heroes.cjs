const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { readdirSync } = require("node:fs");
const { join } = require("node:path");

const base = process.argv[2] || "http://127.0.0.1:8097";
const categories = ["heroes", "monsters", "bosses", "potions", "traps"];
const cards = categories.flatMap(category => {
  const folder = join(__dirname, "../shared", category);
  return readdirSync(folder).filter(file => file.endsWith(".json"))
    .map(file => require(join(folder, file))).filter(sheet => !sheet.archived);
});

(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage({ viewport: { width: Number(process.argv[3] || 390), height: Number(process.argv[4] || 844) }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(base + "/cards/");
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator(".catalog-card").count(), cards.length);
    for (const card of cards) {
      await page.locator(".catalog-card").filter({ has: page.getByText(card.name, { exact: true }) }).click();
      const rotor = page.locator(".card-rotor");
      assert.equal(await rotor.getAttribute("data-side"), "front", card.name);
      await page.getByLabel("Ver verso").click();
      assert.equal(await rotor.getAttribute("data-side"), "back", card.name);
      const back = page.locator(".card-plane-back");
      await back.waitFor();
      assert.equal(await back.locator(".game-card-ability").count(),
        card.groups?.flatMap(group => group.abilities).length ?? (card.basicAttack ? 2 : 1), card.name);
      await page.getByLabel("Ver frente").click();
      assert.equal(await rotor.getAttribute("data-side"), "front", card.name);
      const identity = page.locator(".card-plane-front .game-card-identity span");
      const quote = page.locator(".card-plane-front .game-card-quote");
      assert.equal(await back.locator(".game-card-quote").count(), 0);
      if (card.quote) {
        assert.equal(await quote.innerText(), `“${card.quote}”`);
        assert(await quote.evaluate(el => el.offsetTop >= 0 && el.scrollWidth <= el.clientWidth), card.name);
      } else {
        assert.equal(await quote.count(), 0);
      }
      if (card.race && card.className) {
        assert.equal(await identity.innerText(), `${card.race} · ${card.className}`);
      } else {
        assert.equal(await identity.count(), 0);
      }
      if (card.initiative !== undefined) {
        const stats = page.locator(".card-plane-front .game-card-stats");
        assert(await stats.evaluate(row => {
          const [left, middle, right] = row.children;
          const center = middle.offsetLeft - row.offsetLeft + middle.offsetWidth / 2;
          const edges = left.offsetLeft + right.offsetLeft - 2 * row.offsetLeft + right.offsetWidth;
          return Math.abs(center - row.clientWidth / 2) <= 1 && Math.abs(edges - row.clientWidth) <= 1;
        }), card.name);
      }
      const img = page.locator(".card-plane-front .game-card-art img");
      await img.evaluate(image => image.decode());
      if (card.cardFocusX !== undefined)
        assert.equal(await img.evaluate(el => getComputedStyle(el).objectPosition.split(" ")[0]), card.cardFocusX + "%", card.name);
      assert.equal(new URL(await img.getAttribute("src"), base).pathname, card.art);
      await page.getByLabel("Fechar carta").click();
    }
    assert.deepEqual(errors, []);
    console.log(cards.length, "cards, both faces and artwork OK");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
