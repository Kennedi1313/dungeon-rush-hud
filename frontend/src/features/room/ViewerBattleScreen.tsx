"use client";

import { OutcomeScene } from "../outcome/OutcomeScreen";
import { useState } from "react";
import { useTable } from "../dice/Table";
import { PotionHand } from "../battle/PotionHand";
import { BattleLog } from "../battle/BattleLog";
import { BattleTurnBar } from "../battle/BattleTurnBar";
import { TurnNoticeDialog } from "../battle/TurnNoticeDialog";
import { TrapHand } from "../battle/TrapHand";
import { TrapNoticeDialog } from "../battle/TrapNoticeDialog";
import { DungeonMap } from "../../components/layout/DungeonMap";
import { BossRoomBanner } from "../../components/layout/BossRoomBanner";
import { RoomArtBanner } from "../../components/layout/RoomArtBanner";
import { Button } from "../../components/ui/Button";
import { BattleSignals } from "../battle/BattleSignals";
import { BossIntro } from "../battle/BattleEffects";
import { CombatantCard } from "../battle/CombatantCard";
import { CardViewer, cardNames } from "../cards/CardViewer";
import { normalizeStatuses } from "../../domain/statuses";
import { heroCatalog, monsterCatalog, bossCatalog } from "../../data";
import { isBossRoom } from "../../domain/dungeon";
import type { RoomPhase, RoomPresentation, SharedCombatant } from "./room-client";

const catalog = new Map(
  [...heroCatalog, ...monsterCatalog, ...bossCatalog].map((entry) => [entry.id, entry]),
);

export function ViewerBattleScreen({
  room,
  combatants,
  phase,
  presentation,
  connection,
  onBack,
}: {
  room: number;
  combatants: SharedCombatant[];
  phase: RoomPhase;
  presentation?: RoomPresentation | null;
  connection: string;
  onBack: () => void;
}) {
  const table = useTable();
  const [viewedCard, setViewedCard] = useState<{ name: string; id: string } | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState<string | null>(null);
  const [dismissedTrap, setDismissedTrap] = useState<string | null>(null);
  const [showBoard, setShowBoard] = useState(false);
  if (!showBoard && (phase === "VICTORY" || phase === "DEFEAT")) {
    return (
      <OutcomeScene
        result={phase === "VICTORY" ? "victory" : "defeat"}
        room={room}
        heroes={combatants.filter((unit) => unit.type === "hero")}
      >
        <Button onClick={() => setShowBoard(true)}>Ver batalha</Button>
        <Button variant="secondary" onClick={onBack}>
          Sair da sala
        </Button>
      </OutcomeScene>
    );
  }
  const trapNoticeKey = presentation?.pendingTrapNotice
    ? `${room}:${presentation.pendingTrapNotice}`
    : null;
  const status =
    phase === "BATTLE"
      ? "Sala em andamento"
      : phase === "VICTORY"
        ? "Dungeon concluída"
        : phase === "DEFEAT"
          ? "Derrota"
          : phase === "WAITING_FOR_MASTER"
            ? "Aguardando o mestre iniciar"
            : "O mestre está preparando a sala";
  // Keep the host’s initiative order, including ties.
  const units = combatants.map((unit) => {
    const base = catalog.get(unit.id);
    const hero = heroCatalog.find((entry) => entry.id === unit.id);
    return {
      ...unit,
      baseAc: base?.ac ?? unit.ac,
      className: hero?.className,
      race: hero?.race,
      statuses: normalizeStatuses(unit.statuses ?? []),
      markers: presentation?.combatMarkers?.[unit.id] ?? [],
    };
  });
  const boss = phase === "BATTLE" && presentation?.turn?.round === 1 && !presentation.battleLog?.length && units.find(unit => unit.type === "boss" && unit.hp > 0);
  return (
    <main className="app-shell">
      <section className="screen battle-screen" data-boss-room={isBossRoom(room)}>
        {isBossRoom(room) ? <BossRoomBanner /> : <RoomArtBanner room={room} compact />}
        {boss && <BossIntro name={boss.name} />}
        <DungeonMap
          currentRoom={room}
          completedRooms={
            presentation?.completedRooms ??
            Array.from({ length: Math.max(0, room - 1) }, (_, i) => i + 1)
          }
          roomOutcomes={presentation?.roomOutcomes}
        />
        <div className="battle-status success" role="status">
          {status} · {connection}
        </div>
        <div className="battle-decks">
          <PotionHand
            key={table?.d.turn}
            canUse={phase === "BATTLE" && !!table?.canAct && !table.master}
            activeHeroName={units.find(unit => unit.id === table?.d.mine)?.name}
            heldIds={presentation?.heldRewardIds}
            drawnIds={presentation?.drawnRewardIds}
          />
          <TrapHand spentIds={presentation?.spentTrapIds} />
        </div>
        <div className="battle-section-heading">
          <h2>Ordem de iniciativa</h2>
        </div>
        {phase === "BATTLE" && (
          <BattleTurnBar
            turn={presentation?.turn}
            activeName={units.find((unit) => unit.id === presentation?.turn?.combatantId)?.name}
          />
        )}
        {phase === "BATTLE" &&
          presentation?.pendingTrapNotice &&
          trapNoticeKey !== dismissedTrap && (
            <TrapNoticeDialog
              trapId={presentation.pendingTrapNotice}
              onConfirm={() => setDismissedTrap(trapNoticeKey)}
            />
          )}
        {phase === "BATTLE" &&
          !presentation?.pendingTrapNotice &&
          presentation?.turnNotice &&
          presentation.turnNotice.id !== dismissedNotice && (
            <TurnNoticeDialog
              notice={presentation.turnNotice}
              onConfirm={() => setDismissedNotice(presentation.turnNotice!.id)}
            />
          )}
        <BattleSignals turn={phase === "BATTLE" ? presentation?.turn : undefined} held={presentation?.heldRewardIds} />
        <div className="combat-list">
          {units.map((unit, index) => (
            <CombatantCard
              key={unit.id}
              combatant={unit}
              position={index + 1}
              readOnly
              currentTurn={presentation?.turn?.combatantId === unit.id}
              onSelect={() => {}}
              onViewCard={(name, id) =>
                setViewedCard(cardNames.includes(name) ? { name, id } : null)
              }
            />
          ))}
        </div>
        <BattleLog lines={presentation?.battleLog}/>
        <div className="action-stack compact-actions battle-actions">
          <Button variant="secondary" onClick={onBack}>
            Sair da sala
          </Button>
        </div>
        {viewedCard && (
          <CardViewer
            cardName={viewedCard.name} bossMaxHp={combatants.find(unit => unit.id === viewedCard.id && unit.type === "boss")?.maxHp} room={room}
            usage={{ used: presentation?.abilityUses?.[viewedCard.id] ?? {} }}
            onClose={() => setViewedCard(null)}
          />
        )}
      </section>
    </main>
  );
}
