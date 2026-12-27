export const ROOM_COUNT = 5;
export const BOSS_ROOM = ROOM_COUNT;

export function roomLevel(room: number): 1 | 2 {
  return room <= 2 ? 1 : 2;
}

export function isBossRoom(room: number) {
  return room === BOSS_ROOM;
}

export function scaleForParty(value: number, heroes: number) {
  return Math.ceil((value * Math.max(1, Math.min(3, heroes))) / 3);
}

export function threatBudgets(room: number, heroes = 3): readonly [number, number, number] {
  const base: readonly [number, number, number] =
    roomLevel(room) === 1 ? [16, 12, 8] : [20, 16, 12];
  const scale = (points: number) => scaleForParty(points, heroes);
  return [scale(base[0]), scale(base[1]), scale(base[2])];
}

export function defaultThreatBudget(room: number, heroes = 3) {
  return threatBudgets(room, heroes)[1];
}

export function doorThreatTier(roll: number): 0 | 1 | 2 | null {
  if (roll >= 2 && roll <= 5) return 0;
  if (roll >= 6 && roll <= 15) return 1;
  if (roll >= 16 && roll <= 19) return 2;
  return null;
}

export function hasFreeTrap(roll?: number) {
  return roll === 2 || roll === 3;
}

export function doorEffect(roll?: number) {
  if (roll === 1) return "pact";
  if (roll === 20) return "blessing";
  if (roll === 18 || roll === 19) return "chest";
  if (hasFreeTrap(roll)) return "trap";
  const tier = doorThreatTier(roll ?? 0);
  return tier === null ? undefined : (["high", "medium", "low"] as const)[tier];
}
