import type { AbilityGroup } from "./hero-abilities";
import catalog from "./catalog.generated.json";

export const bossAbilities: Record<string, AbilityGroup[]> = Object.fromEntries(
  catalog.bosses.map((boss) => [boss.id, boss.groups]),
);
