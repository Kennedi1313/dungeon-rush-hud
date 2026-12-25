import type { Enemy } from "../domain/types";
import catalog from "./catalog.generated.json";

export const monsterBasicAttacks: Record<string, string> = Object.fromEntries(
  catalog.monsters.map((m) => [m.id, m.basicAttack]),
);

export const monsterCatalog: Enemy[] = catalog.monsters.map(
  ({ id, name, hp, ac, initiative, threat, damage, ability }) => ({
    id,
    name,
    hp,
    maxHp: hp,
    ac,
    initiative,
    threat,
    damage,
    ability,
    type: "monster",
  }),
);
