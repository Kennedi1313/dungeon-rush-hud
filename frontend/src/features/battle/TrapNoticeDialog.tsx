"use client";

import {TrapRoll,useTable} from "../dice/Table";
import { trapById } from "../../data/traps";
import type { TrapId } from "../../domain/types";
import { ItemArtwork } from "../../components/ui/ItemArtwork";
import { HudDialog, HudDialogButton } from "./HudDialog";

export function TrapNoticeDialog({ trapId, onConfirm }: { trapId: TrapId; onConfirm: () => void }) {
  const table=useTable();
  const trap = trapById(trapId);
  if (!trap) return null;
  return (
    <HudDialog
      tone="trap"
      title={trap.name}
      eyebrow="Armadilha ativada"
      icon={<ItemArtwork name={trap.name} />}
      actions={
        <HudDialogButton primary disabled={!!table&&table.room.combatants.some(h=>h.type==="hero"&&h.hp>0&&!table.d.saves[h.id])} onClick={onConfirm}>
          OK
        </HudDialogButton>
      }
    >
      <div className="hud-dialog-fact">
        <span>Teste de cada herói</span>
        <strong>1d20 · CD {trap.dc}</strong>
      </div>
      {table&&<TrapRoll dc={trap.dc} name={trap.name}/>}
      <div className="hud-dialog-detail">
        <span>Na falha</span>
        <p>{trap.effect}</p>
      </div>
    </HudDialog>
  );
}
