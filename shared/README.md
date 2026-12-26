# Fichas de heróis

Cada arquivo em `heroes/` define um herói para a campanha, as cartas e a Arena. Para adicionar um personagem, copie uma ficha, use um identificador único em letras minúsculas com números ou hífens e dê ao arquivo o nome `<id>.json`. Adicione a arte WebP em `frontend/public/art/characters/` e use o caminho público em `art`. Use um nome descritivo, como `kai-tung.webp`. Não é necessário criar uma carta PNG. Guarde originais em `frontend/assets/cards/` e variantes fora de uso em `frontend/assets/unused/`.

- `hp` determina os PV iniciais e máximos. `ac`, `initiative` e `bonus` são os valores básicos.
- `cardFocusX` é opcional. Ajusta o recorte horizontal da frente da carta de 0 (esquerda) a 100 (direita), sem mudar a escala. O padrão é 50.
- `order` e `cardOrder` são opcionais. Sem eles, o herói aparece no fim das listas.
- Os dois grupos correspondem aos níveis 1 e 2. A ordem das habilidades na ficha é a ordem da carta.
- Use `attackRoll: true` quando a habilidade pedir uma nova rolagem de acerto.
- Use `perRoom` para usos por sala ou `kiPool` para a reserva manual de Ki. Os sufixos de usos são gerados automaticamente. Mantenha o custo em Ki e o tipo de ação no nome como nas fichas existentes.
- A descrição apresenta a regra na carta. Efeitos manuais, formas e passivas não executam ações automaticamente.

Mantenha o ID do herói estável. Alterar o título ou limite de uma habilidade muda a chave do contador nas partidas salvas.

Rode `npm --prefix frontend test` e `cd backend && ./gradlew test` para validar. O frontend recria o catálogo ao iniciar o desenvolvimento, os testes ou o build. Reinicie o servidor de desenvolvimento após editar fichas. O Gradle empacota os mesmos JSONs em `heroes/` no servidor. Publique os dois juntos.

## Campanha

O catálogo também lê automaticamente um JSON por ficha nas pastas abaixo. Use IDs únicos entre todas as categorias. O arquivo deve ter o mesmo nome do ID, seguido de `.json`. A ordem da seleção vem de `order` e a ordem das cartas dos monstros vem de `cardOrder`.

- `monsters/` guarda atributos, ameaça, ataque básico, dano e habilidade.
- `bosses/` guarda atributos, ameaça e grupos de habilidades. Marque `attackRoll` nos ataques que exigem acerto.
- `potions/` usa `kind` para escolher a mecânica existente. A cura usa `dice` e `sides`. A ressurreição usa `hp`. Use `archived: true` para tirar a poção do jogo sem apagar a definição.
- `traps/` usa `dc`, `statuses` e, se houver dano, `damageDie`. A falha rola um dado desse tamanho na sala digital.

As imagens de inimigos ficam em `frontend/public/art/characters/` e as de itens em `frontend/public/art/items/`. Para que o texto acompanhe o balanceamento, use campos numéricos em `effect` como `{dice}d{sides}`, `{hp}` ou `1d{damageDie}`. A ficha define os dados. Uma mecânica inédita ainda precisa de código e testes. O mestre mantém o controle das regras manuais.
