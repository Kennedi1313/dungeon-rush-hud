"use client";

import { useRouter } from "next/navigation";
import { useGame } from "../src/game/GameProvider";
import { HomeScreen } from "../src/features/home/HomeScreen";
import { readRoomAccess, saveRoomAccess } from "../src/features/room/room-client";
import { useEffect } from "react";

export default function HomePage() {
  const router = useRouter();
  const { state, dispatch } = useGame();
  useEffect(() => {
    if (readRoomAccess()?.role === "MASTER") saveRoomAccess(null);
  }, []);
  const resumePath =
    state.ui.screen === "battle"
      ? "/new-game/battle"
      : state.ui.screen === "door-challenge" || state.ui.screen === "room-preparation"
        ? "/new-game/room"
        : null;
  return (
    <HomeScreen
      resume={
        state.game && resumePath
          ? { room: state.game.currentRoom, run: () => router.push(resumePath) }
          : undefined
      }
      onNewGame={() => {
        saveRoomAccess(null);
        sessionStorage.removeItem("dungeon-rush-master-preparation");
        sessionStorage.removeItem("dungeon-rush-master-battle");
        dispatch({ type: "NEW_GAME" });
        dispatch({ type: "OPEN_HERO_SELECTION" });
        router.push("/new-game/heroes");
      }}
      onOpenCards={() => router.push("/cards")}
      onOpenManual={() => router.push("/manual")}
      onOpenRoom={() => router.push("/room")}
    />
  );
}
