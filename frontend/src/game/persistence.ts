import type { AppState } from "../domain/types";
import { normalizeStatuses } from "../domain/statuses";

export const STORAGE_KEY = "dungeon-rush-state-v2";

export function readPersistedState(storage: Storage): AppState | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isAppState(value)) return null;
    const normalizeUnit = <T extends { statuses: string[] }>(unit: T) => ({
      ...unit, statuses: normalizeStatuses(unit.statuses ?? []),
    });
    return {
      ...value,
      combatants: value.combatants.map(normalizeUnit),
      ui: { ...value.ui, modalDraft: value.ui.modalDraft ? normalizeUnit(value.ui.modalDraft) : null },
      game: value.game ? {
        ...value.game,
        combatants: (value.game.combatants ?? []).map(normalizeUnit),
        heroProgress: Object.fromEntries(Object.entries(value.game.heroProgress ?? {}).map(
          ([id, progress]) => [id, normalizeUnit(progress)],
        )),
      } : null,
    };
  } catch {
    return null;
  }
}

export function writePersistedState(storage: Storage, state: AppState) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AppState>;
  return Boolean(
    (!candidate.game || (Number.isInteger(candidate.game.currentRoom) && candidate.game.currentRoom >= 1 && candidate.game.currentRoom <= 5)) &&
    candidate.ui &&
    typeof candidate.ui === "object" &&
    Array.isArray(candidate.selectedHeroIds) &&
    Array.isArray(candidate.selectedMonsterIds) &&
    Array.isArray(candidate.combatants),
  );
}
