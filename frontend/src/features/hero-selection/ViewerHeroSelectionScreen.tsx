"use client";

import { useEffect, useState } from "react";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/layout/PageHeader";
import { heroCatalog } from "../../data";
import { openRoomSocket, type RoomAccess } from "../room/room-client";

export function ViewerHeroSelectionScreen({ onBack, onConfirmed }: { onBack: () => void; onConfirmed: () => void }) {
  const [selectedHero, setSelectedHero] = useState<string | null>(null);
  const [occupied, setOccupied] = useState<string[]>([]);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("dungeon-rush-room");
    if (!raw) return;
    const roomAccess = JSON.parse(raw) as RoomAccess;
    const ws = openRoomSocket(roomAccess);
    ws.onopen = () => setSocket(ws);
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data) as { phase?: string; players?: Array<{ token: string; heroId: string | null; ready: boolean }> };
      const players = message.players ?? [];
      setOccupied(players.filter((player) => player.heroId && player.token !== roomAccess.token).map((player) => player.heroId as string));
      const me = players.find((player) => player.token === roomAccess.token);
      setSelectedHero(me?.heroId ?? null); setReady(me?.ready ?? false);
      if (me?.ready && message.phase === "BATTLE") onConfirmed();
    };
    return () => ws.close();
  }, [onConfirmed]);

  function chooseHero(heroId: string) {
    if (ready || occupied.includes(heroId) || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: "SELECT_HERO", heroId }));
    setSelectedHero(heroId);
  }

  function confirmReady() {
    if (!selectedHero || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: "TOGGLE_READY" }));
    onConfirmed();
  }

  return (
    <main className="app-shell">
      <section className="screen selection-screen panel">
        <PageHeader eyebrow="Aventura · Player" title="Escolha seu Herói" description="Escolha o personagem que você vai controlar" />
        <div className="selection-grid">
          {heroCatalog.map((hero) => {
            const selected = selectedHero === hero.id;
            const unavailable = occupied.includes(hero.id) && !selected;
            return <button className={`select-card hero-card ${selected ? "selected" : ""} ${unavailable ? "is-disabled" : ""}`} disabled={unavailable} key={hero.id} onClick={() => chooseHero(hero.id)} type="button">
              <div className="card-topline"><h3>{hero.name}</h3><span className="card-symbol">{selected ? "✓" : "✦"}</span></div>
              <p className="class-line">{hero.race} / {hero.className}</p>
              <div className="mini-stats"><span>PV {hero.hp}</span><span>CA {hero.ac}</span><span>INI {hero.initiative}</span></div>
            </button>;
          })}
        </div>
        <p className="connection-message">{ready ? "Você está pronto. Aguardando o mestre iniciar a aventura." : "Escolha seu herói e confirme para avisar o mestre."}</p>
        <div className="action-stack compact-actions"><Button variant="secondary" onClick={onBack}>Voltar</Button><Button disabled={!selectedHero || ready} onClick={confirmReady}>{ready ? "Pronto" : "Confirmar Herói"}</Button></div>
      </section>
    </main>
  );
}
