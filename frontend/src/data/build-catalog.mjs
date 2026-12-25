// Only the individual shared sheets are edited. Keep the web bundle self-contained.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const folder = fileURLToPath(new URL("../../../shared/heroes/", import.meta.url));
const ids = new Set(), names = new Set();
const sheets = readdirSync(folder).filter(file => file.endsWith(".json")).sort().map(file => {
  const sheet = JSON.parse(readFileSync(join(folder, file), "utf8"));
  const { id, name, hp, ac, initiative, className, race, bonus, art, groups } = sheet;
  if (!/^[a-z0-9-]+$/.test(id) || file !== id + ".json" || ids.has(id) ||
      !name || names.has(name) || !className || !race || !/^[+-]?\d+$/.test(bonus) ||
      ![hp, ac, initiative].every(Number.isInteger) || hp < 1 ||
      !/^\/art\/characters\/[a-z0-9-]+\.webp$/.test(art) ||
      !existsSync(new URL("../../public" + art, import.meta.url)) || groups?.length !== 2)
    throw new Error("Ficha ou arte inválida: " + file);
  ids.add(id);
  names.add(name);
  const abilities = new Set();
  for (const group of groups) {
    if (!group.title || !group.abilities.length) throw new Error("Nível inválido: " + file);
    for (const a of group.abilities) {
      const limits = [a.kiPool, a.perRoom].filter(n => n !== undefined);
      if (!a.name || !a.text || abilities.has(a.name) || limits.length > 1 ||
          limits.some(n => !Number.isInteger(n) || n < 1) || /\d+x? por sala/i.test(a.name) ||
          (a.attackRoll !== undefined && typeof a.attackRoll !== "boolean"))
        throw new Error("Habilidade inválida: " + file + " / " + a.name);
      abilities.add(a.name);
    }
  }
  return sheet;
});
if (!sheets.length) throw new Error("Catálogo de heróis vazio");
const output = new URL("./hero-catalog.generated.json", import.meta.url);
const data = JSON.stringify(sheets);
if (!existsSync(output) || readFileSync(output, "utf8") !== data) writeFileSync(output, data);
