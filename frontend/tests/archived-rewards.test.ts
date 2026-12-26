import { describe, expect, it } from "vitest";
import { archivedRewards, rewardCatalog } from "../src/data/rewards";
import { availableRewards } from "../src/domain/door-rewards";
import { cardNames, itemArtPath } from "../src/features/cards/card-assets";

describe("recompensas arquivadas", () => {
  it("preserva a definição da Poção de Mana fora do baralho e do catálogo", () => {
    expect(archivedRewards.some((item) => item.id === "pocao-mana")).toBe(true);
    expect(rewardCatalog.some((item) => item.id === "pocao-mana")).toBe(false);
    expect(availableRewards().some((item) => item.id === "pocao-mana")).toBe(false);
    expect(itemArtPath("Poção de Mana")).toBeNull();
    expect(cardNames).not.toContain("Poção de Mana");
  });
});
