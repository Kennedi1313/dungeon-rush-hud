"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/layout/PageHeader";
import { heroCatalog } from "../../data";
import { openRoomSocket, type RoomAccess, type RoomState } from "../room/room-client";

export function MasterHeroSelectionScreen({ onBack, onContinue }: { onBack: () => void; onContinue: () => void }) {
  const [players, setPlayers] = useState<NonNullable<RoomState["players"]>>([]);
  const [connected, setConnected] = useState(false);
  const [started, setStarted] = useState(false);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const heroNames = useMemo(() => new Map(heroCatalog.map((hero) => [hero.id, hero.name])), []);
  useEffect(() => {
    const raw = sessionStorage.getItem("dungeon-rush-room"); if (!raw) return;
    const ws = openRoomSocket(JSON.parse(raw) as RoomAccess);
    ws.onopen = () => { setConnected(true); setSocket(ws); }; ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => { const state = JSON.parse(event.data) as RoomState; setPlayers(state.players ?? []); };
    return () => { ws.close(); setSocket(null); };
  }, []);
  const allReady = players.length > 0 && players.every((player) => player.heroId && player.ready);
  function startAdventure() {
    if (!socket || !allReady) return;
    const heroes = players.map((player) => heroCatalog.find((hero) => hero.id === player.heroId)).filter(Boolean).map((hero) => ({ id: hero!.id, name: hero!.name, type: "hero", hp: hero!.hp, maxHp: hero!.maxHp, ac: hero!.ac, initiative: hero!.initiative, statuses: [] }));
    socket.send(JSON.stringify({ type: "SYNC_COMBATANTS", payload: { currentRoom: 1, combatants: heroes } }));
    setStarted(true);
    sessionStorage.setItem("dungeon-rush-master-preparation", "true");
    onContinue();
  }
  return <main className="app-shell"><section className="screen selection-screen panel">
    <PageHeader eyebrow="Aventura · Mestre" title="Lobby da aventura" description={connected ? "Acompanhe as escolhas dos players em tempo real." : "Conectando à sala..."} />
    <div className="room-player-list">{players.length === 0 && <p className="connection-message">Aguardando players entrarem na sala...</p>}{players.map((player, index) => <article className="room-player-row" key={index}><div><strong>Player {index + 1}</strong><span>{player.heroId ? heroNames.get(player.heroId) ?? player.heroId : "Escolhendo herói..."}</span></div><span className={player.ready ? "player-ready" : "player-waiting"}>{player.ready ? "Pronto" : "Aguardando"}</span></article>)}</div>
    {started && <p className="connection-message">Lobby fechado. A aventura está sendo preparada.</p>}
    <div className="action-stack compact-actions"><Button variant="secondary" onClick={onBack}>Voltar</Button><Button disabled={!allReady || started || !socket} onClick={startAdventure}>Abrir preparação</Button></div>
  </section></main>;
}
