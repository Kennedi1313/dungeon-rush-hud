import { describe, expect, it } from "vitest";
import { roomLevel, isBossRoom, ROOM_COUNT, threatBudgets } from "../src/domain/dungeon";
import { createInitialState } from "../src/domain/initial-state";
import { gameReducer } from "../src/game/reducer";

function stateWithHeroes() {
  let state = createInitialState();
  state = gameReducer(state, { type: "NEW_GAME" });
  state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
  state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "nyssa" });
  state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "brok" });
  return state;
}

function preparedDungeon(roll = 10) {
  let state = gameReducer(stateWithHeroes(), { type: "START_DUNGEON" });
  state = gameReducer(state, { type: "SET_DOOR_ROLL", roll });
  return gameReducer(state, { type: "CONTINUE_DOOR" });
}

describe("gameReducer", () => {
  it("só usa poções no turno de um herói e avança a iniciativa ao confirmar", () => {
    let state = preparedDungeon();
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    state = { ...state, game: { ...state.game!, heldRewardIds: ["pocao-cura", "forca-de-vontade"] } };
    const monsterTurn = { ...state, game: { ...state.game!, turn: { combatantId: "goblin", round: 1 } } };
    expect(gameReducer(monsterTurn, { type: "USE_REWARD", rewardId: "pocao-cura" })).toBe(monsterTurn);
    expect(gameReducer(monsterTurn, { type: "USE_MANA_REWARD", choices: [{ combatantId: "eldrin", abilityName: "x" }] })).toBe(monsterTurn);
    const next = gameReducer(state, { type: "USE_REWARD", rewardId: "pocao-cura" });
    expect(next.game?.heldRewardIds).toEqual(["forca-de-vontade"]);
    expect(next.game?.turn).not.toEqual(state.game?.turn);
    const stunned = { ...state, combatants: state.combatants.map((unit) => unit.id === state.game?.turn?.combatantId
      ? { ...unit, statuses: ["Atordoado" as const] } : unit) };
    expect(gameReducer(stunned, { type: "USE_REWARD", rewardId: "pocao-cura" })).toBe(stunned);
  });

  it("opens the next door and uses the physical roll to set its budget", () => {
    let state = preparedDungeon();
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
    expect(state.ui.screen).toBe("door-challenge");
    expect(state.game?.currentRoom).toBe(2);
    expect(gameReducer(state, { type: "CONTINUE_DOOR" })).toBe(state);
    expect(gameReducer(state, { type: "SET_DOOR_ROLL", roll: 21 })).toBe(state);
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 4 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.ui.screen).toBe("room-preparation");
    expect(state.threatBudget).toBe(16);
  });

  it("marks safe rooms and opens the boss door without a roll", () => {
    let state = preparedDungeon();
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
    for (let room = 1; room < 4; room++) {
      state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 19 });
      state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: ["pocao-cura", "forca-de-vontade", "sorte-liquida"][room - 1] });
      state = gameReducer(state, { type: "CONTINUE_DOOR" });
      expect(state.ui.screen).toBe("room-preparation");
      expect(state.game?.currentRoom).toBe(room + 1);
      state = gameReducer(state, { type: "ADVANCE_ROOM" });
    }
    expect(state.game?.currentRoom).toBe(5);
    expect(state.ui.screen).toBe("door-challenge");
    expect(state.game?.roomOutcomes[2]).toBe("battle");
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.ui.screen).toBe("room-preparation");
  });

  it("requires distinct available potions and spends them for the dungeon", () => {
    let state = gameReducer(stateWithHeroes(), { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 20 });
    expect(gameReducer(state, { type: "CONTINUE_DOOR" })).toBe(state);
    state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: "pocao-cura" });
    state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: "forca-de-vontade" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.spentRewardIds).toEqual(["pocao-cura", "forca-de-vontade"]);
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 19 });
    expect(gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: "pocao-cura" })).toBe(state);
    state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: "sorte-liquida" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.spentRewardIds).toContain("sorte-liquida");
  });

  it("abre sala fácil com uma poção em 18–19 e pula em 20", () => {
    for (const roll of [18, 19]) {
      let state = gameReducer(stateWithHeroes(), { type: "START_DUNGEON" });
      state = gameReducer(state, { type: "SET_DOOR_ROLL", roll });
      expect(gameReducer(state, { type: "CONTINUE_DOOR" })).toBe(state);
      state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId: "pocao-cura" });
      state = gameReducer(state, { type: "CONTINUE_DOOR" });
      expect(state.ui.screen).toBe("room-preparation");
      expect(state.game?.currentRoom).toBe(1);
      expect(state.threatBudget).toBe(8);
      expect(state.game?.heldRewardIds).toEqual(["pocao-cura"]);
      state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "orc" });
      state = gameReducer(state, { type: "START_COMBAT" });
      state = gameReducer(state, { type: "USE_REWARD", rewardId: "pocao-cura" });
      expect(state.game?.heldRewardIds).toEqual([]);
      expect(state.game?.spentRewardIds).toEqual(["pocao-cura"]);
    }
    let state = gameReducer(stateWithHeroes(), { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 20 });
    for (const rewardId of ["pocao-cura", "forca-de-vontade"]) state = gameReducer(state, { type: "TOGGLE_DOOR_REWARD", rewardId });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.currentRoom).toBe(2);
    expect(state.game?.heldRewardIds).toEqual(["pocao-cura", "forca-de-vontade"]);
  });

  it("lets the group choose a living hero for a roll of one", () => {
    let state = gameReducer(stateWithHeroes(), { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 1 });
    expect(gameReducer(state, { type: "CONTINUE_DOOR" })).toBe(state);
    state = gameReducer(state, { type: "SELECT_SACRIFICE", heroId: "nyssa" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.heroProgress.nyssa.hp).toBe(0);
    expect(state.game?.heroProgress.eldrin.hp).toBe(25);
    expect(state.ui.screen).toBe("door-challenge");
    expect(state.game?.currentRoom).toBe(2);
    expect(state.game?.roomOutcomes[1]).toBe("sacrifice");
    expect(state.combatants).toHaveLength(0);
  });

  it("ends the dungeon when the last living hero is sacrificed", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 1 });
    state = gameReducer(state, { type: "SELECT_SACRIFICE", heroId: "eldrin" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.ui.screen).toBe("defeat");
  });

  it("treats 17 as a threat roll", () => {
    const state = preparedDungeon(17);
    expect(state.ui.screen).toBe("room-preparation");
    expect(state.threatBudget).toBe(8);
  });
  it("limits hero selection to three heroes", () => {
    let state = stateWithHeroes();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "atlas" });
    expect(state.selectedHeroIds).toHaveLength(3);
  });

  it("keeps adjustments private until confirmation and logs one entry", () => {
    let state = stateWithHeroes();
    state = preparedDungeon();
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "eldrin" });
    state = gameReducer(state, { type: "ADJUST_HP", delta: -5 });

    expect(state.combatants.find((unit) => unit.id === "eldrin")?.hp).toBe(25);
    expect(state.ui.modalDraft?.hp).toBe(20);
    const marker = { id: "test-marker", kind: "duration" as const, icon: "target" as const, color: "#e7a36c" as const, value: 3 };
    state = gameReducer(state, { type: "SET_MARKERS_DRAFT", markers: [marker] });
    expect(state.combatants.find((unit) => unit.id === "eldrin")?.markers??[]).toEqual([]);
    const cancelled = gameReducer(state,{type:"CLOSE_COMBATANT"});
    expect(cancelled.game?.heroProgress.eldrin.hp).toBe(25);
    state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    expect(state.game?.history.at(-1)?.payload?.text).toContain("25 → 20 PV");
    expect(state.combatants.find((unit) => unit.id === "eldrin")?.markers).toEqual([marker]);
    expect(state.ui.selectedId).toBeNull();
    expect(state.combatants.find((unit) => unit.id === "eldrin")?.hp).toBe(20);
    expect(state.game?.heroProgress.eldrin.hp).toBe(20);
  });

  it("marks a skipped room as treasure and advances", () => {
    let state = stateWithHeroes();
    state = preparedDungeon();
    state = gameReducer(state, { type: "CONFIRM_SKIP_ROOM" });

    expect(state.game?.currentRoom).toBe(2);
    expect(state.game?.completedRooms).toEqual([1]);
    expect(state.game?.roomOutcomes[1]).toBe("treasure");
  });

  it("permite gastar uma poção guardada contra o chefe apenas no turno do herói", () => {
    let state = preparedDungeon();
    state = { ...state, game: { ...state.game!, currentRoom: ROOM_COUNT,
      heldRewardIds: ["pocao-cura"], spentRewardIds: ["pocao-cura"] } };
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "illithid" });
    state = gameReducer(state, { type: "START_COMBAT" });
    const use = { type: "USE_REWARD", rewardId: "pocao-cura" } as const;
    const boss = { ...state, game: { ...state.game!, turn: { combatantId: "illithid", round: 1 } } };
    expect(gameReducer(boss, use)).toBe(boss);
    const hero = { ...state, game: { ...state.game!, turn: { combatantId: "nyssa", round: 1 } } };
    const next = gameReducer(hero, use);
    expect(next.game?.heldRewardIds).toEqual([]);
    expect(next.game?.turn).not.toEqual(hero.game.turn);
    expect(gameReducer(next, use)).toBe(next);
  });

  it("allows only one boss in the final room", () => {
    let state = stateWithHeroes();
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = { ...state, game: { ...state.game!, currentRoom: 5 } };
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "illithid" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "balor" });

    expect(state.selectedMonsterIds).toEqual(["illithid"]);
  });
  it("uses two level-one rooms, two level-two rooms and a final boss", () => {
    expect(ROOM_COUNT).toBe(5);
    expect([1, 2, 3, 4].map(roomLevel)).toEqual([1, 1, 2, 2]);
    expect([1, 2, 3, 4, 5].map(isBossRoom)).toEqual([false, false, false, false, true]);
    let state = preparedDungeon();
    for (let room = 1; room < ROOM_COUNT; room++) {
      state = gameReducer(state, { type: "REQUEST_SKIP_ROOM" });
      state = gameReducer(state, { type: "CONFIRM_SKIP_ROOM" });
      expect(state.game?.currentRoom).toBe(room + 1);
      expect(gameReducer(state, { type: "CONFIRM_SKIP_ROOM" })).toBe(state);
      if (room + 1 < ROOM_COUNT) state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
      state = gameReducer(state, { type: "CONTINUE_DOOR" });
    }
    expect(gameReducer(state, { type: "CONFIRM_SKIP_ROOM" })).toBe(state);
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "illithid" });
    state = gameReducer(state, { type: "START_COMBAT" });
    state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "illithid" });
    expect(gameReducer(state, { type: "TOGGLE_STATUS", status: "Atordoado" })).toBe(state);
    state = gameReducer(state, { type: "ADJUST_HP", delta: -100 });
    state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    expect(state.ui.screen).toBe("victory");
  });

  it("scales threat budgets and prevents overspending", () => {
    expect(threatBudgets(1, 3)).toEqual([16, 12, 8]);
    expect(threatBudgets(3, 3)).toEqual([20, 16, 12]);
    expect(threatBudgets(1, 2)).toEqual([11, 8, 6]);
    expect(threatBudgets(3, 1)).toEqual([7, 6, 4]);
    let state = preparedDungeon(13);
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "ogro" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "cavaleiro-negro" });
    expect(state.selectedMonsterIds).toEqual(["ogro", "goblin"]);
  });

});
