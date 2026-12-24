import type { Combatant } from "./types";
import { advanceMarkerDurations } from "./combat-markers";
import { expiresByDefault } from "./statuses";
import type { StatusName } from "./types";
import { markerIconLabels, type MarkerIcon } from "./combat-markers";

export type BattleTurn = { combatantId: string; round: number };
export type TurnNoticeEntry = {
  combatantId: string; name: string; kind: "expired" | "stunned" | "marker";
  status?: StatusName; markerLabel?: string; markerIcon?: MarkerIcon; remaining?: number;
};
export type TurnNotice = { id: string; entries: TurnNoticeEntry[] };

export function turnChangeNotice(before: Combatant[], after: Combatant[], next?: BattleTurn): TurnNotice | undefined {
  if (!next) return undefined;
  const entries: TurnNoticeEntry[] = [];
  for (const unit of before) {
    const updated = after.find((entry) => entry.id === unit.id);
    if (!updated) continue;
    for (const status of unit.statuses.filter((value) => !updated.statuses.includes(value))) {
      entries.push({ combatantId: unit.id, name: unit.name, kind: "expired", status });
    }
    for (const marker of unit.markers ?? []) {
      if (marker.kind !== "duration") continue;
      const updatedMarker = updated.markers?.find((entry) => entry.id === marker.id);
      if (updatedMarker && updatedMarker.value === marker.value) continue;
      entries.push({ combatantId: unit.id, name: unit.name, kind: "marker", markerIcon: marker.icon,
        markerLabel: marker.name || markerIconLabels[marker.icon], remaining: updatedMarker?.value ?? 0 });
    }
  }
  const incoming = after.find((unit) => unit.id === next.combatantId);
  if (incoming?.statuses.includes("Atordoado")) {
    entries.push({ combatantId: incoming.id, name: incoming.name, kind: "stunned", status: "Atordoado" });
  }
  return entries.length ? { id: `${next.round}:${next.combatantId}`, entries } : undefined;
}

export function currentBattleTurn(turn: BattleTurn | undefined, units: Combatant[]): BattleTurn | undefined {
  if (turn && units.some((unit) => unit.id === turn.combatantId)) return turn;
  const first = units.find((unit) => unit.hp > 0);
  return first ? { combatantId: first.id, round: 1 } : undefined;
}

export function potionUser(turn: BattleTurn | undefined, units: Combatant[]): Combatant | undefined {
  const current = currentBattleTurn(turn, units);
  const unit = units.find((entry) => entry.id === current?.combatantId);
  return unit?.type === "hero" && unit.hp > 0 && !unit.statuses.includes("Atordoado") ? unit : undefined;
}

// O próximo turno do alvo pode estar na rodada atual ou na seguinte.
export function nextTargetTurnRound(turn: BattleTurn | undefined, units: Combatant[], targetId: string, includeCurrent = false): number {
  const current = currentBattleTurn(turn, units);
  if (!current) return 1;
  const currentIndex = units.findIndex((unit) => unit.id === current.combatantId);
  const targetIndex = units.findIndex((unit) => unit.id === targetId);
  return current.round + (targetIndex < currentIndex || (!includeCurrent && targetIndex === currentIndex) ? 1 : 0);
}

function finishStatuses(unit: Combatant, round: number): Combatant {
  const expired = unit.statuses.filter((status) => {
    const expiry = unit.statusExpiry?.[status];
    return expiry === undefined ? expiresByDefault(status) : expiry !== null && expiry <= round;
  });
  if (!expired.length) return unit;
  const statusExpiry = { ...unit.statusExpiry };
  expired.forEach((status: StatusName) => delete statusExpiry[status]);
  return { ...unit, statuses: unit.statuses.filter((status) => !expired.includes(status)), statusExpiry };
}

export function advanceBattleTurn(turn: BattleTurn | undefined, units: Combatant[]) {
  const current = currentBattleTurn(turn, units);
  if (!current) return { turn: undefined, units };
  const index = units.findIndex((unit) => unit.id === current.combatantId);
  const nextUnits = units.map((unit) => unit.id === current.combatantId
    ? finishStatuses({ ...unit, markers: advanceMarkerDurations(unit.markers ?? []) }, current.round) : unit);
  for (let step = 1; step <= units.length; step++) {
    const nextIndex = (index + step) % units.length;
    if (units[nextIndex].hp > 0) return {
      turn: { combatantId: units[nextIndex].id, round: current.round + (index + step >= units.length ? 1 : 0) },
      units: nextUnits,
    };
  }
  return { turn: undefined, units: nextUnits };
}
