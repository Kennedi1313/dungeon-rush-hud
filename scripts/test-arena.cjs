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
    await click(host, "Criar arena 2×2");
    const code = await host.locator(".ar nav b").innerText();
    await Promise.all(
      pages.slice(1).map(async (p) => {
        await p.goto(base + "/room/?invite=" + code);
        await click(p, "Entrar");
      }),
    );
    await Promise.all(
      pages.map(async (p, i) => {
        await click(
          p,
          "Entrar na " + (i < 2 ? "Lua" : "Sol") + " " + ((i % 2) + 1),
        );
        await p
          .locator(".selection-grid button")
          .filter({ hasText: ["Eldrin", "Nyssa", "Brok", "Atlas"][i] })
          .click();
        await p
          .locator(".ar-seat")
          .filter({ hasText: /Você/ })
          .first()
          .waitFor();
      }),
    );
    await host.screenshot({ path: "/tmp/arena-lobby.png" });
    await Promise.all(pages.map((p) => click(p, "Estou pronto")));
    await friend.getByText("Lua × Sol", { exact: true }).waitFor();
    await host.screenshot({ path: "/tmp/arena-mobile.png" });
    await friend.screenshot({ path: "/tmp/arena-wide.png" });
    for (const p of pages)
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await click(friend, "Abrir dados");
    await friend.getByRole("button", { name: /Rolar 1d20/ }).click();
    await host.locator(".dice-flash").waitFor();
    assert.equal(await host.getByText("Passar vez").count(), 0);
    await click(pages[2], "Abrir dados");
    await pages[2].getByRole("button", { name: /Rolar 1d20/ }).click();
    const brok = host
      .locator(".ar-fighter[aria-current]")
      .filter({ hasText: "Brok" });
    await brok.waitFor();
    await host.reload();
    await brok.waitFor();
    for (const p of pages.slice(2)) {
      await click(p, "Ajustar meus PV");
      for (let i = 0; i < 8; i++) await click(p, "-5");
      await click(p, "Confirmar nocaute");
    }
    await Promise.all(
      pages.map((p) => p.getByText("Vitória da Lua").waitFor()),
    );
    await click(host, "Revanche");
    await Promise.all(pages.map((p) => p.getByText("Estou pronto").waitFor()));
    const eldrin = (p) =>
      p.locator(".selection-grid button").filter({ hasText: "Eldrin" });
    assert(await eldrin(friend).isDisabled());
    await eldrin(pages[2]).click();
    await host
      .locator(".ar-seat")
      .filter({ hasText: "Eldrin" })
      .nth(1)
      .waitFor();
    await Promise.all(pages.map((p) => click(p, "Estou pronto")));
    await click(host, "Ajustar meus PV");
    await click(host, "-5");
    await click(host, "Confirmar");
    const twins = friend.locator(".ar-fighter").filter({ hasText: "Eldrin" });
    await twins.filter({ hasText: "20 / 25" }).waitFor();
    assert.equal(await twins.filter({ hasText: "25 / 25" }).count(), 1);
    assert.equal(await friend.locator(".ar-fighter[aria-current]").count(), 1);
    assert.deepEqual(errors, []);
    console.log("Arena OK");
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
