"use client";

import { cue, preferences } from "./immersion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import type { Combatant } from "../../domain/types";

type Vitals = Pick<Combatant, "hp" | "ac">;

export function VitalChanges({ hp, ac }: Vitals) {
  // Each keyed card starts with the current snapshot, including on reconnect.
  const [last, setLast] = useState({
    hp,
    ac,
    revision: 0,
    changes: [] as { kind: string; value: number; stat: string }[],
  });
  useEffect(() => {
    const first = last.changes[0];
    if (!first) return;
    cue(
      first.stat === "CA"
        ? "guard"
        : first.kind === "fallen"
          ? "fall"
          : first.kind === "damage"
            ? "hit"
            : "heal",
    );
    const timer = setTimeout(() => setLast((current) => ({ ...current, changes: [] })), 1000);
    return () => clearTimeout(timer);
  }, [last.changes]);
  if (hp !== last.hp || ac !== last.ac) {
    const changes = [];
    if (hp !== last.hp)
      changes.push({
        kind:
          hp <= 0 && last.hp > 0
            ? "fallen"
            : hp < last.hp
              ? "damage"
              : last.hp <= 0
                ? "revive"
                : "heal",
        value: hp - last.hp,
        stat: "PV",
      });
    if (ac !== last.ac)
      changes.push({ kind: ac > last.ac ? "guard" : "break", value: ac - last.ac, stat: "CA" });
    setLast({ hp, ac, revision: last.revision + 1, changes });
  }
  const kind = last.changes[0]?.kind;
  return (
    <span data-impact={kind} key={last.revision} className="vital-changes" aria-hidden="true">
      {kind && (
        <span className="impact-sparks">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ transform: "rotate(" + i * 45 + "deg)" }} />
          ))}
        </span>
      )}
      {last.changes.map(({ kind, value, stat }) => (
        <b key={kind} className={kind}>
          {value > 0 ? "+" : "−"}
          {Math.abs(value)} {stat}
        </b>
      ))}
    </span>
  );
}

const epithets: Record<string, string> = {
  Illithid: "O Devorador de Mentes",
  Beholder: "O Olho do Abismo",
  Nightwalker: "O Arauto da Noite",
  Balor: "O Senhor das Cinzas",
};

export function BossIntro({ name }: { name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node || !preferences().motion || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cue("boss");
      return;
    }

    const gate = document.querySelector<HTMLDialogElement>("dialog.battle-entrance[open]");
    node.toggleAttribute("data-gated", !!gate);
    // Keep focus and the top layer on the sliding doors until they finish.
    function takeFocus() {
      if (!node?.open) return;
      node.close();
      node.showModal();
    }
    if (gate) {
      node.show();
      gate.addEventListener("close", takeFocus, { once: true });
    } else {
      node.showModal();
    }
    const sound = window.setTimeout(() => {
      if (node.open) cue("boss");
    }, gate ? 1000 : 0);
    const timer = window.setTimeout(() => node.close(), gate ? 5000 : 3400);
    return () => {
      gate?.removeEventListener("close", takeFocus);
      clearTimeout(sound);
      clearTimeout(timer);
      node.close();
    };
  }, [name]);
  return (
    <dialog
      data-boss={name}
      className="boss-intro"
      ref={dialog}
      aria-label={"Confronto final com " + name}
    >
      <span className="boss-halo" aria-hidden="true" />
      <CharacterPortrait name={name} className="boss-reveal" />
      <div>
        <small>Confronto final</small>
        <strong>{name}</strong>
        <em>{epithets[name]}</em>
      </div>
      <button type="button" aria-label="Pular abertura" onClick={() => dialog.current?.close()}>
        Pular abertura ›
      </button>
    </dialog>
  );
}
