// Browser regression for a local campaign and a multiplayer room on the same device.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = (process.argv[2] || "http://127.0.0.1:8097").replace(/\/$/, "");
const button = (page, name) => page.getByRole("button", { name }).first();
const tap = (page, name) => button(page, name).click();
const errors = [];
async function run() {
  const browser = await chromium.launch({ args: ["--disable-gpu", "--disable-backgrounding-occluded-windows"] });
  const profile = await browser.newContext({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  const host = await profile.newPage();
  const friend = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  for (const p of [host, friend]) {
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(e.message));
  }
  await host.exposeFunction("reportEmptyBattle", () => errors.push("Empty battle flashed"));
  await host.addInitScript(() => {
    function checkFrame() {
      if (document.querySelector(".empty-battle")?.getClientRects().length) {
        window.reportEmptyBattle();
        return;
      }
      requestAnimationFrame(checkFrame);
    }
    requestAnimationFrame(checkFrame);
  });
  const click = (name) => tap(host, name);
  const roll = async (value) => {
    await host.locator("#physical-roll").fill(String(value));
    await click(/Registrar resultado/i);
  };
  const close = () => host.keyboard.press("Escape");
  const fit = async () =>
    assert(
      await host.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  try {
    await host.goto(origin + "/");
    await host.waitForLoadState("networkidle");
    await click(/Novo jogo/i);
    await click(/Brok/);
    await click(/Eldrin/);
    await click(/Iniciar Dungeon/);
    await roll(19);
    await click(/Poção de Cura/i);
    await click(/^Confirmar$/);
    await click(/Rato Gigante/);
    await click(/Iniciar Combate/i);
    await host.locator(".battle-screen").waitFor();
    await host.reload();
    await host.locator(".battle-screen").waitFor();
    await fit();
    await click(/Ajustar Brok/i);
    await click(/−5 PV/);
    await click(/^Confirmar$/);
    await click(/Abrir Poções/);
    await click(/^Usar$/);
    await button(host, /^Usar poção$/i).waitFor();
    await close();
    await button(host, /^Usar$/).waitFor();
    await close();
    await click(/Pausar partida/);
    await button(host, /Continuar · Sala 1/).waitFor();
    if (!process.argv.includes("--local-only")) {
      await click(/Multiplayer/);
      await click(/Dados digitais/i);
      await click(/Criar sala como mestre/i);
      const code = await host
        .locator(".master-room-indicator strong")
        .innerText();
      const invite = origin + "/room/?invite=" + code;
      await friend.goto(invite);
      await friend.waitForLoadState("networkidle");
      await tap(friend, /^Entrar$/);
      await tap(friend, /Cedric/);
      await tap(friend, /Estou pronto/);
      await click(/Iniciar Dungeon/i);
      await button(friend, /Testar a sorte/).waitFor();
      await click(/Pausar partida/);
      await button(host, /Continuar · Sala 1/).waitFor();
      await friend
        .getByText(/Mestre desconectado/)
        .first()
        .waitFor();
      await click(/Multiplayer/);
      await click(/Retomar sala/);
      await button(friend, /Testar a sorte/).waitFor();
      await friend.goto("about:blank");
      await friend.goto(invite);
      await friend.waitForLoadState("networkidle");
      await tap(friend, /^Retomar$/);
      await button(friend, /Testar a sorte/).waitFor();
      await tap(friend, /Testar a sorte/);
      await host.locator(".roll-medallion").waitFor();
      console.log("Host pause, rejoin by invite and door OK");
      const other = await host.context().newPage();
      await other.goto(origin + "/room/");
      await tap(other, /Retomar sala/);
      await other.locator(".roll-medallion").waitFor();
      await host.getByText("Sala aberta em outra aba").waitFor();
      await click(/Voltar ao menu/);
      await tap(other,/Pausar partida/);
      await other.close();
      console.log("Duplicate master tab handled");
    }
    await click(/Continuar · Sala 1/);
    await host
      .locator('[aria-label="Vida de Brok"][aria-valuenow="25"]')
      .waitFor();
    assert.equal(await host.locator(".master-room-indicator").count(), 0);
    await click(/Ajustar Rato Gigante/);
    await click(/−5 PV/);
    await click(/−5 PV/);
    await click(/^Confirmar$/);
    await click(/Encerrar Sala/i);
    await roll(2);
    await click(/^Corrigir resultado$/);
    await roll(20);
    await click(/Sorte Líquida/);
    await click(/Força de Vontade/);
    await click(/^Confirmar$/);
    await host.locator(".level-rise").waitFor();
    await fit();
    await roll(2);
    await click(/Vinhas/);
    await click(/^Confirmar$/);
    await click(/Rato Gigante/);
    await click(/Iniciar Combate/i);
    await click(/^OK$/);
    await click(/Ajustar Rato Gigante/);
    await click(/−5 PV/);
    await click(/−5 PV/);
    await click(/^Confirmar$/);
    await click(/Encerrar Sala/i);
    await roll(10);
    await click(/^Continuar$/);
    await click(/Pular sala/i);
    await click(/^Cancelar$/);
    await click(/Pular sala/i);
    await click(/^Avançar$/);
    await click(/Preparar batalha do chefe/);
    await click(/Balor/);
    await click(/Iniciar Combate/i);
    await click(/Ajustar Balor/);
    assert(await button(host, /Atordoado/).isDisabled());
    const health = host.getByRole("textbox", { name: "Pontos de vida" });
    await health.fill("7");
    await health.press("Escape");
    assert.equal(await health.inputValue(), "65");
    await health.fill("0");
    await health.press("Enter");
    await click(/^Confirmar$/);
    await host.locator('.finale[data-result="victory"]').waitFor();
    await fit();
    await click(/Voltar ao menu/);
    await click(/Novo jogo/);
    await click(/Echo/);
    await click(/Iniciar Dungeon/i);
    await roll(1);
    await click(/Echo/);
    await click(/^Confirmar$/);
    await host.locator('.finale[data-result="defeat"]').waitFor();
    const empty = await browser.newPage();
    await empty.goto(origin + "/new-game/battle/");
    await empty.locator(".empty-battle").waitFor();
    await empty.close();
    assert.deepEqual(errors, []);
    console.log(
      "Local save, rewards, traps, level, skip, victory and defeat OK",
    );
  } catch (e) {
    console.error(e.message, errors);
    for (const p of [host, friend])
      console.error((await p.locator("body").innerText()).slice(-330));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run();
