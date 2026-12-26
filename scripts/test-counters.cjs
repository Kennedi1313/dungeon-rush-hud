const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8097";
(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 780 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(9000);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    await page.goto(base);
    await page.waitForLoadState("networkidle");
    await click("Novo jogo");
    await click("Kai Tung");
    await click("Iniciar Dungeon");
    await page.locator("#physical-roll").fill("10");
    await click("Registrar resultado");
    await click("Continuar");
    await page
      .getByRole("button", { name: /Rato Gigante/ })
      .first()
      .click();
    await page.getByRole("button", { name: /Iniciar combate/i }).click();
    await click("Ajustar Kai Tung");
    await click("+ Adicionar marcador");
    await click("Contador");
    await click("Crânio");
    await page.getByLabel("Nome", { exact: true }).fill("Almas");
    await page.getByLabel("Inicial", { exact: true }).fill("3");
    await page.getByLabel("Máximo", { exact: true }).fill("2");
    assert(await button("Aplicar").isDisabled());
    await page.getByLabel("Inicial", { exact: true }).fill("1");
    await click("Aplicar");
    await click("Aumentar Almas");
    assert(await button("Aumentar Almas").isDisabled());
    await page.screenshot({ path: "/tmp/dr-counter.png" });
    await click("Confirmar");
    await click("Próximo turno");
    const chip = page.locator(".combatant-marker-chip.counter");
    assert.equal(await chip.innerText(), "2");
    await chip.click();
    await click("Diminuir Almas");
    await click("Diminuir Almas");
    assert(await button("Diminuir Almas").isDisabled());
    await click("Confirmar");
    await click("Ver carta de Kai Tung");
    await click("Adicionar uso de Ki");
    await page.getByLabel("Ki, 5 restantes", { exact: true }).waitFor();
    await page.screenshot({ path: "/tmp/dr-ki.png" });
    await page.reload();
    assert.equal(await chip.innerText(), "0");
    await click("Ver carta de Kai Tung");
    await page.getByLabel("Ki, 5 restantes", { exact: true }).waitFor();
    await click("Gastar uso de Ki");
    await page.getByLabel("Ki, 4 restantes", { exact: true }).waitFor();
    await click("Adicionar uso de Ki");
    await page.getByLabel("Ki, 5 restantes", { exact: true }).waitFor();
    await click("Fechar carta");
    await click("Ajustar Rato Gigante");
    await click("−5 PV");
    await click("−5 PV");
    await click("Confirmar");
    await click("Encerrar Sala");
    await page.locator("#physical-roll").fill("10");
    await click("Registrar resultado");
    await click("Continuar");
    await page
      .getByRole("button", { name: /Rato Gigante/ })
      .first()
      .click();
    await page.getByRole("button", { name: /Iniciar combate/i }).click();
    await click("Ver carta de Kai Tung");
    await page.getByLabel("Ki, 4 restantes", { exact: true }).waitFor();
    assert.equal(await chip.count(), 0);
    console.log("Contador manual e Ki OK");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
