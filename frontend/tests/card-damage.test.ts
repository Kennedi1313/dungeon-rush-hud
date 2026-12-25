import { describe, expect, it } from "vitest";
import { monsterCatalog, monsterBasicAttacks } from "../src/data/monsters";
import { getCardDetails } from "../src/features/cards/card-details";
import { heroAbilities } from "../src/data/hero-abilities";

describe("cartas de combate", () => {
  it("exibe o dano de ataque de cada monstro na carta", () => {
    for (const monster of monsterCatalog) {
      expect(monster.damage).toBeTruthy();
      const card = getCardDetails(monster.name);
      expect(monsterBasicAttacks[monster.id]).toBeTruthy();
      expect(card?.stats.map((stat) => stat.label)).toEqual(["PV", "CA", "INI"]);
      expect(card?.groups[0].abilities[0]).toEqual({
        name: monsterBasicAttacks[monster.id], text: `Causa ${monster.damage} de dano.`, attackRoll: true,
      });
    }
  });

  it("contém os ajustes de ameaça e habilidades", () => {
    expect(monsterCatalog.find((m) => m.id === "lobo-terrivel")?.threat).toBe(4);
    expect(monsterCatalog.find((m) => m.id === "ogro")?.ability).toContain("15+");
    expect(monsterCatalog.find((m) => m.id === "aber-racao-do-esgoto")?.ability).toContain("reduz a CA");
    expect(monsterCatalog.find((m) => m.id === "cultista-sombrio")?.ability).toContain("+1 de dano");
    expect(heroAbilities.lysenda[0].abilities.find((a) => a.name.includes("Rugido"))?.text).toContain("1d6");
  });
});
