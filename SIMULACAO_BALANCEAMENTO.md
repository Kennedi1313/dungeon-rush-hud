# Simulação de balanceamento

**Estudo histórico.** As sugestões do usuário foram aplicadas às cartas depois destes testes. Os resultados e scripts de estudo abaixo representam as regras anteriores e precisam ser atualizados antes de medir o novo conjunto.

## Resultado

Foram simulados 432.000 combates, em 540 cenários de 800 repetições. O arquivo [de resultados](tools/results/tactics-study.json) contém composições, custos, métricas e contagens de habilidades. Os testes usam oito equipes de três heróis, duas composições de monstros por faixa e nível, além de variações de regras e condições.

**Minha recomendação é revisar a composição dos encontros antes de mexer em todos os custos.** O mesmo teto produz resultados muito diferentes conforme os monstros e a equipe. O nível 2 mostrou inclusive encontros médios mais perigosos que os difíceis escolhidos. Os números abaixo são propostas para teste. Os valores do HUD permanecem iguais.

## Como ler

“Caído” é a porcentagem de combates terminados com pelo menos um herói a 0 PV. “Derrota” é a porcentagem em que todos terminaram a 0 PV. São médias simples entre equipes e encontros de cada linha, com PV inicial cheio, Mestre concentrando ataques e bônus de ataque dos monstros +0. Não são probabilidades de perder a dungeon inteira.

| Nível | Encontros | Pontos gastos | Caído | Derrota | Rodadas |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | Fácil atual | 9 | 6,0% | 0,1% | 4,3 |
| 1 | Média atual | 13 | 24,0% | 3,7% | 6,5 |
| 1 | Difícil atual | 15 e 18 | 56,8% | 16,1% | 9,6 |
| 1 | Fácil de teste | 7 | 2,4% | 0,0% | 4,3 |
| 1 | Média de teste | 9 | 9,4% | 0,1% | 5,2 |
| 1 | Difícil de teste | 12 | 23,4% | 3,1% | 6,7 |
| 2 | Fácil atual | 12 | 6,2% | 0,2% | 4,8 |
| 2 | Média atual | 16 | 22,9% | 3,5% | 7,1 |
| 2 | Difícil atual | 19 e 20 | 18,0% | 2,3% | 6,1 |
| 2 | Fácil de teste | 10 | 4,7% | 0,1% | 4,9 |
| 2 | Média de teste | 14 | 22,3% | 2,8% | 6,7 |
| 2 | Difícil de teste | 17 e 18 | 27,2% | 4,4% | 7,3 |

O difícil atual do nível 2 ficou abaixo da média em parte pelo peso do Cultista nas composições escolhidas e pela diferença de perfis. É um sinal para testar grupos específicos antes de adotar uma tabela de tetos.

## Encontros para testar

| Nível | Fácil | Média | Difícil |
| --- | --- | --- | --- |
| 1 | Rato Gigante + Esqueleto + Orc (7) | Lobo Terrível + Esqueleto + Orc (9) | Lobo Terrível + Orc + Ogro (12) |
| 2 | Goblin + Lobo Terrível + Ogro (10) | Lobo Terrível + Ogro + Demônio Menor (14) | Cavaleiro Negro + Demônio Menor + Ogro (18) |

As demais composições estão em `ENCOUNTERS` em `tools/simulate_tactics.py`. No nível 1, testar 7/9/12 ajuda a medir uma progressão mais suave. Para uma mesa forte, subir gradualmente o médio e o difícil em 1–2 pontos após testar. No nível 2, começar pelos exemplos e conferir a interação do Ogro com o Demônio antes de fixar 10/14/18. Esses valores são referências de teste, sem garantia para qualquer combinação.

Atlas + Brok + Thorgar no difícil de teste teve pelo menos um caído em 21,8% no nível 1 e 22,0% no nível 2. Cedric + Brok + Thorgar teve 9,7% e 1,4%. Lysenda + Echo + Atlas teve 69,3% e 81,1%. A grande diferença recomenda revisar a capacidade de eliminar inimigos dessa última formação e conferir as decisões do simulador com a mesa.

## Habilidades e status

Experimentos isolados, comparados com os mesmos encontros e equipes. A coluna é a média de caídos nos encontros testados para cada variante.

| Experimento | Base | Variante |
| --- | ---: | ---: |
| Proteção contra Atordoado repetido | 20,6% | 22,3% |
| Resistência a Atordoado com 12+ no d20 | 20,6% | 22,9% |
| Comando de Cedric vira um ataque básico | 14,2% | 15,9% |
| Ataque Extra de Brok limitado a 2 usos por sala | 8,6% | 9,4% |
| Golpe Divino de Thorgar limitado a 2 usos por sala | 8,6% | 9,1% |

As diferenças pequenas não justificam nerfs gerais. Eu manteria Brok e Thorgar por enquanto. Para Cedric, vale observar quais turnos extras ele concede e quantas habilidades esses turnos permitem gastar. Se houver uma sequência que encerre a sala antes de os monstros agirem, testar a versão de um ataque básico. Para Atordoado, medir primeiro quantos turnos consecutivos o mesmo alvo perde; reservar resistência ou imunidade curta para cadeias frequentes. Restrito e Desvantagem já são status distintos, com seus próprios efeitos.

