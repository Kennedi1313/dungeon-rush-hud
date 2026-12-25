import type { StatusName, TrapId } from "../domain/types";

export type Trap = {
  id: TrapId;
  name: string;
  dc: number;
  effect: string;
  statuses: StatusName[];
  damageDie?: number;
};

export const trapCatalog: Trap[] = [
  { id: "gargula", name: "Gárgula do Terror", dc: 10,
    effect: "O herói fica Atordoado até o fim do próximo turno dele.", statuses: ["Atordoado"] },
  { id: "vinhas", name: "Vinhas", dc: 12,
    effect: "O herói fica Restrito até o fim do próximo turno do herói.", statuses: ["Restrito"] },
  { id: "blackout", name: "Blackout", dc: 14,
    effect: "Desvantagem nos ataques até o fim do próximo turno do herói.",
    statuses: ["Desvantagem"] },
  { id: "pitfall", name: "Pitfall", dc: 14,
    effect: "1d8 de dano.", statuses: [], damageDie: 8 },
];

export function trapById(id?: TrapId) {
  return trapCatalog.find((trap) => trap.id === id);
}
