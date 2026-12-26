import { describe, expect, it } from "vitest";
import { abilityUseLimit, changeAbilityUse } from "../src/domain/ability-usage";
import { createInitialState } from "../src/domain/initial-state";
import { gameReducer } from "../src/game/reducer";
import { publicRoomView } from "../src/features/room/room-client";

describe("contadores de habilidades", () => {
  it("limita usos por sala e reconhece a reserva de Ki", () => {
    expect(abilityUseLimit("Eldrin", "Amarras mágicas · 2x por sala")).toBe(2);
    expect(abilityUseLimit("Kai Tung", "Ki · passiva · 4 por sala")).toBe(4);
    expect(abilityUseLimit("Kai Tung", "Golpe Atordoante · ação bônus · 1 Ki")).toBeUndefined();
    expect(changeAbilityUse(2, 1, 2)).toBe(2);
    expect(changeAbilityUse(0, -1, 2)).toBe(-1);
    expect(changeAbilityUse(-1, 1, 2)).toBe(0);
    expect(changeAbilityUse(-97, -1, 2)).toBe(-97);
  });

  it("conta por combatente, sincroniza e reinicia na próxima sala", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 10 });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "goblin" });
    state = gameReducer(state, { type: "START_COMBAT" });
    const abilityName = "Amarras mágicas · 2x por sala";
    for (let i = 0; i < 3; i++) state = gameReducer(state, {
      type: "CHANGE_ABILITY_USE", combatantId: "eldrin", abilityName, delta: 1,
    });
    expect(state.game?.abilityUses?.eldrin[abilityName]).toBe(2);
    expect(publicRoomView(state).presentation.abilityUses?.eldrin[abilityName]).toBe(2);
    state = gameReducer(state, { type: "CHANGE_ABILITY_USE", combatantId: "eldrin", abilityName, delta: -1 });
    expect(state.game?.abilityUses?.eldrin[abilityName]).toBe(1);
    expect(gameReducer(state, { type: "CHANGE_ABILITY_USE", combatantId: "eldrin", abilityName: "inexistente", delta: 1 })).toBe(state);
    for (let i = 0; i < 2; i++) state = gameReducer(state, {
      type: "CHANGE_ABILITY_USE", combatantId: "eldrin", abilityName, delta: -1,
    });
    expect(publicRoomView(state).presentation.abilityUses?.eldrin[abilityName]).toBe(-1);
    state = gameReducer(state, { type: "ADVANCE_ROOM" });
    expect(state.game?.abilityUses).toEqual({});
  });
});
