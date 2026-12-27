import Link from "next/link";
import { HudIcon } from "../../components/ui/HudIcon";
import { PotionHand } from "./PotionHand";
import { BattleTurnBar } from "./BattleTurnBar";
import { TurnNoticeDialog } from "./TurnNoticeDialog";
import { TrapHand } from "./TrapHand";
import { TrapNoticeDialog } from "./TrapNoticeDialog";
import { currentBattleTurn, potionUser } from "../../domain/battle-turn";
import { manaRecoveryOptions, type ManaChoice } from "../../domain/ability-usage";
import { DungeonMap } from "../../components/layout/DungeonMap";
import { BossRoomBanner } from "../../components/layout/BossRoomBanner";
import { RoomArtBanner } from "../../components/layout/RoomArtBanner";
import { isBossRoom } from "../../domain/dungeon";
import type { AppState, StatusName } from "../../domain/types";
import type { CombatMarker } from "../../domain/combat-markers";
import { Button } from "../../components/ui/Button";
import { BattleSignals } from "../battle/BattleSignals";
import { BossIntro } from "../battle/BattleEffects";
import { CombatantCard } from "./CombatantCard";
import { CombatantModal } from "./CombatantModal";
import { ConfirmationDialog } from "./ConfirmationDialog";
import { BattleLog } from "./BattleLog";
import { battleLines } from "../../domain/battle-log";
import { useState } from "react";
import { CardViewer, cardNames } from "../cards/CardViewer";

type Props = {
  state: AppState;
  onSelect: (id: string) => void;
  onUsePotion: (id: string) => void;
  onUseMana: (choices: ManaChoice[]) => void;
  onChangeAbilityUsage: (combatantId: string, abilityName: string, delta: 1 | -1) => void;
  onConfirm: () => void;
  onClose: () => void;
  onAdjustHp: (delta: number) => void;
  onAdjustAc: (delta: number) => void;
  onToggleStatus: (status: StatusName) => void;
  onStatusTimed: (status: StatusName, timed: boolean) => void;
  onMarkersChange: (markers: CombatMarker[]) => void;
  onAdvanceTurn: () => void;
  onAckTurnNotice: () => void;
  onAckTrapNotice: () => void;
  onAdvanceRoom: () => void;
  onCancelConfirmation: () => void;
  onConfirmEndDungeon: () => void;
};

