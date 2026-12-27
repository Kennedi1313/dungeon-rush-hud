import { heroCatalog, heroSheets } from "../../data/heroes";
import { monsterCatalog, monsterBasicAttacks } from "../../data/monsters";
import { bossCatalog, bossSheets } from "../../data/bosses";
import { trapCatalog } from "../../data/traps";
import { rewardCatalog } from "../../data/rewards";
import { heroAbilities, type AbilityGroup } from "../../data/hero-abilities";
import { bossAbilities } from "../../data/boss-abilities";
import { requiresAttackRoll } from "../../data/attack-rolls";

const normalize = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export type CardDetails = {
  name: string;
  subtitle?: string;
  quote?: string;
  type: "hero" | "monster" | "boss" | "item";
  itemKind?: "potion" | "trap";
  stats: { label: string; value: string | number; icon: "heart" | "shield" | "initiative" | "threat" | "plus" }[];
  groups: AbilityGroup[];
};

export function getCardDetails(name: string, bossMaxHp?: number): CardDetails | undefined {
  const matches = (entry: { name: string }) => normalize(entry.name) === normalize(name);
  const hero = heroCatalog.find(matches);
  const enemy = [...monsterCatalog, ...bossCatalog].find(matches);
  const item = rewardCatalog.find(matches);
  const trap = trapCatalog.find(matches);
  if (trap) return { name: trap.name, type: "item", itemKind: "trap", stats: [], groups: [{ title: "Armadilha", abilities: [
    { name: `CD ${trap.dc}`, text: `Cada herói rola 1d20. Falha: ${trap.effect}` },
  ] }] };
  const unit = hero ?? enemy;
  if (unit) {
    const groups = hero ? heroAbilities[hero.id] : enemy?.type === "boss" ? bossAbilities[enemy.id] :
      [{ title: "Habilidades", abilities: [
        ...(enemy?.damage ? [{ name: monsterBasicAttacks[enemy.id] ?? "Ataque básico", text: `Causa ${enemy.damage} de dano.`, attackRoll: true }] : []),
        ...(enemy?.ability ? [{ name: enemy.ability.split(":")[0], text: enemy.ability.split(":").slice(1).join(":").trim() }] : []),
      ] }];
    return {
      name: unit.name,
      quote: unit.type === "monster" ? undefined : (hero ? heroSheets : bossSheets).find(sheet => sheet.id === unit.id)?.quote,
      subtitle: hero ? `${hero.race} · ${hero.className}` : undefined,
      type: unit.type,
      stats: [
        { label: "PV", value: unit.type === "boss" ? (bossMaxHp ?? unit.maxHp) : unit.maxHp, icon: "heart" },
        { label: "CA", value: unit.ac, icon: "shield" },
        { label: "INI", value: unit.initiative, icon: "initiative" },
        ...(unit.bonus ? [{ label: "Bônus", value: unit.bonus, icon: "plus" as const }] : []),
      ],
      groups: (groups ?? []).map((group) => ({ ...group, abilities: group.abilities.map((ability) => ({
        ...ability,
        attackRoll: ("attackRoll" in ability && ability.attackRoll) || requiresAttackRoll(unit.id, ability.name),
      })) })),
    };
  }
  if (item) return { name: item.name, type: "item", itemKind: "potion", stats: [], groups: [{ title: "Efeito", abilities: [{ name: item.name, text: item.effect }] }] };
  return undefined;
}
