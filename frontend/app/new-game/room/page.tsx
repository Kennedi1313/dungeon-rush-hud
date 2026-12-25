"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { RoomPreparationScreen } from "../../../src/features/room-preparation/RoomPreparationScreen";
import { useGame } from "../../../src/game/GameProvider";
import { DoorChallengeScreen } from "../../../src/features/door-challenge/DoorChallengeScreen";
import { OutcomeScreen } from "../../../src/features/outcome/OutcomeScreen";

export default function RoomPreparationPage() {
  const router = useRouter();
  const { state, dispatch } = useGame();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [state.ui.screen, state.game?.currentRoom]);

  if (state.ui.screen === "defeat") return <OutcomeScreen result="defeat" onBackToHome={() => startTransition(() => {
    dispatch({ type: "END_DUNGEON" }); router.replace("/");
  })} />;

  if (state.ui.screen === "door-challenge") {
    return <DoorChallengeScreen key={state.game?.currentRoom} room={state.game?.currentRoom ?? 1}
      heroes={state.selectedHeroIds.length} roll={state.game?.doorChallenge?.roll}
      spentRewardIds={state.game?.spentRewardIds ?? []}
      spentTrapIds={state.game?.spentTrapIds ?? []}
      selectedTrapId={state.roomTrap?.id}
      onSelectTrap={(trapId) => dispatch({ type: "SELECT_TRAP", trapId })}
      rewardIds={state.game?.doorChallenge?.rewardIds ?? []}
      sacrificeHeroId={state.game?.doorChallenge?.sacrificeHeroId}
      heroOptions={(state.game?.heroes ?? []).map((hero) => ({ id: hero.id, name: hero.name, className: hero.className,
        hp: state.game?.heroProgress[hero.id]?.hp ?? hero.hp, ac: hero.ac, initiative: hero.initiative }))}
      onToggleReward={(rewardId) => dispatch({ type: "TOGGLE_DOOR_REWARD", rewardId })}
      onSelectSacrifice={(heroId) => dispatch({ type: "SELECT_SACRIFICE", heroId })}
      onRecord={(roll) => dispatch({ type: "SET_DOOR_ROLL", roll })}
      onClear={() => dispatch({ type: "CLEAR_DOOR_ROLL" })}
      onContinue={() => dispatch({ type: "CONTINUE_DOOR" })} />;
  }

  return (
    <RoomPreparationScreen
      state={state}
      onToggleMonster={(monsterId) => dispatch({ type: "TOGGLE_MONSTER", monsterId })}
      onStartCombat={() => startTransition(() => {
        dispatch({ type: "START_COMBAT" });
        router.replace("/new-game/battle");
      })}
      onSkipRoom={() => dispatch({ type: "REQUEST_SKIP_ROOM" })}
      onCancelConfirmation={() => dispatch({ type: "CANCEL_CONFIRMATION" })}
      onConfirmSkipRoom={() => dispatch({ type: "CONFIRM_SKIP_ROOM" })}
      onRequestEndDungeon={() => dispatch({ type: "REQUEST_END_DUNGEON" })}
      onConfirmEndDungeon={() => startTransition(() => {
        dispatch({ type: "CONFIRM_END_DUNGEON" });
        router.replace("/");
      })}
    />
  );
}
