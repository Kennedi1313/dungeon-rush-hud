// Only shared sheets are edited. The web bundle works without a server or database.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const usedArt = new Set();
const ids = new Set(),
  names = new Set();
const positive = (n) => Number.isInteger(n) && n > 0;
const dice = [4, 6, 8, 10, 12, 20];
const statuses = ["Atordoado", "Restrito", "Vantagem", "Desvantagem"];

function validateGroups(groups, file) {
  const abilities = new Set();
  for (const group of groups) {
    if (!group.title || !group.abilities.length) throw new Error("Nível inválido: " + file);
    for (const a of group.abilities) {
      const limits = [a.kiPool, a.perRoom].filter((n) => n !== undefined);
      if (
        !a.name ||
        !a.text ||
        abilities.has(a.name) ||
        limits.length > 1 ||
        limits.some((n) => !positive(n)) ||
        /\d+x? por sala/i.test(a.name) ||
        (a.attackRoll !== undefined && typeof a.attackRoll !== "boolean")
      )
        throw new Error("Habilidade inválida: " + file + " / " + a.name);
      abilities.add(a.name);
    }
  }
}

const valid = {
  heroes: (s) => typeof s.quote === "string" && s.quote.trim() && s.race && s.className && /^[+-]?\d+$/.test(s.bonus) && s.groups?.length === 2,
  bosses: (s) => typeof s.quote === "string" && s.quote.trim() && s.groups?.length && positive(s.threat),
  monsters: (s) => s.basicAttack && s.damage && s.ability && positive(s.threat),
  traps: (s) =>
    positive(s.dc) &&
    Array.isArray(s.statuses) &&
    s.statuses.every((status) => statuses.includes(status)) &&
    (s.damageDie === undefined || dice.includes(s.damageDie)),
  potions: (s) => {
    switch (s.kind) {
      case "heal":
        return positive(s.dice) && dice.includes(s.sides);
      case "revive":
        return positive(s.hp);
      case "will":
      case "advantage":
      case "mana":
        return true;
      default:
        return false;
    }
  },
};

function read(category) {
  const folder = fileURLToPath(new URL("../../../shared/" + category + "/", import.meta.url));
  const files = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort();
  if (!files.length) throw new Error("Catálogo vazio: " + category);
  return files
    .map((file) => {
      const s = JSON.parse(readFileSync(join(folder, file), "utf8"));
      const { id, name, hp, ac, initiative, art, groups } = s;
      const item = category === "potions" || category === "traps";
      const prefix = item ? "/art/items/" : "/art/characters/";
      const key = name
        .normalize("NFD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      if (
        !/^[a-z][a-z0-9-]*$/.test(id) ||
        file !== id + ".json" ||
        ids.has(id) ||
        (s.cardFocusX !== undefined && (!Number.isInteger(s.cardFocusX) || s.cardFocusX < 0 || s.cardFocusX > 100)) ||
        !key ||
        names.has(key) ||
        (!(category === "potions" && s.archived && !art) &&
          (!art?.startsWith(prefix) ||
           !/^[a-z][a-z0-9-]*\.webp$/.test(art.slice(prefix.length)) ||
           !existsSync(new URL("../../public" + art, import.meta.url)))) ||
        (item ? !s.effect : !positive(hp) || ![ac, initiative].every(Number.isInteger)) ||
        !valid[category](s)
      )
        throw new Error("Ficha ou arte inválida: " + file);
      if (groups) validateGroups(groups, file);
      if (item) {
        s.effect = s.effect.replace(/\{(\w+)\}/g, (_, key) => {
          if (!positive(s[key])) throw new Error("Campo inválido em " + file + ": " + key);
          return String(s[key]);
        });
      }
      if (art && !s.archived) usedArt.add(art);
      ids.add(id);
      names.add(key);
      return s;
    })
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
}

const catalog = {
  heroes: read("heroes"),
  monsters: read("monsters"),
  bosses: read("bosses"),
  potions: read("potions"),
  traps: Object.fromEntries(read("traps").map((t) => [t.id, t])),
};
for (const folder of ["/art/characters/", "/art/items/"]) {
  for (const file of readdirSync(new URL("../../public" + folder, import.meta.url))) {
    if (file.endsWith(".webp") && !usedArt.has(folder + file))
      throw new Error("Arte sem ficha ativa: " + folder + file);
  }
}
const output = new URL("./catalog.generated.json", import.meta.url);
const data = JSON.stringify(catalog);
if (!existsSync(output) || readFileSync(output, "utf8") !== data) writeFileSync(output, data);
