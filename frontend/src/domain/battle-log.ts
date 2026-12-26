import type { Combatant, GameState } from "./types";
import { markerIconLabels, type CombatMarker } from "./combat-markers";

export function logBattle(game: GameState, text: string) {
  if (!text) return game.history;
  return [
    ...(game.history ?? []),
    {
      type: "battle",
      room: game.currentRoom,
      createdAt: new Date().toISOString(),
      payload: { text },
    },
  ].slice(-120);
}
export function battleLines(game?: GameState | null) {
  return (game?.history ?? [])
    .filter((e) => e.type === "battle" && e.room === game?.currentRoom)
    .slice(-40)
    .reverse()
    .map((e) => String(e.payload?.text ?? ""));
}
function markerText(m: CombatMarker) {
  return (m.name || markerIconLabels[m.icon]) + " " + (m.value ?? "∞");
}
export function editSummary(before: Combatant, after: Combatant) {
  const changes: string[] = [];
  if (before.hp !== after.hp) changes.push(before.hp + " → " + after.hp + " PV");
  if (before.ac !== after.ac) changes.push("CA " + before.ac + " → " + after.ac);
  for (const s of before.statuses) if (!after.statuses.includes(s)) changes.push("−" + s);
  for (const s of after.statuses)
    if (
      !before.statuses.includes(s) ||
      (before.statusExpiry?.[s] === null) !== (after.statusExpiry?.[s] === null)
    )
      changes.push("+" + s + (after.statusExpiry?.[s] === null ? " ∞" : ""));
  for (const m of before.markers ?? [])
    if (!after.markers?.some((x) => x.id === m.id)) changes.push("−" + markerText(m));
  for (const m of after.markers ?? []) {
    const old = before.markers?.find(x => x.id === m.id);
    if (!old) changes.push("+" + markerText(m));
    else if (m.kind === "counter" && old.value !== m.value)
      changes.push(markerText(old) + " → " + m.value);
  }
  return changes.length ? [before.name, ...changes].join(" · ") : "";
}
