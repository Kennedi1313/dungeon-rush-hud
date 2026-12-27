import { expect, it } from "vitest";
import { bossCatalog, bossesForParty } from "../src/data/bosses";
import { threatBudgets } from "../src/domain/dungeon";
import { createInitialState } from "../src/domain/initial-state";
import { getCardDetails } from "../src/features/cards/card-details";
import { publicRoomView } from "../src/features/room/room-client";
import { gameReducer } from "../src/game/reducer";

it.each([
  { size: 1, hp: 22, early: [6, 4, 3], late: [7, 6, 4] },
  { size: 2, hp: 44, early: [11, 8, 6], late: [14, 11, 8] },
  { size: 3, hp: 65, early: [16, 12, 8], late: [20, 16, 12] },
])("usa a formação inicial de $size herói(s) até o chefe", ({ size, hp, early, late }) => {
  for (const room of [1, 2, 3, 4]) {
    expect(threatBudgets(room, size)).toEqual(room <= 2 ? early : late);
  }
  let state = createInitialState();
  for (const heroId of ["eldrin", "nyssa", "brok"].slice(0, size)) {
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId });
  }
  state = gameReducer(state, { type: "START_DUNGEON" });
  if (size > 1) state.game!.heroProgress.eldrin.hp = 0;
  for (let i = 1; i < 5; i++) state = gameReducer(state, { type: "SKIP_ROOM" });
  state = gameReducer(state, { type: "CONTINUE_DOOR" });
  for (const boss of bossesForParty(size)) {
    expect(boss).toMatchObject({ hp, maxHp: hp });
    const selected = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: boss.id });
    const battle = gameReducer(selected, { type: "START_COMBAT" });
    expect(battle.game?.monsters).toEqual([boss]);
    const shared = publicRoomView(battle).combatants.find(unit => unit.id === boss.id);
    expect(shared).toMatchObject({ hp, maxHp: hp });
    expect(getCardDetails(boss.name, shared?.maxHp)?.stats[0].value).toBe(hp);
    expect(getCardDetails(boss.name)?.stats[0].value).toBe(65);
  }
  expect(bossCatalog.every(boss => boss.maxHp === 65)).toBe(true);
});
