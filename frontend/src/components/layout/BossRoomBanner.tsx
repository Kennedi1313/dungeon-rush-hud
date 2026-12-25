import { BOSS_ROOM } from "../../domain/dungeon";
import { RoomArtBanner } from "./RoomArtBanner";

export function BossRoomBanner() {
  return <RoomArtBanner room={BOSS_ROOM} caption="Confronto final" />;
}
