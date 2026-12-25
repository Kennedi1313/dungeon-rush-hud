import { describe, expect, it } from "vitest";
import { cardNames } from "../src/features/cards/card-assets";
import { catalogEntries, catalogTypes, catalogType } from "../src/features/cards/catalog-types";

describe("tipos do catálogo", () => {
  it("classifica todas as cartas visíveis", () => {
    expect(catalogEntries).toHaveLength(cardNames.length);
    for (const type of catalogTypes) expect(catalogEntries.some((card) => card.type === type)).toBe(true);
  });
  it("distingue heróis, chefes, monstros, poções e armadilhas", () => {
    expect(catalogType("Morghena")).toBe("hero");
    expect(catalogType("Illithid")).toBe("boss");
    expect(catalogType("Goblin")).toBe("monster");
    expect(catalogType("Poção de Cura")).toBe("potion");
    expect(catalogType("Blackout")).toBe("trap");
  });
});
