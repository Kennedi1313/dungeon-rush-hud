"use client";

import { online } from "./room-client";

import { ConfirmationDialog } from "../battle/ConfirmationDialog";
import Image from "next/image";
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
import { STORAGE_KEY } from "../../game/persistence";
import { useGame } from "../../game/GameProvider";
import { createInitialState } from "../../domain/initial-state";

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
  const recent = hydrated ? recentAccess() : null;
  const [digital, setDigital] = useState(false);
  const { state, dispatch } = useGame();
  const [confirm, ask] = useState(false);
  const invited = invite && /^[A-Z2-9]{6}$/i.test(invite) ? invite.toUpperCase() : "";
  const [code, setCode] = useState(invited);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState<"create" | "join" | "resume" | null>(null);

  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function connect(mode: "create" | "join" | "resume") {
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
      if (mode === "resume" && recent) {
        const restored = await resumeRoom(recent, request.signal);
        if (!request.signal.aborted)
          onConnected({ ...recent, digital: restored.digital }, restored.save);
        return;
      }
      const access = await (mode === "create"
        ? createRoom(request.signal, digital)
        : joinRoom(code, request.signal));
      if (request.signal.aborted) return;
      if (access.role === "MASTER") {
        sessionStorage.removeItem("dungeon-rush-master-preparation");
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: "HYDRATE", state: createInitialState() });
      }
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
    void connect("join");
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
              <HudIcon name="users" /> {online ? "Multiplayer online" : "Multiplayer local"}
            </p>
            <h1>Sala da dungeon</h1>
          </header>
          {recent && (!invited || invited === recent.roomCode) && (
            <Button variant="secondary" disabled={!!loading} onClick={() => void connect("resume")}>
              Retomar sala {recent.roomCode} · {recent.role === "MASTER" ? "Mestre" : "Jogador"}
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
                  onClick={() => (state.game ? ask(true) : void connect("create"))}
                >
                  <HudIcon name="play" />{" "}
                  {loading === "create" ? "Criando..." : "Criar sala como mestre"}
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
                  {loading === "join" ? "Entrando..." : "Entrar"}
                </Button>
              </div>
            </form>
          </div>
          {confirm && (
            <ConfirmationDialog
              title="Criar uma sala?"
              message="Ao criar a sala como mestre, você substituirá a partida salva neste navegador."
              confirmText="Criar sala"
              onCancel={() => ask(false)}
              onConfirm={() => {
                ask(false);
                void connect("create");
              }}
            />
          )}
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
