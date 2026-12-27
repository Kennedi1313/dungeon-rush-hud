"use client";
import { useEffect, useRef, useState } from "react";
import { cue } from "./immersion";
import type { BattleTurn } from "../../domain/battle-turn";
import { HudIcon } from "../../components/ui/HudIcon";

export function BattleSignals({ turn, held }: { turn?: BattleTurn; held?: string[] }) {
  const id = turn && turn.round + ":" + turn.combatantId;
  const previous = useRef({ id, held });
  const [used, setUsed] = useState(0);
  useEffect(() => {
    const before = previous.current;
    previous.current = { id, held };
    if (!id || !before.id) return;
    if (held && before.held?.some((item) => !held.includes(item))) {
      cue("potion");
      const frame = requestAnimationFrame(() => setUsed((n) => n + 1));
      return () => cancelAnimationFrame(frame);
    }
    if (before.id !== id) cue("turn");
  }, [id, held]);
  useEffect(() => {
    if (!used) return;
    const timer = setTimeout(() => setUsed(0), 1500);
    return () => clearTimeout(timer);
  }, [used]);
  return used ? (
    <span key={used} className="potion-flare" aria-hidden="true">
      <HudIcon name="heart" />
      Poção usada
    </span>
  ) : null;
}

export function CriticalBurst({ delay = 0 }: { delay?: number }) {
  useEffect(() => {
    const timer = setTimeout(() => cue("critical"), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  return (
    <span className="critical-burst" aria-hidden="true" style={{ animationDelay: delay + "ms" }} />
  );
}
