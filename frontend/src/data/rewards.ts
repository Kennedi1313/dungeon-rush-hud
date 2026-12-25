import type { Reward } from "../domain/types";

export const rewardCatalog: Reward[] = [
  {
    id: "pocao-cura",
    name: "Poção de Cura",
    type: "item",
    category: "recompensa",
    effect: "Cura 2d8 PV de cada herói vivo.",
  },
  {
    id: "sorte-liquida",
    name: "Sorte Líquida",
    type: "item",
    category: "recompensa",
    effect: "O próximo ataque de cada herói nesta sala recebe Vantagem.",
  },
  {
    id: "forca-de-vontade",
    name: "Força de Vontade",
    type: "item",
    category: "recompensa",
    effect: "Uma vez nesta sala, cada herói que chegar a 0 PV permanece com 1 PV.",
  },
  {
    id: "pocao-vida",
    name: "Poção da Vida",
    type: "item",
    category: "recompensa",
    effect: "Revive 1 herói morto nesta dungeon com 1 PV e o coloca na sala atual.",
  },
];

// Fora do baralho ativo. Mantida para consulta e possível retorno.
export const archivedRewards: Reward[] = [
  {
    id: "pocao-mana",
    name: "Poção de Mana",
    type: "item",
    category: "recompensa",
    effect: "Cada herói recupera 1 uso de uma habilidade limitada por sala ou 1 Ki, até o máximo original.",
  },
];
