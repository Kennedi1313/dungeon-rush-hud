import { expect, it } from "vitest";
import { heroAbilities } from "../src/data/hero-abilities";
import { heroCatalog, heroSheets } from "../src/data/heroes";
import { abilityUseLimit } from "../src/domain/ability-usage";
import { cardNames, characterArtPath } from "../src/features/cards/card-assets";
import { getCardDetails } from "../src/features/cards/card-details";

it.each(heroSheets)("resolve ficha, arte e limites de $name sem conversão por tela", sheet => {
  const hero = heroCatalog.find(h => h.id === sheet.id);
  expect(hero).toMatchObject({ name: sheet.name, maxHp: sheet.hp, hp: sheet.hp, ac: sheet.ac });
  expect(hero).not.toHaveProperty("groups");
  expect(cardNames.filter(name => name === sheet.name)).toHaveLength(1);
  expect(characterArtPath(sheet.name)).toBe((process.env.NEXT_PUBLIC_BASE_PATH ?? "") + sheet.art);
  const card = getCardDetails(sheet.name)!;
  expect(card.type).toBe("hero");
  expect(card.groups).toEqual(heroAbilities[sheet.id]);
  sheet.groups.forEach((group, i) => group.abilities.forEach((a, j) => {
    const entry = card.groups[i].abilities[j];
    expect(entry.attackRoll).toBe(a.attackRoll ?? false);
    expect(abilityUseLimit(sheet.name, entry.name)).toBe(a.perRoom ?? a.kiPool);
  }));
});
