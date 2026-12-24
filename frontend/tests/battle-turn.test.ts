import { describe, expect, it } from "vitest";
import { advanceBattleTurn, nextTargetTurnRound } from "../src/domain/battle-turn";
import type { Combatant } from "../src/domain/types";
import { createInitialState } from "../src/domain/initial-state";
import { gameReducer } from "../src/game/reducer";

function unit(id: string, hp: number): Combatant {
  return { id, name: id, type: "hero", hp, maxHp: 10, ac: 10, baseAc: 10,
    initiative: 1, statuses: [], markers: [
      { id: "duration", kind: "duration", icon: "flame", color: "#e7a36c", value: 2 },
      { id: "counter", kind: "counter", icon: "star", color: "#e5cb81", value: 3 },
      { id: "marker", kind: "marker", icon: "shield", color: "#a9d391" },
    ] };
}

describe("turnos de batalha", () => {
  it("salva a duração escolhida no editor e a respeita ao avançar", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "goblin" });
    state = gameReducer(state, { type: "TOGGLE_STATUS", status: "Restrito" });
    expect(state.ui.modalDraft?.timedStatuses).toContain("Restrito");
    state = gameReducer(state, { type: "SET_STATUS_TIMED", status: "Restrito", timed: false });
    state = gameReducer(state, { type: "TOGGLE_STATUS", status: "Atordoado" });
    state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    expect(state.combatants.find((unit) => unit.id === "goblin")?.statusExpiry?.Restrito).toBeNull();
    state = gameReducer(state, { type: "ADVANCE_TURN" });
    expect(state.game?.turnNotice?.entries).toContainEqual(expect.objectContaining({ kind: "stunned", combatantId: "goblin" }));
    expect(gameReducer(state, { type: "ADVANCE_TURN" })).toBe(state);
    state = gameReducer(state, { type: "ACK_TURN_NOTICE" });
    expect(state.combatants.find((unit) => unit.id === "goblin")?.statuses).toEqual(["Restrito"]);
    expect(state.game?.turn?.combatantId).toBe("eldrin");
    expect(state.game?.turnNotice).toBeUndefined();
  });

  it("expira condições no fim do próximo turno do alvo, mesmo após ele já ter jogado", () => {
    const units = [unit("a", 10), unit("b", 10), unit("c", 10)];
    const turn = { combatantId: "b", round: 2 };
    expect(nextTargetTurnRound(turn, units, "a")).toBe(3);
    expect(nextTargetTurnRound(turn, units, "b")).toBe(2);
    expect(nextTargetTurnRound(turn, units, "c")).toBe(2);
    units[0].statuses = ["Atordoado", "Restrito", "Desvantagem"];
    units[0].statusExpiry = { Atordoado: 3, Restrito: null, Desvantagem: 3 };
    let result = advanceBattleTurn(turn, units);
    result = advanceBattleTurn(result.turn, result.units);
    expect(result.turn).toEqual({ combatantId: "a", round: 3 });
    expect(result.units[0].statuses).toEqual(["Atordoado", "Restrito", "Desvantagem"]);
    result = advanceBattleTurn(result.turn, result.units);
    expect(result.units[0].statuses).toEqual(["Restrito"]);
  });

  it("mantém a condição até o alvo terminar o turno da rodada atual", () => {
    const units = [unit("a", 10), unit("b", 10)];
    units[1].statuses = ["Restrito"];
    units[1].statusExpiry = { Restrito: 1 };
    const first = advanceBattleTurn({ combatantId: "a", round: 1 }, units);
    expect(first.units[1].statuses).toEqual(["Restrito"]);
    expect(advanceBattleTurn(first.turn, first.units).units[1].statuses).toEqual([]);
  });

  it("reduz durações apenas do combatente que encerrou o turno e pula derrotados", () => {
    const result = advanceBattleTurn({ combatantId: "a", round: 1 }, [unit("a", 10), unit("b", 0), unit("c", 10)]);
    expect(result.turn).toEqual({ combatantId: "c", round: 1 });
    expect(result.units[0].markers?.map((marker) => marker.value)).toEqual([1, 3, undefined]);
    expect(result.units[2].markers?.[0].value).toBe(2);
  });

  it("inicia a próxima rodada e remove durações encerradas", () => {
    const first = unit("a", 10);
    const last = unit("b", 10);
    last.markers = [{ id: "last", kind: "duration", icon: "moon", color: "#c5a3ec", value: 1 }];
    const result = advanceBattleTurn({ combatantId: "b", round: 2 }, [first, last]);
    expect(result.turn).toEqual({ combatantId: "a", round: 3 });
    expect(result.units[1].markers).toEqual([]);
  });
});

function digitalBattle() {
  let state = gameReducer(createInitialState(), { type: "DIGITAL", event: { kind: "start", heroes: ["cedric"], room: 1, id: 1 } });
  state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
  state = gameReducer(state, { type: "CONTINUE_DOOR" });
  state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
  return gameReducer(state, { type: "START_COMBAT" });
}

