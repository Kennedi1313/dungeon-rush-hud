import { describe, expect, it } from "vitest";
import { doorThreatTier, hasFreeTrap, threatBudgets } from "../src/domain/dungeon";
import { rewardDrawCount } from "../src/domain/door-rewards";
import { createInitialState } from "../src/domain/initial-state";
import { gameReducer } from "../src/game/reducer";

function door(roll: number) {
  let state = createInitialState();
  for (const heroId of ["eldrin", "nyssa", "brok"]) state = gameReducer(state, { type: "TOGGLE_HERO", heroId });
  state = gameReducer(state, { type: "START_DUNGEON" });
  state = gameReducer(state, { type: "SET_DOOR_ROLL", roll });
  return gameReducer(state, { type: "CONTINUE_DOOR" });
}

describe("faixas e armadilhas", () => {
  it("cobre todas as faces e reserva a armadilha para 2 e 3", () => {
    expect(Array.from({ length: 20 }, (_, i) => doorThreatTier(i + 1)))
      .toEqual([null, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, null]);
    expect(Array.from({ length: 20 }, (_, i) => i + 1).filter(hasFreeTrap)).toEqual([2, 3]);
    expect(door(17).threatBudget).toBe(8);
    expect(door(18).ui.screen).toBe("door-challenge");
    expect(Array.from({ length: 20 }, (_, i) => rewardDrawCount(i + 1)))
      .toEqual([...Array(17).fill(0), 1, 1, 2]);
    expect(door(19).ui.screen).toBe("door-challenge");
  });

  it("escolhe a carta na porta e deixa os efeitos para edição manual", () => {
    let state = createInitialState();
    for (const heroId of ["eldrin", "nyssa", "brok"]) state = gameReducer(state, { type: "TOGGLE_HERO", heroId });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 2 });
    expect(gameReducer(state, { type: "CONTINUE_DOOR" })).toBe(state);
    state = gameReducer(state, { type: "SELECT_TRAP", trapId: "blackout" });
    expect(state.game?.spentTrapIds).toEqual([]);
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.spentTrapIds).toEqual(["blackout"]);
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "ogro" });
    state = gameReducer(state, { type: "START_COMBAT" });
    expect(state.game?.pendingTrapNotice).toBe("blackout");
    expect(gameReducer(state, { type: "ADVANCE_TURN" })).toBe(state);
    state = gameReducer(state, { type: "ACK_TRAP_NOTICE" });
    expect(state.game?.pendingTrapNotice).toBeUndefined();
    expect(state.combatants.find((unit) => unit.id === "eldrin")?.statuses).toEqual([]);
    expect(state.game?.heroProgress.eldrin.hp).toBe(25);
  });

  it("não gasta ao trocar a seleção e impede reutilizar a carta em outra sala", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 3 });
    state = gameReducer(state, { type: "SELECT_TRAP", trapId: "pitfall" });
    state = gameReducer(state, { type: "SELECT_TRAP", trapId: "vinhas" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.game?.spentTrapIds).toEqual(["vinhas"]);
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 2 });
    expect(gameReducer(state, { type: "SELECT_TRAP", trapId: "vinhas" })).toBe(state);
    expect(gameReducer(state, { type: "SELECT_TRAP", trapId: "pitfall" }).roomTrap?.id).toBe("pitfall");
  });

  it("permite continuar sem armadilha quando o baralho acabou", () => {
    let state = door(4);
    state = { ...state, ui: { ...state.ui, screen: "door-challenge" },
      game: { ...state.game!, doorChallenge: { roll: 2 }, spentTrapIds: ["gargula", "vinhas", "blackout", "pitfall"] } };
    expect(gameReducer(state, { type: "SELECT_TRAP", trapId: "vinhas" })).toBe(state);
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.ui.screen).toBe("room-preparation");
    expect(state.roomTrap).toBeUndefined();
  });

  it("limpa a escolha ao corrigir o dado", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 2 });
    state = gameReducer(state, { type: "SELECT_TRAP", trapId: "gargula" });
    state = gameReducer(state, { type: "CLEAR_DOOR_ROLL" });
    expect(state.roomTrap).toBeUndefined();
    expect(state.game?.spentTrapIds).toEqual([]);
  });

  it("não permite armadilhas em outras faixas", () => {
    const state = door(4);
    expect(gameReducer(state, { type: "SELECT_TRAP", trapId: "vinhas" })).toBe(state);
    expect(threatBudgets(3, 3)).toEqual([20, 16, 12]);
  });
});

describe("pressão após perdas", () => {
  it("mantém o orçamento original após a morte de um herói", () => {
    let state = door(4);
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "ogro" });
    state = gameReducer(state, { type: "START_COMBAT" });
    state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "eldrin" });
    state = gameReducer(state, { type: "ADJUST_HP", delta: -100 });
    state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 4 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    expect(state.threatBudget).toBe(16);
  });

});
