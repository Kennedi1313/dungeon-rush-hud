import { useArt, preloadArt } from "../../components/ui/GameImage";
import { ConfirmationDialog } from "../battle/ConfirmationDialog";
import { useEffect, useState } from "react";
import { HudIcon } from "../../components/ui/HudIcon";
import { heroCatalog } from "../../data/heroes";
import { characterArtPath } from "../cards/card-assets";
import { CardViewer } from "../cards/CardViewer";

type HomeScreenProps = {
  resume?: { room: number; run: () => void };
  onNewGame: () => void;
  onOpenCards: () => void;
  onOpenManual: () => void;
  onOpenRoom: () => void;
};

export function HomeScreen({
  resume,
  onNewGame,
  onOpenCards,
  onOpenManual,
  onOpenRoom,
}: HomeScreenProps) {
  const [confirm, ask] = useState(false);
  const [index, select] = useState(0);
  const [open, show] = useState(false);
  const hero = heroCatalog[index];
  const src = useArt(characterArtPath(hero.name));
  useEffect(() => {
    const timer = setTimeout(() => {
      const adjacent = [-1, 1].map((step) =>
        characterArtPath(heroCatalog[(index + step + heroCatalog.length) % heroCatalog.length].name));
      preloadArt(adjacent);
    }, 1100);
    return () => clearTimeout(timer);
  }, [index]);
  const move = (step: number) =>
    select((i) => (i + step + heroCatalog.length) % heroCatalog.length);
  return (
    <main className="tavern">
      <div
        key={hero.id}
        className="champion"
        style={{ backgroundImage: `url("${src}")` }}
      />
      <header>
        <div className="crest">
          <svg
            viewBox="0 0 48 52"
            width="42"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M24 2 44 10 42 31 35 41 24 49 13 41 6 31 4 10Z M24 7 39 13 37 30 32 38 24 44 16 38 11 30 9 13Z" />
            <path
              fill="currentColor"
              stroke="none"
              d="M24 10 28 16 25 29H23L20 16Z M16 26 24 29 32 26 31 30 25 31 26 37 24 40 22 37 23 31 17 30Z"
            />
          </svg>
          Companion
        </div>
        <nav aria-label="Biblioteca">
          <button onClick={onOpenCards}>
            <HudIcon name="card" />
            Cartas
          </button>
          <button onClick={onOpenManual}>
            <HudIcon name="book" />
            Manual
          </button>
        </nav>
      </header>
      <section className="quest">
        <h1>
          Dungeon <span>Rush</span>
        </h1>
        <div className="filigree" aria-hidden="true">
          <i />
        </div>
        {resume && (
          <button onClick={resume.run}>
            <HudIcon name="play" />
            Continuar · Sala {resume.room}
          </button>
        )}
        <button onClick={resume ? () => ask(true) : onNewGame}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M3 3l4 1 12 13-2 2L4 7ZM14 20l6-6m-2 4 4 4M14 8l3-4 4-1-1 4-4 4M10 14l-4 5-2-2 4-5M4 14l6 6m-4-2-4 4" />
          </svg>
          Novo jogo
        </button>
        <button onClick={onOpenRoom}>
          <HudIcon name="users" />
          Multiplayer
        </button>
      </section>
      <aside className="hero-switch" aria-label="Heróis">
        <button onClick={() => move(-1)} aria-label="Herói anterior">
          ‹
        </button>
        <button aria-live="polite" onClick={() => show(true)} title="Ver carta">
          <strong>{hero.name}</strong>
          <small>
            {hero.race} · {hero.className}
          </small>
        </button>
        <button onClick={() => move(1)} aria-label="Próximo herói">
          ›
        </button>
      </aside>
      {confirm && (
        <ConfirmationDialog
          title="Começar de novo?"
          message="A nova partida vai substituir o progresso salvo neste navegador."
          confirmText="Novo jogo"
          onCancel={() => ask(false)}
          onConfirm={onNewGame}
        />
      )}
      {open && <CardViewer cardName={hero.name.replace("’", "")} onClose={() => show(false)} />}
    </main>
  );
}
