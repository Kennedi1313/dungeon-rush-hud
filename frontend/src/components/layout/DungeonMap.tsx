import { useTable } from "../../features/dice/Table";
import Image from "next/image";
import { BOSS_ROOM, ROOM_COUNT } from "../../domain/dungeon";
import type { RoomOutcome } from "../../domain/types";
import { roomDetails } from "../../domain/rooms";
import { roomArt } from "../../domain/room-art";

function RoomSymbol({ kind }: { kind: "current" | "complete" | "pending" | "boss" | "treasure" | "sacrifice" }) {
  const paths = {
    current: <><path d="M5 20V9a7 7 0 0 1 14 0v11H5Z" /><path d="M9 20V10a3 3 0 0 1 6 0v10M3 20h18" /></>,
    complete: <path d="m5 12 4 4L19 6" />,
    pending: <><path d="m12 4 7 8-7 8-7-8 7-8Z" /><path d="M12 8v8" /></>,
    boss: <><path d="m3 8 4 4 5-7 5 7 4-4-2 11H5L3 8Z" /><path d="M6 16h12" /></>,
    treasure: <><rect x="3" y="9" width="18" height="11" rx="2" /><path d="M3 12h18M7 9V6h10v3M11 12v3h2v-3" /></>,
    sacrifice: <><path d="M5 11a7 7 0 0 1 14 0c0 3-2 4-4 5v4H9v-4c-2-1-4-2-4-5Z" /><path d="M8 11h2m4 0h2m-5 5h2" /></>,
  };
  return <svg viewBox="0 0 24 24" className="route-symbol" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export function DungeonMap({ currentRoom, completedRooms = [], roomOutcomes = {} }: {
  currentRoom: number;
  completedRooms?: number[];
  roomOutcomes?: Record<number, RoomOutcome>;
}) {
  const table = useTable();
  return (
    <section className="room-route" aria-label="Mapa da masmorra">
      <div className="room-route-heading">Percurso</div>
      <div className="room-route-stops">
        {Array.from({ length: ROOM_COUNT }, (_, index) => {
          const room = index + 1;
          const complete = completedRooms.includes(room);
          const current = room === currentRoom;
          const boss = room === BOSS_ROOM;
          const symbol = boss ? "boss" : complete ? roomOutcomes[room] === "treasure" ? "treasure" : roomOutcomes[room] === "sacrifice" ? "sacrifice" : "complete" : current ? "current" : "pending";
          return (
            <div key={room} className={`room-route-stop ${current ? "is-current" : ""} ${complete ? "is-complete" : ""} ${boss ? "is-boss" : ""}`} aria-current={current ? "step" : undefined}
              title={roomDetails(room).name}
              aria-label={`Sala ${room}, ${roomDetails(room).name}${current ? ", atual" : complete ? ", concluída" : ", pendente"}`}>
              <div className="room-route-art" aria-hidden="true">
                <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${roomArt(room).path}`} alt="" width={1672} height={941} unoptimized />
                <span className="room-route-symbol"><RoomSymbol kind={symbol} /></span>
              </div>
              {table && room === 3 && <span className="level-stop">Nv. 2</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
