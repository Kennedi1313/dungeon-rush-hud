"use client";
import { BattleEntrance } from "../../src/features/battle/BattleEntrance";
import Link from "next/link";
import { useState } from "react";
import { DoorChallengeScreen } from "../../src/features/door-challenge/DoorChallengeScreen";
import { RoomArtBanner } from "../../src/components/layout/RoomArtBanner";
import { bossCatalog, heroCatalog } from "../../src/data";
import { statuses } from "../../src/domain/statuses";
import type { Combatant, StatusName } from "../../src/domain/types";
import { CombatantCard } from "../../src/features/battle/CombatantCard";
import { BossIntro } from "../../src/features/battle/BattleEffects";
import { BattleSignals, CriticalBurst } from "../../src/features/battle/BattleSignals";
import { OutcomeScene } from "../../src/features/outcome/OutcomeScreen";
import { dungeonRooms } from "../../src/domain/rooms";
import "./preview.css";

const hero = heroCatalog.find((h) => h.name === "Nyssa") ?? heroCatalog[0];
const initial: Combatant = { ...hero, hp: hero.maxHp - 6, baseAc: hero.ac, statuses: [] };

export function Preview() {
  const [unit, setUnit] = useState(initial);
  const [door, setDoor] = useState(false);
  const [roll, setRoll] = useState<number>();
  const [room, setRoom] = useState(5);
  const [boss, setBoss] = useState(bossCatalog[0]);
  const [intro, setIntro] = useState({ id: 0, name: "" });
  const [critical, setCritical] = useState(0);
  const [turn, setTurn] = useState(1);
  const [potions, setPotions] = useState(0);
  const [result, setResult] = useState<"victory" | "defeat" | null>(null);
  const [preparing, setPreparing] = useState(false);
  function hp(value: number) {
    setUnit({ ...unit, hp: Math.max(0, Math.min(value, 999)) });
  }
  function toggle(status: StatusName) {
    const next = unit.statuses.includes(status)
      ? unit.statuses.filter((s) => s !== status)
      : [...unit.statuses, status];
    setUnit({ ...unit, statuses: next });
  }
  function clearOneShots() {
    setIntro({ id: 0, name: "" });
    setCritical(0);
  }
  if (door)
    return (
      <>
        <div className="preview-row door-test">
          <button onClick={() => setDoor(false)}>Voltar aos testes</button>
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              aria-pressed={room === n}
              onClick={() => {
                setRoom(n);
                setRoll(undefined);
              }}
            >
              Sala {n}
            </button>
          ))}
        </div>
        <DoorChallengeScreen
          key={room}
          room={room}
          heroes={3}
          roll={roll}
          onRecord={setRoll}
          onClear={() => setRoll(undefined)}
          onContinue={() => setDoor(false)}
        />
      </>
    );
  if (result)
    return (
      <OutcomeScene result={result} room={room} heroes={[unit]}>
        <button
          onClick={() => {
            clearOneShots();
            setResult(null);
          }}
        >
          Voltar aos testes
        </button>
      </OutcomeScene>
    );
  return (
    <main className="app-shell">
      <BattleEntrance room={room} phase={preparing ? "preparation" : "battle"} />
      <section className="preview-stage">
        <header>
          <h1>Imersão</h1>
          <Link href="/">Voltar ao menu</Link>
        </header>
        <p>Teste local · A campanha fica intacta. Ajuste o som no canto da sala.</p>
        <div className="preview-row">
          <select aria-label="Sala" value={room} onChange={(e) => setRoom(Number(e.target.value))}>
            {dungeonRooms.map((r, i) => (
              <option key={r.name} value={i + 1}>
                {i + 1} · {r.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setRoom(room === 5 ? 3 : room);
              setRoll(undefined);
              clearOneShots();
              setDoor(true);
            }}
          >
            Porta da Sorte
          </button>
          <button aria-pressed={preparing} onClick={() => setPreparing(!preparing)}>
            {preparing ? "Iniciar batalha" : "Preparação"}
          </button>
        </div>
        <div className={preparing ? "room-screen" : "battle-screen"}>
          <RoomArtBanner
            key={room + "-" + preparing}
            room={room}
            caption={preparing ? "Preparação" : "Sala " + room}
          />
        </div>
        <div className="battle-screen">
          <div className="combat-list">
            <CombatantCard
              combatant={unit}
              position={1}
              currentTurn={turn % 2 === 1}
              readOnly
              onSelect={() => {}}
              onViewCard={() => {}}
            />
          </div>
          <BattleSignals turn={{ round: turn, combatantId: hero.id }} held={[String(potions)]} />
          {critical > 0 && <CriticalBurst key={critical} />}
        </div>
        <div className="preview-row">
          <button onClick={() => hp(unit.hp - 5)}>−5 PV</button>
          <button onClick={() => hp(unit.hp + 5)}>+5 PV</button>
          <button
            onClick={() =>
              setUnit({ ...unit, ac: unit.ac === unit.baseAc ? unit.ac + 2 : unit.baseAc })
            }
          >
            ±2 CA
          </button>
          <button onClick={() => hp(unit.hp ? 0 : unit.maxHp)}>
            {unit.hp ? "Cair" : "Reviver"}
          </button>
          <button onClick={() => setPotions(potions + 1)}>Poção</button>
          <button onClick={() => setCritical(critical + 1)}>20 natural</button>
          <button onClick={() => setTurn(turn + 1)}>Turno</button>
        </div>
        <div className="preview-row">
          {statuses.map((s) => (
            <button key={s} aria-pressed={unit.statuses.includes(s)} onClick={() => toggle(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="preview-row">
          <select
            value={boss.id}
            aria-label="Chefe"
            onChange={(e) => setBoss(bossCatalog.find((b) => b.id === e.target.value) ?? boss)}
          >
            {bossCatalog.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setRoom(5);
              setPreparing(false);
              setIntro({ id: intro.id + 1, name: boss.name });
            }}
          >
            Ver abertura
          </button>
          <button onClick={() => setResult("victory")}>Vitória</button>
          <button onClick={() => setResult("defeat")}>Derrota</button>
        </div>
        {intro.id > 0 && <BossIntro key={intro.id} name={intro.name} />}
      </section>
    </main>
  );
}
