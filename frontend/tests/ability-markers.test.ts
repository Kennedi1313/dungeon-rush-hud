import { describe, expect, it } from "vitest";
import { abilityMarkers } from "../src/features/cards/ability-markers";

describe("marcadores de habilidades", () => {
  it("separa reação e usos por sala", () => {
    expect(abilityMarkers("Escudo · reação · 1x por sala")).toMatchObject({
      name: "Escudo", timing: ["reaction"], perRoom: 1,
    });
  });
  it("reconhece ação bônus e custo de Ki", () => {
    expect(abilityMarkers("Rajada de Golpes · ação bônus · 1 Ki")).toMatchObject({
      name: "Rajada de Golpes", timing: ["bonus"], ki: 1, kiPool: false,
    });
  });
  it("distingue a reserva de Ki dos usos por sala", () => {
    const markers = abilityMarkers("Ki · passiva · 5 por sala");
    expect(markers).toMatchObject({ timing: ["passive"], ki: 5, kiPool: true });
    expect(markers.perRoom).toBeUndefined();
  });
  it("reconhece passivas de monstros", () => {
    expect(abilityMarkers("Guarda (Passiva)")).toMatchObject({ name: "Guarda", timing: ["passive"] });
  });
});
