"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { rewardCatalog } from "../../src/data/rewards";
import { trapCatalog } from "../../src/data/traps";

export default function ManualPage() {
  return (
    <main className="manual-page">
      <article className="page-shell">
        <header id="inicio" className="header-banner">
          <Link className="secondary-button compact-header-button manual-back-link" href="/">
            Voltar ao menu
          </Link>
          <div className="manual-title"><h1>Dungeon Rush</h1><p>Manual de Regras</p></div>
        </header>
        <div className="manual-body">
          <div className="intro">
            <span className="dropcap">D</span>ungeon Rush é um jogo cooperativo de combate tático em
            masmorras para grupos de até 3 heróis contra 1 Mestre da Dungeon. Os jogadores precisam
            sobreviver a 5 salas para vencer; o Mestre vence se todos os heróis morrerem.
          </div>
          <nav className="rule-index" aria-label="Índice do manual">
            {["Masmorra","Sorte","Mestre","Combate","Ataques","Poções","Estados","Morte e vitória","Variantes"].map((label,i)=><a key={label} href={`#regra-${i+1}`}>{label}</a>)}
          </nav>
          <div className="columns">
            <div>
              <Section title="1. Estrutura da Masmorra">
                <p>A jornada é linear e dividida em 5 salas:</p>
                <ul>
                  <li><strong>Salas 1 e 2:</strong> heróis no nível 1.</li>
                  <li><strong>Após a Sala 2:</strong> todos sobem para o nível 2.</li>
                  <li><strong>Salas 3 e 4:</strong> dungeon avançada, nível 2.</li>
                  <li><strong>Sala 5:</strong> batalha final contra o chefe.</li>
                </ul>
              </Section>
              <Section title="2. O Teste de Sorte">
                <p>
                  Antes das salas 1 a 4, um herói rola 1d20 diante da Porta da Sorte.
                  Com dados físicos, o mestre registra o resultado. Com dados digitais, vale a primeira rolagem do grupo. O Salão do Trono tem entrada própria e não exige rolagem.
                </p>
                <p>Os valores abaixo consideram 3 heróis. Para 1 ou 2 heróis, multiplique os pontos por 1/3 ou 2/3 e arredonde para cima. Use a quantidade de heróis escolhidos no início da dungeon. Essa proporção também vale para os PV do chefe e permanece a mesma após mortes.</p>
                <LuckTable
                  title="Salas 1 e 2 (Nível 1)"
                  values={[
                    "Pacto de Sangue: o grupo escolhe um herói vivo para morrer. Avance para a próxima porta sem combate.",
                    "Sala difícil: 16 Pontos de Ameaça e 1 armadilha gratuita.",
                    "Sala difícil: 16 Pontos de Ameaça.",
                    "Sala média: 12 Pontos de Ameaça.",
                    "Sala fácil: 8 Pontos de Ameaça.",
                    "Sala fácil: 8 Pontos de Ameaça e 1 Poção disponível.",
                    "Bênção: escolher 2 Poções disponíveis e avançar sem combate.",
                  ]}
                />
                <LuckTable
                  title="Salas 3 e 4 (Nível 2)"
                  values={[
                    "Pacto de Sangue: o grupo escolhe um herói vivo para morrer. Avance para a próxima porta sem combate.",
                    "Sala difícil: 20 Pontos de Ameaça e 1 armadilha gratuita.",
                    "Sala difícil: 20 Pontos de Ameaça.",
                    "Sala média: 16 Pontos de Ameaça.",
                    "Sala fácil: 12 Pontos de Ameaça.",
                    "Sala fácil: 12 Pontos de Ameaça e 1 Poção disponível.",
                    "Bênção: escolher 2 Poções disponíveis e avançar sem combate.",
                  ]}
                />
                <div className="note-box">
                  <strong>Nota:</strong> o Deck de Poções tem cartas únicas. Quando todas as cartas forem compradas, o baú estará vazio.
                </div>
              </Section>
              <Section title="3. Regras do Mestre">
                <p>O Mestre usa Pontos de Ameaça para comprar monstros:</p>
                <ul>
                  <li>No máximo 3 monstros por sala.</li>
                  <li>Na Sala 5, o limite é de 1 Boss.</li>
                  <li>Não pode repetir monstro na mesma sala.</li>
                  <li>A ameaça total não pode ultrapassar o orçamento.</li>
                  <li>Em resultados 2 ou 3, o Mestre escolhe uma armadilha gratuita para a sala. Ela não ocupa vaga de monstro.</li>
                </ul>
                <p>Antes da iniciativa, cada herói vivo rola 1d20 contra a CD da armadilha. Com resultado igual ou maior, evita o efeito. Ajustem status e PV manualmente na batalha. Com dados virtuais, a sala aplica os efeitos e rola o dano automaticamente.</p>
                <ul>{trapCatalog.map((trap) => <li key={trap.id}>{trap.name} · CD {trap.dc} · {trap.effect}</li>)}</ul>
                <p>Cada armadilha só pode ser usada uma vez por dungeon. Se o baralho acabar, a sala continua sem armadilha.</p>
                <p>Os ataques básicos e as habilidades dos monstros estão no verso das cartas. O Lobo Terrível custa 4 pontos. O Ogro atordoa ao acertar com 15+ no dado de ataque.</p>
                <p>A Aberração reduz em 1 a CA de quem ela acerta ou de quem a acerta, até o fim da sala. O efeito acumula. Enquanto o Cultista estiver vivo, cada dano sofrido por um herói aumenta em 1.</p>
              </Section>
              <Section title="4. O Sistema de Combate">
                <p>Todos os monstros devem ser derrotados para avançar:</p>
                <ol>
                  <li>Ordene por iniciativa; em empate, heróis agem primeiro.</li>
                  <li>Aplique efeitos de início da sala.</li>
                  <li>Cada participante joga em seu turno.</li>
                </ol>
              </Section>
            </div>
            <div>
              <Section title="Economia do Turno">
                <ul>
                  <li>
                    <strong>1 Ação Normal:</strong> ataque básico ou habilidade.
                  </li>
                  <li>
                    <strong>1 Ação Bônus:</strong> limite de 1 por turno.
                  </li>
                  <li>
                    <strong>1 Reação:</strong> limite de 1 por rodada.
                  </li>
                </ul>
              </Section>
              <Section title="5. Ataques e Acertos">
                <p>
                  Não há distância. Role 1d20; se dado + bônus ≥ CA, acerta. Role o dano indicado
                  no ataque e some o bônus quando indicado. Com Vantagem/Desvantagem, role 2d20 e use o maior/menor
                  resultado.
                </p>
                <p>
                  O ícone dourado de d20 indica um teste de acerto. Role 1d20 + bônus contra a CA
                  antes de aplicar o dano e os efeitos do ataque. Em ataques contra vários alvos,
                  faça um teste para cada alvo.
                </p>
                <p>
                  Debuffs diretos, curas e efeitos automáticos não exigem acerto. Habilidades
                  usadas após um acerto aproveitam a rolagem anterior, salvo quando concedem um novo
                  ataque. Role os dados de dano ou cura indicados. Mísseis Mágicos não erram.
                </p>
                <p>
                  <strong>Regra de alvo:</strong> o Mestre deve declarar o alvo antes de rolar.
                </p>
              </Section>
              <Section title="6. Recompensas (Poções)">
                <ul>
                  <li>Uma poção só pode ser usada no turno de um herói apto a agir. Confirmar o uso consome o turno inteiro e avança a iniciativa.</li>
                  {rewardCatalog.map(potion => (
                    <li key={potion.id}>
                      <strong>{potion.name}</strong> · {potion.effect} {potion.manual}
                    </li>
                  ))}
                  <li>Poções guardadas podem ser usadas contra o chefe da Sala 5.</li>
                  <li>As poções são consumidas uma vez. Efeitos pendentes terminam ao fim da sala.</li>
                </ul>
              </Section>
              <Section title="7. Estados de Status">
                <ul>
                  <li>
                    As condições expiram quando o alvo encerra o turno. Se for a vez dele, o turno atual já conta. Na edição, marque ∞ para mantê-las até a remoção manual.
                  </li>
                  <li>
                    <strong>Atordoado:</strong> não age; ataques contra ele têm Vantagem.
                  </li>
                  <li>
                    <strong>Restrito:</strong> seus ataques têm Desvantagem e ataques contra ele têm Vantagem.
                  </li>
                  <li>
                    <strong>Vantagem:</strong> role 2d20 e use o maior resultado.
                  </li>
                  <li>
                    <strong>Desvantagem:</strong> role 2d20 e use o menor resultado. Vantagem e Desvantagem se anulam e não acumulam.
                  </li>
                </ul>
              </Section>
              <Section title="8. Morte e Vitória">
                <ul>
                  <li>Com 0 PV, o herói é removido, salvo por carta.</li>
                  <li>O Mestre vence quando todos os heróis morrem.</li>
                  <li>Os heróis vencem ao derrotar o Boss da Sala 5.</li>
                </ul>
              </Section>
              <div className="note-box">
                <strong>Limite:</strong> a formação normal é de 3 jogadores e 3 heróis. Para 2
                jogadores, use o Modo Duo; para 1, use o Modo Solo.
              </div>
            </div>
          </div>
          <section id="regra-9" className="variant-section">
            <h2>Variantes de Jogo (Modo Extra)</h2>
            <div className="variant-columns">
              <Variant title="Modo Duo (2 Heróis)">
                <p>
                  +5 PV Máximos e 1 {rewardCatalog.find(p => p.kind === "heal")?.name ?? "poção de cura"} adicional. O jogo usa 2/3 dos pontos de ameaça e dos PV do chefe, arredondando para cima.
                </p>
              </Variant>
              <Variant title="Modo Solo (1 Herói)">
                <p>
                  +15 PV Máximos, +1 em acerto/dano e 2 Ações Normais por turno. O jogo usa 1/3 dos pontos de ameaça e dos PV do chefe, arredondando para cima.
                </p>
              </Variant>
            </div>
          </section>
        </div>
      <a className="rule-top" href="#inicio">↑ Voltar ao início</a></article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={/^\d/.test(title) ? "regra-"+title.split(".")[0] : undefined} className="manual-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function Variant({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="variant-box">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
function LuckTable({ title, values }: { title: string; values: string[] }) {
  const ranges = ["1", "2 a 3", "4 a 5", "6 a 15", "16 a 17", "18 a 19", "20"];
  return (
    <div className="table-container">
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th>Dado</th>
            <th>Efeito na Sala</th>
          </tr>
        </thead>
        <tbody>
          {values.map((value, index) => (
            <tr key={ranges[index]}>
              <td>
                <strong>{ranges[index]}</strong>
              </td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