it("conta o turno de Cedric ao marcar Vantagem", () => {
  let state = digitalBattle();
  expect(state.game?.turn?.combatantId).toBe("cedric");
  state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "cedric" });
  state = gameReducer(state, { type: "TOGGLE_STATUS", status: "Vantagem" });
  state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
  expect(state.combatants[0].statuses).toContain("Vantagem");
  expect(gameReducer(state, {type:"ADVANCE_TURN"}).combatants[0].statuses).toEqual([]);
});

it.each(["gargula", "vinhas", "blackout", "pitfall"] as const)("resolve %s uma vez, mesmo após retomar", trap => {
  let state = digitalBattle();
  state = {...state, game:{...state.game!, pendingTrapNotice:trap}};
  const action = {type:"TRAP_RESULTS" as const, room:1, trap, saves:{cedric:1},
    rolls:[{room:1,id:3,who:"cedric",label:"Pitfall",values:[5],sides:8,total:5,secret:false,mod:0}]};
  expect(gameReducer(state, {...action,saves:{cedric:20}}).combatants).toEqual(state.combatants);
  state = gameReducer(state, action);
  expect(state.combatants[0].hp).toBe(trap === "pitfall" ? 25 : 30);
  expect(state.combatants[0].statuses).toEqual({gargula:["Atordoado"],vinhas:["Restrito"],blackout:["Desvantagem"],pitfall:[]}[trap]);
  const copy = JSON.parse(JSON.stringify(state));
  expect(gameReducer(copy, action)).toBe(copy);
  state = gameReducer(state, {type:"ACK_TRAP_NOTICE"});
  state = gameReducer(state, {type:trap === "gargula" ? "ACK_TURN_NOTICE" : "ADVANCE_TURN"});
  expect(state.game?.turn?.combatantId).toBe("goblin");
  expect(state.combatants[0].statuses).toEqual([]);
});

it.each([true, false])("libera Ataque Extra na sala 3 (digital %s)", digital => {
  const state = digitalBattle();
  if (!digital) delete state.game!.digitalAck;
  const action = {type:"CHANGE_ABILITY_USE", combatantId:"cedric", abilityName:"Ataque Extra · ação bônus · 2x por sala", delta:1} as const;
  expect(gameReducer(state,action)).toBe(state);
  const third = {...state, game:{...state.game!, currentRoom:3}};
  expect(gameReducer(third,action).game?.abilityUses?.cedric?.[action.abilityName]).toBe(1);
});

it.each(["Vantagem", "Desvantagem", "Restrito", "Atordoado"] as const)(
  "expira %s no turno atual em partidas locais e com dados físicos", status => {
    let state = createInitialState();
    for (const heroId of ["brok", "eldrin"]) state = gameReducer(state, { type: "TOGGLE_HERO", heroId });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    expect(state.game?.turn?.combatantId).toBe("brok");
    expect(state.game?.digitalAck).toBeUndefined();
    state = gameReducer(state, { type: "SELECT_COMBATANT", combatantId: "brok" });
    state = gameReducer(state, { type: "TOGGLE_STATUS", status });
    state = gameReducer(state, { type: "CONFIRM_COMBATANT" });
    expect(state.combatants[0].statuses).toContain(status);
    state = gameReducer(state, { type: status === "Atordoado" ? "ACK_TURN_NOTICE" : "ADVANCE_TURN" });
    expect(state.game?.turn?.combatantId).toBe("eldrin");
    expect(state.combatants[0].statuses).toEqual([]);
    expect(state.game?.heroProgress?.brok.statuses).toEqual([]);
  },
);

it("consome uma poção digital uma única vez no turno do dono, inclusive no chefe", () => {
  const battle = digitalBattle();
  const state = { ...battle, game: { ...battle.game!, currentRoom: 5, heldRewardIds: ["pocao-cura", "sorte-liquida"] } };
  const event = { kind: "potion", room: 5, id: 8, hero: "cedric", round: 1, rewardId: "pocao-cura" } as const;
  for (const invalid of [{hero:"eldrin"}, {round:2}, {rewardId:"pocao-vida"}]) {
    const rejected = gameReducer(state, {type:"DIGITAL", event: {...event, ...invalid}});
    expect(rejected.game?.heldRewardIds).toEqual(state.game.heldRewardIds);
    expect(rejected.game?.turn).toEqual(state.game.turn);
  }
  const used = gameReducer(state, {type:"DIGITAL", event});
  expect(used.game?.heldRewardIds).toEqual(["sorte-liquida"]);
  expect(used.game?.turn?.combatantId).toBe("goblin");
  expect(used.game?.turnNotice?.entries[0].rewardId).toBe("pocao-cura");
  expect(gameReducer(used, {type:"DIGITAL",event})).toBe(used);
  const raced = gameReducer(state, {type:"USE_REWARD", rewardId:"sorte-liquida"});
  expect(gameReducer(raced, {type:"DIGITAL",event}).game?.heldRewardIds).toEqual(["pocao-cura"]);
});
