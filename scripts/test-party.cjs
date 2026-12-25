const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8097";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const pick = (p, name) => button(p.locator(".draft-grid"), name);
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const pages = await Promise.all(
      [1360, 375, 360, 430].map((width) =>
        browser.newPage({
          viewport: { width, height: 820 },
          isMobile: width < 700,
        }),
      ),
    );
    for (const p of pages) {
      p.setDefaultTimeout(22000);
      p.on("pageerror", (e) => errors.push(e.message));
    }
    const [host, a, b, c] = pages;
    await host.goto(base + "/room/");
    await button(host, "Dados digitais").click();
    await button(host, "Criar sala como mestre").click();
    const code = await host
      .locator(".master-room-indicator strong")
      .innerText();
    await host.locator(".party-heading").waitFor();
    await pick(host, "Nyssa").click();
    assert.equal(await host.locator(".party-seats button").count(), 0);
    await Promise.all(
      pages.slice(1).map(async (p) => {
        await p.goto(base + "/room/?invite=" + code);
        await button(p, "Entrar").click();
        await p.locator(".party-heading").waitFor();
      }),
    );
    await pick(a, "Eldrin").click();
    await b.locator(".party-seats").getByText("Eldrin").waitFor();
    assert(await pick(b, "Eldrin").isDisabled());
    await pick(b, "Nyssa").click();
    await pick(c, "Brok").click();
    for (const p of pages) {
      await p.locator(".party-seats button").nth(2).waitFor();
      assert.equal(await p.locator(".draft-grid button").count(), 13);
      assert.equal(
        await p.locator(".party-seats").getByText("Você").count(),
        p === host ? 0 : 1,
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await a.screenshot({ path: "/tmp/party-small.png" });
    await host.screenshot({ path: "/tmp/party-wide.png" });
    await button(a, "Ver carta de Nyssa").click();
    await button(a, "Fechar carta").click();
    await pick(b, "Atlas").click();
    await a.locator(".party-seats").getByText("Atlas").waitFor();
    assert(await pick(a, "Nyssa").isEnabled());
    await c.close();
    await button(host, "Liberar vaga de Brok").waitFor();
    assert(await button(host, "Iniciar Dungeon").isDisabled());
    await button(host, "Liberar vaga de Brok").click();
    await a.locator(".party-seats").getByText("Vaga livre").waitFor();
    await button(host, "Iniciar Dungeon").click();
    await Promise.all(
      [a, b].map((p) =>
        p
          .getByText(/Testar a sorte/)
          .first()
          .waitFor(),
      ),
    );
    assert.deepEqual(errors, []);
    console.log("Party OK");
  } finally {
    await browser.close();
  }
})();
