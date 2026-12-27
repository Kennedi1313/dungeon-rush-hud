// Run against a local test server with Playwright available on NODE_PATH.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = (process.argv[2] || "http://127.0.0.1:8093").replace(/\/$/, "");
const hostBase = process.env.MASTER_URL || base;
const click = (p, name) => p.getByRole("button", { name }).first().click();
const visible = (p, text) => p.getByText(text).first().waitFor();
const errors = [];
const pages = [];
const browsers = [];
async function client(width, height, origin = base) {
  const browser = await chromium.launch();
  browsers.push(browser);
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 900,
    hasTouch: width < 900,
  });
  pages.push(page);
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      if (String(payload).includes('"token"'))
        errors.push("Private token sent to browser");
    }),
  );
  await page.goto(origin + "/room/");
  if (new URL(origin).hostname.endsWith(".ngrok-free.app")) {
    const visit = page
      .getByText(/Visit Site|Visit website|Continue to site/i)
      .first();
    await page.waitForLoadState("networkidle");
    await visit.or(page.locator("#room-code")).first().waitFor();
    if (await visit.isVisible()) await visit.click();
  }
  await page.locator("#room-code").waitFor();
  await page.waitForLoadState("networkidle");
  return page;
}
const frames = new Map();
async function run() {
  const [host, a, b] = await Promise.all([
    client(1280, 880),
    client(390, 844),
    client(360, 780),
  ]);
  for (const p of pages)
    p.on("websocket", (ws) =>
      ws.on("framereceived", ({ payload }) => {
        if (!String(payload).startsWith("{")) return;
        const state = JSON.parse(payload);
        if (state.digital) frames.set(p, state);
      }),
    );
  await click(host, /Dados digitais/);
  await click(host, /Criar sala como mestre/);
  const code = await host.locator(".master-room-indicator strong").innerText();
  await visible(host, /Grupo da aventura/);
  if (new URL(base).hostname.endsWith(".ngrok-free.app")) {
    await click(host, /Convidar/);
    const invite = await host.getByLabel("Link de convite").inputValue();
    assert.equal(new URL(invite).search, "?invite=" + code);
    assert.equal(await host.locator(".room-invite svg").count(), 1);
    await host.keyboard.press("Escape");
    await a.goto(invite);
    await a.locator("#room-code").waitFor();
    assert.equal(await a.locator("#room-code").inputValue(), code);
  }
  await Promise.all(
    [a, b].map(async (p) => {
      await p.locator("#room-code").fill(code);
      await click(p, /^Entrar$/);
      await visible(p, /Escolha seu herói/);
    }),
  );
  await Promise.all(
    [a, b].map((p) =>
      p.getByRole("button", { name: /Brok/ }).evaluate((x) => x.click()),
    ),
  );
  await host.locator(".party-seats button").first().waitFor();
  await a.waitForTimeout(450);
  assert.deepEqual(frames.get(host).digital.heroes, ["brok"]);
  const first = frames.get(a).digital.mine === "brok" ? a : b,
    second = first === a ? b : a;
  await click(second, /Eldrin/);
  await host.locator(".party-seats button").nth(1).waitFor();
  await Promise.all([a,b].map(p=>click(p,/Estou pronto/)));
  await click(host, /Iniciar Dungeon/);
  await Promise.all([a, b].map((p) => visible(p, /Testar a sorte/)));
  for (const p of pages) assert.equal(await p.locator(".dice-fab").count(), 0);
  await Promise.all(
    [a, b].map((p) =>
      p
        .getByRole("button", { name: /Testar a sorte/ })
        .evaluate((x) => x.click()),
    ),
  );
  await host.locator(".roll-medallion").waitFor();
  await host.waitForTimeout(900);
  for (const p of pages) {
    assert.equal(frames.get(p).digital.rolls.length, 1);
    assert.equal(
      frames.get(p).digital.rolls[0].total,
      frames.get(host).digital.rolls[0].total,
    );
  }
  console.log("Simultaneous claims, door OK");
  if (process.argv.includes("--potions")) {
    await testPotions(host, first, second);
    assert.deepEqual(errors, []);
    return;
  }
  // Fixture in the isolated master's storage to exercise a trap regardless of the random door.
  await host.evaluate(() => {
    const k = "dungeon-rush-state-v2",
      s = JSON.parse(sessionStorage.getItem(k));
    s.game.doorChallenge = { roll: 2 };
    sessionStorage.setItem(k, JSON.stringify(s));
  });
  await host.reload();
  await click(host, /Vinhas/);
  await click(host, /^Confirmar$/);
  await visible(host, /Rato Gigante/);
  assert.equal(await host.locator(".dice-fab").count(), 0);
  await click(host, /Rato Gigante/);
  for (const player of [a, b]) {
    await visible(player, /Aguardando a abertura/);
    assert.equal(await player.getByText(/Rato Gigante/).count(), 0);
    assert.equal(frames.get(player).presentation.monsterIds, undefined);
    assert(frames.get(player).combatants.every((unit) => unit.type === "hero"));
  }
  await click(host, /Iniciar Combate/);
  await Promise.all(pages.map((p) => visible(p, /Armadilha ativada/i)));
  for (const p of pages) assert.equal(await p.locator(".dice-fab").count(), 0);
  await Promise.all([a, b].map((p) => click(p, /Rolar d20/)));
  await click(host, /^OK$/);
  await host.waitForTimeout(550);
  assert.equal(Object.keys(frames.get(host).digital.saves).length, 2);
  const battle = frames.get(host);
  for (const hero of battle.combatants.filter((h) => h.type === "hero")) {
    assert.equal(
      hero.statuses.includes("Restrito"),
      battle.digital.saves[hero.id] < 12,
    );
  }
  console.log("Trap OK");
  await second.reload();
  await visible(second, /Ordem de iniciativa/i);
  await second.waitForTimeout(400);
  assert.equal(frames.get(second).digital.mine, "eldrin");
  await click(host, /Abrir dados/);
  await host.getByLabel("Só o mestre").check();
  await click(host, /Rolar 1d20/);
  await host.waitForTimeout(600);
  assert(frames.get(host).digital.rolls.at(-1).secret);
  assert(!frames.get(a).digital.rolls.some((r) => r.secret));
  await click(second, /Abrir dados/);
  assert.equal(
    await second.getByRole("button", { name: /Rolar 1d/ }).count(),
    0,
  );
  await click(second, /Fechar dados/);
  await click(first, /Ver carta de Brok/);
  assert.equal(await first.locator(".game-card-ability button").count(), 0);
  await click(first, /Fechar carta/i);
  const before = frames.get(host).presentation;
  await click(first, /Abrir dados/);
  assert.equal(
    await first.getByLabel("Bônus", { exact: true }).inputValue(),
    "2",
  );
  await click(first, /^d6$/);
  await click(first, /Zerar bônus/);
  assert.equal(
    await first.getByLabel("Bônus", { exact: true }).inputValue(),
    "0",
  );
  await click(first, /Rolar 1d6/);
  await first.locator(".dice-flash canvas").waitFor();
  await first.waitForTimeout(1660);
  await first.screenshot({ path: "/tmp/d6-top.png" });
  await first.locator(".dice-flash").waitFor({ state: "hidden" });
  await first.locator('.dice-fab[data-ready="true"] svg').waitFor();
  await second.locator('.dice-fab[data-ready="false"] svg').waitFor();
  await first.screenshot({ path: "/tmp/fab-top.png" });
  await click(first, /Abrir dados/);
  await click(first, /^d8$/);
  await first.getByLabel("Quantidade").fill("2");
  await first.getByLabel("Bônus", { exact: true }).fill("3");
  await click(first, /Rolar 2d8/);
  await host.waitForTimeout(700);
  const state = frames.get(host);
  const roll = state.digital.rolls.at(-1);
  assert.equal(roll.who, "brok");
  assert.equal(roll.values.length, 2);
  assert.equal(roll.total, roll.values[0] + roll.values[1] + 3);
  assert.deepEqual(state.presentation.turn, before.turn);
  assert.deepEqual(state.presentation.abilityUses, before.abilityUses);
  for (const [label, pick] of [
    ["Vantagem", Math.max],
    ["Desvantagem", Math.min],
  ]) {
    await first.waitForTimeout(1750);
    await click(first, /Abrir dados/);
    if (label === "Vantagem") {
      assert.equal(
        await first
          .getByRole("button", { name: "Vantagem", exact: true })
          .count(),
        0,
      );
      await click(first, /^d20$/);
    }
    assert.equal(
      await first
        .getByRole("button", { name: "Normal", exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await first.getByRole("button", { name: label, exact: true }).click();
    assert(await first.getByLabel("Quantidade").isDisabled());
    await click(first, /Rolar 2d20/);
    await first.locator(".dice-flash mark").waitFor();
    await first.waitForTimeout(1480);
    const pair = frames.get(host).digital.rolls.at(-1);
    assert.equal(pair.label, label);
    assert.equal(pair.values.length, 2);
    assert.equal(pair.values[pair.kept], pick(...pair.values));
    assert.equal(pair.total, pick(...pair.values) + 2);
    for (const p of pages)
      assert.deepEqual(frames.get(p).digital.rolls.at(-1), pair);
    await first.screenshot({ path: "/tmp/d20-" + label + ".png" });
    await click(first, /Abrir dados/);
    assert.equal(
      await first.locator(".dice-log mark").first().innerText(),
      "✓ " + pair.values[pair.kept],
    );
    await click(first, /Fechar dados/);
  }
  console.log("d20, advantage, disadvantage and history OK");
  await click(host, /Próximo turno/);
  if (battle.digital.saves.brok < 12) await click(host, /^OK$/);
  await second.locator('.dice-fab[data-ready="true"]').waitFor();
  await click(second, /Abrir dados/);
  assert.equal(
    await second.getByLabel("Bônus", { exact: true }).inputValue(),
    "3",
  );
  await click(second, /Rolar 1d20/);
  await host.waitForTimeout(700);
  assert.equal(frames.get(host).digital.rolls.at(-1).who, "eldrin");
  console.log("Secret roll, reconnect, ownership, 2d8+3 and manual turn OK");
  assert.deepEqual(errors, []);
}
async function testPotions(host, first, second) {
  await host.evaluate(() => {
    const k = "dungeon-rush-state-v2",
      s = JSON.parse(sessionStorage.getItem(k));

    s.game.currentRoom = 5;
    s.game.doorChallenge = {};
    s.game.heroProgress.brok.hp = 5;
    s.game.heroProgress.eldrin.hp = 0;
    s.game.heldRewardIds = [
      "pocao-cura",
      "sorte-liquida",
      "pocao-vida",
      "forca-de-vontade",
    ];
    s.game.spentRewardIds = [...s.game.heldRewardIds];
    sessionStorage.setItem(k, JSON.stringify(s));
  });
  await host.reload();
  await click(host, /Preparar batalha do chefe/i);
  await click(host, /Beholder/);
  await click(host, /Iniciar Combate/);
  await Promise.all(pages.map((p) => visible(p, /Ordem de iniciativa/i)));
  await click(host, /Ver carta de Beholder/);
  const passive = host
    .locator(".game-card-ability")
    .filter({ hasText: "Profanidade" })
    .first();
  assert.equal(await passive.locator("p").innerText(), "Imune a Atordoado.");
  await click(host, /Fechar carta/);
  console.log("Boss passive OK");
  await click(second, /Abrir Poções/);
  assert.equal(await second.locator(".deck-entry-action").count(), 0);
  await click(second, /Fechar Poções/);

  async function until(check) {
    for (let i = 0; i < 120; i++) {
      if (pages.every((p) => check(frames.get(p)))) return;
      await host.waitForTimeout(140);
    }
    throw Error("timeout " + check);
  }
  const hero = (r, id) => r.combatants.find((u) => u.id === id);
  async function drink(page, name, n) {
    await click(page, /Abrir Poções/);
    await page
      .locator(".deck-entry")
      .filter({ hasText: name })
      .locator(".deck-entry-action")
      .click();
    if (n === 3) {
      await page.locator(".revive-list button").waitFor();
      assert.equal(await page.locator(".revive-list button").count(), 1);
      await page.waitForTimeout(500);
      await page.screenshot({ path: "/tmp/dr-revive.png" });
      await click(page, /Cancelar/);
      if (!(await page.locator(".deck-entry-action").count()))
        await click(page, /Abrir Poções/);
      await page
        .locator(".deck-entry")
        .filter({ hasText: name })
        .locator(".deck-entry-action")
        .click();
    }
    await click(page, /^Usar poção$/i);
    await until(
      (r) =>
        r.presentation.heldRewardIds.length === n &&
        !r.digital.busy &&
        r.digital.rolls.length === 5 - n,
    );
  }
  await drink(first, "Poção da Vida", 3);
  await until(
    (r) =>
      hero(r, "eldrin").hp === 1 &&
      r.presentation.turn.combatantId === "eldrin",
  );
  console.log("Revive OK");
  await drink(host, "Poção de Cura", 2);
  const heal = frames.get(host).digital.rolls.at(-1);
  assert.equal(heal.sides, 8);
  assert.equal(heal.values.length, 2);
  for (const page of pages) {
    const r = frames.get(page);
    assert.equal(hero(r, "eldrin").hp, 1 + heal.total);
    assert.equal(hero(r, "brok").hp, 5 + heal.total);
    assert.equal(hero(r, "beholder").hp, 65);
  }
  await first.locator(".dice-flash canvas").waitFor();
  await first.locator(".dice-flash").waitFor({ state: "hidden" });
  console.log("Heal OK", heal.total);
  await click(host, /Próximo turno/i);
  await first.locator('.dice-fab[data-ready="true"]').waitFor();
  await drink(first, "Sorte Líquida", 1);
  await until((r) =>
    ["brok", "eldrin"].every((id) => hero(r, id).statuses.includes("Vantagem")),
  );
  console.log("Luck OK");
  await drink(second, "Força de Vontade", 0);
  await until((r) =>
    ["brok", "eldrin"].every((id) =>
      r.presentation.combatMarkers[id]?.some(
        (m) => m.name === "Força de Vontade",
      ),
    ),
  );
  await click(host, /^OK$/);
  await host.reload();
  await visible(host, /Ordem de iniciativa/i);
  await host.waitForTimeout(1400);
  assert.equal(frames.get(host).presentation.heldRewardIds.length, 0);
  assert.equal(frames.get(host).digital.rolls.length, 5);
  console.log("Will + reload OK");
}
run()
  .catch(async (e) => {
    console.error(e.message, errors);
    for (const p of pages)
      console.error((await p.locator("body").innerText()).slice(-270));
    process.exitCode = 1;
  })
  .finally(() => Promise.all(browsers.map((b) => b.close())));
