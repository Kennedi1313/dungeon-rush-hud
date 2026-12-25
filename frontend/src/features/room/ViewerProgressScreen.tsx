"use client";

import { useTable } from "../dice/Table";
import { online } from "./room-client";

import { DungeonInventory } from "../../components/layout/DungeonInventory";
import { BossRoomBanner } from "../../components/layout/BossRoomBanner";
import { DungeonMap } from "../../components/layout/DungeonMap";
import { RoomArtBanner } from "../../components/layout/RoomArtBanner";
import { ThreatBudgetSummary } from "../../components/layout/ThreatBudgetSummary";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { Button } from "../../components/ui/Button";
import { BOSS_ROOM } from "../../domain/dungeon";
import { monsterCatalog, bossCatalog } from "../../data";
import { DoorChallengeScreen } from "../door-challenge/DoorChallengeScreen";
import type { RoomState } from "./room-client";

export function ViewerProgressScreen({
  state,
  connection,
  onBack,
}: {
  state: RoomState;
  connection: string;
  onBack: () => void;
}) {
  const table = useTable();
  const view = state.presentation;
  const heroes = state.combatants.filter((unit) => unit.type === "hero");
  const room = state.currentRoom;
  const selectedEnemies = [...monsterCatalog, ...bossCatalog].filter((enemy) =>
    view?.monsterIds?.includes(enemy.id),
  );
  const spent = selectedEnemies.reduce((total, enemy) => total + (enemy.threat ?? 0), 0);

  return (
    <>
      {view?.screen === "door" ? (
        <DoorChallengeScreen
          room={room}
          heroes={heroes.length}
          roll={view.roll}
          readOnly
          selectedTrapId={view.trapId}
          rewardIds={view.rewardIds ?? []}
          sacrificeHeroId={view.sacrificeHeroId}
          heroOptions={heroes}
          onRecord={() => {}}
          onClear={() => {}}
          onContinue={() => {}}
        />
      ) : (
        <main className="app-shell">
          <section
            className="screen room-screen panel viewer-progress"
            data-boss-room={room === BOSS_ROOM}
          >
            {view?.screen === "lobby" ? (
              <header className="viewer-lobby-heading">
                <p className="hud-kicker">{online ? "Multiplayer online" : "Multiplayer local"}</p>
                <h1>Lobby da aventura</h1>
                <p>O mestre está montando o grupo.</p>
              </header>
            ) : (
              <>
                {room === BOSS_ROOM ? (
                  <BossRoomBanner />
                ) : (
                  <RoomArtBanner room={room} caption={`Preparação · Sala ${room}`} />
                )}
                <DungeonMap
                  currentRoom={room}
                  completedRooms={view?.completedRooms ?? []}
                  roomOutcomes={view?.roomOutcomes}
                />
              </>
            )}
            <div className="battle-status success" role="status">
              {view?.screen === "lobby" ? "Seleção de heróis" : "O mestre está preparando a sala"} ·{" "}
              {connection}
            </div>
            <div className="room-section">
              <SectionHeading>Heróis</SectionHeading>
              {heroes.length ? (
                <div className="roster-list">
                  {heroes.map((hero) => (
                    <div className="roster-entry hero-entry" key={hero.id}>
                      <CharacterPortrait name={hero.name} />
                      <span>{hero.name}</span>
                      <small>
                        PV {hero.hp}/{hero.maxHp}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="viewer-waiting">Aguardando a escolha dos heróis.</p>
              )}
            </div>
            {view?.screen === "preparation" && (
              <>
                <DungeonInventory heldRewardIds={view.heldRewardIds} roomTrapId={view.trapId} />
                {room !== BOSS_ROOM && view.budget !== undefined && (
                  <ThreatBudgetSummary
                    budget={view.budget}
                    spent={spent}
                    selectedCount={selectedEnemies.length}
                  />
                )}
                <div className="room-section">
                  <SectionHeading>
                    {room === BOSS_ROOM ? "Chefe" : "Monstros selecionados"}
                  </SectionHeading>
                  {selectedEnemies.length ? (
                    <div className="roster-list">
                      {selectedEnemies.map((enemy) => (
                        <div className="roster-entry monster-entry" key={enemy.id}>
                          <CharacterPortrait name={enemy.name} />
                          <span>{enemy.name}</span>
                          <small>
                            PV {enemy.hp}/{enemy.maxHp}
                          </small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="viewer-waiting">Aguardando a escolha do mestre.</p>
                  )}
                </div>
              </>
            )}
          </section>
        </main>
      )}
      <footer className="viewer-progress-footer">
        <span role="status">{connection}{!table && " · Somente leitura"}</span>
        <Button variant="secondary" onClick={onBack}>
          Sair da sala
        </Button>
      </footer>
    </>
  );
}
