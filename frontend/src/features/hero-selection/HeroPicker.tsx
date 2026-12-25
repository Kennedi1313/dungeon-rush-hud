import { useArt } from "../../components/ui/GameImage";
import { useState } from "react";
import { heroCatalog } from "../../data/heroes";
import { HudIcon } from "../../components/ui/HudIcon";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { CardViewer, characterArtPath } from "../cards/CardViewer";
export function HeroPicker({
  ids,
  focus = ids.at(-1),
  title,
  eyebrow = "Aventura",
  disabled,
  isBlocked,
  onPick,
}: {
  ids: string[];
  focus?: string;
  title: string;
  eyebrow?: string;
  disabled?: boolean;
  isBlocked: (id: string) => boolean;
  onPick: (id: string) => void;
}) {
  const selected = heroCatalog.find((h) => h.id === focus);
  const src = useArt(selected ? characterArtPath(selected.name) : null);
  const [card, show] = useState("");
  return (
    <>
      <div className="draft-focus" key={selected?.id}>
        {selected && (
          <div
            className="draft-art"
            data-hero={selected.id}
            style={{ backgroundImage: `url("${src}")` }}
          />
        )}
        <div>
          <small>{selected ? selected.race + " · " + selected.className : eyebrow}</small>
          <h1>{selected?.name ?? title}</h1>
          {selected && (
            <div className="draft-stats">
              <HudIcon name="heart" />
              {selected.hp}
              <HudIcon name="shield" />
              {selected.ac}
              <HudIcon name="initiative" />
              {selected.initiative}
              <button aria-label="Ver carta" onClick={() => show(selected.name)}>
                <HudIcon name="card" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="draft-grid">
        {heroCatalog.map((h) => {
          const blocked = isBlocked(h.id);
          return (
            <button
              key={h.id}
              aria-pressed={ids.includes(h.id)}
              disabled={disabled || blocked}
              data-blocked={blocked}
              onClick={() => onPick(h.id)}
            >
              <CharacterPortrait name={h.name} />
              <span>{h.name}</span>
            </button>
          );
        })}
      </div>
      {card && (
        <CardViewer cardName={card === "Kael’thyr" ? "Kaelthyr" : card} onClose={() => show("")} />
      )}
    </>
  );
}
