"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGame } from "../../src/game/GameProvider";

export default function NewGamePage() {
  const router = useRouter();
  const { dispatch } = useGame();

  useEffect(() => {
    if (!sessionStorage.getItem("dungeon-rush-room")) {
      dispatch({ type: "NEW_GAME" });
      dispatch({ type: "OPEN_HERO_SELECTION" });
    }
    router.replace("/new-game/heroes");
  }, [dispatch, router]);

  return null;
}
