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
  switch (event.rewardId) {
    case "pocao-cura": {
      const dice = event.result?.values;
      if (!dice || dice.length !== 2 || dice.some((n) => !Number.isInteger(n) || n < 1 || n > 8))
        return;
      const healing = dice[0] + dice[1];
      return units.map((unit) =>
        living(unit) ? { ...unit, hp: Math.min(unit.maxHp, unit.hp + healing) } : unit,
      );
    }
    case "sorte-liquida":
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
    case "forca-de-vontade": {
      const marker: CombatMarker = {
        id: event.rewardId,
        name: "Força de Vontade",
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
    case "pocao-vida": {
      const target = units.find(
        (unit) => unit.id === event.targetId && unit.type === "hero" && unit.hp === 0,
      );
      if (!target) return;
      return units.map((unit) => (unit === target ? { ...unit, hp: 1 } : unit));
    }
  }
}
