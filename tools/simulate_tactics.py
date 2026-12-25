#!/usr/bin/env python3
"""Monte Carlo tático aproximado. Não modifica as regras do HUD.

Uso: python3 tools/simulate_tactics.py --runs 500 --output /tmp/tactics.json
Os valores e custos vêm de frontend/src/data. Políticas de decisão são heurísticas.
"""
import argparse
import json
import random
import statistics
import zlib
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from simulate_balance import HEROES, MONSTERS

@dataclass
class Fighter:
    key: str
    hp: int
    max_hp: int
    ac: int
    ini: int
    bonus: int
    hero: bool
    turns: int = 0
    effects: dict = field(default_factory=dict)
    uses: Counter = field(default_factory=Counter)
    flags: dict = field(default_factory=dict)
    immune_until: int = 0
    summoned: bool = False

    @property
    def alive(self):
        return self.hp > 0

    def effect(self, name):
        return name in self.effects

    def apply(self, name):
        self.effects[name] = self.turns + 1

    def end_turn(self):
        self.effects = {k: v for k, v in self.effects.items() if v > self.turns}

    def use(self, key, maximum):
        if self.uses[key] >= maximum:
            return False
        self.uses[key] += 1
        return True

    def available(self, key, maximum):
        return self.uses[key] < maximum


