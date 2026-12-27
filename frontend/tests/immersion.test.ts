import { afterEach, describe, expect, it, vi } from "vitest";
import { defaults, readPreferences } from "../src/features/battle/immersion";

afterEach(() => vi.unstubAllGlobals());

describe("Preferências de imersão", () => {
  it("começa em silêncio mesmo quando o navegador bloqueia armazenamento", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readPreferences()).toEqual({ ...defaults, enabled: false });
  });
  it("descarta o JSON quebrado sem bloquear a partida", () => {
    vi.stubGlobal("localStorage", { getItem: () => "{;" });
    expect(readPreferences()).toEqual(defaults);
  });
  it("preserva canais válidos e ignora dados fora da faixa", () => {
    vi.stubGlobal("localStorage", {
      getItem: () =>
        JSON.stringify({ enabled: "yes", motion: false, music: 101, air: 0, effects: 100 }),
    });
    expect(readPreferences()).toEqual({ ...defaults, motion: false, air: 0, effects: 100 });
  });
  it("não lê a campanha para montar a configuração", () => {
    const getItem = vi.fn(() => JSON.stringify({ ...defaults, enabled: true }));
    vi.stubGlobal("localStorage", { getItem });
    expect(readPreferences().enabled).toBe(true);
    expect(getItem).toHaveBeenCalledExactlyOnceWith("dungeon-rush-immersion-v1");
  });
});

import { doorEffect } from "../src/domain/dungeon";
it("distingue os vinte resultados da porta sem confundir o baú com a ameaça baixa", () => {
  expect(Array.from({ length: 20 }, (_, i) => doorEffect(i + 1))).toEqual([
    "pact",
    "trap",
    "trap",
    "high",
    "high",
    ...Array(10).fill("medium"),
    "low",
    "low",
    "chest",
    "chest",
    "blessing",
  ]);
  expect(doorEffect()).toBeUndefined();
});
