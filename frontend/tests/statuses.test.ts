import { describe, expect, it } from "vitest";
import { normalizeStatuses, statuses, statusDescriptions } from "../src/domain/statuses";
import { rewardCatalog } from "../src/data/rewards";
import { itemArtPath } from "../src/features/cards/card-assets";

describe("condições de combate", () => {
  it("converte Inspiração em Vantagem em jogos antigos", () => {
    expect(normalizeStatuses(["Inspiração", "Vantagem", "Amedrontado", "Restrito", "desconhecido"]))
      .toEqual(["Vantagem", "Desvantagem", "Restrito"]);
  });

  it("oferece vantagem e desvantagem como condições distintas", () => {
    expect(statuses).toContain("Vantagem");
    expect(statuses).toContain("Desvantagem");
    expect(statusDescriptions.Vantagem).toContain("maior");
    expect(statusDescriptions.Desvantagem).toContain("menor");
  });

  it("inclui a Poção da Vida no baralho com arte própria", () => {
    expect(rewardCatalog.find((item) => item.id === "pocao-vida")?.effect).toContain("1 PV");
    expect(itemArtPath("Poção da Vida")).toContain("pocao-vida.webp");
  });
});
