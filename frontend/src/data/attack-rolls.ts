import { heroAbilities } from "./hero-abilities";
import { bossAbilities } from "./boss-abilities";

export function requiresAttackRoll(unitId: string, abilityName: string) {
  const name = abilityName.split(" · ")[0];
  const groups = heroAbilities[unitId] ?? bossAbilities[unitId];
  return (
    groups?.some((group) =>
      group.abilities.some(
        (ability) => ability.attackRoll && ability.name.split(" · ")[0] === name,
      ),
    ) ?? false
  );
}
