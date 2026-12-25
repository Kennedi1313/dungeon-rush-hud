"use client";

import type { BattleTurn } from "../../domain/battle-turn";

export function BattleTurnBar({
  turn,
  activeName,
  onAdvance,
}: {
  turn?: BattleTurn;
  activeName?: string;
  onAdvance?: () => void;
}) {
  if (!turn) return null;
  return (
    <div className="battle-turn-bar" aria-label="Controle de turno">
      <div className="battle-turn-info" aria-live="polite" aria-atomic="true">
        <span>Rodada {turn.round}</span>
        {activeName && (
          <button
            className="turn-jump"
            type="button"
            title="Localizar na ordem de iniciativa"
            onClick={() =>
              document
                .querySelector('.combat-list [aria-current="step"]')
                ?.scrollIntoView({ block: "center" })
            }
          >
            <strong key={turn.round + ":" + turn.combatantId} aria-live="polite">{activeName}</strong>
            <span aria-hidden="true"> ↓</span>
          </button>
        )}
      </div>
      {onAdvance && (
        <button
          type="button"
          className="battle-turn-next"
          onClick={onAdvance}
          aria-label="Próximo turno"
          title="Próximo turno"
        >
          <span className="advance-label">Próximo turno</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
