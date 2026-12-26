import { potionById } from "../data/rewards";
import type { Command } from "../features/dice/rules";
import type { Combatant } from "./types";
import { nextTargetTurnRound, type BattleTurn } from "./battle-turn";
import type { CombatMarker } from "./combat-markers";

type PotionEvent = Extract<Command, { kind: "potion" }>;

export function applyPotion(
  units: Combatant[],
  turn: BattleTurn,
  event: PotionEvent,
): Combatant[] | undefined {
  const living = (unit: Combatant) => unit.type === "hero" && unit.hp > 0;
  const potion = potionById(event.rewardId);
  if (!potion || potion.archived) return;
  switch (potion.kind) {
    case "heal": {
      const dice = event.result?.values;
      if (!dice || dice.length !== potion.dice || dice.some((n) => !Number.isInteger(n) || n < 1 || n > potion.sides))
        return;
      const healing = dice.reduce((sum, die) => sum + die, 0);
      return units.map((unit) =>
        living(unit) && unit.hp < unit.maxHp ? { ...unit, hp: Math.min(unit.maxHp, unit.hp + healing) } : unit,
      );
    }
    case "advantage":
      return units.map((unit) => {
        if (!living(unit)) return unit;
        // Drinking ends the user's action, so their next attack is on the following turn.
        const round =
          unit.id === turn.combatantId ? turn.round + 1 : nextTargetTurnRound(turn, units, unit.id);
        const previous = unit.statusExpiry?.Vantagem;
        const expiry = previous === null ? null : Math.max(previous ?? 0, round);
        return {
          ...unit,
          statuses: unit.statuses.includes("Vantagem")
            ? unit.statuses
            : [...unit.statuses, "Vantagem"],
          statusExpiry: { ...unit.statusExpiry, Vantagem: expiry },
        };
      });
    case "will": {
      const marker: CombatMarker = {
        id: event.rewardId,
        name: potion.name,
        kind: "duration",
        icon: "shield",
        color: "#e5cb81",
      };
      return units.map((unit) =>
        living(unit) && !unit.markers?.some((m) => m.id === marker.id)
          ? { ...unit, markers: [...(unit.markers ?? []), marker] }
          : unit,
      );
    }
    case "revive": {
      const target = units.find(
        (unit) => unit.id === event.targetId && unit.type === "hero" && unit.hp === 0,
      );
      if (!target) return;
      return units.map((unit) => (unit === target ? { ...unit, hp: potion.hp } : unit));
    }
  }
}
