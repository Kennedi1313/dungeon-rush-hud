import { it, expect } from "vitest";
import catalog from "../src/data/catalog.generated.json";
import { getCardDetails } from "../src/features/cards/card-details";
import {
  characterArtPath,
  itemArtPath,
  cardNames,
  basePath,
} from "../src/features/cards/card-assets";
import { monsterCatalog } from "../src/data/monsters";
import { bossCatalog } from "../src/data/bosses";
import { rewardCatalog } from "../src/data/rewards";
import { trapCatalog } from "../src/data/traps";

it.each([...catalog.monsters, ...catalog.bosses])(
  "usa a ficha de $name na carta e na batalha",
  (sheet) => {
    const unit = [...monsterCatalog, ...bossCatalog].find((u) => u.id === sheet.id);
    expect(unit).toMatchObject({
      hp: sheet.hp,
      maxHp: sheet.hp,
      threat: sheet.threat,
      ac: sheet.ac,
      initiative: sheet.initiative,
    });
    expect(characterArtPath(sheet.name)).toBe(basePath + sheet.art);
    const abilities = getCardDetails(sheet.name)!.groups.flatMap((g) => g.abilities);
    if ("basicAttack" in sheet) {
      expect(abilities[0]).toMatchObject({ name: sheet.basicAttack, attackRoll: true });
      expect(abilities[0].text).toContain(sheet.damage);
    } else {
      expect(abilities).toEqual(
        sheet.groups.flatMap((g) => g.abilities).map((a) => ({ attackRoll: false, ...a })),
      );
    }
  },
);

it.each([...rewardCatalog, ...trapCatalog])("resolve o efeito e a arte de $name", (item) => {
  expect(cardNames).toContain(item.name);
  expect(itemArtPath(item.name)).toBeTruthy();
  expect(getCardDetails(item.name)!.groups[0].abilities[0].text).toContain(item.effect);
  expect(item.effect).not.toMatch(/[{}]/);
});
