# Dungeon Rush Companion

Um mini projeto que mistura hobby e estudo: um HUD web para acompanhar uma partida do meu jogo autoral, Dungeon Rush, desenvolvido como uma experiência de aventura inspirada em RPGs de mesa e em Dungeons & Dragons.

## Demo

Confira a aplicação publicada no [Render](https://dungeon-rush-hud.onrender.com/).

A ideia é transformar em interface digital parte das informações que normalmente ficam espalhadas pela mesa — heróis, monstros, salas, cartas, pontos de vida e estados de combate — sem tentar substituir o jogo físico.

Este repositório também funciona como um projeto de portfólio: uma aplicação React/Next.js com domínio próprio, fluxo de telas, estado previsível e componentes reutilizáveis.

## Experiência atual

O HUD organiza o fluxo principal de uma partida:

```text
Home → Lobby → Seleção de heróis → Preparação da sala → Batalha
```

O fluxo inclui:

- seleção de heróis e monstros;
- preparação de cada sala e salas especiais com chefes;
- ordem de iniciativa;
- edição de PV, CA e condições dos combatentes;
- confirmação antes de alterar estados importantes;
- avanço ou salto de salas;
- estados de vitória, derrota e encerramento da dungeon;
- catálogo de cartas com visualização frente/verso;
- manual do jogo;
- persistência do estado local no navegador.

## Arquitetura

Algumas decisões importantes:

- **Next.js App Router** para estruturar as rotas e separar as telas da aplicação;
- **React Providers** para disponibilizar o estado da partida às telas sem prop drilling;
- **Reducer centralizado** para representar as transições do jogo através de ações explícitas;
- **TypeScript** para modelar entidades como heróis, monstros, salas, cartas e combatentes;
- **estrutura orientada a features** para agrupar componentes por fluxo do produto;
- **componentes compartilhados** para elementos de interface recorrentes, como botões e cabeçalhos;
- **persistência validada** no `localStorage`, evitando confiar diretamente em dados serializados;
- **exportação estática** do frontend servido pelo Spring Boot;
- **Spring Boot + WebSocket** para sincronizar as partidas em tempo real;
- **separação entre Mestre e Player** para proteger as ações administrativas.

A campanha local fica no navegador. O mestre pode pausar uma sala multiplayer sem substituir a campanha local. Para retornar à campanha, use **Continuar** no menu inicial. Para voltar à mesa, abra **Multiplayer** e escolha **Retomar sala**.

## Stack

- Frontend: Next.js, React, TypeScript, CSS, Vitest, ESLint e Prettier;
- Backend: Java 21, Spring Boot, WebSocket e Docker.

## Estrutura

```text
frontend/app/                rotas do Next.js App Router
frontend/src/                componentes, dados, domínio e estado do frontend
frontend/tests/              testes do frontend
frontend/public/art/         ilustrações das cartas e cenários
frontend/public/assets/      porta e sala do trono
frontend/assets/             originais e versões antigas fora do site
backend/src/                 aplicação Spring Boot
backend/Dockerfile           imagem usada no deploy do backend
```

## Multiplayer pela internet

O site e o servidor podem rodar juntos no mesmo endereço HTTPS. O mestre controla o HUD e os convidados acompanham a partida ao vivo. O modo online tem salas próprias, separadas do modo Wi-Fi.

### Hospedar no computador do mestre

Use Node.js 22 ou superior, JDK 21 e o ngrok instalado e configurado no computador. Na raiz do projeto, execute:

```bash
npm --prefix frontend ci
npm run start:online
```

A inicialização recompila o jogo para incluir as últimas alterações.

1. Abra o link HTTPS exibido no terminal. Se aparecer o aviso inicial do ngrok, confira o endereço e selecione **Visit Site**.
2. Escolha **Dados físicos** ou **Dados digitais**, clique em **Criar sala como mestre** e depois em **Convidar**.
3. Compartilhe o link ou o QR Code somente com o grupo. Qualquer pessoa com o convite pode entrar. O convite contém apenas o código da sala.
4. Os amigos abrem o convite e tocam em **Entrar**. Eles podem usar outra rede ou dados móveis.

Com dados digitais, até três jogadores escolhem um herói cada. O mestre inicia a partida quando o grupo estiver pronto. Na Porta da Sorte vale a primeira rolagem de um herói vivo. Na armadilha, cada herói vivo testa a própria sorte. O mestre aplica os efeitos.

Na batalha, o botão **Dados** fica dourado na vez do jogador. A bandeja aceita de 1 a 12 dados iguais e um modificador de −99 a +99. O mestre também pode fazer rolagens secretas. O histórico guarda até 100 lançamentos da sala. Só o mestre edita fichas, contabiliza usos e avança turnos.

Se um jogador desconectar, recarregar a mesma aba preserva o herói. Para trocar de aparelho, o mestre libera a vaga no painel de dados e o jogador entra pelo convite e assume o herói.

O jogo fica acessível enquanto o computador estiver ligado, acordado, conectado e com o servidor e o túnel em execução. A página de aviso do ngrok pode mostrar o IP público do anfitrião. O endereço pode mudar ao reiniciar o túnel. Sem banco configurado, as salas ficam em memória. Se o servidor reiniciar, mantenha a aba do mestre aberta e use **Recriar sala** quando disponível. Um novo domínio não tem acesso ao progresso armazenado no domínio anterior.

### Banco e recuperação

Em um Web Service Docker no Render, use o plano Free, uma única instância e a verificação de saúde em `/health`. Configure os seguintes segredos e variáveis no painel do serviço.

- `DATABASE_URL` recebe a URL PostgreSQL do Neon com usuário e senha.
- `ROOM_SAVE_KEY` recebe um segredo aleatório estável de pelo menos 32 caracteres. Gere com `openssl rand -hex 32`. Guarde a chave. Trocar ou perder a chave impede a leitura dos dados anteriores.
- `ROOM_STORE_REQUIRED=true` impede a inicialização sem armazenamento persistente.

A tabela `dungeon_rush_rooms` guarda um registro criptografado por sala, incluindo o estado do mestre, jogadores, rolagens e escolhas. Em Multiplayer, use **Retomar sala** no mesmo navegador e endereço. O código público não concede acesso ao painel do mestre. O navegador mostra a última sala e reconhece os códigos já usados quando você abre o convite ou informa o código. Ao retomar em outra aba, a anterior perde o controle da sala. Não limpe os dados do site se pretende retomá-la. Os endereços temporários do ngrok têm armazenamento separado.

### Hospedagem independente do computador

O `Dockerfile` da raiz empacota frontend e backend. Use um serviço de contêineres com uma única instância ativa, HTTPS e suporte a WebSocket em `/ws`. O serviço deve encaminhar o host e o protocolo originais, substituir cabeçalhos de encaminhamento recebidos do cliente e encaminhar o tráfego à porta `PORT` (8080 por padrão). A verificação de disponibilidade é `GET /health`.

Para gerar o mesmo pacote sem Docker, execute `npm run build:online` e inicie `java -jar backend/build/libs/dungeon-rush-online.jar --spring.profiles.active=online` atrás de um proxy HTTPS. O processo deve permanecer ativo durante toda a partida.

## Multiplayer na rede local

Instale Node.js com npm e um JDK 21 ou superior. Na primeira execução, instale as dependências do frontend.

```bash
npm --prefix frontend install
npm run start:local
```

O comando inicia o frontend na porta 3000 e o backend na 8080. A primeira execução do Gradle pode baixar dependências. O terminal mostra os endereços disponíveis na rede.

1. No PC do mestre, abra http://localhost:3000.
2. Em **Multiplayer**, crie uma sala e selecione os heróis. O mestre conduz a dungeon e edita todos os combatentes.
3. Clique em **Convidar**. No mesmo Wi-Fi, os colegas podem ler o QR Code e tocar em **Entrar** ou abrir o endereço de rede mostrado no terminal e informar o código da sala.
4. No modo físico, os colegas acompanham a batalha. No digital, escolhem os próprios heróis e usam a bandeja de dados.

O indicador do mestre mostra quantas conexões de espectadores estão ativas. Durante uma queda, a tela do espectador mantém os últimos dados recebidos e exibe um aviso. Ao reconectar, o navegador recupera a visão atual da partida.

Se o servidor reiniciar, mantenha a aba do mestre aberta. Use **Recriar sala** e compartilhe o novo convite. A partida continua com o progresso local do mestre. O código e o link do convite permitem assistir à partida, portanto compartilhe-os apenas com o grupo.

Quando houver várias interfaces de rede, defina a variável de ambiente `DUNGEON_LAN_HOST` com o IPv4 do Wi-Fi antes de executar `npm run start:local`. O convite usa esse endereço quando o mestre abre o site em localhost.

Se não conectar, confira o endereço da interface Wi-Fi e libere as portas TCP 3000 e 8080 no firewall para a rede privada. Redes de convidados podem impedir conexões entre dispositivos. Use HTTP na rede local. Ctrl+C encerra os serviços.

Para rodar separadamente, use `npm --prefix frontend run dev` e, em `backend`, `./gradlew bootRun` (Windows usa `gradlew.bat bootRun`).

## Verificação

```bash
npm --prefix frontend run test
npm --prefix frontend run lint
npm --prefix frontend run format:check
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

### Teste de integração do multiplayer

Com o servidor local ativo, instale o Playwright e o Chromium em uma pasta de teste. Exemplo para macOS ou Linux, substituindo o endereço pelo IP exibido no terminal.

```bash
TEST_DIR=$(mktemp -d)
npm install --prefix "$TEST_DIR" playwright
"$TEST_DIR/node_modules/.bin/playwright" install chromium
NODE_PATH="$TEST_DIR/node_modules" MASTER_URL=http://localhost:3000 node scripts/test-multiplayer.cjs http://192.168.1.10:3000
```

O teste cria uma sala com três navegadores isolados e verifica a entrada por convite e código, a sincronização, a queda de rede e a troca de sala. Para testar recuperação em ambiente de teste, acrescente `--restart` e reinicie o backend quando aparecer `READY FOR SERVER RESTART`. Reiniciar o backend apaga todas as salas em memória.

Com o servidor online de teste em execução e o mesmo Playwright instalado, execute as campanhas de regressão. Substitua o endereço pelo do ambiente de teste.

```sh
export NODE_PATH="$TEST_DIR/node_modules"
node scripts/test-campaign.cjs http://127.0.0.1:8097
node scripts/test-digital.cjs http://127.0.0.1:8097
node scripts/test-digital.cjs http://127.0.0.1:8097 --potions
```

## Publicação no Render

O serviço [Dungeon Rush](https://dungeon-rush-hud.onrender.com/) acompanha a branch `main`. O Render usa o `Dockerfile` da raiz para publicar o frontend, a API e o WebSocket no mesmo serviço. Verifique a disponibilidade em [GET /health](https://dungeon-rush-hud.onrender.com/health).

## Backend

O Spring Boot sincroniza a visão de batalha por WebSocket. O mestre publica o estado da partida. O servidor valida as ações individuais dos jogadores e as rolagens digitais. Com PostgreSQL configurado, as salas podem ser recuperadas depois de reiniciar o servidor. Sem banco, ficam apenas em memória.
