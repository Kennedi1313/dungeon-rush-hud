import { useState, type ReactNode } from "react";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { heroCatalog } from "../../data/heroes";
import { CardViewer } from "../cards/CardViewer";
import { HeroPicker } from "./HeroPicker";

type Props = {
  heroes: string[];
  mine?: string;
  online?: string[];
  readyHeroes?: string[];
  players?: number;
  title: string;
  disabled?: boolean;
  release?: (id: string) => void;
  pick?: (id: string) => void;
  children: ReactNode;
};

export function CampaignParty({
  heroes,
  mine,
  online,
  readyHeroes,
  players,
  title,
  disabled,
  release,
  pick,
  children,
}: Props) {
  const [preview, inspect] = useState("");
  const [card, show] = useState("");
  const player = mine !== undefined;
  const ids = player ? (mine ? [mine] : []) : heroes;
  const focus = pick ? ids.at(-1) : preview || heroes.at(-1);
  return (
    <main className="arena-draft campaign-party">
      <section className="campaign-picker">
        <header className="party-heading">
          <span>{title}</span>
        </header>
        <div className="party-seats" role="group" aria-live="polite" aria-label="Heróis do grupo">
          {[0, 1, 2].map((i) => {
            const h = heroCatalog.find((x) => x.id === heroes[i]);
            if (!h)
              return (
                <div key={i} className="ar-seat empty">
                  {players !== undefined && i < players + heroes.length - (online?.length ?? 0)
                    ? "Escolhendo…"
                    : "Vaga livre"}
                </div>
              );
            const offline = online && !online.includes(h.id);
            const ready = readyHeroes?.includes(h.id);
            const label = offline
              ? release
                ? "Liberar vaga"
                : "Offline"
              : readyHeroes
                ? (mine === h.id ? "Você · " : "") + (ready ? "✓ Pronto" : "Em seleção")
                : h.className;
            return (
              <button
                type="button"
                key={i}
                className="ar-seat"
                data-mine={mine === h.id}
                data-ready={!offline && ready}
                disabled={!!(offline && release && disabled)}
                aria-label={
                  offline && release ? "Liberar vaga de " + h.name : "Ver carta de " + h.name
                }
                onClick={() => (offline && release ? release(h.id) : show(h.name))}
              >
                <CharacterPortrait name={h.name} />
                <span>
                  <b>{h.name}</b>
                  <small>{label}</small>
                </span>
              </button>
            );
          })}
        </div>
        <HeroPicker
          title={player ? "Escolha seu herói" : pick ? "Seleção de Heróis" : "Heróis da campanha"}
          ids={ids}
          focus={focus}
          disabled={disabled}
          isBlocked={(id) =>
            !!pick && !ids.includes(id) && (heroes.includes(id) || (!mine && heroes.length >= 3))
          }
          onPick={pick ?? inspect}
        />
        <div className="draft-actions">{children}</div>
      </section>
      {card && (
        <CardViewer cardName={card === "Kael’thyr" ? "Kaelthyr" : card} onClose={() => show("")} />
      )}
    </main>
  );
}
