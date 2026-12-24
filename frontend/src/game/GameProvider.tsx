"use client";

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
  createRoom,
  saveRoomAccess,
  type RoomAccess,
} from "../features/room/room-client";

import { TableProvider } from "../features/dice/Table";
import type { RoomState } from "../features/room/room-client";
import { RoomInvite } from "../features/room/RoomInvite";
import { connectRoom } from "../features/room/room-connection";

type GameContextValue = { state: AppState; dispatch: React.Dispatch<GameAction> };
const GameContext = createContext<GameContextValue | null>(null);

function roomUpdate(state: AppState, digital?: boolean) {
  const save = {
    ...state,
    ui: { screen: state.ui.screen, modalDraft: null, confirmation: null, selectedId: null },
  };
  return { ...publicRoomView(state, digital), save };
}

export function GameProvider({ children }: PropsWithChildren) {
  // Never persist the placeholder rendered before browser storage is read.
  const [placeholder] = useState(createInitialState);
  const [state, dispatch] = useReducer(gameReducer, placeholder);
  const [access, setAccess] = useState<RoomAccess | null>(null);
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
    const saved = readPersistedState(window.localStorage);
    if (saved) dispatch({ type: "HYDRATE", state: saved });
    else window.localStorage.removeItem(STORAGE_KEY);
    const refresh = () => setAccess(readRoomAccess());
    refresh();
    window.addEventListener(ROOM_ACCESS_EVENT, refresh);
    return () => window.removeEventListener(ROOM_ACCESS_EVENT, refresh);
  }, []);
  useEffect(() => {
    if (state !== placeholder) writePersistedState(window.localStorage, state);
  }, [state, placeholder]);
  useEffect(() => {
    if (access?.role === "VIEWER" && pathname.replace(/\/$/, "") !== "/room") {
      router.replace(`/room?code=${access.roomCode}`);
    }
  }, [access, pathname, router]);

  useEffect(() => {
    if (access?.role !== "MASTER") return;
    const channel = connectRoom(access, {
      status: setConnection,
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

  return (
    <GameContext.Provider value={{ state, dispatch }}>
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
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame deve ser usado dentro de GameProvider");
  return context;
}
