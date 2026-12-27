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

it("dá ao aliado de Cedric um ataque básico no próprio turno", () => {
  const command = getCardDetails("Cedric")!.groups[0].abilities.find(a => a.name.startsWith("Golpe de Comando"))!;
  expect(abilityMarkers(command.name)).toMatchObject({ timing: ["reaction"], perRoom: 1 });
  expect(command.text).toContain("no próprio turno");
  expect(command.text).toContain("mais um ataque básico");
  expect(command.attackRoll).toBe(false);
});

it("restringe a cura passiva de Azrael aos acertos de Drenagem Rubra", () => {
  const [first, second] = getCardDetails("Azrael")!.groups;
  const thirst = first.abilities.find(a => a.name.startsWith("Sede Insaciável"))!;
  expect(abilityMarkers(thirst.name).timing).toEqual(["passive"]);
  expect(abilityMarkers(thirst.name).perRoom).toBeUndefined();
  expect(thirst.text).toContain("acertar um inimigo com Drenagem Rubra, recupere 1d4 PV");
  expect(first.abilities.filter(a => a.attackRoll).map(a => a.name)).toEqual(["Drenagem Rubra"]);
  expect(second.abilities.map(a => a.attackRoll)).toEqual([true, false]);
});

it("cobra PV para impor desvantagem antes do ataque contra Azrael", () => {
  const reaction = getCardDetails("Azrael")!.groups[0].abilities.find(a => a.name.startsWith("Coagulação"))!;
  expect(abilityMarkers(reaction.name).perRoom).toBe(1);
  expect(reaction.text).toContain("sacrifique 1d6 PV para impor desvantagem a esse ataque");
});
