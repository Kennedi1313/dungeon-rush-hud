import type { Reward } from "../domain/types";
import catalog from "./catalog.generated.json";

export type Potion = Reward & { archived?: boolean; manual?: string } & (
    | { kind: "heal"; dice: number; sides: number }
    | { kind: "revive"; hp: number }
    | { kind: "advantage" | "will" | "mana" }
  );

const potions = catalog.potions.map((sheet) => ({
  ...sheet,
  type: "item",
  category: "recompensa",
})) as Potion[];

export const rewardCatalog = potions.filter((p) => !p.archived);
export const archivedRewards = potions.filter((p) => p.archived);
export const potionById = (id: string) => potions.find((p) => p.id === id);
