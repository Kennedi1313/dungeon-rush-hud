"use client";

import { ItemArtwork } from "../../components/ui/ItemArtwork";
import { trapCatalog } from "../../data/traps";
import type { TrapId } from "../../domain/types";
import { DeckEntry, DeckSection, FloatingDeck } from "./FloatingDeck";

export function TrapSymbol() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2 22 20H2L12 2Z" /><path d="M12 8v5m0 3h.01" />
  </svg>;
}

export function TrapHand({ spentIds = [] }: { spentIds?: TrapId[] }) {
  const used = trapCatalog.filter((trap) => spentIds.includes(trap.id));
  const available = trapCatalog.filter((trap) => !spentIds.includes(trap.id));
  return <FloatingDeck title="Armadilhas" icon={<TrapSymbol />} count={available.length}>
    <DeckSection title="Disponíveis" count={available.length} empty="Nenhuma armadilha disponível.">
      {available.map((trap) => <DeckEntry key={trap.id} icon={<ItemArtwork name={trap.name} />} name={trap.name} detail={`CD ${trap.dc} · ${trap.effect}`} />)}
    </DeckSection>
    <DeckSection title="Usadas" count={used.length} empty="Nenhuma armadilha usada.">
      {used.map((trap) => <DeckEntry key={trap.id} icon={<ItemArtwork name={trap.name} />} name={trap.name} detail={`CD ${trap.dc} · ${trap.effect}`} muted />)}
    </DeckSection>
  </FloatingDeck>;
}
