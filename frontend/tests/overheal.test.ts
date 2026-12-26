import { expect, it } from "vitest";
import { heroCatalog } from "../src/data/heroes";
import { createInitialState } from "../src/domain/initial-state";
import { applyPotion } from "../src/domain/potions";
import { gameReducer } from "../src/game/reducer";
import { publicRoomView } from "../src/features/room/room-client";

it("permite PV excedentes no ajuste manual de qualquer combatente e preserva a base na troca de sala", () => {
  let state = createInitialState();
  for (const heroId of ["azrael", "luthien", "fenrir"])
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId });
  state = gameReducer(state, { type: "START_DUNGEON" });
  for (let room = 1; room <= 2; room++) {
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    if (room === 2) break;
    for (const unit of state.combatants) {
      state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: unit.id });
      state = gameReducer(state, { type: "SET_HP", value: unit.maxHp + 6 });
      state = gameReducer(state, { type: "ADJUST_HP", delta: 1 });
      expect(state.ui.modalDraft?.hp).toBe(unit.maxHp + 7);
      state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    }
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
  }
  expect(publicRoomView(state).combatants.find((c) => c.id === "azrael")).toMatchObject({
    hp: 42,
    maxHp: 35,
  });
});

it("a poção respeita o máximo sem apagar a vida ganha por Sede Insaciável", () => {
  const sheet = heroCatalog.find((h) => h.id === "azrael")!;
  for (const [hp, expected] of [
    [32, 35],
    [35, 35],
    [41, 41],
  ]) {
    const units = applyPotion(
      [{ ...sheet, hp, baseAc: sheet.ac, statuses: [] }],
      { combatantId: sheet.id, round: 1 },
      {
        kind: "potion",
        id: 2,
        room: 1,
        round: 1,
        rewardId: "pocao-cura",
        hero: sheet.id,
        result: {
          id: 1,
          room: 1,
          who: sheet.id,
          label: "Poção de Cura",
          sides: 8,
          values: [3, 5],
          total: 8,
          mod: 0,
          secret: false,
        },
      },
    );
    expect(units?.[0].hp).toBe(expected);
  }
});
