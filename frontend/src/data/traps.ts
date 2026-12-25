import type { StatusName, TrapId } from "../domain/types";
import catalog from "./catalog.generated.json";

export type Trap = {
  id: TrapId;
  name: string;
  dc: number;
  effect: string;
  statuses: StatusName[];
  damageDie?: number;
};

export const trapCatalog = Object.values(catalog.traps) as Trap[];

export function trapById(id?: TrapId) {
  return trapCatalog.find((trap) => trap.id === id);
}
