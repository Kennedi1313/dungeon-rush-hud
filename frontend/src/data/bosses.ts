import { scaleForParty } from "../domain/dungeon";
import type { Enemy } from "../domain/types";
import catalog from "./catalog.generated.json";

export const bossSheets = catalog.bosses;

export const bossCatalog: Enemy[] = bossSheets.map(
  ({ id, name, hp, ac, initiative, threat, bonus }) => ({
    id,
    name,
    hp,
    maxHp: hp,
    ac,
    initiative,
    threat,
    bonus,
    type: "boss",
  }),
);

export function bossesForParty(heroes: number): Enemy[] {
  return bossCatalog.map((boss) => {
    const hp = scaleForParty(boss.maxHp, heroes);
    return { ...boss, hp, maxHp: hp };
  });
}
