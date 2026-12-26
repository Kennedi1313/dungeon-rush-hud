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
