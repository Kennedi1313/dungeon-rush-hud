import { heroSheets } from "../../data/heroes";

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const heroArt = new Map([...heroSheets]
  .sort((a, b) => (a.cardOrder ?? Infinity) - (b.cardOrder ?? Infinity))
  .map(hero => [hero.name, hero.art]));

const enemies = [
  "Illithid", "Beholder", "Nightwalker", "Balor", "Rato Gigante", "Goblin",
  "Esqueleto", "Zumbi", "Lobo Terrível", "Orc", "Ogro", "Cavaleiro Negro",
  "Aberração do Esgoto", "Aranha Gigante", "Gnoll Saqueador", "Cultista Sombrio",
  "Sombra Errante", "Demônio Menor", "Besta Deslocadora", "Devorador de Intelecto",
];

const items = new Map([
  ["Poção de Cura", 35], ["Poção de Mana", 36], ["Sorte Líquida", 37],
  ["Força de Vontade", 38], ["Poção da Vida", 41], ["Gárgula do Terror", 42],
  ["Vinhas", 43], ["Blackout", 44], ["Pitfall", 45],
]);

export const cardNames = [
  ...heroArt.keys(), ...enemies, ...Array.from(items.keys()).filter(name => name !== "Poção de Mana"),
];

export function characterArtPath(name: string) {
  const art = heroArt.get(name);
  if (art) return basePath + art;
  const index = enemies.indexOf(name);
  return index < 0 ? null : `${basePath}/art/characters/${15 + index}.webp`;
}

export function itemArtPath(name: string) {
  const id = items.get(name);
  return id ? `${basePath}/art/items/${id}.webp` : null;
}
