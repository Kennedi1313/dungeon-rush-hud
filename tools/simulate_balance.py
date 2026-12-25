#!/usr/bin/env python3
"""Monte Carlo de encontros físicos. Uso: python3 tools/simulate_balance.py --runs 1000"""
import argparse
import itertools
import json
import random
import re
import statistics
import zlib
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read_catalog(filename):
    text = (ROOT / "frontend/src/data" / filename).read_text()
    entries = {}
    for block in re.findall(r"  \{\s*id:.*?\n  \}", text, re.S):
        def field(name, default=None):
            match = re.search(rf'\b{name}:\s*(?:"([^"]*)"|(-?\d+))', block)
            return (match.group(1) if match.group(1) is not None else int(match.group(2))) if match else default
        key = field("id")
        if key:
            entries[key] = {k: field(k) for k in ("name", "hp", "ac", "initiative", "threat", "damage", "bonus")}
    return entries


MONSTERS = read_catalog("monsters.ts")
HEROES = read_catalog("heroes.ts")
HERO_IDS = ("atlas", "brok", "thorgar")


@dataclass
class Unit:
    id: str
    hp: int
    max_hp: int
    ac: int
    ini: int
    stun: bool = False
    restricted: bool = False
    disadvantage: bool = False
    summoned: bool = False
    tenacious: bool = True

    @property
    def alive(self):
        return self.hp > 0


