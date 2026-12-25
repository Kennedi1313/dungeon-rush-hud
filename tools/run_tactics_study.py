#!/usr/bin/env python3
"""Estudo reproduzível de pontos, status e habilidades.

Uso: PYTHONDONTWRITEBYTECODE=1 python3 tools/run_tactics_study.py --runs 800
"""
import argparse
import json
from pathlib import Path
from simulate_tactics import TEAMS, ENCOUNTERS, aggregate, MONSTERS


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--runs", type=int, default=800)
    p.add_argument("--seed", type=int, default=48271)
    p.add_argument("--output", default="tools/results/tactics-study.json")
    args = p.parse_args()
    if args.runs < 1:
        p.error("--runs deve ser positivo")
    rows = []

    def run(team_name, level, tier, ids, variant, condition="full"):
        opts = {"full": {}, "injured": {"hp": .7}, "enemy_plus2": {"enemy_bonus": 2},
                "blackout": {"trap": "blackout"}, "pitfall": {"trap": "pitfall"},
                "spread": {"focus": False}}[condition]
        rows.append({"team": team_name, "level": level, "tier": tier, "ids": ids,
                     "threat": sum(MONSTERS[k]["threat"] for k in ids),
                     "variant": variant, "condition": condition,
                     **aggregate(TEAMS[team_name], ids, level, variant, args.runs, args.seed, **opts)})

    # Todos os grupos, pontos atuais e candidatos, com regras atuais.
    for team in TEAMS:
        for level, tiers in ENCOUNTERS.items():
            for tier, groups in tiers.items():
                for ids in groups:
                    run(team, level, tier, ids, "base")

    # Experimentos isolados sobre status e habilidades nas equipes afetadas.
    for team, heroes in TEAMS.items():
        for level, tiers in ENCOUNTERS.items():
            for tier in ("medio", "dificil"):
                for ids in tiers[tier]:
                    for variant in ("stun_guard", "stun_resist"):
                        run(team, level, tier, ids, variant)
                    if "cedric" in heroes:
                        run(team, level, tier, ids, "cedric_trim")
                    if level == 2 and "brok" in heroes:
                        run(team, level, tier, ids, "brok_cap")
                    if level == 2 and "thorgar" in heroes:
                        run(team, level, tier, ids, "smite_cap")

    # Sensibilidade de condições em três equipes de perfis distintos.
    for team in ("atlas_brok_thorgar", "eldrin_nyssa_theia", "lysenda_echo_atlas"):
        for level, tiers in ENCOUNTERS.items():
            for tier in ("facil", "medio", "dificil"):
                for ids in tiers[tier]:
                    for condition in ("injured", "enemy_plus2", "blackout", "pitfall", "spread"):
                        run(team, level, tier, ids, "base", condition)

    data = {"runs_per_row": args.runs, "seed": args.seed, "results": rows}
    path = Path(args.output)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(rows)} cenários, {len(rows) * args.runs} combates → {path}")


if __name__ == "__main__":
    main()
