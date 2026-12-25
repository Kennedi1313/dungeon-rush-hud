# Fichas de heróis

Cada arquivo em `heroes/` define um herói para a campanha, as cartas e a Arena. Para adicionar um personagem, copie uma ficha, use um identificador único em letras minúsculas com números ou hífens e dê ao arquivo o nome `<id>.json`. Adicione a arte WebP em `frontend/public/art/characters/` e use o caminho público em `art`. Não é necessário criar uma carta PNG.

- `hp` determina os PV iniciais e máximos. `ac`, `initiative` e `bonus` são os valores básicos.
- `order` e `cardOrder` são opcionais. Sem eles, o herói aparece no fim das listas.
- Os dois grupos correspondem aos níveis 1 e 2. A ordem das habilidades na ficha é a ordem da carta.
- Use `attackRoll: true` quando a habilidade pedir uma nova rolagem de acerto.
- Use `perRoom` para usos por sala ou `kiPool` para a reserva manual de Ki. Os sufixos de usos são gerados automaticamente. Mantenha o custo em Ki e o tipo de ação no nome como nas fichas existentes.
- A descrição apresenta a regra na carta. Efeitos manuais, formas e passivas não executam ações automaticamente.

Mantenha o ID do herói estável. Alterar o título ou limite de uma habilidade muda a chave do contador nas partidas salvas.

Rode `npm --prefix frontend test` e `cd backend && ./gradlew test` para validar. O frontend recria o catálogo ao iniciar o desenvolvimento, os testes ou o build. Reinicie o servidor de desenvolvimento após editar fichas. O Gradle empacota os mesmos JSONs em `heroes/` no servidor. Publique os dois juntos.
