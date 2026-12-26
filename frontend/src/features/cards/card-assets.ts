import { heroSheets } from "../../data/heroes";
import catalog from "../../data/catalog.generated.json";

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function byCardOrder(a: { cardOrder?: number }, b: { cardOrder?: number }) {
  return (a.cardOrder ?? Infinity) - (b.cardOrder ?? Infinity);
}

const characters = [
  ...[...heroSheets].sort(byCardOrder),
  ...catalog.bosses,
  ...[...catalog.monsters].sort(byCardOrder),
];
export function cardArtPosition(name: string) {
  const sheet = characters.find(s => s.name === name);
  return sheet && "cardFocusX" in sheet && typeof sheet.cardFocusX === "number"
    ? `${sheet.cardFocusX}% 20%`
    : undefined;
}

const items = [...catalog.potions, ...Object.values(catalog.traps)];
export const cardNames = [
  ...characters,
  ...items.filter((item) => !("archived" in item && item.archived)),
].map((sheet) => sheet.name);

export function characterArtPath(name: string) {
  const sheet = characters.find((s) => s.name === name);
  return sheet ? basePath + sheet.art : null;
}

export function itemArtPath(name: string) {
  const sheet = items.find((s) => s.name === name);
  return sheet?.art ? basePath + sheet.art : null;
}
