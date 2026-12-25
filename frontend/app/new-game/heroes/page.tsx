"use client";

import {Party,useTable} from "../../../src/features/dice/Table";
import {saveRoomAccess} from "../../../src/features/room/room-client";
import { useRouter } from "next/navigation";
import { HeroSelectionScreen } from "../../../src/features/hero-selection/HeroSelectionScreen";
import { useGame } from "../../../src/game/GameProvider";

export default function HeroSelectionPage() {
  const router = useRouter();
  const { state, dispatch } = useGame();
  const table=useTable();
  if(table)return <Party leave={()=>{saveRoomAccess(null);router.replace("/")}}/>;
  return (
    <HeroSelectionScreen
      state={state}
      onBack={() => {
        dispatch({ type: "BACK_TO_HOME" });
        router.replace("/");
      }}
      onToggleHero={(heroId) => dispatch({ type: "TOGGLE_HERO", heroId })}
      onConfirm={() => {
        dispatch({ type: "START_DUNGEON" });
        router.replace("/new-game/room");
      }}
    />
  );
}
