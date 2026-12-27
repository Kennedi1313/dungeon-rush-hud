import { ImmersionControls } from "../../features/battle/ImmersionControls";
import Image from "../ui/GameImage";
import { roomArt } from "../../domain/room-art";
import { BOSS_ROOM } from "../../domain/dungeon";
import { roomDetails } from "../../domain/rooms";

export function RoomArtBanner({
  room,
  compact = false,
  caption,
}: {
  room: number;
  compact?: boolean;
  caption?: string;
}) {
  const art = roomArt(room);
  return (
    <aside
      key={room}
      data-room={room}
      className={`boss-room-banner room-art-banner ${room === BOSS_ROOM ? "is-boss" : ""} ${compact ? "is-compact" : ""}`}
    >
      <Image
        src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${art.path}`}
        alt={art.alt}
        width={1672}
        height={941}
        unoptimized
      />
      <span aria-hidden="true" className="room-air">
        {Array.from({ length: 14 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 41) % 100) + "%",
              top: ((i * 67) % 100) + "%",
              animationDelay: -((i * 17) % 12) / 10 + "s",
              animationDuration: 2.2 + (i % 5) * 0.2 + "s",
            }}
          />
        ))}
      </span>
      <div className="boss-room-banner-label">
        <span>{caption ?? `Sala ${room}`}</span>
        <strong>{roomDetails(room).name}</strong>
      </div>
      <ImmersionControls />
    </aside>
  );
}