## Armadilhas

No subconjunto de sensibilidade, o Blackout revisado levou de 23,8% a 26,0% de caídos. Pitfall levou a 32,1%. O dano direto de Pitfall merece atenção quando o grupo já entra ferido. Os testes são de um combate isolado, com a armadilha já escolhida. Blackout aplica apenas Desvantagem até o fim do próximo turno do herói que falhar.

## Limitações

O simulador usa políticas heurísticas para escolher alvos, habilidades, cura e reações. Os tempos de habilidades ambíguas foram interpretados para permitir a execução. Bônus de ataque dos monstros +0 é uma hipótese, e +2 foi testado separadamente. A política não representa todas as combinações ou decisões possíveis. Não há campanha completa, chefes, poções, solo ou transferência de recursos entre salas. As regras de invocação e alguns efeitos são aproximações. A precisão estatística por cenário é de até cerca de ±3,5 pontos percentuais a 95%, sem contar a incerteza do modelo.

Para reproduzir, execute `PYTHONDONTWRITEBYTECODE=1 python3 tools/run_tactics_study.py --runs 800`. A semente padrão é 48271. Registre na mesa iniciativa, rodadas, alvos, usos de habilidades e quedas. Compare especialmente as formações acima antes de aplicar mudanças permanentes.

## Revisão de cartas

Além do estudo inicial, foram feitos 96.800 combates em 242 cenários de 400 repetições. As variantes mudam uma regra por vez, mantendo as mesmas equipes e composições. Resultados completos em [card-trials.json](tools/results/card-trials.json). Reprodução com `PYTHONDONTWRITEBYTECODE=1 python3 tools/run_card_trials.py --runs 400`.

| Carta | Proposta para testar | Evidência |
| --- | --- | --- |
| Ogro | Atordoar com 16+ no dado de ataque, após acertar, em vez de 12+. | Nas quatro composições com Ogro, caídos caíram de 18,7% para 16,8% e derrotas de 2,7% para 1,5%. Efeito maior com Demônio. |
| Lobo Terrível | Testar custo 4 em vez de 3, ou retirar o +2 de dano da matilha como alternativa. | Lobo + Orc + Ogro (12) teve 35,4% de caídos; Cavaleiro + Ogro (12) teve 11,4%. A diferença inclui quantidade de ataques e sinergias. A mudança de custo e o bônus da matilha ainda precisam de teste isolado. |
| Lysenda | Testar Rugido de Urso causando também 1d6 + bônus de dano ao alvo. | Na equipe Lysenda/Echo/Atlas, caídos passaram de 74,8% para 61,5% nos três encontros testados. Só uma equipe usa Lysenda no estudo. |
| Brok | Manter Fúria por enquanto. Se o ataque extra dominar a mesa, testar 2 usos por sala. | Atlas/Brok/Thorgar teve 36,2 de dano médio do Brok por combate nos encontros médios/difíceis selecionados. Limitar Ataque Extra a 2 usos mudou caídos de 8,6% para 9,4% nos encontros afetados. |
| Cedric | Manter Golpe de Comando inicialmente. Se o turno extra gerar sequências longas, testar conceder só um ataque básico. | A variante mudou caídos de 14,2% para 15,9%. O modelo não mostrou motivo forte para cortar a habilidade agora. |
| Thorgar | Manter 3 Golpes Divinos por sala. | Limitar a 2 mudou caídos de 8,6% para 9,1% nos encontros afetados. |
| Echo | Manter 2 usos de Riso Descontrolado antes de considerar resistência. | Reduzir a 1 uso piorou caídos de 50,3% para 55,7% nas equipes testadas. |
| Cultista | Esclarecer que esqueletos invocados não geram novos esqueletos. Testar limite de uma invocação por sala se a mesa criar cadeias. | O limite mudou caídos de 18,9% para 18,7% com a regra simulada já sem cadeia recursiva. |
| Aberração do Esgoto | Confirmar CA 1. Se não for intencional, testar CA 10 mantendo custo 5. | A mudança levou caídos de 5,9% para 7,0% nos encontros testados. A CA baixa torna o monstro muito fácil de eliminar. |

As porcentagens são médias dos cenários de cada experimento. As variantes usam sementes distintas e decisões heurísticas, então diferenças pequenas podem ser ruído. Os números de dano dependem do tempo de sobrevivência e da duração do combate. As propostas de cartas e custos ainda não foram aplicadas ao jogo.

## Nova distribuição da porta

1 sacrifica um herói (5%), 2–3 difícil com armadilha (10%), 4–5 difícil (10%), 6–15 média (50%), 16–17 fácil (10%), 18–19 uma poção (10%) e 20 duas poções (5%). O chefe continua fixo na sala 5. A tabela de combates acima mantém as mesmas regras de combate, e a nova distribuição altera a frequência dos encontros.
