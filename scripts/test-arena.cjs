const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8097";
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
(async () => {
  const b = await chromium.launch();
  const pages = await Promise.all(
    [375, 1360, 360, 420].map((width) =>
      b.newPage({
        viewport: { width, height: 820 },
        isMobile: width < 800,
        hasTouch: width < 800,
      }),
    ),
  );
  const [host, friend] = pages,
    errors = [];
  for (const p of pages) {
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => errors.push(e.message));
  }
  try {
    await host.goto(base + "/room/");
    await host.getByRole("button", { name: /Arena 2/ }).click();
    const physical = process.argv[3] === "physical";
    await click(host, physical ? "Dados físicos" : "Dados digitais");
    await host.screenshot({ path: "/tmp/multi-new.png" });
    await click(host, "Criar arena 2×2");
    const code = (await host.locator(".arena-nav b").innerText()).slice(-6);
    await Promise.all(
      pages.slice(1).map(async (p) => {
        await p.goto(base + "/room/?invite=" + code);
        await click(p, "Entrar");
      }),
    );
    await Promise.all(
      pages.map(async (p, i) => {
        const y = await p
          .locator(".draft-teams h2")
          .first()
          .evaluate((el) => el.getBoundingClientRect().y);
        await click(
          p,
          "Entrar na " + (i < 2 ? "Lua" : "Sol") + " " + ((i % 2) + 1),
        );
        await p.getByText("Estou pronto").waitFor();
        const pos = await p
          .locator(".draft-teams h2")
          .first()
          .evaluate((el) => el.getBoundingClientRect().y);
        assert(Math.abs(y - pos) < 2, "Seat moved " + y + " -> " + pos);
        const sizes = await p
          .locator(".draft-actions button")
          .evaluateAll((els) =>
            els.map((e) => [e.offsetWidth, e.offsetHeight]),
          );
        assert.deepEqual(sizes[0], sizes[1]);
        await p
          .locator(".draft-grid button")
          .filter({ hasText: ["Eldrin", "Nyssa", "Brok", "Eldrin"][i] })
          .click();
        await p
          .locator(".ar-seat")
          .filter({ hasText: /Você/ })
          .first()
          .waitFor();
      }),
    );
    await friend
      .locator(".draft-grid button:disabled")
      .filter({ hasText: "Eldrin" })
      .waitFor();
    await host.screenshot({ path: "/tmp/arena-lobby.png" });
    await friend.screenshot({ path: "/tmp/draft-wide.png" });
    await Promise.all(pages.map((p) => click(p, "Estou pronto")));
    await friend.getByLabel("Próximo turno").waitFor();
    await host.locator(".combatant-card").last().waitFor();
    await host.waitForTimeout(1100);
    await host.screenshot({ path: "/tmp/arena-mobile.png" });
    await friend.screenshot({ path: "/tmp/arena-wide.png" });
    for (const p of pages)
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    for (const page of pages) {
      const fab = page.getByRole("button", { name: "Abrir dados" });
      if (physical) {
        assert.equal(await fab.count(), 0);
        continue;
      }
      assert.equal(
        await fab.evaluate((el) => getComputedStyle(el).position),
        "fixed",
      );
      const box = await fab.boundingBox();
      const viewport = page.viewportSize();
      assert(viewport.width - box.x - box.width <= 16);
      assert(viewport.height - box.y - box.height <= 16);
    }
    if (!physical) {
      await click(friend, "Abrir dados");
      await friend.getByRole("button", { name: /Rolar 1d20/ }).click();
      await host.locator(".dice-flash").waitFor();
    }
    const widths = await friend
      .locator(".card-view-button")
      .evaluateAll((els) => els.map((e) => e.offsetWidth));
    assert.equal(new Set(widths).size, 1);
    await click(friend, "Ajustar Nyssa");
    await click(friend, "Aumentar Classe de armadura em 1");
    await click(friend, "Vantagem");
    await click(friend, "+ Adicionar marcador");
    await click(friend, "Aplicar");
    await click(friend, "+ Adicionar marcador");
    await click(friend, "Contador");
    await click(friend, "Crânio");
    await friend.getByLabel("Nome", {exact:true}).fill("Almas");
    await friend.getByLabel("Inicial", {exact:true}).fill("0");
    await friend.getByLabel("Máximo", {exact:true}).fill("5");
    await click(friend, "Aplicar");
    await click(friend, "Aumentar Almas");
    await click(friend, "Confirmar");
    await host.locator(".ac-buffed").waitFor();
    await host
      .locator('.combatant-indicators [aria-label="Vantagem"]')
      .waitFor();
    await host.locator(".combatant-marker-chip.duration").waitFor();
    await click(friend, "Próximo turno");
    await host.locator(".combatant-marker-chip.duration").waitFor({ state: "hidden" });
    await host.locator(".combatant-marker-chip.counter").getByText("1", {exact:true}).waitFor();
    await pages[2].getByLabel("Próximo turno").waitFor();
    await host.reload();
    await host
      .locator(".combatant-card[aria-current]")
      .filter({ hasText: "Brok" })
      .waitFor();
    await click(host, "Ajustar Eldrin");
    await click(host, "−5 PV");
    await click(host, "Confirmar");
    const twins = friend
      .locator(".combatant-card")
      .filter({ hasText: "Eldrin" });
    await twins
      .filter({ has: friend.locator('[aria-valuenow="20"]') })
      .waitFor();
    assert.equal(
      await twins
        .filter({ has: friend.locator('[aria-valuenow="25"]') })
        .count(),
      1,
    );
    assert.equal(
      await friend.locator(".combatant-card[aria-current]").count(),
      1,
    );
    await host
      .locator('[data-team="Lua"]')
      .getByRole("button", { name: "Ver carta de Eldrin" })
      .first()
      .click();
    await click(host, "Gastar uso de Amarras mágicas");
    await host
      .getByRole("button", { name: "Devolver uso de Amarras mágicas" })
      .waitFor();
    await friend
      .locator('[data-team="Lua"]')
      .getByRole("button", { name: "Ver carta de Eldrin" })
      .click();
    await friend
      .locator(".ability-use-counter")
      .filter({ has: friend.locator('[aria-label="Amarras mágicas, 1 restante"]') })
      .first()
      .waitFor();
    await click(friend, "Fechar carta");
    await friend
      .locator('[data-team="Sol"]')
      .getByRole("button", { name: "Ver carta de Eldrin" })
      .click();
    await friend.locator(".ability-use-counter").first().waitFor();
    assert.equal(
      await friend.locator('[aria-label="Amarras mágicas, 1 restante"]').count(),
      0,
    );
    await click(host, "Devolver uso de Amarras mágicas");
    await host
      .getByRole("button", { name: "Devolver uso de Amarras mágicas" })
      .waitFor({ state: "hidden" });
    await click(host, "Adicionar uso de Amarras mágicas");
    await host.locator('[aria-label="Amarras mágicas, 3 restantes"]').first().waitFor();
    await click(host, "Fechar carta");
    await click(friend, "Fechar carta");
    for (const p of pages.slice(2)) {
      await p.getByRole("button", { name: /^Ajustar / }).click();
      for (let i = 0; i < 8; i++) await click(p, "−5 PV");
      await click(p, "Confirmar");
    }
    await Promise.all(
      pages.map((p, i) =>
        p
          .locator(
            '.finale[data-result="' + (i < 2 ? "victory" : "defeat") + '"]',
          )
          .waitFor(),
      ),
    );
    await pages[2].reload();
    await pages[2].locator('.finale[data-result="defeat"]').waitFor();
    assert.equal(await host.getByText("Revanche").count(), 0);
    await click(host, "Voltar ao menu");
    await host.getByRole("button", { name: /Novo jogo/ }).waitFor();
    assert.deepEqual(errors, []);
    console.log(physical ? "Arena física OK" : "Arena digital OK");
  } catch (e) {
    console.error(
      errors,
      await host
        .locator("body")
        .innerText()
        .catch(() => ""),
      e,
    );
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
