"use client";

import { useEffect, useState } from "react";
import { ThreatBudgetSummary } from "../../components/layout/ThreatBudgetSummary";
import { DoorChallengeScreen } from "../door-challenge/DoorChallengeScreen";
import { Button } from "../../components/ui/Button";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";
import { BossRoomBanner } from "../../components/layout/BossRoomBanner";
import { RoomArtBanner } from "../../components/layout/RoomArtBanner";
import { bossesForParty } from "../../data/bosses";
import { heroCatalog, monsterCatalog } from "../../data";
import { isBossRoom, defaultThreatBudget, threatBudgets } from "../../domain/dungeon";
import { openRoomSocket, type RoomAccess, type RoomState } from "./room-client";

export function MultiplayerPreparationScreen({ state, onBack, onStart }: {
  state: RoomState; onBack: () => void; onStart: () => void;
}) {
  const boss = isBossRoom(state.currentRoom);
  const partySize = (state.players ?? []).filter((player) => player.heroId).length;
  const enemies = boss ? bossesForParty(partySize) : monsterCatalog;
  const [roll, setRoll] = useState<number>();
  const [doorReady, setDoorReady] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const budgets = threatBudgets(state.currentRoom, partySize);
  const budget = roll && roll >= 2 && roll <= 16
    ? budgets[roll <= 6 ? 0 : roll <= 12 ? 1 : 2]
    : defaultThreatBudget(state.currentRoom, partySize);
  const [selected, setSelected] = useState<string[]>([]);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("dungeon-rush-room");
    if (!raw) return;
    const ws = openRoomSocket(JSON.parse(raw) as RoomAccess);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = () => {};
    // Keep the socket available for the start command.
    const frame = requestAnimationFrame(() => setSocket(ws));
    return () => { cancelAnimationFrame(frame); ws.close(); };
  }, []);

  const heroes = (state.players ?? []).map((player) => heroCatalog.find((hero) => hero.id === player.heroId)).filter((hero): hero is NonNullable<typeof hero> => Boolean(hero));

  const spent = enemies.filter((enemy) => selected.includes(enemy.id)).reduce((sum, enemy) => sum + (enemy.threat ?? 0), 0);
  function toggle(id: string) {
    const enemy = enemies.find((item) => item.id === id);
    if (!selected.includes(id) && !boss && spent + (enemy?.threat ?? 0) > budget) return;
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < (boss ? 1 : 3) ? [...current, id] : current);
  }

  function start() {
    if (!socket || socket.readyState !== WebSocket.OPEN || !selected.length) return;
    const heroCombatants = heroes.map((hero) => {
      const progress = state.combatants.find((item) => item.id === hero.id);
      return { id: hero.id, name: hero.name, type: "hero", hp: progress?.hp ?? hero.hp, maxHp: hero.maxHp, ac: progress?.ac ?? hero.ac, initiative: hero.initiative, statuses: progress?.statuses ?? [] };
    });
    const enemyCombatants = enemies.filter((enemy) => selected.includes(enemy.id)).map((enemy) => ({
      id: enemy.id, name: enemy.name, type: enemy.type, hp: enemy.hp, maxHp: enemy.maxHp, ac: enemy.ac, initiative: enemy.initiative, statuses: [],
    }));
    socket.send(JSON.stringify({ type: "SYNC_COMBATANTS", payload: { currentRoom: state.currentRoom, combatants: [...heroCombatants, ...enemyCombatants] } }));
    socket.send(JSON.stringify({ type: "START_COMBAT" }));
    onStart();
  }

  if (!doorReady) {
    return <DoorChallengeScreen room={state.currentRoom} heroes={partySize} roll={roll}
      onRecord={setRoll} onClear={() => setRoll(undefined)}
      onContinue={() => {
        if (roll && roll >= 18 && !boss) {
          if (socket?.readyState === WebSocket.OPEN && !advancing) {
            setAdvancing(true);
            socket.send(JSON.stringify({ type: "ADVANCE_ROOM" }));
          }
        } else setDoorReady(true);
      }} />;
  }

  return (
    <main className="app-shell">
      <section className="screen room-screen panel" data-boss-room={boss}>
        {boss ? <BossRoomBanner /> : <RoomArtBanner room={state.currentRoom} caption={`Preparação · Sala ${state.currentRoom}`} />}
        <div className="room-section">
          <SectionHeading>Heróis confirmados</SectionHeading>
          <div className="roster-list">{heroes.map((hero) => <div className="roster-entry hero-entry" key={hero.id}>
            <CharacterPortrait name={hero.name} /><span>{hero.name}</span><small>{hero.className}</small>
          </div>)}</div>
        </div>
        {!boss && <ThreatBudgetSummary budget={budget} spent={spent} selectedCount={selected.length} />}
        <div className="room-section">
          <SectionHeading>{boss ? "Escolha o chefe" : "Monstros"}</SectionHeading>
          <div className="selection-grid">{enemies.map((enemy) => <CharacterSelectCard
            key={enemy.id} name={enemy.name} subtitle={boss ? "Chefe" : "Monstro"}
            hp={enemy.hp} ac={enemy.ac} initiative={enemy.initiative} damage={enemy.damage} threat={boss ? undefined : enemy.threat}
            selected={selected.includes(enemy.id)} onClick={() => toggle(enemy.id)}
            disabled={!selected.includes(enemy.id) && (selected.length >= (boss ? 1 : 3) || (!boss && spent + (enemy.threat ?? 0) > budget))}
          />)}</div>
        </div>
        <div className="action-stack compact-actions">
          <Button variant="secondary" onClick={onBack}>Voltar</Button>
          <Button disabled={!selected.length || !connected} onClick={start}>Iniciar combate</Button>
        </div>
      </section>
    </main>
  );
}
