const assetNames = [
  "Eldrin", "Cedric", "Nyssa", "Brok", "Theia", "Atlas", "Kaelthyr", "Lysenda", "Lysara",
  "Kai Tung", "Echo", "Thorgar", "Luthien", "Morghena", "Illithid", "Beholder", "Nightwalker",
  "Balor", "Rato Gigante", "Goblin", "Esqueleto", "Zumbi", "Lobo Terrível", "Orc", "Ogro",
  "Cavaleiro Negro", "Aberração do Esgoto", "Cultista Sombrio", "Aranha Gigante", "Gnoll Saqueador",
  "Sombra Errante", "Demônio Menor", "Besta Deslocadora", "Devorador de Intelecto", "Poção de Cura",
  "Poção de Mana", "Sorte Líquida", "Força de Vontade",
];

const extraCards: Record<string, { id: number; file: string }> = {
  "Poção da Vida": { id: 41, file: "41 - Poção da Vida.png" },
  "Gárgula do Terror": { id: 42, file: "42 - Gárgula do Terror.png" },
  "Vinhas": { id: 43, file: "43 - Vinhas.png" },
  "Blackout": { id: 44, file: "44 - Blackout.png" },
  "Pitfall": { id: 45, file: "45 - Pitfall.png" },
};
export const cardNames = [...assetNames.filter((name) => name !== "Luthien" && name !== "Poção de Mana"), ...Object.keys(extraCards)];

export function cardAssetPath(name: string) {
  if (extraCards[name]) return `${basePath}/assets/${extraCards[name].file}`;
  const index = assetNames.indexOf(name);
  return index < 0 || name === "Luthien" ? null : `${basePath}/assets/${index + 1} - ${name}.png`;
}

export function characterArtPath(name: string) {
  const index = assetNames.indexOf(name === "Kael’thyr" ? "Kaelthyr" : name);
  const id = index + 1;
  return id >= 1 && id <= 34 && id !== 13 ? `${basePath}/art/characters/${id}.webp` : null;
}

export function itemArtPath(name: string) {
  if (extraCards[name]) return `${basePath}/art/items/${extraCards[name].id}.webp`;
  const id = assetNames.indexOf(name) + 1;
  return id >= 35 && id <= 38 ? `${basePath}/art/items/${id}.webp` : null;
}

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

