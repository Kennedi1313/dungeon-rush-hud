import { useEffect } from "react";
import { cue } from "../battle/immersion";
import { Button } from "../../components/ui/Button";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { useGame } from "../../game/GameProvider";

type Props = { result: "victory" | "defeat"; onBackToHome: () => void };

export function OutcomeScreen({ result, onBackToHome }: Props) {
  const {
    state: { game },
  } = useGame();
  return (
    <OutcomeScene result={result} heroes={game?.heroes ?? []} room={game?.currentRoom}>
      <Button onClick={onBackToHome}>Voltar ao menu</Button>
    </OutcomeScene>
  );
}

export function OutcomeScene({
  result,
  heroes,
  room,
  arena,
  children,
}: {
  result: Props["result"];
  heroes: { id: string; name: string }[];
  room?: number;
  arena?: { winner: string; round: number; spectator: boolean };
  children: React.ReactNode;
}) {
  useEffect(() => cue(result), [result]);
  const victory = result === "victory";
  return (
    <main className="finale" data-result={result}>
      <div className="finale-air" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `-${(i * 1.43) % 3}s`,
              animationDuration: `${3 + (i % 5) * 0.25}s`,
            }}
          />
        ))}
      </div>
      <div className="finale-content">
        <svg
          className="finale-sigil"
          viewBox="0 0 160 80"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="80" cy="40" r="36" opacity=".4" strokeDasharray="1 4.65" />
          <path d="M1 40h37l-6-5m6 5-6 5m127-5h-37l6-5m-6 5 6 5" />
          {victory ? (
            <>
              <path
                d="M56 28l13 10 11-18 11 18 13-10-6 23H62zM63 56h34"
                fill="currentColor"
                fillOpacity=".23"
              />
              <path d="M80 34l4 7-4 6-4-6z" fill="currentColor" />
            </>
          ) : (
            <>
              <path d="M61 35a19 17 0 1 1 38 0l-2 11-8 3-1 10H72l-1-10-8-3ZM77 59v-7m6 7v-7" />
              <path
                d="M67 34l10 4q-9 10-10-4m26 0-10 4q9 10 10-4M80 43l-2 4h4z"
                fill="currentColor"
              />
            </>
          )}
        </svg>
        <h1>
          {arena?.spectator
            ? "Vitória " + (arena.winner === "Lua" ? "da Lua" : "do Sol")
            : victory
              ? "Vitória"
              : "Derrota"}
        </h1>
        <p>
          {arena
            ? arena.spectator
              ? "Arena 2×2"
              : "Equipe " + arena.winner + " venceu o duelo."
            : victory
              ? "O chefe caiu. A dungeon é de vocês."
              : "Nenhum herói voltou da dungeon."}
        </p>
        {(room || arena) && (
          <>
            <div className="finale-party">
              {heroes.map((hero) => (
                <span key={hero.id} role="img" aria-label={hero.name} title={hero.name}>
                  <CharacterPortrait name={hero.name} />
                </span>
              ))}
            </div>
            <div className="finale-room">
              {arena ? "Arena 2×2 · Rodada " + arena.round : "Sala " + room + " de 5"}
            </div>
          </>
        )}
        {children}
      </div>
    </main>
  );
}
