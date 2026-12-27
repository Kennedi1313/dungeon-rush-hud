import { describe, expect, it } from "vitest";
import { createInitialState } from "../src/domain/initial-state";
import { gameReducer } from "../src/game/reducer";
import { publicRoomView } from "../src/features/room/room-client";

describe("visão pública do multiplayer", () => {
  it("mostra a seleção feita pelo mestre enquanto aguarda a batalha", () => {
    const state = gameReducer(createInitialState(), { type: "TOGGLE_HERO", heroId: "eldrin" });
    const view = publicRoomView(state);
    expect(view.phase).toBe("WAITING_FOR_MASTER");
    expect(view.combatants.map((unit) => unit.id)).toEqual(["eldrin"]);
  });

  it("compartilha somente os valores confirmados da batalha", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    state = gameReducer(state, { type: "START_DUNGEON" });
    state = { ...state, ui: { ...state.ui, screen: "battle", modalDraft: { id: "eldrin", hp: 1, ac: 1, statuses: [] } },
      combatants: [{ id: "eldrin", name: "Eldrin", type: "hero", hp: 17, maxHp: 25, ac: 10, baseAc: 10, initiative: 3, statuses: [] }] };
    const view = publicRoomView(state);
    expect(view.phase).toBe("BATTLE");
    expect(view.combatants[0].hp).toBe(17);
    expect(view.combatants[0]).not.toHaveProperty("baseAc");
    expect(view).not.toHaveProperty("modalDraft");
  });

  it("mantém os inimigos em segredo até o início do combate", () => {
    let state = createInitialState();
    state = gameReducer(state, { type: "TOGGLE_HERO", heroId: "eldrin" });
    expect(publicRoomView(state).presentation.screen).toBe("lobby");
    state = gameReducer(state, { type: "START_DUNGEON" });
    expect(publicRoomView(state).presentation.screen).toBe("door");
    state = gameReducer(state, { type: "SET_DOOR_ROLL", roll: 2 });
    state = gameReducer(state, { type: "SELECT_TRAP", trapId: "blackout" });
    expect(publicRoomView(state).presentation).toMatchObject({ screen: "door", roll: 2, trapId: "blackout" });
    state = gameReducer(state, { type: "CONTINUE_DOOR" });
    const waiting = publicRoomView(state);
    expect(waiting.presentation.screen).toBe("preparation");
    state = gameReducer(state, { type: "TOGGLE_MONSTER", monsterId: "ogro" });
    expect(state.selectedMonsterIds).toContain("ogro");
    expect(publicRoomView(state)).toEqual(waiting);
    state = gameReducer(state, { type: "START_COMBAT" });
    expect(publicRoomView(state).presentation.screen).toBe("battle");
    expect(publicRoomView(state).combatants.map((unit) => unit.id)).toContain("ogro");
  });
});
