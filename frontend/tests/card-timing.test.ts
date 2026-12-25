import { describe, expect, it } from "vitest";
import { monsterCatalog } from "../src/data/monsters";
import { bossCatalog } from "../src/data/bosses";
import { heroCatalog } from "../src/data/heroes";
import { getCardDetails } from "../src/features/cards/card-details";
import { abilityMarkers } from "../src/features/cards/ability-markers";

describe("metadados das habilidades", () => {
  it("identifica habilidades automáticas dos monstros como passivas", () => {
    for (const monster of monsterCatalog) {
      const abilities = getCardDetails(monster.name)!.groups[0].abilities;
      expect(abilityMarkers(abilities[1].name).timing, monster.name).toContain("passive");
      expect(abilities[1].attackRoll, monster.name).toBe(false);
    }
  });

  it("identifica Profanidade como passiva e sem acerto", () => {
    for (const boss of bossCatalog) {
      const ability = getCardDetails(boss.name)!.groups[0].abilities.find((entry) => entry.name.startsWith("Profanidade"))!;
      expect(abilityMarkers(ability.name).timing).toContain("passive");
      expect(ability.attackRoll).toBe(false);
      expect(ability.text).toBe("Imune a Atordoado.");
    }
  });

  it("descreve o gatilho das reações dos heróis", () => {
    for (const hero of heroCatalog) {
      for (const ability of getCardDetails(hero.name)!.groups.flatMap((group) => group.abilities)) {
        if (abilityMarkers(ability.name).timing.includes("reaction")) {
          expect(ability.text, hero.name + ": " + ability.name).toMatch(/^(Quando|Ao )/);
        }
      }
    }
  });
});
