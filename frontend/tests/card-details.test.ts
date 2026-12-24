import { describe, expect, it } from "vitest";
import { cardNames, characterArtPath, itemArtPath } from "../src/features/cards/card-assets";
import { getCardDetails } from "../src/features/cards/card-details";

describe("cartas HTML", () => {
  it.each(cardNames)("resolve os dados e a arte de %s", (name) => {
    const card = getCardDetails(name);
    expect(card).toBeDefined();
    expect(card?.groups.length).toBeGreaterThan(0);
    expect(card?.groups.every((group) => group.abilities.length > 0)).toBe(true);
    expect(characterArtPath(name) ?? itemArtPath(name)).toBeTruthy();
  });
});
