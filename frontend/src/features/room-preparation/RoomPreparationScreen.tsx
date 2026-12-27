import { isBossRoom as isFinalRoom, defaultThreatBudget } from "../../domain/dungeon";
import type { AppState } from "../../domain/types";
import { monsterCatalog } from "../../data";
import { bossesForParty } from "../../data/bosses";
import { DungeonInventory } from "../../components/layout/DungeonInventory";
import { ThreatBudgetSummary } from "../../components/layout/ThreatBudgetSummary";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";
import { BossRoomBanner } from "../../components/layout/BossRoomBanner";
import { Button } from "../../components/ui/Button";
import { RoomArtBanner } from "../../components/layout/RoomArtBanner";
import { ConfirmationDialog } from "../battle/ConfirmationDialog";
import { HudIcon } from "../../components/ui/HudIcon";

type Props = {
  state: AppState;
  onToggleMonster: (monsterId: string) => void;
  onStartCombat: () => void;
  onSkipRoom: () => void;
  onCancelConfirmation: () => void;
  onConfirmSkipRoom: () => void;
  onRequestEndDungeon: () => void;
  onConfirmEndDungeon: () => void;
};

export function RoomPreparationScreen({
  state,
  onToggleMonster,
  onStartCombat,
  onSkipRoom,
  onCancelConfirmation,
  onConfirmSkipRoom,
  onRequestEndDungeon,
  onConfirmEndDungeon,
}: Props) {
  const selectedCount = state.selectedMonsterIds.length;
  const isBossRoom = isFinalRoom(state.game?.currentRoom ?? 1);
  const enemies = isBossRoom ? bossesForParty(state.game?.heroes.length ?? state.selectedHeroIds.length) : monsterCatalog;
  const budget = state.threatBudget ?? defaultThreatBudget(state.game?.currentRoom ?? 1, state.selectedHeroIds.length);
  const spent = enemies.filter((enemy) => state.selectedMonsterIds.includes(enemy.id)).reduce((sum, enemy) => sum + (enemy.threat ?? 0), 0);
  return (
    <>
      <main className="app-shell">
        <section className="screen room-screen panel" data-boss-room={isBossRoom}>
          {isBossRoom ? <BossRoomBanner /> : <RoomArtBanner room={state.game?.currentRoom ?? 1} caption={`Preparação · Sala ${state.game?.currentRoom ?? 1}`} />}
          <div className="room-section">
            <SectionHeading>Heróis</SectionHeading>
            <div className="roster-list">
              {state.game?.heroes.map((hero) => {
                const progress = state.game?.heroProgress[hero.id];
                return (
                  <div className="roster-entry hero-entry" key={hero.id}>
                    <CharacterPortrait name={hero.name} />
                    <span>{hero.name}</span>
                    <small data-overheal={(progress?.hp ?? hero.hp) > hero.maxHp || undefined}>
                      {hero.className} · PV {progress?.hp ?? hero.hp}/
                      {progress?.maxHp ?? hero.maxHp}
                    </small>
                  </div>
                );
              })}
            </div>
          </div>
          <DungeonInventory heldRewardIds={state.game?.heldRewardIds} roomTrapId={state.roomTrap?.id} />
          {!isBossRoom && <ThreatBudgetSummary budget={budget} spent={spent} selectedCount={selectedCount} />}
          <SectionHeading>{isBossRoom ? "Escolha o chefe" : "Monstros"}</SectionHeading>
          <div className="selection-grid" aria-label={isBossRoom ? "Seleção de chefe" : "Seleção de monstros"}>
            {enemies.map((monster) => {
              const selected = state.selectedMonsterIds.includes(monster.id);
              const disabled = !selected && (selectedCount >= (isBossRoom ? 1 : 3) || (!isBossRoom && spent + (monster.threat ?? 0) > budget));
              return (
                <CharacterSelectCard key={monster.id} name={monster.name}
                  subtitle={isBossRoom ? "Chefe" : "Monstro"}
                  hp={monster.hp} ac={monster.ac} initiative={monster.initiative} damage={monster.damage}
                  threat={isBossRoom ? undefined : monster.threat}
                  selected={selected} disabled={disabled} onClick={() => onToggleMonster(monster.id)} />
              );
            })}
          </div>
          <div className="action-stack compact-actions">
            <Button variant="secondary" onClick={onRequestEndDungeon}>Encerrar Dungeon</Button>
            {!isBossRoom && (
              <Button variant="secondary" onClick={onSkipRoom}>
                Pular Sala
              </Button>
            )}
            <Button disabled={selectedCount === 0} onClick={onStartCombat}>
              <HudIcon name="play" /> Iniciar Combate
            </Button>
          </div>
        </section>
      </main>
      {state.ui.confirmation && <ConfirmationDialog
        title={state.ui.confirmation.title} message={state.ui.confirmation.message}
        cancelText={state.ui.confirmation.cancelText} confirmText={state.ui.confirmation.confirmText}
        onCancel={onCancelConfirmation}
        onConfirm={state.ui.confirmation.confirmAction === "CONFIRM_END_DUNGEON" ? onConfirmEndDungeon : onConfirmSkipRoom} />}
    </>
  );
}
