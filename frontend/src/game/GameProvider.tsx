"use client";
import { BattleEntrance } from "../features/battle/BattleEntrance";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { createInitialState } from "../domain/initial-state";
import { gameReducer, type GameAction } from "./reducer";
import type { AppState } from "../domain/types";
import { readPersistedState, STORAGE_KEY, writePersistedState } from "./persistence";
import {
  publicRoomView,
  readRoomAccess,
  ROOM_ACCESS_EVENT,
  ROOM_ACCESS_KEY,
  createRoom,
  saveRoomAccess,
  type RoomAccess,
} from "../features/room/room-client";

import { TableProvider } from "../features/dice/Table";
import type { RoomState } from "../features/room/room-client";
import { RoomInvite } from "../features/room/RoomInvite";
import { connectRoom } from "../features/room/room-connection";

type GameContextValue = { restored: boolean; state: AppState; dispatch: React.Dispatch<GameAction> };
const GameContext = createContext<GameContextValue | null>(null);

function roomUpdate(state: AppState, digital?: boolean) {
  const save = {
    ...state,
    ui: { screen: state.ui.screen, modalDraft: null, confirmation: null, selectedId: null },
  };
  return { ...publicRoomView(state, digital), save };
}

export function GameProvider({ children }: PropsWithChildren) {
  const path=usePathname();
  if(process.env.NODE_ENV==="development" && path.replace(/\/$/,"")==="/imersao")return children;
  return <CampaignProvider>{children}</CampaignProvider>;
}

function CampaignProvider({children}:PropsWithChildren){
  // Never persist the placeholder rendered before browser storage is read.
  const [placeholder] = useState(createInitialState);
  const [state, dispatch] = useReducer(gameReducer, placeholder);
  // undefined until both the saved game and room access have been read.
  const [access, setAccess] = useState<RoomAccess | null>();
  const [connection, setConnection] = useState("Conectando");
  const [table, setTable] = useState<RoomState | null>(null);
  const [viewers, setViewers] = useState(0);
  const socketRef = useRef<ReturnType<typeof connectRoom> | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  useEffect(() => {
    const dungeonAccess = () => {
      const a = readRoomAccess();
      return a?.arena && a.role === "MASTER" ? null : a;
    };
    let current = dungeonAccess();
    const local = readPersistedState(localStorage);
    // Masters keep their tab's checkpoint separate from the browser's local campaign.
    const master = current?.role === "MASTER";
    const saved = master ? readPersistedState(sessionStorage) ?? local : local;
    if (saved) dispatch({ type: "HYDRATE", state: saved });
    const refresh = () => {
      const next = dungeonAccess();
      if (current?.role === "MASTER" && !next) {
        sessionStorage.removeItem(STORAGE_KEY);
        dispatch({ type: "HYDRATE", state: readPersistedState(localStorage) ?? createInitialState() });
      }
      current = next;
      setAccess(next);
    };
    refresh();
    window.addEventListener(ROOM_ACCESS_EVENT, refresh);
    return () => window.removeEventListener(ROOM_ACCESS_EVENT, refresh);
  }, []);
  useEffect(() => {
    if (state === placeholder || access?.role === "VIEWER") return;
    const storage = access?.role === "MASTER" ? sessionStorage : localStorage;
    writePersistedState(storage, state);
  }, [state, access, placeholder]);
  useEffect(() => {
    if (access?.role === "VIEWER" && pathname.replace(/\/$/, "") !== "/room") {
      router.replace(`/room?code=${access.roomCode}`);
    }
  }, [access, pathname, router]);

  useEffect(() => {
    if (access?.role !== "MASTER") return;
    const channel = connectRoom(access, {
      status: (status) => {
        if (status === "Sala aberta em outra aba" && readRoomAccess()?.token === access.token) {
          sessionStorage.removeItem(ROOM_ACCESS_KEY);
          sessionStorage.removeItem(STORAGE_KEY);
        }
        setConnection(status);
      },
      receive: (room) => {
        setViewers(room.viewerCount);
        if (!room.digital) return;
        setTable(room);
        if (room.presentation?.pendingTrapNotice) {
          dispatch({ type: "TRAP_RESULTS", room: room.currentRoom, trap: room.presentation.pendingTrapNotice,
            saves: room.digital.saves, rolls: room.digital.rolls });
        }
        const event = room.digital.pending;
        if (event) {
          dispatch({ type: "DIGITAL", event });
          if (event.kind === "start" && !latest.current.game) router.replace("/new-game/room");
        }
      },
      ready: () => channel.publish(roomUpdate(latest.current, access.digital)),
    });
    socketRef.current = channel;
    return () => {
      channel.stop();
      socketRef.current = null;
      setTable(null);
      setViewers(0);
      setConnection("Conectando");
    };
  }, [access, router]);

  useEffect(() => {
    socketRef.current?.publish(roomUpdate(state, access?.digital));
  }, [state, access]);

  async function reopen() {
    setConnection("Conectando");
    try {
      const replacement = await createRoom(undefined, access?.digital);
      if (readRoomAccess()?.token === access?.token) saveRoomAccess(replacement);
    } catch {
      setConnection("Sala expirada");
    }
  }

  if (access?.role === "MASTER" && connection === "Sala aberta em outra aba") {
    return <main className="app-shell"><section className="screen room-entry-screen panel">
      <h1 className="page-title">{connection}</h1>
      <button type="button" className="secondary-button" onClick={() => {
        saveRoomAccess(null);
        router.replace("/");
      }}>Voltar ao menu</button>
    </section></main>;
  }
  return (
    <GameContext.Provider value={{ state, dispatch, restored: access !== undefined }}>
      {access?.role === "MASTER" && (
        <div className="master-room-indicator" role="status">
          Sala <strong>{access.roomCode}</strong>
          <span>{connection}</span>
          {connection === "Conectado" && (
            <span>
              {viewers}{" "}
              {access.digital
                ? viewers === 1
                  ? "jogador"
                  : "jogadores"
                : viewers === 1
                  ? "espectador"
                  : "espectadores"}
            </span>
          )}
          {connection === "Conectado" && <RoomInvite code={access.roomCode} />}
          {connection === "Sala expirada" && (
            <button type="button" onClick={reopen}>
              Recriar sala
            </button>
          )}
        </div>
      )}
      {access?.role !== "VIEWER" && state.game && pathname.startsWith("/new-game/") && (
        <BattleEntrance room={state.game.currentRoom}
          phase={state.ui.screen === "room-preparation" ? "preparation" : state.ui.screen} />
      )}
      <TableProvider
        master
        room={access?.digital && table?.roomCode === access.roomCode ? table : null}
        connected={connection === "Conectado"}
        send={(p) => socketRef.current?.play(p)}
      >
        {access?.digital &&
        table?.roomCode !== access.roomCode &&
        connection !== "Sala expirada" ? (
          <main className="app-shell">Conectando…</main>
        ) : (
          children
        )}
      </TableProvider>
      {access?.role !== "VIEWER" && state.game && pathname.startsWith("/new-game/") &&
        ["door-challenge", "room-preparation", "battle"].includes(state.ui.screen) && (
          <footer className="pause-game">
            <button type="button" disabled={access?.role === "MASTER" && connection !== "Conectado"}
              onClick={() => router.replace("/")}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12m6-12v12" /></svg>
              Pausar partida
            </button>
          </footer>
        )}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame deve ser usado dentro de GameProvider");
  return context;
}
