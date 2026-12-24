import { trapCatalog } from "../../data/traps";
import { cardNames } from "./card-assets";
import { getCardDetails } from "./card-details";

export const catalogTypes = ["hero", "boss", "monster", "potion", "trap"] as const;
export type CatalogType = typeof catalogTypes[number];
export type CatalogFilter = "all" | CatalogType;

export const catalogTypeLabels: Record<CatalogFilter, string> = {
  all: "Todas", hero: "Heróis", boss: "Chefes", monster: "Monstros",
  potion: "Poções", trap: "Armadilhas",
};

export function catalogType(name: string): CatalogType | undefined {
  const card = getCardDetails(name);
  if (!card) return undefined;
  if (card.type !== "item") return card.type;
  return trapCatalog.some((trap) => trap.name === name) ? "trap" : "potion";
}

export const catalogEntries = cardNames.flatMap((name) => {
  const type = catalogType(name);
  return type ? [{ name, type }] : [];
});
