"use client";
import { BattleEntrance } from "../../src/features/battle/BattleEntrance";

import { ArenaScreen } from "../../src/features/arena/ArenaScreen";
import { Party, TableProvider } from "../../src/features/dice/Table";
import { useRef, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ViewerBattleScreen } from "../../src/features/room/ViewerBattleScreen";
import { ViewerProgressScreen } from "../../src/features/room/ViewerProgressScreen";
import {
  ROOM_ACCESS_EVENT,
  ROOM_ACCESS_KEY,
  saveRoomAccess,
  type RoomAccess,
  type RoomState,
} from "../../src/features/room/room-client";
import { connectRoom } from "../../src/features/room/room-connection";
import { Button } from "../../src/components/ui/Button";

function subscribeToAccess(callback: () => void) {
  window.addEventListener(ROOM_ACCESS_EVENT, callback);
  return () => window.removeEventListener(ROOM_ACCESS_EVENT, callback);
}
const getAccessSnapshot = () => sessionStorage.getItem(ROOM_ACCESS_KEY);
const getServerSnapshot = () => null;

export function RoomLobbyContent() {
  const router = useRouter();
  const code = useSearchParams().get("code")?.toUpperCase() ?? "";
  const rawAccess = useSyncExternalStore(subscribeToAccess, getAccessSnapshot, getServerSnapshot);
  const access = useMemo(() => {
    try {
      return rawAccess ? (JSON.parse(rawAccess) as RoomAccess) : null;
    } catch {
      return null;
    }
  }, [rawAccess]);
  const channel = useRef<ReturnType<typeof connectRoom> | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connection, setConnection] = useState("Conectando");

  useEffect(() => {
    if (!access || access.roomCode !== code) return;
    if (access.role === "MASTER" && !access.arena) {
      router.replace("/new-game/heroes");
      return;
    }
    // A discarded development mount must not authenticate a competing socket.
    const start = window.setTimeout(() => {
      channel.current = connectRoom(access, {
        status: value => {
          if (value === "Sala aberta em outra aba" && sessionStorage.getItem(ROOM_ACCESS_KEY) === rawAccess)
            sessionStorage.removeItem(ROOM_ACCESS_KEY);
          setConnection(value);
        },
        receive: setRoom,
      });
    }, 0);
    return () => {
      window.clearTimeout(start);
      channel.current?.stop();
      channel.current = null;
    };
  }, [access, code, router, rawAccess]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [room?.currentRoom, room?.presentation?.screen]);

  function leave() {
    saveRoomAccess(null);
    router.replace("/");
  }
  if (!access || access.roomCode !== code)
    return (
      <main className="app-shell">
        <section className="screen room-entry-screen panel">
          <h1 className="page-title">Entre na sala</h1>
          <Button onClick={() => router.replace(`/room?invite=${encodeURIComponent(code)}`)}>
            Conectar à sala
          </Button>
        </section>
      </main>
    );
  if (access.role === "MASTER" && !access.arena) return null;
  if (connection === "Sala aberta em outra aba") return (
    <main className="app-shell"><section className="screen room-entry-screen panel">
      <h1 className="page-title">{connection}</h1>
      <Button onClick={leave}>Voltar ao menu</Button>
    </section></main>
  );
  if (connection === "Sala expirada")
    return (
      <main className="app-shell">
        <section className="screen room-entry-screen panel">
          <h1 className="page-title">Sala expirada</h1>
          <p>Peça o novo código ao mestre para voltar à partida.</p>
          <Button
            onClick={() => {
              saveRoomAccess(null);
              router.replace("/room");
            }}
          >
            Entrar em outra sala
          </Button>
        </section>
      </main>
    );
  const status =
    connection === "Conectado" && room?.masterOnline === false ? "Mestre desconectado" : connection;
  if (!room)
    return (
      <main className="app-shell">
        <section className="screen room-entry-screen panel">
          <h1 className="page-title">Sala {code}</h1>
          <p role="status">{status}</p>
          <Button onClick={leave}>Sair da sala</Button>
        </section>
      </main>
    );
  return (
    <TableProvider
      room={room}
      connected={status === "Conectado"}
      send={(p) => channel.current?.play(p)}
    >
      {!room.arena && <BattleEntrance room={room.currentRoom} phase={room.presentation?.screen} />}
      {status !== "Conectado" && (
        <aside className="room-warning" role="alert">
          {status} · Última atualização recebida
          <button type="button" onClick={leave}>
            Sair
          </button>
        </aside>
      )}
      {room.arena ? <ArenaScreen key={room.arena.match} leave={leave}/> : room.digital && room.presentation?.screen === "lobby" ? (
        <Party leave={leave} />
      ) : room.presentation &&
        ["lobby", "door", "preparation"].includes(room.presentation.screen) ? (
        <ViewerProgressScreen state={room} connection={status} onBack={leave} />
      ) : (
        <ViewerBattleScreen
          key={room.phase}
          room={room?.currentRoom ?? 1}
          phase={room?.phase ?? "WAITING_FOR_MASTER"}
          combatants={room?.combatants ?? []}
          presentation={room?.presentation}
          connection={status}
          onBack={leave}
        />
      )}
    </TableProvider>
  );
}
