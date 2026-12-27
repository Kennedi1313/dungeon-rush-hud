// Run against a local test server with Playwright available on NODE_PATH.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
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
  page.setDefaultTimeout(25000);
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
async function run() {
  const [host, phone, tablet] = await Promise.all([
    client(1366, 900, hostBase),
    client(390, 844),
    client(820, 1100),
  ]);
  await click(host, /Criar sala como mestre/i);
  const code = await host.locator(".master-room-indicator strong").innerText();
  await visible(host, /Conectado/i);
  async function join(page) {
    await page.locator("#room-code").fill(code.toLowerCase());
    await click(page, /^Entrar$/i);
    await visible(page, /Lobby da aventura/i);
  }
  await click(host, /Convidar/i);
  const loopback = ["localhost","127.0.0.1"].includes(new URL(base).hostname);
  const invite = loopback ? base+"/room/?invite="+code : await host.getByLabel("Link de convite").inputValue();
  assert.equal(new URL(invite).origin, new URL(base).origin);
  assert.equal(new URL(invite).search, "?invite=" + code);
  if(!loopback) assert.equal(await host.locator(".room-invite svg").count(), 1);
  await host.keyboard.press("Escape");
  await phone.goto(invite);
  assert.equal(await phone.locator("#room-code").inputValue(), code);
  await tablet.locator("#room-code").fill("000000");
  await click(tablet, /^Entrar$/i);
  await visible(tablet, /Código inválido/i);
  await Promise.all([click(phone, /^Entrar$/i), join(tablet)]);
  await visible(phone, /Lobby da aventura/i);
  await visible(host, /2 espectadores/i);
  console.log("Lobby and simultaneous joins OK");
  for (const hero of [/Eldrin/i, /Nyssa/i, /Brok/i]) await click(host, hero);
  await visible(phone, /Brok/i);
  await click(host, /Iniciar Dungeon/i);
  await visible(tablet, /Porta da Sorte/i);
  assert.equal(await phone.locator("#physical-roll").count(), 0);
  await host.locator("#physical-roll").fill("10");
  await click(host, /Registrar resultado/i);
  await click(host, /Continuar/i);
  const monsters = host.locator(".selection-grid button");
  await monsters.first().click();
  const total = await monsters.count();
  assert.equal(
    await host
      .getByRole("checkbox", { name: /Mostrar só os disponíveis/i })
      .count(),
    0,
  );
  await monsters.nth(1).click();
  await monsters.nth(2).click();
  assert.equal(await monsters.count(), total);
  assert.equal(
    await host.locator(".selection-grid button:disabled").count(),
    total - 3,
  );
  await monsters.nth(2).click();
  await monsters.nth(1).click();
  await visible(phone, /Aguardando a abertura/i);
  assert.equal(await phone.getByText(/Rato Gigante/i).count(), 0);
  await click(host, /Iniciar Combate/i);
  await visible(phone, /Rato Gigante/i);
  const hp = (p, n) =>
    p
      .locator('[aria-label="Vida de Eldrin"][aria-valuenow="' + n + '"]')
      .waitFor();
  await Promise.all(pages.map((p) => hp(p, 25)));
  assert.equal(
    await phone.getByRole("button", { name: /Ajustar|Próximo turno/i }).count(),
    0,
  );
  console.log("Heroes, door, preparation and battle OK");
  await phone.context().setOffline(true);
  await visible(phone, /Sem rede/i);
  await visible(host, /1 espectador$/i);
  const rowHeights = (page) =>
    page
      .locator(".combatant-card")
      .evaluateAll((rows) => rows.map((row) => row.offsetHeight));
  const initialRows = await rowHeights(tablet);
  await click(host, /Ajustar Eldrin/i);
  await click(host, /Diminuir Pontos de vida em 1/i);
  await click(host, /Aumentar Classe de armadura em 1/i);
  await click(host, /Vantagem$/i);
  await hp(tablet, 25);
  await click(host,/^Confirmar$/);
  await hp(tablet, 24);
  await tablet.locator(".ac-buffed").waitFor();
  await tablet.locator(".duel-log summary").click();
  await tablet.locator(".duel-log").getByText(/24 PV.*CA.*Vantagem/).waitFor();
  await visible(tablet, /Humano · Mago/i);
  await tablet
    .locator('.combatant-indicators [aria-label="Vantagem"]')
    .waitFor();
  assert.deepEqual(await rowHeights(tablet), initialRows);
  assert.equal(new Set(initialRows).size, 1);
  const tag = tablet.locator('.combatant-indicators [aria-label="Vantagem"]');
  assert.equal((await tag.innerText()).trim(), "");
  assert(
    await tag.evaluate((el) => {
      const icon = el.getBoundingClientRect();
      const art = el
        .closest(".combatant-card")
        .querySelector(".combatant-art")
        .getBoundingClientRect();
      return (
        icon.left >= art.left &&
        icon.right <= art.right &&
        icon.top >= art.top &&
        icon.bottom <= art.bottom
      );
    }),
  );
  await click(host, /Próximo turno/i);
  await phone.context().setOffline(false);
  await hp(phone, 24);
  await visible(host, /2 espectadores/i);
  await tablet.reload();
  await hp(tablet, 24);
  const active = (p) => p.locator(".turn-jump strong").innerText();
  assert.equal(await active(host), await active(phone));
  assert.equal(await active(host), await active(tablet));
  console.log("Offline, resync, HP, turn and viewer reload OK");
  await host.goto("about:blank");
  await visible(phone, /Mestre desconectado/i);
  await host.goto(hostBase + "/new-game/battle/");
  await visible(phone, /andamento · Conectado/i);
  await hp(host, 24);
  await hp(phone, 24);
  await click(tablet, /Sair da sala/i);
  await visible(host, /1 espectador$/i);
  await visible(tablet, /Novo jogo/i);
  for (const p of pages)
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  if (process.argv.includes("--restart")) {
    console.log("READY FOR SERVER RESTART");
    await host
      .getByRole("button", { name: /Recriar sala/i })
      .waitFor({ timeout: 120000 });
    await visible(phone, /Sala expirada/i);
    await click(host, /Recriar sala/i);
    await visible(host, /Conectado/i);
    const replacement = await host
      .locator(".master-room-indicator strong")
      .innerText();
    assert.notEqual(code, replacement);
    await click(phone, /Entrar em outra sala/i);
    await phone.locator("#room-code").fill(replacement);
    await click(phone, /^Entrar$/i);
    await hp(phone, 24);
    assert.equal(await active(host), await active(phone));
    console.log("Server restart and room recovery OK");
  }
  await click(host, /Ajustar Rato Gigante/i);
  for (let i = 0; i < 10; i++)
    await click(host, /Diminuir Pontos de vida em 1/i);
  await click(host,/^Confirmar$/);
  await visible(phone, /Derrotado/i);
  await click(host, /Encerrar Sala/i);
  await visible(phone, /Sala 2 · Nível/i);
  await host.locator("#physical-roll").fill("10");
  await click(host, /Registrar resultado/i);
  await click(host, /Continuar/i);
  await visible(phone, /PV 24\/25/i);
  assert.equal(await phone.getByText(/Rato Gigante/i).count(), 0);
  console.log("Room transition, hero progress and encounter reset OK");
  assert.deepEqual(errors, []);
  console.log("Master disconnect, resume, viewer exit and layout OK");
}
run()
  .catch(async (e) => {
    console.error(e.message, errors);
    for (const p of pages)
      console.error(
        p.url(),
        (await p.locator("body").innerText()).slice(0, 340),
      );
    process.exitCode = 1;
  })
  .finally(() => Promise.all(browsers.map((b) => b.close())));
