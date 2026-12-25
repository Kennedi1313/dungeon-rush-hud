# Dungeon Rush — Plano de implementação multiplayer

## Objetivo

Transformar o Dungeon Rush em uma aplicação multiplayer em tempo real, mantendo o frontend no GitHub Pages e adicionando um backend Java responsável pelas salas, regras do jogo, permissões e sincronização entre participantes.

O jogo terá dois modos de acesso:

- **Mestre:** cria a sala e controla a partida.
- **Player:** entra em uma sala existente e acompanha o jogo em modo somente leitura.

O backend será a fonte oficial do estado. O frontend nunca deve confiar apenas em botões escondidos para proteger ações do mestre.

## Arquitetura do monorepo

```text
dungeon-rush-hud/
├── frontend/                 # Next.js atual, publicado no GitHub Pages
│   ├── app/
│   ├── src/
│   ├── public/
│   └── package.json
├── backend/                  # Java + Spring Boot, publicado no Render
│   ├── src/
│   ├── Dockerfile
│   ├── build.gradle ou pom.xml
│   └── README.md
├── .github/workflows/
│   ├── deploy-frontend.yml
│   └── test-backend.yml
├── IMPLEMENTATION_PLAN.md
└── README.md
```

## Infraestrutura

### Frontend

- Next.js com exportação estática.
- Publicação no GitHub Pages através de GitHub Actions.
- Variável `NEXT_PUBLIC_API_URL` apontando para o backend.
- O frontend pode continuar hospedado no mesmo endereço atual.

### Backend

- Java 21.
- Spring Boot.
- Spring Web para endpoints HTTP.
- Spring WebSocket para comunicação em tempo real.
- Docker para build e execução no Render.
- URL pública com HTTPS e suporte a `wss://`.

### Hospedagem gratuita inicial

- Frontend: GitHub Pages.
- Backend: Render Free.
- Estado inicial: memória do processo.
- Persistência futura: PostgreSQL ou Redis.

O Render pode desligar o serviço após um período sem tráfego. O frontend precisa tratar esse cold start, mostrando uma tela de carregamento enquanto o backend acorda.

## Modos de acesso

```ts
type PlayerRole = "MASTER" | "VIEWER";
```

### Mestre

O mestre pode:

- criar a sala;
- selecionar heróis;
- preparar a sala;
- selecionar monstros;
- iniciar o combate;
- editar PV e CA;
- aplicar e remover status;
- avançar ou pular sala;
- encerrar a dungeon;
- visualizar cartas.

### Player

O player pode:

- entrar em uma sala por código;
- acompanhar a fase atual;
- ver a sala atual no minimapa;
- acompanhar a ordem de iniciativa;
- ver PV, CA e status dos combatentes;
- abrir cartas em modo de visualização;
- acompanhar vitória, derrota e encerramento.

O player não pode:

- selecionar monstros;
- ver a tela de preparação do mestre;
- alterar PV, CA ou status;
- avançar ou pular sala;
- encerrar a dungeon;
- enviar comandos administrativos.

O backend deve rejeitar qualquer comando administrativo recebido com papel `VIEWER`, mesmo que alguém tente enviá-lo manualmente.

## Domínio das salas

```ts
type RoomStatus = "WAITING" | "ACTIVE" | "FINISHED";

type RoomPhase =
  | "waiting-for-master"
  | "room-preparation"
  | "battle"
  | "victory"
  | "defeat";

type Room = {
  code: string;
  masterToken: string;
  status: RoomStatus;
  phase: RoomPhase;
  currentRoom: number;
  gameState: GameState;
  createdAt: string;
};
```

O código da sala deve ser curto, legível e não sequencial. O token do mestre deve ser secreto e não deve ser exposto em URLs públicas.

## Estado público e estado do mestre

O servidor manterá o estado completo, mas enviará visões diferentes de acordo com o papel.

### Estado do mestre

Pode conter:

- monstros disponíveis;
- monstros selecionados;
- ameaça da sala;
- combatentes completos;
- tokens e metadados da sala;
- histórico administrativo.

### Estado do player

Deve conter apenas:

- fase pública;
- número da sala atual;
- mapa da dungeon;
- combatentes visíveis;
- PV, CA e status públicos;
- histórico público necessário para acompanhar a partida.

Durante `room-preparation`, o player não deve receber a lista de monstros nem as escolhas privadas do mestre.

## API HTTP inicial

```text
GET  /health
POST /rooms
POST /rooms/{code}/join
GET  /rooms/{code}
```

### `GET /health`

Usado para detectar se o Render já acordou.

Resposta esperada:

```json
{
  "status": "UP"
}
```

### `POST /rooms`

Cria uma sala e retorna as credenciais do mestre.

```json
{
  "roomCode": "ABCD12",
  "token": "...",
  "role": "MASTER"
}
```

### `POST /rooms/{code}/join`

Permite que um player entre na sala.

