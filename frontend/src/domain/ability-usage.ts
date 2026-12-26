import { getCardDetails } from "../features/cards/card-details";
import { abilityMarkers } from "../features/cards/ability-markers";
import type { Combatant } from "./types";

export type AbilityUses = Record<string, Record<string, number>>;
export type CardUsage = {
  used: Record<string, number>;
  onChange?: (abilityName: string, delta: 1 | -1) => void;
};
export type ManaChoice = { combatantId: string; abilityName: string };
export type ManaOption = { combatantId: string; name: string; abilities: { name: string; label: string }[] };

export function manaRecoveryOptions(units: Combatant[], uses: AbilityUses = {}): ManaOption[] {
  return units.filter((unit) => unit.type === "hero").map((unit) => ({
    combatantId: unit.id,
    name: unit.name,
    abilities: Object.entries(uses[unit.id] ?? {})
      .filter(([name, used]) => used > 0 && Boolean(abilityUseLimit(unit.name, name)))
      .map(([name]) => ({ name, label: abilityMarkers(name).name })),
  })).filter((option) => option.abilities.length > 0);
}

export function abilityUseLimit(cardName: string, abilityName: string): number | undefined {
  const ability = getCardDetails(cardName)?.groups.flatMap((group) => group.abilities)
    .find((entry) => entry.name === abilityName);
  if (!ability) return undefined;
  const markers = abilityMarkers(ability.name);
  return markers.perRoom ?? (markers.kiPool ? markers.ki : undefined);
}

// Keep existing saves: positive values are spent uses, negative values are extras.
export const maxRemainingUses = 99;

export function changeAbilityUse(used: number, delta: number, limit: number) {
  return Math.max(limit - maxRemainingUses, Math.min(limit, used + delta));
}