def simulate(ids, level, rng, start_hp=1.0, enemy_bonus=0, focus=True, trap=None):
    def die(n):
        return rng.randint(1, n)

    def damage_dice(expr):
        n, sides = map(int, expr.split("d"))
        return sum(die(sides) for _ in range(n))

    def attack_roll(bonus, ac, advantage=False, disadvantage=False):
        a = die(20)
        if advantage != disadvantage:
            b = die(20)
            a = max(a, b) if advantage else min(a, b)
        return a + bonus >= ac, a

    heroes = {k: Unit(k, max(1, round(HEROES[k]["hp"] * start_hp)), HEROES[k]["hp"],
                      HEROES[k]["ac"], HEROES[k]["initiative"]) for k in HERO_IDS}
    enemies = [Unit(k, MONSTERS[k]["hp"], MONSTERS[k]["hp"], MONSTERS[k]["ac"],
                    MONSTERS[k]["initiative"]) for k in ids]
    start_total = sum(h.hp for h in heroes.values())
    if trap:
        for h in heroes.values():
            dc = 14 if trap in ("blackout", "pitfall") else 12
            if die(20) >= dc:
                continue
            if trap == "gargula":
                h.disadvantage = True
            elif trap == "vinhas":
                h.restricted = True
            elif trap == "blackout":
                h.disadvantage = True
            elif trap == "pitfall":
                h.hp = max(0, h.hp - die(12))
    uses = {"fury": 1, "reckless": 3, "guard": 2, "atlas_intercept": 2, "intercept": 2,
            "heal": 1, "smite": 3, "unkillable": 1, "retaliate": 1, "taunt": 3}
    fury_turns = 0
    mark = None
    taunt_until = 0
    reckless_target = False
    round_no = 0

    def living(collection):
        return [u for u in collection if u.alive]

    def hurt(unit, amount):
        if unit.id == "zumbi" and unit.tenacious and unit.hp - amount <= 0:
            unit.hp = 1
            unit.tenacious = False
        elif unit.id == "thorgar" and level == 2 and uses["unkillable"] and unit.hp - amount <= 0:
            unit.hp = 1
            uses["unkillable"] = 0
        else:
            unit.hp = max(0, unit.hp - amount)

    def enemy_priority(e):
        # Eliminar primeiro inimigos que controlam ou mantêm a luta.
        weight = {"ogro": 1.5, "cultista-sombrio": 1.8, "cavaleiro-negro": 1.3,
                  "demonio-menor": 1.3, "aranha-gigante": 1.3}.get(e.id, 1)
        return weight * (MONSTERS[e.id]["threat"] + 2) / max(1, e.hp)

    def hero_attack(h, target, advantage=False):
        nonlocal mark
        if not target.alive:
            return False
        enemy_ac = target.ac
        if any(e.alive and e.id == "cavaleiro-negro" for e in enemies):
            enemy_ac += 1
        if target.id == "rato-gigante" and len(living(enemies)) >= 2:
            enemy_ac += 1
        if target.id == "goblin" and target.hp < target.max_hp:
            enemy_ac += 2
        beast_key = (h.id, id(target))
        disadv = h.disadvantage or target.id == "besta-deslocadora" and beast_key not in beast_seen
        if target.id == "besta-deslocadora":
            beast_seen.add(beast_key)
        hit, _ = attack_roll(2, enemy_ac, advantage or target.restricted or target.stun, disadv)
        if not hit:
            if target.id == "devorador-de-intelecto":
                hurt(h, 1)
            return False
        if h.id == "brok":
            amount = die(12) + 2 + (3 if fury_turns else 0)
        elif h.id == "thorgar":
            amount = die(8) + 2
            if level == 2 and uses["smite"]:
                amount += die(8)
                uses["smite"] -= 1
        else:
            amount = die(6) + 2
        hurt(target, amount)
        if not target.alive:
            if target.id == "esqueleto":
                hurt(h, 1)
            if mark == target.id:
                mark = None
            # Evita cadeia infinita de esqueletos invocados.
            if not target.summoned and any(e.alive and e.id == "cultista-sombrio" for e in enemies):
                data = MONSTERS["esqueleto"]
                enemies.append(Unit("esqueleto", data["hp"], data["hp"], data["ac"], data["initiative"], summoned=True))
        return True

    beast_seen = set()
    while living(heroes.values()) and living(enemies) and round_no < 40:
        round_no += 1
        reactions = set()
        # Empates de iniciativa favorecem heróis.
        order = sorted(list(heroes.values()) + list(enemies),
                       key=lambda u: (-u.ini, 0 if u.id in HERO_IDS else 1))
        for unit in order:
            if not unit.alive or not living(heroes.values()) or not living(enemies):
                continue
            was_stunned = unit.stun
            unit.stun = False
            # Condições recebidas depois deste turno ficam para o próximo.
            unit.restricted = False if was_stunned else unit.restricted
            if was_stunned:
                unit.disadvantage = False
                unit.restricted = False
                continue
            if unit.id in HERO_IDS:
                h = unit
                targets = living(enemies)
                target = max(targets, key=enemy_priority)
                if h.id == "brok":
                    reckless = False
                    if uses["fury"]:
                        uses["fury"] = 0
                        fury_turns = 3
                    elif uses["reckless"]:
                        uses["reckless"] -= 1
                        reckless = True
                        reckless_target = True
                    hero_attack(h, target, reckless)
                    if level == 2 and fury_turns and h.alive and target.alive:
                        hero_attack(h, target)
                    fury_turns = max(0, fury_turns - 1)
                elif h.id == "thorgar":
                    wounded = min(living(heroes.values()), key=lambda x: x.hp / x.max_hp)
                    if uses["heal"] and wounded.hp <= wounded.max_hp * .55:
                        wounded.hp = min(wounded.max_hp, wounded.hp + die(6) + 2)
                        uses["heal"] = 0
                    elif mark is None and round_no == 1:
                        mark = target.id  # Marca do Desafio, uma ação normal.
                    else:
                        hero_attack(h, target)
                else:
                    allies_low = any(x.alive and x.id != "atlas" and x.hp <= 12 for x in heroes.values())
                    if level == 2 and uses["taunt"] and h.hp > 12 and allies_low and len(living(enemies)) >= 2:
                        uses["taunt"] -= 1
                        taunt_until = round_no + 1
                        reactions.add("atlas")  # Não usa outras habilidades durante a provocação.
                    else:
                        hero_attack(h, target)
                h.disadvantage = False
                h.restricted = False
                continue

            enemy = unit
            candidates = living(heroes.values())
            if taunt_until > round_no and heroes["atlas"].alive:
                target = heroes["atlas"]
            elif focus:
                target = min(candidates, key=lambda h: (h.hp, h.max_hp))
            else:
                target = rng.choice(candidates)
            # Reações defensivas declaradas antes da rolagem.
            extra_ac = 0
            if target.id != "atlas" and heroes["atlas"].alive and "atlas" not in reactions and uses["guard"]:
                uses["guard"] -= 1
                reactions.add("atlas")
                extra_ac = 5
            elif target.id != "thorgar" and heroes["thorgar"].alive and "thorgar" not in reactions and uses["intercept"] and target.hp <= 15:
                uses["intercept"] -= 1
                reactions.add("thorgar")
                target = heroes["thorgar"]
            advantage = target.restricted or target.stun or (target.id == "brok" and reckless_target)
            disadvantage = mark == enemy.id and target.id != "thorgar" and heroes["thorgar"].alive
            hit, roll = attack_roll(enemy_bonus, target.ac + extra_ac, advantage, disadvantage)
            if target.id == "brok" and reckless_target:
                reckless_target = False
            if hit:
                amount = damage_dice(MONSTERS[enemy.id]["damage"])
                if enemy.id == "orc" and enemy.hp < enemy.max_hp / 2:
                    amount += 2
                if enemy.id == "lobo-terrivel" and len(living(enemies)) > 2:
                    amount += 2
                if enemy.id == "gnoll-saqueador" and target.hp < target.max_hp / 2:
                    amount += die(4)
                hurt(target, amount)
                if enemy.id == "ogro" and roll >= 12:
                    target.stun = True
                if enemy.id in ("aranha-gigante", "aber-racao-do-esgoto"):
                    target.restricted = True
                if enemy.id in ("sombra-errante", "demonio-menor"):
                    target.disadvantage = True
                if level == 2 and target.id != "brok" and heroes["brok"].alive and "brok" not in reactions and uses["retaliate"]:
                    uses["retaliate"] = 0
                    reactions.add("brok")
                    hurt(enemy, die(12))
    won = not living(enemies) and bool(living(heroes.values()))
    return {"won": won, "timeout": round_no >= 40 and bool(living(heroes.values())) and bool(living(enemies)),
            "fallen": sum(not h.alive for h in heroes.values()),
            "rounds": round_no, "loss": start_total - sum(h.hp for h in heroes.values())}


