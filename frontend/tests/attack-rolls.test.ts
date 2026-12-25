import { describe, expect, it } from "vitest";
import { getCardDetails } from "../src/features/cards/card-details";
import { requiresAttackRoll } from "../src/data/attack-rolls";
import { bossCatalog } from "../src/data/bosses";
import { heroAbilities } from "../src/data/hero-abilities";

describe("testes de acerto nas cartas", () => {
  it("marca ataques e preserva efeitos automáticos ou de acerto anterior", () => {
    const eldrin = getCardDetails("Eldrin")!;
    expect(eldrin.groups[0].abilities.find(a => a.name === "Raio de Fogo")?.attackRoll).toBe(true);
    expect(eldrin.groups[0].abilities.find(a => a.name.startsWith("Mísseis"))?.attackRoll).toBe(false);
    expect(requiresAttackRoll("kai-tung", "Rajada de Golpes · ação bônus · 1 Ki")).toBe(false);
    expect(requiresAttackRoll("kai-tung", "Punhos de ferro")).toBe(true);
    expect(requiresAttackRoll("cedric", "Ataque Preciso · ação bônus · 2x por sala")).toBe(false);
    expect(requiresAttackRoll("lysenda", "Instinto predador · reação · 1x por sala")).toBe(false);
    expect(requiresAttackRoll("kai-tung", "Golpe Atordoante · ação bônus · 1 Ki")).toBe(false);
    expect(requiresAttackRoll("cedric", "Manobra de Combate · ação bônus · 2x por sala")).toBe(false);
    expect(requiresAttackRoll("theia", "Arma espiritual · 2x por sala")).toBe(true);
  });

  it("marca ataques de todos os monstros e mantém a reserva de Ki", () => {
    expect(getCardDetails("Ogro")?.groups[0].abilities[0].attackRoll).toBe(true);
    expect(heroAbilities["kai-tung"][0].abilities.find(a => a.name.startsWith("Ki ·"))?.name).toContain("4 por sala");
    expect(bossCatalog).toHaveLength(4);
  });

  it("distingue o raio aleatório dos efeitos sem acerto", () => {
    const beholder = getCardDetails("Beholder")!.groups[0].abilities;
    expect(beholder.find(a => a.name.startsWith("Raios Aleatórios"))?.text).toContain("Nenhum raio erra");
    expect(beholder.find(a => a.name.startsWith("Raios Aleatórios"))?.attackRoll).toBe(false);
    expect(beholder.find(a => a.name.startsWith("Profanidade"))?.attackRoll).toBe(false);
  });
});

it("mantém o Golpe Atordoante de Kai Tung como único atordoamento rápido", () => {
  const quickStuns = Object.values(heroAbilities).flat().flatMap(group => group.abilities)
    .filter(ability => /atordoado/i.test(ability.text) && /ação bônus/i.test(ability.name));
  expect(quickStuns.map(ability => ability.name)).toEqual(["Golpe Atordoante · ação bônus · 1 Ki"]);
  expect(quickStuns[0].text).toContain("Após acertar Punhos de Ferro");
  expect(heroAbilities.echo[1].abilities.find(a => a.name.startsWith("Solo Final"))?.text).toContain("1d12 + bônus");
});
