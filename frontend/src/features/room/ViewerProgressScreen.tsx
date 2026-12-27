"use client";

import { useTable } from "../dice/Table";
import { CampaignParty } from "../hero-selection/CampaignParty";

import { Button } from "../../components/ui/Button";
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
  if (view?.screen === "lobby")
    return (
      <CampaignParty title="Lobby da aventura" heroes={heroes.map((h) => h.id)}>
        <Button variant="secondary" onClick={onBack}>
          Sair da sala
        </Button>
      </CampaignParty>
    );
  return (
    <>
      <DoorChallengeScreen
        key={room}
        room={room}
        heroes={heroes.length}
        roll={view?.roll}
        readOnly
        waiting={view?.screen === "preparation"}
        selectedTrapId={view?.trapId}
        rewardIds={view?.rewardIds ?? []}
        sacrificeHeroId={view?.sacrificeHeroId}
        heroOptions={heroes}
        onRecord={() => {}}
        onClear={() => {}}
        onContinue={() => {}}
      />
      <footer className="viewer-progress-footer">
        <span role="status">
          {connection}
          {!table && " · Somente leitura"}
        </span>
        <Button variant="secondary" onClick={onBack}>
          Sair da sala
        </Button>
      </footer>
    </>
  );
}
