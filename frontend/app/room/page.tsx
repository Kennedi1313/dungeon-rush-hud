"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RoomScreen } from "../../src/features/room/RoomScreen";
import { saveRoomAccess, type RoomAccess } from "../../src/features/room/room-client";
import { RoomLobbyContent } from "./RoomLobbyContent";
import { useGame } from "../../src/game/GameProvider";

function RoomRouteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dispatch } = useGame();
  function handleConnected(access: RoomAccess, save?: import("../../src/domain/types").AppState) {
    saveRoomAccess(access);
    if (access.arena) return router.replace("/room?code=" + access.roomCode);
    if (access.role === "MASTER" && save) {
      dispatch({ type: "HYDRATE", state: save });
      const screen = save.ui.screen;
      router.replace(
        !save.game
          ? "/new-game/heroes"
          : screen === "door-challenge" || screen === "room-preparation"
            ? "/new-game/room"
            : "/new-game/battle",
      );
      return;
    }
    if (access.role === "MASTER") {
      dispatch({ type: "NEW_GAME" });
      dispatch({ type: "OPEN_HERO_SELECTION" });
      router.replace("/new-game/heroes");
    } else router.replace(`/room?code=${access.roomCode}`);
  }
  return searchParams.has("code") ? (
    <RoomLobbyContent />
  ) : (
    <RoomScreen
      invite={searchParams.get("invite")}
      onBack={() => router.replace("/")}
      onConnected={handleConnected}
    />
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={null}>
      <RoomRouteContent />
    </Suspense>
  );
}