class Fight:
    def __init__(self, team, ids, level, rng, variant="base", hp=1., enemy_bonus=0, focus=True, trap=None):
        self.rng, self.level, self.variant = rng, level, variant
        self.enemy_bonus, self.focus = enemy_bonus, focus
        self.round = 0
        self.reacted = set()
        self.stats = Counter()
        self.cult_summons = 0
        self.heroes = []
        self.enemies = []
        for key in team:
            d = HEROES[key]
            self.heroes.append(Fighter(key, max(1, round(d["hp"] * hp)), d["hp"], d["ac"],
                                      d["initiative"], int(d["bonus"]), True))
        for key in ids:
            self.spawn(key)
        self.start_hp = sum(h.hp for h in self.heroes)
        self.mark = None
        self.taunt = False
        self.stun_immunity = variant in ("control_guard", "stun_guard", "combined")
        self.stun_resist = variant in ("control_guard", "stun_resist", "combined")
        self.cedric_trim = variant in ("burst_cap", "cedric_trim", "combined")
        self.brok_cap = variant in ("burst_cap", "brok_cap", "combined")
        self.smite_cap = variant in ("burst_cap", "smite_cap", "combined")
        if trap:
            for h in self.heroes:
                if self.die(20) >= (14 if trap in ("blackout", "pitfall") else 12):
                    continue
                if trap == "gargula" and h.key != "morghena":
                    h.flags["next_attack_disadv"] = True
                if trap == "blackout" and h.key != "morghena":
                    h.apply("disadv")
                if trap == "vinhas":
                    h.apply("restricted")
                if trap == "pitfall":
                    self.hurt(h, self.die(12))

    def die(self, n):
        return self.rng.randint(1, n)

    def dice(self, expr):
        count, faces = map(int, expr.split("d"))
        return sum(self.die(faces) for _ in range(count))

    def spawn(self, key, summoned=False):
        d = MONSTERS[key]
        u = Fighter(key, d["hp"], d["hp"], d["ac"], d["initiative"], self.enemy_bonus, False,
                    summoned=summoned)
        self.enemies.append(u)
        return u

    def alive(self, hero):
        return [u for u in (self.heroes if hero else self.enemies) if u.alive]

    def hero(self, key):
        return next((h for h in self.heroes if h.key == key and h.alive), None)

    def hurt(self, u, amount, source=None):
        if not u.alive:
            return
        old = u.hp
        if u.key == "zumbi" and amount >= u.hp and u.use("tenacious", 1):
            u.hp = 1
        elif u.key == "thorgar" and self.level == 2 and amount >= u.hp and u.use("unkillable", 1):
            u.hp = 1
            self.stats["inquebravel"] += 1
        else:
            u.hp = max(0, u.hp - amount)
        self.stats["damage_heroes" if u.hero else "damage_enemies"] += old - u.hp
        if source:
            self.stats["damage_" + source] += old - u.hp
        if not u.alive and not u.hero:
            if self.mark is u:
                self.mark = None
            if (not u.summoned and any(e.alive and e.key == "cultista-sombrio" for e in self.enemies)
                    and (self.variant != "cult_cap" or self.cult_summons < 1)):
                self.spawn("esqueleto", summoned=True)
                self.cult_summons += 1
                self.stats["summons"] += 1

    def stun(self, target):
        if (self.stun_immunity and target.turns < target.immune_until) or (self.stun_resist and self.die(20) < 12):
            self.stats["stun_resisted"] += 1
            return
        target.apply("stun")
        self.stats["stun_heroes" if target.hero else "stun_enemies"] += 1

    def roll(self, bonus, ac, adv=False, disadv=False):
        a = self.die(20)
        if adv != disadv:
            b = self.die(20)
            a = max(a, b) if adv else min(a, b)
        return a + bonus >= ac, a

    def priority(self, e):
        weight = {"ogro": 1.5, "cultista-sombrio": 1.8, "cavaleiro-negro": 1.3,
                  "demonio-menor": 1.3, "aranha-gigante": 1.3}.get(e.key, 1)
        return weight * (MONSTERS[e.key]["threat"] + 2) / max(1, e.hp)

    def target(self):
        return max(self.alive(False), key=self.priority)

    def control_target(self, status, min_hp=10, min_threat=4):
        candidates = [e for e in self.alive(False) if not e.effect(status)
                      and e.hp >= min_hp and MONSTERS[e.key]["threat"] >= min_threat]
        if not candidates:
            return None
        return max(candidates, key=lambda e: MONSTERS[e.key]["threat"] +
                   (2 if e.key in ("ogro", "cultista-sombrio", "demonio-menor") else 0) +
                   e.ini / 10)

    def react(self, h):
        if not h.alive or h.key in self.reacted:
            return False
        self.reacted.add(h.key)
        return True

    def ac(self, u):
        ac = u.ac
        if self.variant == "aberration_ac10" and u.key == "aber-racao-do-esgoto":
            ac = 10
        if not u.hero:
            if any(e.alive and e.key == "cavaleiro-negro" and (self.variant != "knight_no_self" or e is not u) for e in self.enemies):
                ac += 1
            if u.key == "rato-gigante" and len(self.alive(False)) >= 2:
                ac += 1
            if u.key == "goblin" and u.hp < u.max_hp:
                ac += 2
        if u.effect("armor"):
            ac += 5
        if u.effect("flood"):
            ac += 2
        return ac

    def hero_hit(self, h, target, expr, bonus=None, adv=False, extra=0, on_hit=None, fixed=None):
        if not target.alive or not h.alive:
            return False
        next_attack_disadv = h.flags.pop("next_attack_disadv", False)
        disadvantage = h.effect("disadv") or next_attack_disadv
        if target.key == "besta-deslocadora":
            key = ("beast", id(target))
            if not h.flags.get(key):
                disadvantage = True
                h.flags[key] = True
        advantage = adv or h.effect("adv") or target.effect("restricted") or target.effect("stun") or (h.key == "nyssa" and target.effect("disadv"))
        hit, natural = self.roll(h.bonus, self.ac(target), advantage, disadvantage)
        if not hit and h.key == "kael-thyr" and h.flags.get("reroll") != h.turns:
            h.flags["reroll"] = h.turns
            hit, natural = self.roll(h.bonus, self.ac(target), advantage, disadvantage)
            self.stats["tiro_cuidadoso"] += 1
        self.stats["hero_attacks"] += 1
        if not hit:
            if target.key == "devorador-de-intelecto":
                self.hurt(h, 1)
            return False
        self.stats["hero_hits"] += 1
        amount = (self.dice(expr) if fixed is None else fixed) + (h.bonus if bonus is None else bonus) + extra
        if h.key == "nyssa":
            if advantage and not disadvantage:
                amount += self.die(6)
            if self.level == 2 and natural >= 18:
                amount += self.dice(expr)
        if h.key == "kael-thyr" and h.flags.get("mark") is target:
            amount += self.die(6)
        if target.flags.get("curse"):
            amount += self.die(6)
        if on_hit:
            amount += on_hit(natural)
        self.last_hit_damage = amount
        self.hurt(target, amount, h.key)
        if target.key == "esqueleto" and not target.alive:
            self.hurt(h, 1)
        return True

    def heal_target(self):
        return min(self.alive(True), key=lambda x: x.hp / x.max_hp)

    def heal(self, h, target, expr="1d6"):
        before = target.hp
        target.hp = min(target.max_hp, target.hp + self.dice(expr) + h.bonus)
        self.stats["heal_" + h.key] += target.hp - before

    def bonus_action(self, h, target):
        if h.key == "brok":
            if h.use("fury", 1):
                h.flags["fury_until"] = h.turns + 2
                self.stats["furia"] += 1
            elif h.use("reckless", 3):
                h.flags["reckless"] = True
                h.flags["reckless_in"] = True
        elif h.key == "cedric" and h.use("precise", 2):
            h.flags["precise"] = True
        elif h.key == "nyssa" and self.level == 2 and h.use("hide", 2):
            h.flags["hide"] = True
        elif h.key == "kael-thyr":
            if not h.flags.get("mark") and h.use("hunter", 1):
                h.flags["mark"] = target
            elif self.level == 2 and len(self.alive(False)) >= 3 and h.use("volley", 1):
                h.flags["volley"] = True
            elif self.level == 2 and h.use("aim", 2):
                h.flags["aim"] = True
        elif h.key == "kai-tung":
            if self.level == 2 and h.hp < h.max_hp * .45 and h.use("ki", 5):
                h.effects["armor"] = h.turns + 1
                self.stats["ki_armor"] += 1
            elif h.available("ki", 4 if self.level == 2 else 5) and h.use("ki", 5):
                h.flags["flurry"] = True
        elif h.key == "lysenda" and self.level == 2 and not h.flags.get("tiger"):
            if h.use("form", 2):
                h.flags["tiger"] = True
        elif h.key == "lysara":
            if self.level == 2 and not h.flags.get("flooded") and h.use("flood", 1):
                h.flags["flooded"] = True
                h.effects["flood"] = h.turns + 4
            elif h.use("meta", 3):
                h.flags["meta"] = True

    def hero_turn(self, h, granted=False):
        if not h.alive or not self.alive(False):
            return
        target = self.target()
        if h.key == "atlas" and not granted:
            h.flags.pop("challenge", None)
        if h.key == "atlas" and h.flags.pop("taunt", False):
            self.taunt = False
        if not granted:
            h.turns += 1
            if h.effect("stun") or "stun" in h.effects:
                h.end_turn()
                if self.stun_immunity:
                    h.immune_until = h.turns + 1
                self.stats["hero_stunned_turns"] += 1
                return
        self.bonus_action(h, target)
        key = h.key
        wounded = self.heal_target()
        acted = False
        if key == "theia":
            dead = [x for x in self.heroes if not x.alive]
            if self.level == 2 and dead and h.use("revive", 1):
                dead[0].hp = 1
                dead[0].effects.clear()
                dead[0].apply("adv")
                self.stats["revive"] += 1
                acted = True
            elif self.level == 2 and sum(x.hp < x.max_hp * .7 for x in self.alive(True)) >= 2 and h.use("group_heal", 1):
                amount = self.die(8) + h.bonus
                for x in self.alive(True):
                    x.hp = min(x.max_hp, x.hp + amount)
                acted = True
            elif wounded.hp < wounded.max_hp * .6 and h.use("heal", 3):
                self.heal(h, wounded)
                acted = True
        elif key == "thorgar":
            if wounded.hp < wounded.max_hp * .45 and h.use("heal", 1):
                self.heal(h, wounded)
                acted = True
            elif not self.mark and (mark_target := self.control_target("disadv", 8, 3)) and h.use("mark", 1):
                self.mark = mark_target
                acted = True
        elif key == "atlas":
            if self.level == 2 and any(x.key != "atlas" and x.hp <= 12 for x in self.alive(True)) and h.hp > 12 and len(self.alive(False)) >= 2 and h.use("taunt", 3):
                self.taunt = True
                h.flags["taunt"] = True
                acted = True
            elif (not h.flags.get("challenge") or not h.flags["challenge"].alive) and (challenged := self.control_target("disadv", 10, 5)) and h.use("challenge", 2):
                h.flags["challenge"] = challenged
                acted = True
        elif key == "eldrin":
            if self.level == 2 and (controlled := self.control_target("stun")) and h.use("stun_spell", 1):
                self.stun(controlled)
                acted = True
            elif h.use("missiles", 2):
                self.hurt(target, self.dice("2d6") + h.bonus, h.key)
                if target.key == "esqueleto" and not target.alive:
                    self.hurt(h, 1)
                self.stats["missiles"] += 1
                acted = True
            elif not target.effect("restricted") and h.use("bind", 2):
                target.apply("restricted")
                acted = True
        elif key == "cedric" and not granted and h.available("command", 1):
            allies = [a for a in self.alive(True) if a is not h]
            if allies and (self.level == 2 or any(a.key in ("brok", "eldrin", "nyssa") for a in allies)):
                ally = max(allies, key=lambda a: {"brok": 5, "eldrin": 5, "nyssa": 4, "kai-tung": 4}.get(a.key, 2))
                h.use("command", 1)
                if self.cedric_trim:
                    self.hero_hit(ally, target, {"brok": "1d12", "eldrin": "1d10", "nyssa": "2d6", "thorgar": "1d8", "cedric": "1d8", "kai-tung": "1d8"}.get(ally.key, "1d6"))
                else:
                    self.hero_turn(ally, granted=True)
                self.stats["command"] += 1
                acted = True
        elif key == "morghena" and self.level == 2:
            if not target.flags.get("curse") and h.use("curse", 1):
                target.flags["curse"] = True
                acted = True
        elif key == "kai-tung" and h.uses["ki"] >= 4 and len(self.alive(False)) >= 2 and h.use("meditation", 1):
            h.uses["ki"] = max(0, h.uses["ki"] - 2)
            acted = True
        elif key == "lysenda":
            if (controlled := self.control_target("disadv", 12, 5)) and len(self.alive(False)) >= 2 and h.use("roar", 2):
                controlled.apply("disadv")
                if self.variant == "roar_damage":
                    self.hurt(controlled, self.die(6) + h.bonus, h.key)
                acted = True
        elif key == "lysara":
            if self.level == 2 and h.effect("flood") and not target.effect("restricted") and h.use("tides", 1):
                target.effects["restricted"] = target.turns + max(1, h.effects["flood"] - h.turns)
                acted = True
            elif (controlled := self.control_target("disadv", 12, 5)) and len(self.alive(False)) >= 2 and h.use("song", 2):
                controlled.apply("disadv")
                acted = True
        elif key == "echo":
            if (controlled := self.control_target("stun")) and h.use("laugh", 1 if self.variant == "echo_stun1" else 2):
                self.stun(controlled)
                acted = True
            else:
                weights = {"brok": 5, "nyssa": 5, "cedric": 4, "lysenda": 4, "kai-tung": 4,
                           "morghena": 4, "eldrin": 3, "lysara": 3}
                allies = [a for a in self.alive(True) if a is not h and not a.effect("adv") and a.key in weights]
                ally = max(allies, key=lambda a: weights[a.key]) if allies else None
                if ally and h.use("inspire", 2):
                    ally.apply("adv")
                    acted = True
        elif key == "thorgar" and self.level == 2:
            pass

        if not acted and target.alive and h.alive:
            adv = h.effect("adv") or h.flags.pop("precise", False) or h.flags.pop("hide", False) or h.flags.pop("aim", False)
            expr = {"brok": "1d12", "thorgar": "1d8", "atlas": "1d6", "eldrin": "1d10",
                    "nyssa": "2d6", "cedric": "1d8", "kael-thyr": "1d6", "lysenda": "1d12" if h.flags.get("tiger") else "1d6",
                    "lysara": "1d6", "kai-tung": "1d8", "echo": "1d6", "theia": "1d6", "morghena": "1d10"}[key]
            extra = 0
            if key == "brok":
                extra += 3 if h.turns <= h.flags.get("fury_until", 0) else 0
                if h.flags.pop("reckless", False):
                    adv = True
            if key == "lysenda" and h.flags.get("tiger"):
                extra += 1
            meta = key == "lysara" and h.flags.pop("meta", False)
            twin = meta and len(self.alive(False)) > 1
            if meta and not twin:
                extra += self.die(6)
            if key == "morghena" and self.level == 2 and h.use("profane", 2):
                expr = "2d8"
            def on_hit(natural):
                bonus = 0
                if key == "thorgar" and self.level == 2 and target.hp > 7 and h.use("smite", 2 if self.smite_cap else 3):
                    bonus += self.die(8)
                if key == "kai-tung" and self.level == 2 and h.use("ki", 5):
                    self.stun(target)
                if key == "lysenda" and natural >= 12:
                    self.stun(target)
                if key == "morghena" and natural >= 12:
                    target.apply("disadv")
                return bonus
            before = target.hp
            hit = self.hero_hit(h, target, expr, adv=adv, extra=extra, on_hit=on_hit)
            if hit and twin:
                others = [x for x in self.alive(False) if x is not target]
                if others:
                    self.hurt(max(others, key=self.priority), self.last_hit_damage, h.key)
            if hit and key == "cedric" and self.level == 2 and target.alive and h.use("extra", 2):
                self.hero_hit(h, target, expr)
            if hit and key == "cedric" and h.use("maneuver", 2):
                if target.alive and len(self.alive(True)) > 1 and not target.effect("restricted") and target.ini < max(a.ini for a in self.alive(True)):
                    target.apply("restricted")
                else:
                    self.hurt(target, self.die(8))
            if hit and key == "morghena" and h.hp < h.max_hp * .7 and h.use("drain", 2):
                h.hp = min(h.max_hp, h.hp + (self.dice(expr) + h.bonus) // 2)
            if key == "brok" and self.level == 2 and h.turns <= h.flags.get("fury_until", 0) and target.alive:
                if not self.brok_cap or h.use("extra", 2):
                    self.hero_hit(h, target, expr, extra=3)
            if key == "kai-tung" and h.flags.pop("flurry", False) and target.alive and h.alive:
                self.hero_hit(h, target, expr)
            if key == "kael-thyr" and h.flags.pop("volley", False):
                for other in [x for x in self.alive(False) if x is not target][:2]:
                    self.hero_hit(h, other, expr)
        if not granted:
            h.end_turn()

    def enemy_turn(self, e):
        candidates = self.alive(True)
        if self.taunt and self.hero("atlas"):
            target = self.hero("atlas")
        elif self.focus:
            target = min(candidates, key=lambda x: (x.hp, x.max_hp))
        else:
            target = self.rng.choice(candidates)
        original = target
        extra_ac = 0
        # Reações escolhidas antes de rolar. Cada herói dispõe de uma por rodada.
        if target.key == "eldrin":
            if self.level == 2 and target.available("blur", 1) and self.react(target) and target.use("blur", 1):
                e.flags["force_disadv"] = True
            elif target.available("shield", 1) and self.react(target) and target.use("shield", 1):
                extra_ac += 5
        elif target.key == "cedric" and self.level == 2 and target.available("riposte", 2) and self.react(target) and target.use("riposte", 2):
            self.hurt(e, self.die(8))
            return
        atlas = self.hero("atlas")
        thorgar = self.hero("thorgar")
        if target is original and extra_ac == 0 and atlas and target is not atlas and not atlas.flags.get("taunt") and atlas.available("guard", 2) and self.react(atlas):
            atlas.use("guard", 2)
            extra_ac += 5
            self.stats["protecao"] += 1
        elif extra_ac == 0 and target is original and thorgar and target is not thorgar and target.hp < 16 and thorgar.available("intercept", 2) and self.react(thorgar):
            thorgar.use("intercept", 2)
            target = thorgar
        if extra_ac == 0 and target is original:
            for key, ability, limit in (("theia", "faith", 2), ("echo", "words", 2), ("lysara", "current", 2)):
                ally = self.hero(key)
                if ally and ally.available(ability, limit) and self.react(ally):
                    ally.use(ability, limit)
                    e.flags["force_disadv"] = True
                    break
        disadv = e.flags.pop("force_disadv", False) or (self.mark is e and target.key != "thorgar" and thorgar is not None)
        if atlas and atlas.flags.get("challenge") is e and target is not atlas:
            disadv = True
        adv = target.effect("restricted") or target.effect("stun") or target.flags.get("reckless_in", False)
        hit, natural = self.roll(e.bonus, self.ac(target) + extra_ac, adv, disadv)
        target.flags.pop("reckless_in", None)
        self.stats["enemy_attacks"] += 1
        if hit:
            amount = self.dice(MONSTERS[e.key]["damage"])
            if e.key == "orc" and e.hp < e.max_hp / 2:
                amount += 2
            if e.key == "lobo-terrivel" and len(self.alive(False)) > 2:
                amount += 2
            if e.key == "gnoll-saqueador" and target.hp < target.max_hp / 2:
                amount += self.die(4)
            if target.key == "kai-tung" and target.available("ki", 5) and self.react(target):
                target.use("ki", 5)
                amount = max(0, amount - self.die(6))
            self.hurt(target, amount)
            if e.key == "ogro" and natural >= (16 if self.variant == "ogre_stun16" else 12):
                self.stun(target)
            if e.key in ("aranha-gigante", "aber-racao-do-esgoto"):
                target.apply("restricted")
            if e.key in ("sombra-errante", "demonio-menor") and target.key != "morghena":
                target.apply("disadv")
            theia = self.hero("theia")
            if target.alive and theia and any(target.effect(s) for s in ("stun", "restricted", "disadv")):
                if theia.available("blessing", 1) and self.react(theia) and theia.use("blessing", 1):
                    for status in ("stun", "restricted", "disadv"):
                        target.effects.pop(status, None)
                    self.stats["cleanse"] += 1
            if target.key == "lysenda" and self.level == 2 and target.alive and target.available("predator", 1) and self.react(target):
                target.use("predator", 1)
                self.hero_hit(target, e, "1d12" if target.flags.get("tiger") else "1d6",
                              extra=1 if target.flags.get("tiger") else 0)
            if target.key in ("nyssa", "morghena") and target.alive and target.available("retaliate", 2) and self.react(target):
                target.use("retaliate", 2)
                self.hurt(e, self.die(6) if target.key == "nyssa" else amount)
            for key, limit, sides in (("brok", 1, 12), ("echo", 2, 6)):
                ally = self.hero(key)
                if self.level == 2 and ally and ally is not target and ally.available("retaliate", limit) and self.react(ally):
                    ally.use("retaliate", limit)
                    self.hurt(e, self.die(sides))
                    break

    def run(self):
        while self.alive(True) and self.alive(False) and self.round < 40:
            self.round += 1
            self.reacted = set()
            order = sorted(self.heroes + self.enemies, key=lambda x: (-(x.ini + (2 if x.effect("flood") else 0)), not x.hero))
            for u in order:
                if not u.alive or not self.alive(True) or not self.alive(False):
                    continue
                if u.hero:
                    self.hero_turn(u)
                else:
                    u.turns += 1
                    if "stun" in u.effects:
                        u.end_turn()
                        if self.stun_immunity:
                            u.immune_until = u.turns + 1
                        self.stats["enemy_stunned_turns"] += 1
                    else:
                        self.enemy_turn(u)
                        u.end_turn()
        fallen = sum(not h.alive for h in self.heroes)
        for h in self.heroes:
            for ability, count in h.uses.items():
                self.stats["uso_" + h.key + "." + ability] += count
        return {"fallen": fallen, "wipe": fallen == len(self.heroes),
                "timeout": self.round == 40 and bool(self.alive(True)) and bool(self.alive(False)),
                "rounds": self.round, "net_loss": self.start_hp - sum(h.hp for h in self.heroes),
                "stats": self.stats}


TEAMS = {
    "atlas_brok_thorgar": ("atlas", "brok", "thorgar"),
    "eldrin_nyssa_theia": ("eldrin", "nyssa", "theia"),
    "cedric_nyssa_eldrin": ("cedric", "nyssa", "eldrin"),
    "kai_lysara_theia": ("kai-tung", "lysara", "theia"),
    "lysenda_echo_atlas": ("lysenda", "echo", "atlas"),
    "morghena_brok_thorgar": ("morghena", "brok", "thorgar"),
    "eldrin_echo_kai": ("eldrin", "echo", "kai-tung"),
    "cedric_brok_thorgar": ("cedric", "brok", "thorgar"),
}

ENCOUNTERS = {
    1: {
        "facil": [("rato-gigante", "esqueleto", "orc"), ("zumbi", "orc")],
        "medio": [("esqueleto", "lobo-terrivel", "orc"), ("ogro", "orc")],
        "dificil": [("lobo-terrivel", "orc", "ogro"), ("cavaleiro-negro", "ogro")],
        "atual_facil": [("ogro", "orc"), ("cavaleiro-negro", "goblin")],
        "atual_medio": [("cavaleiro-negro", "demonio-menor"), ("orc", "ogro", "sombra-errante")],
        "atual_dificil": [("cavaleiro-negro", "demonio-menor", "ogro"), ("orc", "ogro", "demonio-menor")],
    },
    2: {
        "facil": [("goblin", "lobo-terrivel", "ogro"), ("rato-gigante", "ogro", "devorador-de-intelecto")],
        "medio": [("lobo-terrivel", "ogro", "demonio-menor"), ("orc", "ogro", "besta-deslocadora")],
        "dificil": [("cavaleiro-negro", "demonio-menor", "ogro"), ("ogro", "cavaleiro-negro", "besta-deslocadora")],
        "atual_facil": [("cavaleiro-negro", "ogro"), ("ogro", "lobo-terrivel", "devorador-de-intelecto")],
        "atual_medio": [("cavaleiro-negro", "ogro", "sombra-errante"), ("ogro", "demonio-menor", "besta-deslocadora")],
        "atual_dificil": [("cavaleiro-negro", "cultista-sombrio", "demonio-menor"), ("cavaleiro-negro", "cultista-sombrio", "ogro")],
    },
}


def aggregate(team, ids, level, variant, runs, seed, **opts):
    key = str((team, ids, level, variant, opts))
    rng = random.Random(seed + zlib.crc32(key.encode()))
    results = [Fight(team, ids, level, rng, variant, **opts).run() for _ in range(runs)]
    stats = Counter()
    for r in results:
        stats.update(r["stats"])
    return {"fallen_pct": round(100 * sum(r["fallen"] > 0 for r in results) / runs, 2),
            "wipe_pct": round(100 * sum(r["wipe"] for r in results) / runs, 2),
            "timeout_pct": round(100 * sum(r["timeout"] for r in results) / runs, 2),
            "rounds": round(statistics.mean(r["rounds"] for r in results), 2),
            "net_hp_loss": round(statistics.mean(r["net_loss"] for r in results), 2),
            "events_per_fight": {k: round(v / runs, 3) for k, v in sorted(stats.items())}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", type=int, default=200)
    parser.add_argument("--seed", type=int, default=48271)
    parser.add_argument("--teams", default="all", help="Nomes separados por vírgula")
    parser.add_argument("--variants", default="base,control_guard,burst_cap,combined")
    parser.add_argument("--conditions", default="full", help="full,injured,enemy_plus2,blackout,pitfall,spread")
    parser.add_argument("--tiers", default="all", help="Faixas separadas por vírgula ou all")
    parser.add_argument("--levels", default="1,2", help="Níveis separados por vírgula")
    parser.add_argument("--output")
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("--runs deve ser positivo")
    teams = TEAMS if args.teams == "all" else {k: TEAMS[k] for k in args.teams.split(",")}
    conditions = {"full": {}, "injured": {"hp": .7}, "enemy_plus2": {"enemy_bonus": 2},
                  "blackout": {"trap": "blackout"}, "pitfall": {"trap": "pitfall"}, "spread": {"focus": False}}
    rows = []
    for team_name, team in teams.items():
        for level, tiers in ENCOUNTERS.items():
            if str(level) not in args.levels.split(","):
                continue
            for tier, groups in tiers.items():
                if args.tiers != "all" and tier not in args.tiers.split(","):
                    continue
                for ids in groups:
                    for variant in args.variants.split(","):
                        for condition in args.conditions.split(","):
                            rows.append({"team": team_name, "level": level, "tier": tier, "ids": ids,
                                         "threat": sum(MONSTERS[k]["threat"] for k in ids),
                                         "variant": variant, "condition": condition,
                                         **aggregate(team, ids, level, variant, args.runs, args.seed, **conditions[condition])})
    data = json.dumps({"runs": args.runs, "seed": args.seed, "results": rows}, ensure_ascii=False, indent=2)
    if args.output:
        Path(args.output).write_text(data + "\n")
    else:
        print(data)


if __name__ == "__main__":
    main()
