"use client";
import { useEffect, useRef, useState } from "react";
import {
  changePreferences,
  cue,
  defaults,
  enterRoom,
  preferences,
  type Preferences,
} from "./immersion";
import { HudDialog } from "./HudDialog";

export function ImmersionControls() {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(defaults);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setPrefs(preferences()));
    const battle = button.current?.closest(".battle-screen");
    const leave = enterRoom(
      !battle ? "explore" : button.current?.closest(".is-boss") ? "throne" : "music",
    );
    return () => {
      cancelAnimationFrame(frame);
      leave();
    };
  }, []);
  function update(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    changePreferences(next);
  }
  const close = () => setOpen(false);
  const icon = (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
      <circle cx="9" cy="7" r="2.5" />
      <circle cx="15" cy="17" r="2.5" />
    </svg>
  );
  return (
    <>
      <button
        ref={button}
        type="button"
        className="immersion-trigger"
        data-sound={prefs.enabled}
        aria-haspopup="dialog"
        aria-label="Configurar imersão"
        title="Configurar imersão"
        onClick={() => setOpen(true)}
      >
        {icon}
      </button>
      {open && (
        <HudDialog
          title="Imersão"
          eyebrow="Neste dispositivo"
          icon={icon}
          onDismiss={close}
          showClose
        >
          <div className="immersion-panel">
            <label>
              Som
              <input
                role="switch"
                type="checkbox"
                checked={prefs.enabled}
                onChange={(e) => update({ enabled: e.target.checked })}
              />
            </label>
            {(
              [
                ["music", "Música"],
                ["air", "Ambiente"],
                ["effects", "Efeitos"],
              ] as const
            ).map(([id, label]) => (
              <label key={id}>
                {label}
                <span>{prefs[id]}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={prefs[id]}
                  style={{ backgroundSize: prefs[id] + "% 100%" }}
                  aria-label={label}
                  onChange={(e) => update({ [id]: e.target.valueAsNumber })}
                />
              </label>
            ))}
            <div className="cue-samples">
              {(
                [
                  ["heal", "Cura"],
                  ["guard", "Armadura"],
                  ["potion", "Poção"],
                  ["hit", "Dano"],
                ] as const
              ).map(([sound, label]) => (
                <button
                  key={sound}
                  type="button"
                  disabled={!prefs.enabled || !prefs.effects}
                  onClick={() => cue(sound)}
                  aria-label={"Ouvir efeito de " + label.toLowerCase()}
                >
                  {label}
                </button>
              ))}
            </div>
            <label>
              Animações e transições
              <input
                role="switch"
                type="checkbox"
                checked={prefs.motion}
                onChange={(e) => update({ motion: e.target.checked })}
              />
            </label>
          </div>
        </HudDialog>
      )}
    </>
  );
}
