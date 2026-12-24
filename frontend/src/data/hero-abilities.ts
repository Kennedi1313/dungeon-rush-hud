export type CardAbility = { name: string; text: string; attackRoll?: boolean };
export type AbilityGroup = { title: string; abilities: CardAbility[] };

function level(title: string, entries: [string, string][]): AbilityGroup {
  return { title, abilities: entries.map(([name, text]) => ({ name, text })) };
}

// Textos das cartas de herói, organizados por nível.
export const heroAbilities: Record<string, AbilityGroup[]> = {
  eldrin: [
    level("Nível 1 · Evocador", [
      ["Raio de Fogo", "Causa 1d10 + bônus."],
      ["Amarras mágicas · 2x por sala", "Um inimigo fica Restrito até o fim do próximo turno do alvo."],
      ["Escudo · reação · 1x por sala", "Quando um inimigo declarar ataque contra você, receba +5 CA até o fim do ataque."],
      ["Mísseis Mágicos · 2x por sala", "Causa 2d6 + bônus de dano. Não erra."],
    ]),
    level("Nível 2 · Primor Arcano", [
      ["Imobilizar criatura · 1x por sala", "Um inimigo fica Atordoado até o fim do próximo turno do alvo."],
      ["Borrão · reação · 1x por sala", "Quando um inimigo declarar ataque contra você, ele ataca com Desvantagem."],
    ]),
  ],
  cedric: [
    level("Nível 1 · Duelista", [
      ["Espada Longa", "Causa 1d8 + bônus."],
      ["Ataque Preciso · ação bônus · 2x por sala", "Realize um ataque básico com Vantagem."],
      ["Manobra de Combate · ação bônus · 2x por sala", "Após acertar um ataque, escolha Golpe Desarmante (o alvo fica Restrito até o fim do próximo turno do alvo) ou Golpe Violento (+1d8 de dano)."],
      ["Golpe de Comando · ação bônus · 1x por sala", "Escolha um aliado. Ele ganha imediatamente um turno extra."],
    ]),
    level("Nível 2 · Mestre de Guerra", [
      ["Ataque Extra · ação bônus · 2x por sala", "Após atacar, realize mais um ataque básico contra o mesmo inimigo."],
      ["Ripostar · reação · 2x por sala", "Quando um inimigo declarar ataque contra Cedric, anule o ataque e cause 1d8 de dano contra ele."],
    ]),
  ],
  nyssa: [
    level("Nível 1 · Trapaceira", [
      ["Adagas duplas", "Causa 2d6 + bônus."],
      ["Ataque Furtivo · passiva", "+1d6 de dano se estiver em Vantagem."],
      ["Astúcia assassina · passiva", "Seus ataques contra inimigos com Desvantagem nos ataques têm Vantagem."],
      ["Traiçoeira · reação · 2x por sala", "Quando um inimigo causar dano a Nyssa com um ataque, cause 1d6 de dano a ele."],
    ]),
    level("Nível 2 · Mobilidade Sombria", [
      ["Ação ardilosa: Esconder · ação bônus · 2x por sala", "Receba Vantagem no próximo ataque. Até atacar, inimigos têm Desvantagem ao atacar você."],
      ["Golpe Fatal · passiva", "Se rolar 18+ no ataque, cause dano crítico."],
    ]),
  ],
  brok: [
    level("Nível 1 · Força Bruta", [
      ["Machado Grande", "Causa 1d12 + bônus."],
      ["Fúria · ação bônus · 1x por sala", "+3 de dano durante 3 turnos."],
      ["Ataque Imprudente · ação bônus · 3x por sala", "Seu próximo ataque tem Vantagem. O próximo ataque contra você também tem Vantagem."],
    ]),
    level("Nível 2 · Carniceiro de Masmorras", [
      ["Ataque Extra · ação bônus · 3x por sala", "Após atacar, realize mais um ataque básico contra o mesmo inimigo."],
      ["Ímpeto Selvagem · reação · 1x por sala", "Quando um inimigo causar dano a um aliado com um ataque, cause 1d12 de dano ao atacante."],
    ]),
  ],
  theia: [
    level("Nível 1 · Iluminada", [
      ["Cajado Sagrado", "Causa 1d6 + bônus."],
      ["Cura Divina · 3x por sala", "Cure 1 aliado em 1d6 + bônus."],
      ["Bênção da Deusa · reação · 1x por sala", "Quando um aliado receber um efeito negativo, remova esse efeito."],
      ["Escudo da Fé · reação · 2x por sala", "Quando um inimigo declarar um ataque, esse ataque é realizado com Desvantagem."],
    ]),
    level("Nível 2 · Bênção Maior", [
      ["Canalizar Divindade · 1x por sala", "Cura 1d8 + bônus a todos os aliados."],
      ["Arma espiritual · 2x por sala", "Conjure uma Espada Espiritual que causa 1d8 + bônus de dano a um alvo."],
      ["Ressurreição · 1x por sala", "Escolha 1 aliado derrotado na sala atual. Ele retorna com 1 PV e recebe Vantagem nos ataques até o fim do próximo turno do alvo."],
    ]),
  ],
  atlas: [
    level("Nível 1 · Linha de Frente", [
      ["Golpe de Escudo", "Causa 1d6 + bônus."],
      ["Interceptar · reação · 2x por sala", "Quando um inimigo declarar ataque contra um aliado, receba esse ataque no lugar dele."],
      ["Proteção · reação · 2x por sala", "Quando um inimigo declarar ataque contra um aliado, aumente a CA do aliado em 5 até o fim desse ataque."],
      ["Chamado desafiante · ação bônus · 2x por sala", "Escolha 1 inimigo. Até o fim do próximo turno dele, ataques contra aliados recebem Desvantagem."],
    ]),
    level("Nível 2 · Muralha Inabalável", [
      ["Fique atrás de Atlas · 3x por sala", "Até o início do próximo turno de Atlas, todos os inimigos devem atacá-lo. Nesse período, Atlas não pode atacar nem usar outras habilidades."],
    ]),
  ],
  "kael-thyr": [
    level("Nível 1 · Atirador", [
      ["Tiro ao alvo", "Causa 1d6 + bônus."],
      ["Marca do Caçador · ação bônus · 1x por sala", "Escolha 1 inimigo. Até o fim da sala, seus ataques contra ele causam +1d6 de dano."],
      ["Tiro cuidadoso · passiva", "Uma vez por turno, pode rerrolar um dado de dano ou um dado de ataque que tenha resultado em erro."],
    ]),
    level("Nível 2 · Precisão Mortal", [
      ["Rajada de Flechas · ação bônus · 1x por sala", "Realize até 3 ataques básicos neste turno, cada um contra um alvo diferente."],
      ["Disparo Preciso · ação bônus · 2x por sala", "Seu próximo ataque é realizado com Vantagem."],
    ]),
  ],
  lysenda: [
    level("Nível 1 · Forma Urso", [
      ["Patada de urso", "Causa 1d6 + bônus. Se o dado de ataque for 12 ou mais, o alvo fica Atordoado até o fim do próximo turno do alvo."],
      ["Pele de urso · passiva", "CA +2."],
      ["Rugido de urso · ação bônus · 2x por sala", "Causa 1d6 + bônus de dano a um inimigo e o alvo recebe Desvantagem nos ataques até o fim do próximo turno do alvo. Não erra."],
    ]),
    level("Nível 2 · Forma Tigre", [
      ["Forma Selvagem · ação bônus · 2x por sala", "Pode trocar entre Forma Urso e Forma Tigre."],
      ["Patada de tigre", "Causa 1d12 + bônus."],
      ["Pele de tigre · passiva", "Bônus +1."],
      ["Instinto predador · reação · 1x por sala", "Quando um inimigo causar dano a Lysenda, realize uma Patada contra ele."],
    ]),
  ],
  lysara: [
    level("Nível 1 · Chamado das Águas", [
      ["Onda Cortante", "Causa 1d6 + bônus."],
      ["Metamagia · ação bônus · 3x por sala", "Ao usar Onda Cortante, escolha Onda Potente (+1d6 de dano) ou Onda Gêmea (ataque também um segundo inimigo)."],
      ["Canto Hipnótico · 2x por sala", "Um inimigo fica Atordoado até o fim do próximo turno do alvo."],
      ["Correnteza · reação · 2x por sala", "Quando um inimigo declarar ataque contra Lysara, o ataque é realizado com Desvantagem."],
    ]),
    level("Nível 2 · Forma Verdadeira", [
      ["Inundação · 1x por sala", "Durante 5 turnos, Lysara assume sua forma de sereia, recebe +2 CA e ataca com Vantagem."],
      ["Controle das Marés · 1x por sala", "Enquanto estiver na Inundação, escolha um inimigo. O alvo fica Restrito enquanto a Inundação durar."],
    ]),
  ],
  "kai-tung": [
    level("Nível 1 · Corpo Ágil", [
      ["Punhos de ferro", "Causa 1d8 + bônus."],
      ["Ki · passiva · 4 por sala", "Algumas habilidades consomem Ki."],
      ["Rajada de Golpes · ação bônus · 1 Ki", "Após usar Punhos de Ferro, realize outro ataque básico contra o mesmo inimigo."],
      ["Desviar Golpe · reação · 1 Ki", "Quando um inimigo acertar um ataque contra Kai Tung, reduza o dano recebido em 1d6."],
    ]),
    level("Nível 2 · Mestre da Evasão", [
      ["Golpe Atordoante · 1 Ki", "Faça um ataque com Punhos de Ferro (1d8 + bônus). Se acertar, o alvo fica Atordoado até o fim do próximo turno do alvo."],
      ["Passo do Vento · ação bônus · 1 Ki", "Receba +5 CA até o início do seu próximo turno."],
      ["Meditação · ação bônus · 1x por sala", "Recupera 2 Ki."],
    ]),
  ],
  echo: [
    level("Nível 1 · Canções do Caos", [
      ["Adaga Elegante", "Causa 1d6 + bônus."],
      ["Inspiração Bárdica · ação bônus · 2x por sala", "Escolha um aliado. O próximo ataque dele tem Vantagem."],
      ["Riso Descontrolado · 2x por sala", "Escolha um inimigo. O alvo fica Atordoado até o fim do próximo turno do alvo."],
      ["Palavras cortantes · reação · 2x por sala", "Quando um inimigo declarar um ataque, ele é realizado com Desvantagem."],
    ]),
    level("Nível 2 · Maestro da Confusão", [
      ["Dança Caótica · reação · 2x por sala", "Quando um aliado causar dano a um inimigo, cause 1d6 de dano ao mesmo inimigo."],
      ["Solo Final · 2x por sala", "Causa 1d12 + bônus de dano a um inimigo. O alvo fica Restrito até o fim do próximo turno do alvo."],
    ]),
  ],
  thorgar: [
    level("Nível 1 · Escudo Sagrado", [
      ["Martelo da Justiça", "Causa 1d8 + bônus."],
      ["Imposição das Mãos · 1x por sala", "Cura 1 aliado em 1d6 + bônus."],
      ["Marca do Desafio · 1x por sala", "Escolha 1 inimigo. Enquanto Thorgar estiver vivo, ataques desse inimigo contra aliados recebem Desvantagem."],
      ["Intervenção · reação · 2x por sala", "Quando um inimigo declarar ataque contra um aliado, Thorgar recebe esse ataque no lugar dele."],
    ]),
    level("Nível 2 · Juramento Eterno", [
      ["Golpe Divino · ação bônus · 3x por sala", "Após acertar Martelo da Justiça, cause +1d8 de dano extra."],
      ["Aura de Coragem · ação bônus · 1x por sala", "Escolha um aliado. Os ataques do aliado têm Vantagem até o fim do próximo turno do aliado."],
      ["Inquebrável · reação · 1x por sala", "Ao chegar em 0 PV, permanece com 1 PV."],
    ]),
  ],
  morghena: [
    level("Nível 1 · Marca do Abismo", [
      ["Rajada Sombria", "Causa 1d10 + bônus. Se o dado de ataque for 12 ou mais, o alvo recebe Desvantagem nos ataques até o fim do próximo turno do alvo."],
      ["Drenar Essência · ação bônus · 2x por sala", "Após acertar um ataque, recupere PV igual à metade do dano causado."],
      ["Pacto Retaliador · reação · 2x por sala", "Quando um inimigo causar dano a Morghena com um ataque, cause o mesmo dano ao atacante."],
      ["Pacto Sombrio · passiva", "Morghena é imune a efeitos que impõem Desvantagem nos ataques."],
    ]),
    level("Nível 2 · Vozes do Pacto", [
      ["Maldição Hex · 1x por sala", "Escolha 1 inimigo. Até o fim da sala, ele sofre +1d6 de dano de todos os ataques."],
      ["Rajada Profana · 2x por sala", "Causa 2d8 + bônus de dano a um inimigo. O alvo atingido recebe Desvantagem nos ataques até o fim do próximo turno do alvo."],
    ]),
  ],
};
