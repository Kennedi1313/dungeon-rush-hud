import { trapById, trapCatalog } from "../data/traps";
import type { AppState, TrapId } from "./types";
import { BOSS_ROOM, hasFreeTrap } from "./dungeon";

export function availableTraps(spent: readonly TrapId[] = []) {
  return trapCatalog.filter((trap) => !spent.includes(trap.id));
}

export function trapReady(state: AppState): boolean {
  const game = state.game;
  if (!game || game.currentRoom === BOSS_ROOM || !hasFreeTrap(game.doorChallenge?.roll)) return true;
  const available = availableTraps(game.spentTrapIds);
  if (!available.length) return true;
  return Boolean(trapById(state.roomTrap?.id) && available.some((trap) => trap.id === state.roomTrap?.id));
}
