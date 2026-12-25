import { heroAbilities } from "./hero-abilities";

// Ataques com uma nova rolagem de acerto. Efeitos de um acerto anterior,
// auras, curas e debuffs diretos não fazem uma nova rolagem.
const attackNames: Record<string, readonly string[]> = {
  illithid: ["Extrair cérebro", "Espasmo Neural"],
  beholder: ["Raio da Morte"],
  nightwalker: ["Garra Apodrecida", "Dedo da Morte"],
  balor: ["Chicote Flamejante", "Espada de Fogo"],
};

export function requiresAttackRoll(unitId: string, abilityName: string) {
  const name = abilityName.split(" · ")[0];
  const groups = heroAbilities[unitId];
  if (groups) return groups.some(group => group.abilities.some(ability =>
    ability.attackRoll && ability.name.split(" · ")[0] === name));
  return attackNames[unitId]?.includes(name) ?? false;
}
