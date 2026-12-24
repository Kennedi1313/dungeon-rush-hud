"use client";

import { useState } from "react";
import type { Reward } from "../../domain/types";
import type { ManaChoice, ManaOption } from "../../domain/ability-usage";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { ItemArtwork } from "../../components/ui/ItemArtwork";
import { HudDialog, HudDialogButton } from "./HudDialog";

export function PotionConfirmDialog({
  potion,
  heroName,
  manaOptions,
  dead,
  onCancel,
  onConfirm,
}: {
  potion: Reward;
  heroName: string;
  manaOptions: ManaOption[];
  onCancel: () => void;
  dead?: { id: string; name: string }[];
  onConfirm: (choices: ManaChoice[], targetId?: string) => void;
}) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const revive = potion.id === "pocao-vida" && dead !== undefined;
  const [target, setTarget] = useState(revive && dead.length === 1 ? dead[0].id : "");
  const mana = potion.id === "pocao-mana";
  return (
    <HudDialog
      tone="potion"
      title={potion.name}
      eyebrow="Usar poção"
      icon={<ItemArtwork name={potion.name} />}
      onDismiss={onCancel}
      actions={
        <>
          <HudDialogButton onClick={onCancel}>Cancelar</HudDialogButton>
          <HudDialogButton
            primary
            disabled={
              (mana && !Object.values(choices).some(Boolean)) ||
              (revive && !dead.some((hero) => hero.id === target))
            }
            onClick={() =>
              onConfirm(
                Object.entries(choices)
                  .filter(([, name]) => Boolean(name))
                  .map(([combatantId, abilityName]) => ({ combatantId, abilityName })),
                revive ? target : undefined,
              )
            }
          >
            Usar poção
          </HudDialogButton>
        </>
      }
    >
      <div className="hud-dialog-detail">
        <span>Efeito</span>
        <p>{potion.effect}</p>
      </div>
      {revive && (
        <div className="revive-list" role="group" aria-label="Heróis derrotados">
          {dead.length === 0 && <p>Nenhum herói derrotado.</p>}
          {dead.map((hero) => (
            <button
              type="button"
              key={hero.id}
              aria-pressed={target === hero.id}
              onClick={() => setTarget(hero.id)}
            >
              <CharacterPortrait name={hero.name} />
              <strong>{hero.name}</strong>
              <span>{target === hero.id ? "✓ 1 PV" : "0 PV"}</span>
            </button>
          ))}
        </div>
      )}
      {mana &&
        (manaOptions.length ? (
          <div className="potion-confirm-options">
            {manaOptions.map((hero) => (
              <label key={hero.combatantId}>
                {hero.name}
                <select
                  value={choices[hero.combatantId] ?? ""}
                  onChange={(event) =>
                    setChoices({ ...choices, [hero.combatantId]: event.target.value })
                  }
                >
                  <option value="">Escolher habilidade</option>
                  {hero.abilities.map((ability) => (
                    <option key={ability.name} value={ability.name}>
                      {ability.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : (
          <p className="hud-dialog-note">Nenhum uso gasto para recuperar.</p>
        ))}
      <div className="hud-dialog-fact">
        <span>Custo de turno</span>
        <strong>{heroName}</strong>
      </div>
    </HudDialog>
  );
}
