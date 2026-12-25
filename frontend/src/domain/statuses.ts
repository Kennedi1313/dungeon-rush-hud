import type { StatusName } from "./types";

export const statuses: StatusName[] = ["Atordoado", "Restrito", "Vantagem", "Desvantagem"];

export const statusDescriptions: Record<StatusName, string> = {
  Atordoado: "Não pode agir. Ataques contra ele têm Vantagem.",
  Restrito: "Seus ataques têm Desvantagem. Ataques contra ele têm Vantagem.",
  Vantagem: "Role 2d20 e use o maior resultado.",
  Desvantagem: "Role 2d20 e use o menor resultado.",
};

export function expiresByDefault(status: StatusName) {
  return statuses.includes(status);
}

// Saved games and older room responses may still contain the former name.
export function normalizeStatuses(values: readonly string[]): StatusName[] {
  return [...new Set(values.map((value) => value === "Inspiração" ? "Vantagem" : value === "Amedrontado" ? "Desvantagem" : value))]
    .filter((value): value is StatusName => statuses.includes(value as StatusName));
}
