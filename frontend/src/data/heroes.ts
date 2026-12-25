import type { Hero } from "../domain/types";
import sheets from "./hero-catalog.generated.json";

type HeroSheet = Omit<Hero, "type" | "maxHp"> & {
  art: string;
  order?: number;
  cardOrder?: number;
  groups: {
    title: string;
    abilities: { name: string; text: string; attackRoll?: boolean; perRoom?: number; kiPool?: number }[];
  }[];
};

export const heroSheets: HeroSheet[] = sheets;

// Do not copy artwork or ability descriptions into room saves and socket messages.
export const heroCatalog: Hero[] = [...heroSheets]
  .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
  .map(({ id, name, className, race, hp, ac, initiative, bonus }) => ({
    id, name, className, race, hp, maxHp: hp, ac, initiative, bonus, type: "hero",
  }));
