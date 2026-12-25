#!/usr/bin/env python3
"""Comparações exploratórias de cartas, com encontros idênticos em cada variante."""
import argparse
import json
from pathlib import Path
from simulate_tactics import TEAMS, MONSTERS, aggregate

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--runs", type=int, default=400)
    p.add_argument("--output", default="tools/results/card-trials.json")
    args = p.parse_args()
    cases = {
        "ogre_stun16": [
            ("lobo-terrivel", "orc", "ogro"), ("cavaleiro-negro", "ogro"),
            ("cavaleiro-negro", "demonio-menor", "ogro"), ("ogro", "demonio-menor", "besta-deslocadora")],
        "cult_cap": [
            ("cavaleiro-negro", "cultista-sombrio", "demonio-menor"),
            ("cavaleiro-negro", "cultista-sombrio", "ogro"), ("cultista-sombrio", "ogro", "orc")],
        "knight_no_self": [
            ("cavaleiro-negro", "ogro"), ("cavaleiro-negro", "demonio-menor", "ogro"),
            ("cavaleiro-negro", "demonio-menor"), ("cavaleiro-negro", "goblin")],
        "aberration_ac10": [
            ("aber-racao-do-esgoto", "ogro", "orc"), ("aber-racao-do-esgoto", "cavaleiro-negro", "goblin"),
            ("aber-racao-do-esgoto", "orc")],
        "echo_stun1": [
            ("lobo-terrivel", "orc", "ogro"), ("cavaleiro-negro", "demonio-menor", "ogro"),
            ("cavaleiro-negro", "cultista-sombrio", "ogro")],
        "roar_damage": [
            ("lobo-terrivel", "orc", "ogro"), ("cavaleiro-negro", "demonio-menor", "ogro"),
            ("cavaleiro-negro", "cultista-sombrio", "ogro")],
    }
    rows = []
    for variant, groups in cases.items():
        for team, heroes in TEAMS.items():
            if variant == "echo_stun1" and "echo" not in heroes:
                continue
            if variant == "roar_damage" and "lysenda" not in heroes:
                continue
            for ids in groups:
                for rule in ("base", variant):
                    rows.append({"experiment": variant, "variant": rule, "team": team, "ids": ids,
                                 "threat": sum(MONSTERS[k]["threat"] for k in ids),
                                 **aggregate(heroes, ids, 2, rule, args.runs, 48271)})
    path = Path(args.output)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"runs_per_row": args.runs, "level": 2, "results": rows}, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(rows)} cenários, {len(rows)*args.runs} combates")

if __name__ == "__main__":
    main()