def run_group(ids, level, runs, seed, **kwargs):
    rng = random.Random(seed + zlib.crc32(("|".join(ids) + str(level) + str(kwargs)).encode()))
    results = [simulate(ids, level, rng, **kwargs) for _ in range(runs)]
    return {"wipe": round(100 * sum(r["fallen"] == len(HERO_IDS) for r in results) / runs, 2),
            "timeout": round(100 * sum(r["timeout"] for r in results) / runs, 2),
            "wipe_or_timeout": round(100 * sum(not r["won"] for r in results) / runs, 2),
            "any_fallen": round(100 * sum(r["fallen"] > 0 for r in results) / runs, 2),
            "rounds": round(statistics.mean(r["rounds"] for r in results), 2),
            "net_hp_loss": round(statistics.mean(r["loss"] for r in results), 2)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", type=int, default=1000)
    parser.add_argument("--seed", type=int, default=72491)
    parser.add_argument("--sweep", action="store_true", help="Avalia todas as combinações de até 3 monstros")
    parser.add_argument("--validate", action="store_true", help="Valida encontros candidatos e cenários de pressão")
    parser.add_argument("--calibrate", action="store_true", help="Compara tetos candidatos em cenários de pressão")
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("--runs deve ser positivo")
    if args.calibrate:
        candidates = {
            1: {
                "facil_7": ("rato-gigante", "esqueleto", "orc"),
                "medio_10": ("rato-gigante", "orc", "ogro"),
                "medio_10_outro": ("rato-gigante", "ogro", "sombra-errante"),
                "dificil_12": ("lobo-terrivel", "orc", "ogro"),
                "dificil_12_outro": ("cavaleiro-negro", "ogro"),
                "dificil_13": ("orc", "ogro", "sombra-errante"),
                "atual_18": ("cavaleiro-negro", "demonio-menor", "ogro"),
            },
            2: {
                "facil_10": ("goblin", "lobo-terrivel", "ogro"),
                "medio_14": ("lobo-terrivel", "ogro", "demonio-menor"),
                "medio_14_outro": ("orc", "ogro", "besta-deslocadora"),
                "dificil_18": ("cavaleiro-negro", "demonio-menor", "ogro"),
                "dificil_17_outro": ("ogro", "cavaleiro-negro", "besta-deslocadora"),
                "atual_20": ("cavaleiro-negro", "cultista-sombrio", "demonio-menor"),
            },
        }
        output = []
        for level, groups in candidates.items():
            for label, ids in groups.items():
                for scenario, options in (
                    ("focus_full", {}), ("focus_70hp", {"start_hp": .7}),
                    ("focus_enemy_plus2", {"enemy_bonus": 2}),
                    ("spread_full", {"focus": False}),
                    ("focus_blackout", {"trap": "blackout"}),
                    ("focus_pitfall", {"trap": "pitfall"}),
                ):
                    output.append({"level": level, "group": label, "ids": ids,
                                   "threat": sum(MONSTERS[i]["threat"] for i in ids),
                                   "scenario": scenario, **run_group(ids, level, args.runs, args.seed, **options)})
        print(json.dumps({"runs": args.runs, "seed": args.seed, "results": output}, ensure_ascii=False, indent=2))
        return
    if args.validate:
        candidates = {
            1: {
                "facil_7": ("rato-gigante", "esqueleto", "orc"),
                "medio_9": ("esqueleto", "lobo-terrivel", "orc"),
                "dificil_12": ("lobo-terrivel", "orc", "ogro"),
                "dificil_12_outro": ("cavaleiro-negro", "ogro"),
                "atual_18": ("cavaleiro-negro", "demonio-menor", "ogro"),
            },
            2: {
                "facil_10": ("goblin", "lobo-terrivel", "ogro"),
                "medio_14": ("lobo-terrivel", "ogro", "demonio-menor"),
                "dificil_18": ("cavaleiro-negro", "demonio-menor", "ogro"),
                "dificil_17_outro": ("ogro", "cavaleiro-negro", "besta-deslocadora"),
                "atual_20": ("cavaleiro-negro", "cultista-sombrio", "demonio-menor"),
            },
        }
        output = []
        for level, groups in candidates.items():
            for label, ids in groups.items():
                for scenario, options in (
                    ("focus_full", {}), ("focus_70hp", {"start_hp": .7}),
                    ("focus_enemy_plus2", {"enemy_bonus": 2}),
                    ("spread_full", {"focus": False}),
                    ("focus_blackout", {"trap": "blackout"}),
                    ("focus_pitfall", {"trap": "pitfall"}),
                ):
                    output.append({"level": level, "group": label, "ids": ids,
                                   "threat": sum(MONSTERS[i]["threat"] for i in ids),
                                   "scenario": scenario, **run_group(ids, level, args.runs, args.seed, **options)})
        print(json.dumps({"runs": args.runs, "seed": args.seed, "results": output}, ensure_ascii=False, indent=2))
        return
    if args.sweep:
        output = []
        for count in (1, 2, 3):
            for ids in itertools.combinations(MONSTERS, count):
                cost = sum(MONSTERS[i]["threat"] for i in ids)
                if not 5 <= cost <= 20:
                    continue
                for level in (1, 2):
                    output.append({"level": level, "ids": ids, "threat": cost,
                                   **run_group(ids, level, args.runs, args.seed)})
        print(json.dumps({"runs": args.runs, "seed": args.seed, "results": output}, ensure_ascii=False))
        return
    groups = {
        "ogro+orc": ("ogro", "orc"),
        "cavaleiro+demonio": ("cavaleiro-negro", "demonio-menor"),
        "cavaleiro+demonio+ogro": ("cavaleiro-negro", "demonio-menor", "ogro"),
        "cavaleiro+cultista+demonio": ("cavaleiro-negro", "cultista-sombrio", "demonio-menor"),
        "cavaleiro+ogro+sombra": ("cavaleiro-negro", "ogro", "sombra-errante"),
        "ogro+demonio+orc": ("ogro", "demonio-menor", "orc"),
        "cavaleiro+ogro": ("cavaleiro-negro", "ogro"),
        "ogro+goblin+esqueleto": ("ogro", "goblin", "esqueleto"),
        "cavaleiro+orc": ("cavaleiro-negro", "orc"),
        "demonio+ogro": ("demonio-menor", "ogro"),
        "cavaleiro+ogro+orc": ("cavaleiro-negro", "ogro", "orc"),
        "cavaleiro+demonio+sombra": ("cavaleiro-negro", "demonio-menor", "sombra-errante"),
        "demonio+ogro": ("demonio-menor", "ogro"),
        "ogro+sombra": ("ogro", "sombra-errante"),
        "cavaleiro+cultista": ("cavaleiro-negro", "cultista-sombrio"),
    }
    output = []
    for level in (1, 2):
        for label, ids in groups.items():
            for scenario, options in (
                ("focus_full", {}),
                ("focus_70hp", {"start_hp": .7}),
                ("focus_enemy_plus2", {"enemy_bonus": 2}),
                ("spread_full", {"focus": False}),
            ):
                output.append({"level": level, "group": label, "threat": sum(MONSTERS[i]["threat"] for i in ids),
                               "scenario": scenario, **run_group(ids, level, args.runs, args.seed, **options)})
    print(json.dumps({"runs": args.runs, "seed": args.seed, "results": output}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
