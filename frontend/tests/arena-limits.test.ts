import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { heroAbilities } from "../src/data/hero-abilities";
import { abilityMarkers } from "../src/features/cards/ability-markers";

it("mantém os limites de usos da Arena iguais aos das cartas", () => {
  const limits = JSON.parse(
    readFileSync(
      new URL("../../backend/src/main/resources/arena-uses.json", import.meta.url),
      "utf8",
    ),
  );
  for (const [id, groups] of Object.entries(heroAbilities)) {
    const expected: Record<string, number> = {};
    for (const { name } of groups.flatMap((g) => g.abilities)) {
      const m = abilityMarkers(name);
      const limit = m.perRoom ?? (m.kiPool ? m.ki : undefined);
      if (limit) expected[name] = limit;
    }
    expect(limits[id]).toEqual(expected);
  }
});
