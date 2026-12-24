"use client";

import type { TurnNotice, TurnNoticeEntry } from "../../domain/battle-turn";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { StatusIcon } from "../../components/ui/StatusIcon";
import { HudIcon } from "../../components/ui/HudIcon";
import { CombatMarkerSymbol } from "./CombatMarkerSymbol";
import { HudDialog, HudDialogButton } from "./HudDialog";

import { rewardCatalog } from "../../data/rewards";

function noticeText(entry: TurnNoticeEntry) {
  if (entry.kind === "potion") {
    const potion = rewardCatalog.find(item => item.id === entry.rewardId);
    return { title: "Usou " + potion?.name, detail: potion?.effect };
  }
  if (entry.kind === "stunned") return { title: "Turno perdido", detail: "Atordoado impede ações. Ao confirmar, a iniciativa avança." };
  if (entry.kind === "expired") return { title: `Fim de ${entry.status}`, detail: "A condição foi removida." };
  return { title: entry.markerLabel ?? "Marcador", detail: entry.remaining
    ? `Restam ${entry.remaining} ${entry.remaining === 1 ? "turno" : "turnos"}.` : "A duração terminou." };
}

export function TurnNoticeDialog({ notice, onConfirm }: { notice: TurnNotice; onConfirm: () => void }) {
  const units = [...new Set(notice.entries.map((entry) => entry.combatantId))];
  return <HudDialog title="Efeitos de turno" eyebrow="Ordem de combate" icon={<HudIcon name="initiative" />}
    actions={<HudDialogButton primary onClick={onConfirm}>OK</HudDialogButton>}>
    {units.map((id) => {
      const entries = notice.entries.filter((entry) => entry.combatantId === id);
      return <section className="hud-dialog-unit" key={id}>
        <div className="hud-dialog-unit-name"><CharacterPortrait name={entries[0].name} /><h3>{entries[0].name}</h3></div>
        {entries.map((entry, index) => {
          const text = noticeText(entry);
          return <div className="hud-dialog-effect" key={`${entry.kind}:${index}`}>
            <span>{entry.status ? <StatusIcon status={entry.status} /> : entry.markerIcon ? <CombatMarkerSymbol icon={entry.markerIcon} /> : null}</span>
            <div><strong>{text.title}</strong><p>{text.detail}</p></div>
          </div>;
        })}
      </section>;
    })}
  </HudDialog>;
}
