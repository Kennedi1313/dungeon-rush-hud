"use client";

import { useTable } from "../dice/Table";
import { useState } from "react";
import { rewardCatalog } from "../../data/rewards";
import type { ManaChoice, ManaOption } from "../../domain/ability-usage";
import { ItemArtwork } from "../../components/ui/ItemArtwork";
import { PotionConfirmDialog } from "./PotionConfirmDialog";
import { DeckEntry, DeckSection, FloatingDeck } from "./FloatingDeck";

function PotionIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 3h6M10 3v6l-5 7a4 4 0 0 0 3.3 6h7.4a4 4 0 0 0 3.3-6l-5-7V3M7 14h10" />
    </svg>
  );
}

export function PotionHand({
  heldIds = [],
  drawnIds = [],
  canUse = false,
  onUse,
  onUseMana,
  manaOptions = [],
  activeHeroName,
}: {
  heldIds?: string[];
  drawnIds?: string[];
  canUse?: boolean;
  onUse?: (id: string) => void;
  onUseMana?: (choices: ManaChoice[]) => void;
  manaOptions?: ManaOption[];
  activeHeroName?: string;
}) {
  const table = useTable();
  const dead = table?.room.combatants.filter((unit) => unit.type === "hero" && unit.hp === 0);
  const allowed =
    canUse &&
    (!table ||
      (table.connected &&
        (table.master || table.canAct) &&
        table.room.phase === "BATTLE" &&
        !table.room.presentation?.turnNotice &&
        !table.room.presentation?.pendingTrapNotice));
  const [pendingId, setPendingId] = useState<string | null>(null);
  const held = rewardCatalog.filter((potion) => heldIds.includes(potion.id));
  const used = rewardCatalog.filter(
    (potion) => drawnIds.includes(potion.id) && !heldIds.includes(potion.id),
  );
  const available = rewardCatalog.filter(
    (potion) => !drawnIds.includes(potion.id) && !heldIds.includes(potion.id),
  );
  const pending = allowed ? held.find((potion) => potion.id === pendingId) : undefined;
  return (
    <>
      <FloatingDeck title="Poções" icon={<PotionIcon />} count={available.length}>
        <DeckSection title="Na mão" count={held.length} empty="Nenhuma poção na mão.">
          {held.map((potion) => (
            <DeckEntry
              key={potion.id}
              icon={<ItemArtwork name={potion.name} />}
              name={potion.name}
              detail={potion.effect}
              action={
                allowed && (table || onUse) ? (
                  <button
                    type="button"
                    className="deck-entry-action"
                    disabled={potion.id === "pocao-vida" && dead?.length === 0}
                    onClick={() => setPendingId(potion.id)}
                  >
                    Usar
                  </button>
                ) : undefined
              }
            />
          ))}
        </DeckSection>
        <DeckSection title="Disponíveis" count={available.length} empty="Nenhuma poção disponível.">
          {available.map((potion) => (
            <DeckEntry
              key={potion.id}
              icon={<ItemArtwork name={potion.name} />}
              name={potion.name}
              detail={potion.effect}
            />
          ))}
        </DeckSection>
        <DeckSection title="Usadas" count={used.length} empty="Nenhuma poção usada.">
          {used.map((potion) => (
            <DeckEntry
              key={potion.id}
              icon={<ItemArtwork name={potion.name} />}
              name={potion.name}
              detail={potion.effect}
              muted
            />
          ))}
        </DeckSection>
      </FloatingDeck>
      {pending && (
        <PotionConfirmDialog
          key={pending.id}
          potion={pending}
          dead={dead}
          heroName={activeHeroName ?? "O herói"}
          manaOptions={manaOptions}
          onCancel={() => setPendingId(null)}
          onConfirm={(choices, targetId) => {
            if (pending.id === "pocao-mana") {
              if (!onUseMana) return;
              onUseMana(choices);
            } else if (table) table.play("potion", { rewardId: pending.id, targetId });
            else onUse?.(pending.id);
            setPendingId(null);
          }}
        />
      )}
    </>
  );
}
