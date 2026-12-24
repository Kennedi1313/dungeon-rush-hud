import type { AbilityGroup } from "./hero-abilities";

const profanidade = {
  name: "Profanidade · passiva",
  text: "Imune a Atordoado. No início da sala, cada herói testa 1d20 (CD 10). Na falha, seus ataques têm Desvantagem durante os próximos 4 turnos dele.",
};

const assinatura = "Cada herói testa 1d20 (CD 10). Na falha, sofre 2d12 + bônus de dano e recebe Desvantagem nos ataques durante os próximos 4 turnos dele. Disponível a partir do quarto turno do boss, com recarga de 4 turnos.";

export const bossAbilities: Record<string, AbilityGroup[]> = {
  illithid: [{ title: "Habilidades", abilities: [
    { name: "Domínio Psíquico · passiva", text: "Sempre que um herói usa uma habilidade ativa, sofre 1d4 de dano." },
    { name: "Extrair cérebro", text: "Causa 1d12 + bônus de dano. Se o alvo estiver Atordoado, causa mais 1d6 de dano." },
    { name: "Espasmo Neural · ação bônus", text: "Causa 1d12 + bônus de dano. O alvo atingido fica Atordoado até o fim do próximo turno dele." },
    { name: "Explosão Psíquica", text: assinatura },
    profanidade,
  ] }],
  beholder: [{ title: "Habilidades", abilities: [
    { name: "Olho Vigilante · passiva", text: "Quando um inimigo errar um ataque contra o Beholder, sofre 1d4 de dano." },
    { name: "Raio da Morte", text: "Causa 1d12 + bônus de dano a um alvo." },
    { name: "Raios Aleatórios · ação bônus", text: "Role 1d4 para definir o raio contra 1 alvo. Nenhum raio erra. Causa 1d12 + bônus de dano. 1: apenas dano; 2: Desvantagem nos ataques; 3: Restrito; 4: Atordoado. Os efeitos duram até o fim do próximo turno do alvo." },
    { name: "Olho do Abismo", text: assinatura },
    profanidade,
  ] }],
  nightwalker: [{ title: "Habilidades", abilities: [
    { name: "Aura de Aniquilação · passiva", text: "No início do turno do Nightwalker, causa 1d4 de dano a todos os inimigos." },
    { name: "Dedo da Morte", text: "Causa 1d12 + bônus de dano. Após aplicar o dano, o Nightwalker recupera 1d6 PV se o ataque acertou." },
    { name: "Garra Apodrecida · ação bônus", text: "Causa 1d12 + bônus de dano. O alvo atingido fica Restrito até o fim do próximo turno dele." },
    { name: "Eclipse Mortal", text: assinatura },
    profanidade,
  ] }],
  balor: [{ title: "Habilidades", abilities: [
    { name: "Aura de Fogo · passiva", text: "Quando um inimigo causar dano ao Balor, sofre 1d4 de dano." },
    { name: "Espada de Fogo", text: "Causa 1d12 + bônus de dano. Se rolar 18+, cause dano crítico." },
    { name: "Chicote Flamejante · ação bônus", text: "Causa 1d12 + bônus de dano. O alvo atingido fica Restrito até o fim do próximo turno dele." },
    { name: "Investida Infernal", text: assinatura },
    profanidade,
  ] }],
};
