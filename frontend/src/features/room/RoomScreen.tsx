"use client";

import { online } from "./room-client";

import Image from "../../components/ui/GameImage";
import { useState, useRef, useSyncExternalStore, useEffect, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { HudIcon } from "../../components/ui/HudIcon";
import type { AppState } from "../../domain/types";
import {
  recentAccess,
  resumeRoom,
  createRoom,
  joinRoom,
  waitForBackend,
  type RoomAccess,
} from "./room-client";

export function RoomScreen({
  onBack,
  onConnected,
  invite,
}: {
  invite?: string | null;
  onBack: () => void;
  onConnected: (access: RoomAccess, save?: AppState) => void;
}) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [arena,setArena]=useState(false);
  const [digital, setDigital] = useState(false);
  const invited = invite && /^[A-Z2-9]{6}$/i.test(invite) ? invite.toUpperCase() : "";
  const [code, setCode] = useState(invited);
  const recent = hydrated ? recentAccess() : null;
  const matching = hydrated && code.length === 6 ? recentAccess(code) : null;
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState<"create" | "join" | "resume" | null>(null);

  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function connect(mode: "create" | "join" | "resume", saved = recent) {
    if (pending.current || (mode === "join" && code.length !== 6)) return;
    const request = new AbortController();
    pending.current = request;
    setLoading(mode);
    setMessage("Conectando ao servidor...");
    try {
      await waitForBackend(
        (attempt) => setMessage(`Aguardando o servidor · tentativa ${attempt}`),
        request.signal,
      );
      if (mode === "resume" && saved) {
        const restored = await resumeRoom(saved, request.signal);
        if (!request.signal.aborted)
          onConnected({ ...saved, arena: restored.arena ?? saved.arena, digital: restored.digital ?? saved.digital }, restored.save);
        return;
      }
      const access = await (mode === "create"
        ? createRoom(request.signal, digital, arena)
        : joinRoom(code, request.signal));
      if (request.signal.aborted) return;
      onConnected(access);
    } catch (error) {
      if (request.signal.aborted) return;
      setMessage(error instanceof Error ? error.message : "Não foi possível conectar.");
    } finally {
      pending.current = null;
      setLoading(null);
    }
  }

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void connect(matching ? "resume" : "join", matching);
  }

  return (
    <main className="app-shell multiplayer-entry-shell">
      <section className="multiplayer-entry">
        <div className="multiplayer-entry-art" aria-hidden="true">
          <Image
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/assets/porta-da-sorte.webp`}
            alt=""
            width={1672}
            height={941}
            priority
            unoptimized
          />
          <div className="multiplayer-entry-art-caption">
            <HudIcon name="dice" />
            <span>Dungeon Rush</span>
          </div>
        </div>
        <div className="multiplayer-entry-content">
          <header className="multiplayer-entry-heading">
            <p className="hud-kicker">
              <HudIcon name="users" /> {online ? "Dungeon Rush online" : "Dungeon Rush local"}
            </p>
            <h1>Multiplayer</h1>
          </header>
          {recent && !invited && (
            <Button variant="secondary" disabled={!!loading} onClick={() => void connect("resume")}>
              Retomar sala {recent.roomCode} · {recent.arena ? "Arena" : recent.role === "MASTER" ? "Mestre" : "Jogador"}
            </Button>
          )}
          <div className="multiplayer-entry-options">
            {!invited && (
              <section className="multiplayer-entry-option">
                <div className="multiplayer-entry-option-title">
                  <span className="entry-option-icon">
                    <HudIcon name="plus" />
                  </span>
                  <div>
                    <h2>Criar sala</h2>
                  </div>
                </div>
                <div className="dice-mode" role="group" aria-label="Modo de jogo">
                  {["Dungeon", "Arena 2×2"].map((label,i)=><button key={label} type="button" disabled={!!loading} aria-pressed={arena===!!i} onClick={()=>setArena(!!i)}>{label}</button>)}
                </div>
                <div className="dice-mode" role="group" aria-label="Dados da sala">
                  {["Dados físicos", "Dados digitais"].map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      disabled={!!loading}
                      aria-pressed={digital === !!i}
                      onClick={() => setDigital(!!i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Button
                  disabled={Boolean(loading)}
                  onClick={() => void connect("create")}
                >
                  <HudIcon name="play" />{" "}
                  {loading === "create" ? "Criando..." : arena ? "Criar arena 2×2" : "Criar sala como mestre"}
                </Button>
              </section>
            )}
            <form className="multiplayer-entry-option" onSubmit={join}>
              <div className="multiplayer-entry-option-title">
                <span className="entry-option-icon">
                  <HudIcon name="dice" />
                </span>
                <div>
                  <h2>Entrar na sala</h2>
                </div>
              </div>
              <label className="room-code-label" htmlFor="room-code">
                Código da sala
              </label>
              <div className="multiplayer-entry-join">
                <input
                  id="room-code"
                  className="room-code-input"
                  disabled={Boolean(loading)}
                  value={code}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) =>
                    setCode(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6),
                    )
                  }
                  placeholder="ABC123"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={Boolean(loading) || code.length !== 6}
                >
                  {loading === "join" ? "Entrando..." : matching ? "Retomar" : "Entrar"}
                </Button>
              </div>
            </form>
          </div>
          {message && (
            <p className="multiplayer-entry-message" role="status">
              {message}
            </p>
          )}
          <footer className="multiplayer-entry-footer">
            <Button
              variant="secondary"
              onClick={() => {
                pending.current?.abort();
                onBack();
              }}
            >
              Voltar
            </Button>
          </footer>
        </div>
      </section>
    </main>
  );
}
