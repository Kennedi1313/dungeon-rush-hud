import { heroSheets } from "./heroes";

export type CardAbility = { name: string; text: string; attackRoll?: boolean };
export type AbilityGroup = { title: string; abilities: CardAbility[] };

// Full titles remain the counter keys in campaign saves and Arena messages.
export const heroAbilities: Record<string, AbilityGroup[]> = Object.fromEntries(
  heroSheets.map(({ id, groups }) => [id, groups.map(({ title, abilities }) => ({
    title,
    abilities: abilities.map(({ name, text, attackRoll, perRoom, kiPool }) => ({
      name: name + (perRoom ? ` · ${perRoom}x por sala` : kiPool ? ` · ${kiPool} por sala` : ""),
      text,
      attackRoll: attackRoll ?? false,
    })),
  }))]),
);
