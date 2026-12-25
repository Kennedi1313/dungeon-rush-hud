"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { BattleScreen } from "../../../src/features/battle/BattleScreen";
import { useGame } from "../../../src/game/GameProvider";
import { OutcomeScreen } from "../../../src/features/outcome/OutcomeScreen";

export default function BattlePage() {
  const { state, dispatch, restored } = useGame();
  const router = useRouter();
  if (!restored) return null;
  if (state.ui.screen === "victory" || state.ui.screen === "defeat")
    return (
      <OutcomeScreen
        result={state.ui.screen}
        onBackToHome={() => startTransition(() => {
          dispatch({ type: "END_DUNGEON" });
          router.replace("/");
        })}
      />
    );
  return (
    <BattleScreen
      state={state}
      onChangeAbilityUsage={(combatantId, abilityName, delta) => dispatch({ type: "CHANGE_ABILITY_USE", combatantId, abilityName, delta })}
      onUsePotion={(rewardId) => dispatch({ type: "USE_REWARD", rewardId })}
      onUseMana={(choices) => dispatch({ type: "USE_MANA_REWARD", choices })}
      onSelect={(combatantId) => dispatch({ type: "SELECT_COMBATANT", combatantId })}
      onConfirm={() => dispatch({type:"CONFIRM_COMBATANT"})}
      onClose={() => dispatch({ type: "CLOSE_COMBATANT" })}
      onAdjustHp={(delta) => dispatch({ type: "ADJUST_HP", delta })}
      onAdjustAc={(delta) => dispatch({ type: "ADJUST_AC", delta })}
      onToggleStatus={(status) => dispatch({ type: "TOGGLE_STATUS", status })}
      onStatusTimed={(status, timed) => dispatch({ type: "SET_STATUS_TIMED", status, timed })}
      onMarkersChange={(markers) => dispatch({ type: "SET_MARKERS_DRAFT", markers })}
      onAdvanceTurn={() => dispatch({ type: "ADVANCE_TURN" })}
      onAckTurnNotice={() => dispatch({ type: "ACK_TURN_NOTICE" })}
      onAckTrapNotice={() => dispatch({ type: "ACK_TRAP_NOTICE" })}
      onAdvanceRoom={() => startTransition(() => {
        dispatch({ type: "ADVANCE_ROOM" });
        router.replace("/new-game/room");
      })}
      onCancelConfirmation={() => dispatch({ type: "CANCEL_CONFIRMATION" })}
      onConfirmEndDungeon={() => startTransition(() => {
        dispatch({ type: "CONFIRM_END_DUNGEON" });
        router.replace("/");
      })}
    />
  );
}
