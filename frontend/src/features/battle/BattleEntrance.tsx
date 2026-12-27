"use client";

import { useLayoutEffect, useRef } from "react";
import { useArt } from "../../components/ui/GameImage";
import { cue, preferences, stop } from "./immersion";

type Props = {
  room: number;
  phase?: string;
};

// Track the previous screen in memory so restores and late joins skip the gate.
export function BattleEntrance({ room, phase }: Props) {
  const gate = useRef<HTMLDialogElement>(null);
  const art = useArt(
    room && (phase === "preparation" || phase === "battle")
      ? (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/assets/porta-da-sorte.webp"
      : null,
  );
  const previous = useRef({ room, phase });

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { room, phase };
    const node = gate.current;
    if (
      !node ||
      before.room !== room ||
      before.phase !== "preparation" ||
      phase !== "battle" ||
      !preferences().motion ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    node.showModal();
    const sound = requestAnimationFrame(() => cue("gate"));
    const fallback = setTimeout(() => node.close(), 2700);
    return () => {
      cancelAnimationFrame(sound);
      clearTimeout(fallback);
      node.close();
    };
  }, [room, phase]);

  return (
    <dialog
      ref={gate}
      className="battle-entrance"
      aria-label="Entrada na batalha"
      onClose={() => stop("gate")}
      onAnimationEnd={(event) => {
        if (event.animationName === "gate-reveal") event.currentTarget.close();
      }}
    >
      {["left", "right"].map((side) => (
        <span key={side} className={"gate-leaf " + side} aria-hidden="true">
          <span style={{ backgroundImage: art ? 'url("' + art + '")' : undefined }} />
        </span>
      ))}
      <button type="button" onClick={() => gate.current?.close()}>
        Pular
      </button>
    </dialog>
  );
}
