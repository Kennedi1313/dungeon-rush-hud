export type AbilityTiming = "action" | "bonus" | "reaction" | "passive";

export function abilityMarkers(title: string) {
  const normalized = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const timing: AbilityTiming[] = [];
  if (normalized.includes("acao bonus")) timing.push("bonus");
  if (normalized.includes("reacao")) timing.push("reaction");
  if (normalized.includes("passiva")) timing.push("passive");
  const room = normalized.match(/(\d+)x?\s+por sala/);
  const ki = normalized.match(/(\d+)\s+ki\b/);
  const kiPool = /^ki\b/i.test(title);
  const name = title.split(" · ")[0]
    .replace(/\s*\((?:passiva|reação|ação bônus)\)/gi, "").trim();
  return {
    name,
    timing,
    perRoom: room && !kiPool ? Number(room[1]) : undefined,
    ki: ki ? Number(ki[1]) : kiPool && room ? Number(room[1]) : undefined,
    kiPool,
  };
}
