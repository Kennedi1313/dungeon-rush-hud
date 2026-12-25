import Image from "../ui/GameImage";
import { roomArt } from "../../domain/room-art";
import { BOSS_ROOM } from "../../domain/dungeon";
import { roomDetails } from "../../domain/rooms";

export function RoomArtBanner({ room, compact = false, caption }: {
  room: number;
  compact?: boolean;
  caption?: string;
}) {
  const art = roomArt(room);
  return (
    <aside className={`boss-room-banner room-art-banner ${room === BOSS_ROOM ? "is-boss" : ""} ${compact ? "is-compact" : ""}`}>
      <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${art.path}`}
        alt={art.alt} width={1672} height={941} unoptimized />
      <div className="boss-room-banner-label">
        <span>{caption ?? `Sala ${room}`}</span>
        <strong>{roomDetails(room).name}</strong>
      </div>
    </aside>
  );
}
