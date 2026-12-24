// Ataques com uma nova rolagem de acerto. Efeitos de um acerto anterior,
// auras, curas e debuffs diretos não fazem uma nova rolagem.
const attackNames: Record<string, readonly string[]> = {
  eldrin: ["Raio de Fogo"],
  cedric: ["Espada Longa"],
  nyssa: ["Adagas duplas"],
  brok: ["Machado Grande"],
  theia: ["Cajado Sagrado", "Arma espiritual"],
  atlas: ["Golpe de Escudo"],
  "kael-thyr": ["Tiro ao alvo"],
  lysenda: ["Patada de urso", "Patada de tigre"],
  lysara: ["Onda Cortante"],
  "kai-tung": ["Punhos de ferro", "Golpe Atordoante"],
  echo: ["Adaga Elegante", "Solo Final"],
  thorgar: ["Martelo da Justiça"],
  morghena: ["Rajada Sombria", "Rajada Profana"],
  illithid: ["Extrair cérebro", "Espasmo Neural"],
  beholder: ["Raio da Morte"],
  nightwalker: ["Garra Apodrecida", "Dedo da Morte"],
  balor: ["Chicote Flamejante", "Espada de Fogo"],
};

export function requiresAttackRoll(unitId: string, abilityName: string) {
  const name = abilityName.split(" · ")[0];
  return attackNames[unitId]?.includes(name) ?? false;
}