```json
{
  "token": "...",
  "role": "VIEWER"
}
```

## WebSocket

Endpoint inicial:

```text
wss://dungeon-rush-backend.onrender.com/ws
```

Ao conectar, o cliente deve enviar o código da sala, token e papel. O backend valida os dados antes de aceitar a conexão.

### Comandos do mestre

```ts
type MasterCommand =
  | { type: "SELECT_HEROES"; payload: unknown }
  | { type: "SELECT_MONSTERS"; payload: unknown }
  | { type: "START_COMBAT" }
  | { type: "ADJUST_HP"; payload: unknown }
  | { type: "ADJUST_AC"; payload: unknown }
  | { type: "TOGGLE_STATUS"; payload: unknown }
  | { type: "ADVANCE_ROOM" }
  | { type: "SKIP_ROOM" }
  | { type: "END_DUNGEON" };
```

### Eventos públicos

```ts
type PublicEvent =
  | { type: "ROOM_PREPARING"; room: number }
  | { type: "BATTLE_STARTED"; room: number }
  | { type: "GAME_STATE"; payload: PublicGameState }
  | { type: "COMBATANT_UPDATED"; payload: PublicCombatant }
  | { type: "ROOM_COMPLETED"; room: number }
  | { type: "DUNGEON_WON" }
  | { type: "DUNGEON_LOST" };
```

O backend aplica o comando, atualiza o estado oficial e transmite o novo estado para todos os clientes conectados à sala.

## Fluxo do mestre

```text
Criar sala
  ↓
Lobby do mestre
  ↓
Selecionar heróis
  ↓
Preparar sala
  ↓
Selecionar monstros
  ↓
Iniciar combate
  ↓
Controlar batalha
  ↓
Avançar ou pular sala
  ↓
Preparar próxima sala
```

O mestre mantém as telas atuais de preparação e batalha, mas as ações passam a enviar comandos ao backend.

## Fluxo do player

```text
Entrar com código
  ↓
Aguardar o mestre iniciar
  ↓
Ver “O mestre está preparando a sala”
  ↓
Ver batalha em modo somente leitura
  ↓
Ver atualização quando o mestre avança
  ↓
Voltar para a tela de espera
```

## Seleção multiplayer de heróis

Na partida multiplayer, o Mestre não seleciona os heróis. Cada Player escolhe o próprio personagem, e essa escolha fica associada ao token daquele Player.

### Fluxo atualizado

```text
Mestre cria a sala
  ↓
Players entram na sala
  ↓
Cada Player escolhe um herói disponível
  ↓
O herói escolhido fica marcado para aquele Player
  ↓
O Mestre acompanha a lista de escolhas em tempo real
  ↓
Quando todos estiverem prontos, o Mestre inicia a dungeon
```

### Regras

- Um Player só pode escolher ou alterar o próprio herói.
- Dois Players não podem escolher o mesmo herói.
- O Mestre não pode escolher heróis em nome dos Players.
- O Mestre vê quem escolheu cada herói.
- O Player vê o próprio herói destacado e os demais como ocupados ou disponíveis.
- A seleção deve ser validada no backend, nunca apenas no frontend.
- O Player pode trocar de herói enquanto a dungeon ainda não começou.
- Depois que o Mestre iniciar a dungeon, a seleção fica bloqueada.

### Estado necessário

```ts
type PlayerSlot = {
  playerToken: string;
  displayName?: string;
  heroId: string | null;
  ready: boolean;
};
```

Uma sala deve manter os `PlayerSlot`s e transmitir ao Mestre e aos Players apenas a informação pública necessária. O token continua identificando o dono da escolha.

### Novos comandos

```ts
type HeroSelectionCommand =
  | { type: "SELECT_HERO"; heroId: string }
  | { type: "TOGGLE_READY" };
```

O backend deve responder com eventos como:

```ts
type HeroSelectionEvent =
  | { type: "HEROES_STATE"; selections: PlayerSlot[] }
  | { type: "HERO_SELECTED"; playerToken: string; heroId: string }
  | { type: "HERO_RELEASED"; playerToken: string };
```

O estado do Player deve conter `myHeroId`, para que o frontend aplique uma marcação visual específica no card escolhido por ele.

### Tela de espera do player

Quando o mestre estiver preparando uma sala, o player deve ver uma tela própria:

```text
Sala 3

O mestre está preparando a próxima sala...

[spinner]

A batalha começará em breve
```

O player não deve ver a tela de seleção de monstros nem detalhes da preparação.

### Tela de batalha do player

O player vê:

- minimapa;
- sala atual;
- ordem de iniciativa;
- cards somente leitura;
- PV, CA e status;
- botão de visualização da carta.

O player não vê botões de editar, avançar, pular ou encerrar a dungeon.

## Organização do frontend