export function BattleScreen({
  state,
  onSelect,
  onUsePotion,
  onUseMana,
  onChangeAbilityUsage,
  onClose, onConfirm,
  onAdjustHp,
  onAdjustAc,
  onToggleStatus,
  onStatusTimed,
  onMarkersChange,
  onAdvanceTurn,
  onAckTurnNotice,
  onAckTrapNotice,
  onAdvanceRoom,
  onCancelConfirmation,
  onConfirmEndDungeon,
}: Props) {
  const [viewedCard, setViewedCard] = useState<{ name: string; id: string } | null>(null);
  const turn = currentBattleTurn(state.game?.turn, state.combatants);
  const potionHero = potionUser(state.game?.turn, state.combatants);
  const selected = state.combatants.find((combatant) => combatant.id === state.ui.selectedId);
  const editableSelected =
    selected && state.ui.modalDraft ? { ...selected, ...state.ui.modalDraft } : selected;
  const roomCleared = state.combatants.length > 0 && !state.combatants.some(
    (combatant) => combatant.type !== "hero" && combatant.hp > 0,
  );

  if (state.combatants.length === 0) {
    return (
      <main className="app-shell">
        <section className="empty-battle panel">
          <p className="hud-kicker">Dungeon Rush</p>
          <h1>Nenhum combate em andamento</h1>
          <p>Prepare uma sala para acompanhar a iniciativa e os combatentes.</p>
          <Link href="/new-game">Ir para novo jogo →</Link>
        </section>
      </main>
    );
  }

  const boss = turn?.round === 1 && !battleLines(state.game).length && state.combatants.find(unit => unit.type === "boss" && unit.hp > 0);
  return (
    <main className="app-shell">
      <section className="screen battle-screen" data-boss-room={isBossRoom(state.game?.currentRoom ?? 1)}>
        {isBossRoom(state.game?.currentRoom ?? 1) ? <BossRoomBanner /> : <RoomArtBanner room={state.game?.currentRoom ?? 1} compact />}
        {boss && <BossIntro name={boss.name} />}
        <DungeonMap
          currentRoom={state.game?.currentRoom ?? 1}
          completedRooms={state.game?.completedRooms ?? []}
          roomOutcomes={state.game?.roomOutcomes ?? {}}
        />
        <div className="battle-decks">
        <PotionHand key={turn?.round + "/" + turn?.combatantId} heldIds={state.game?.heldRewardIds} drawnIds={state.game?.spentRewardIds}
          canUse={!!potionHero && !state.game?.turnNotice && !state.game?.pendingTrapNotice}
          activeHeroName={potionHero?.name} onUse={onUsePotion} onUseMana={onUseMana}
          manaOptions={manaRecoveryOptions(state.combatants, state.game?.abilityUses)} />
        <TrapHand spentIds={state.game?.spentTrapIds} />
      </div>
        <div className="battle-section-heading">
          <div>
            <h2>Ordem de iniciativa</h2>
          </div>
        </div>
        <BattleTurnBar turn={turn} activeName={state.combatants.find(unit=>unit.id===turn?.combatantId)?.name} onAdvance={onAdvanceTurn} />
        {!selected && (state.game?.pendingTrapNotice ? <TrapNoticeDialog trapId={state.game.pendingTrapNotice} onConfirm={onAckTrapNotice} /> :
          state.game?.turnNotice && <TurnNoticeDialog notice={state.game.turnNotice} onConfirm={onAckTurnNotice} />)}
        <BattleSignals turn={turn} held={state.game?.heldRewardIds} />
        <div className="combat-list">
          {state.combatants.map((combatant, index) => (
            <CombatantCard
              combatant={combatant}
              position={index + 1}
              currentTurn={turn?.combatantId === combatant.id}
              key={combatant.id}
              onSelect={onSelect}
              onViewCard={(name, id) => setViewedCard(cardNames.includes(name) ? { name, id } : null)}
            />
          ))}
        </div>
        <div className="action-stack compact-actions battle-actions">
          {roomCleared && <Button onClick={onAdvanceRoom}><HudIcon name="check" /> Encerrar Sala</Button>}
        </div>
        <BattleLog lines={battleLines(state.game)}/>
        {editableSelected && (
          <CombatantModal
            combatant={editableSelected}
            onConfirm={onConfirm}
            onClose={onClose}
            onAdjustHp={onAdjustHp}
            onAdjustAc={onAdjustAc}
            onToggleStatus={onToggleStatus}
            timedStatuses={state.ui.modalDraft?.timedStatuses ?? []}
            onStatusTimed={onStatusTimed}
            onMarkersChange={onMarkersChange}
          />
        )}
        {state.ui.confirmation && (
          <ConfirmationDialog
            title={state.ui.confirmation.title}
            message={state.ui.confirmation.message}
            cancelText={state.ui.confirmation.cancelText}
            confirmText={state.ui.confirmation.confirmText}
            onCancel={onCancelConfirmation}
            onConfirm={onConfirmEndDungeon}
          />
        )}
        {viewedCard && <CardViewer cardName={viewedCard.name} bossMaxHp={state.combatants.find(unit => unit.id === viewedCard.id && unit.type === "boss")?.maxHp} room={state.game?.currentRoom}
          usage={{ used: state.game?.abilityUses?.[viewedCard.id] ?? {},
            onChange: (abilityName, delta) => onChangeAbilityUsage(viewedCard.id, abilityName, delta) }}
          onClose={() => setViewedCard(null)} />}
      </section>
    </main>
  );
}

