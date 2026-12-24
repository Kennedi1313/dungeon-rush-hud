"use client";

import { useState } from "react";
import type { Reward } from "../../domain/types";
import type { ManaChoice, ManaOption } from "../../domain/ability-usage";
import { ItemArtwork } from "../../components/ui/ItemArtwork";
import { HudDialog, HudDialogButton } from "./HudDialog";

export function PotionConfirmDialog({
  potion,
  heroName,
  manaOptions,
  onCancel,
  onConfirm,
}: {
  potion: Reward;
  heroName: string;
  manaOptions: ManaOption[];
  onCancel: () => void;
  onConfirm: (choices: ManaChoice[]) => void;
}) {
  const [choices, setChoices] = useState<Record<string, string>>({});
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
            disabled={mana && !Object.values(choices).some(Boolean)}
            onClick={() =>
              onConfirm(
                Object.entries(choices)
                  .filter(([, name]) => Boolean(name))
                  .map(([combatantId, abilityName]) => ({ combatantId, abilityName })),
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