```text
frontend/src/features/
├── connection/
│   ├── BackendStatus.tsx
│   ├── ColdStartLoader.tsx
│   └── connection-client.ts
├── room/
│   ├── CreateRoomScreen.tsx
│   ├── JoinRoomScreen.tsx
│   └── RoomLobbyScreen.tsx
├── battle/
│   ├── MasterBattleScreen.tsx
│   ├── ViewerBattleScreen.tsx
│   ├── ViewerWaitingScreen.tsx
│   └── ...
└── shared/
    ├── CardViewer.tsx
    ├── DungeonProgress.tsx
    └── ReadonlyCombatantCard.tsx
```

O visual compartilhado deve ser reaproveitado. A diferença entre mestre e player deve estar principalmente nas ações disponíveis e nas informações recebidas.

## Tratamento do cold start

O frontend deve implementar:

- timeout de requisição;
- tentativas automáticas;
- backoff progressivo;
- consulta a `/health`;
- loading específico para servidor acordando;
- botão manual de tentar novamente;
- reconexão automática do WebSocket;
- ping/pong para manter a conexão ativa;
- mensagem quando a conexão for perdida.

Estados visuais:

```text
CONNECTING
WAKING_SERVER
ONLINE
RECONNECTING
OFFLINE
```

O player deve continuar vendo uma mensagem de reconexão caso o backend reinicie.

## Regras de segurança

- Tokens nunca devem ser colocados em query strings públicas.
- Toda ação administrativa deve ser validada no backend.
- O código da sala não substitui o token do mestre.
- O player recebe apenas o estado público.
- CORS deve permitir somente os domínios do frontend.
- O backend deve limitar tamanho e frequência dos comandos.
- Salas sem atividade devem expirar.
- Logs não devem expor tokens.

## Persistência

### Primeira versão

O estado pode ficar em memória para validar o fluxo. Isso é suficiente para partidas enquanto o serviço estiver ativo.

### Evolução

Adicionar PostgreSQL ou Redis para:

- persistir salas;
- recuperar partidas após reinício;
- armazenar histórico;
- controlar expiração;
- suportar reconexão de jogadores.

Não usar o filesystem local do Render para dados importantes, pois ele é temporário em serviços gratuitos.

## Deploy

### GitHub Pages

- Workflow executado quando houver alteração em `frontend/`.
- Build executado dentro de `frontend/`.
- Artefato estático publicado no Pages.
- Variável `NEXT_PUBLIC_API_URL` configurada no workflow.

### Render

- Serviço conectado ao mesmo repositório.
- Root Directory configurado como `backend`.
- Build via Dockerfile.
- Serviço escuta a porta definida por `PORT`.
- Deploy automático quando houver alteração em `backend/`.
- Health check apontando para `/health`.

## Testes

### Backend

- criação de sala;
- entrada com código válido;
- rejeição de código inválido;
- autenticação do mestre;
- bloqueio de comandos de viewer;
- avanço de sala;
- transição para batalha;
- transmissão WebSocket;
- reconexão;
- expiração de sala.

### Frontend

- loading de cold start;
- criação de sala;
- entrada como player;
- tela de espera durante preparação;
- batalha do mestre;
- batalha somente leitura do player;
- ausência dos botões administrativos no player;
- abertura da carta;
- atualização do minimapa;
- reconexão após queda do backend.

## Ordem de implementação

1. Criar o `IMPLEMENTATION_PLAN.md` e usar este documento como referência.
2. Reorganizar o projeto em `frontend/` e `backend/`.
3. Ajustar o workflow do GitHub Pages para o novo diretório.
4. Criar o projeto Spring Boot.
5. Criar o endpoint `/health`.
6. Criar Dockerfile e publicar o backend no Render.
7. Implementar criação e entrada em salas via REST.
8. Implementar o loading de cold start no frontend.
9. Implementar autenticação de mestre e viewer.
10. Implementar WebSocket e mensagens de conexão.
11. Sincronizar a mudança de fase entre mestre e player.
12. Criar `ViewerWaitingScreen`.
13. Criar batalha somente leitura para o player.
14. Migrar primeiro a ação de avançar sala.
15. Migrar seleção de monstros e início de combate.
16. Migrar edição de PV, CA e status.
17. Migrar vitória, derrota e encerramento.
18. Adicionar reconexão e tratamento de reinício do Render.
19. Adicionar persistência opcional.
20. Atualizar README com arquitetura, execução local e links publicados.

## Critério de conclusão do MVP

O MVP multiplayer estará concluído quando:

1. O mestre conseguir criar uma sala.
2. Um player conseguir entrar usando o código.
3. O player conseguir ver a tela de espera durante a preparação.
4. O mestre conseguir iniciar o combate.
5. Mestre e player conseguirem ver a batalha sincronizada.
6. Apenas o mestre conseguir editar dados e avançar a sala.
7. O player voltar automaticamente para a tela de espera após o avanço.
8. O frontend tratar o cold start do backend.
9. O sistema funcionar com frontend no GitHub Pages e backend no Render.
