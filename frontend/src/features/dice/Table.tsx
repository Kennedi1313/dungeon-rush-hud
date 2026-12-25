"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { heroCatalog } from "../../data/heroes";
import { HeroPicker } from "../hero-selection/HeroPicker";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";
import { Button } from "../../components/ui/Button";
import { HudOverlay } from "../../components/ui/HudOverlay";
import type { RoomState } from "../room/room-client";
import type { Digital, Roll } from "./rules";
import { DieButtonIcon } from "./DieButtonIcon";
import { Polyhedra } from "./Polyhedra";

type Table = {
  room: RoomState;
  d: Digital;
  master: boolean;
  canAct: boolean;
  connected: boolean;
  play: (op: string, params?: Record<string, unknown>) => void;
};
const Context = createContext<Table | null>(null);
export const useTable = () => useContext(Context);
function nameOf(room: RoomState, id: string) {
  if (room.arena) {
    const seat = room.arena.seats.find(s => "seat-" + s.slot === id);
    if (seat) return heroCatalog.find(h=>h.id===seat.hero)?.name + (seat.slot<2?" · Lua":" · Sol");
  }
  return (
    room.combatants.find((c) => c.id === id)?.name ??
    heroCatalog.find((h) => h.id === id)?.name ??
    "Mestre"
  );
}
function formula(r: Roll) {
  return r.sides ? `${r.values.length}d${r.sides}${r.mod > 0 ? "+" : ""}${r.mod || ""}` : "";
}
function summary(room: RoomState, r: Roll) {
  return (
    <>
      <b>
        {r.secret ? "🔒 " : ""}
        {nameOf(room, r.who)} · {r.label}
      </b>
      <small>
        {room.arena ? "Arena" : "Sala " + r.room} {formula(r)}{" "}
        {r.kept !== undefined ? (
          <span className="dice-pair">
            {r.values.map((n, i) =>
              i === r.kept ? (
                <mark key={i} aria-label={`Resultado válido ${n}`}>
                  ✓ {n}
                </mark>
              ) : (
                <del key={i}>{n}</del>
              ),
            )}
          </span>
        ) : r.values.length > 1 ? (
          "(" + r.values.join(", ") + ")"
        ) : (
          ""
        )}
      </small>
      {r.sides > 0 && <strong>{r.total}</strong>}
    </>
  );
}
function Animation({ roll, room }: { roll: Roll; room: RoomState }) {
  const natural =
    roll.sides === 20 && (roll.values.length === 1 || roll.kept !== undefined)
      ? roll.total - roll.mod
      : 0;
  const hue =
    natural === 20
      ? 40
      : natural === 1
        ? 2
        : (heroCatalog.findIndex((h) => h.id === roll.who) * 137 + 630) % 360;
  return createPortal(
    <div className="dice-flash" data-message={!roll.sides} data-natural={natural} role="status">
      {roll.sides > 0 && <Polyhedra roll={roll} hue={hue} />}
      <div className="dice-score">
        {summary(room, roll)}
        {(natural === 20 || natural === 1) && <em>{natural} natural</em>}
      </div>
    </div>,
    document.body,
  );
}
function Effects({ room, d }: Table) {
  const last = useRef(d.rolls.at(-1)?.id ?? 0);
  const [queue, setQueue] = useState<Roll[]>([]);
  useEffect(() => {
    const fresh = d.rolls.filter((r) => r.id > last.current);
    if (!fresh.length) return;
    last.current = fresh[fresh.length - 1].id;
    setQueue((q) => [...q, ...fresh].slice(-12));
  }, [d]);
  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), current.sides ? 3900 : 2200);
    return () => clearTimeout(timer);
  }, [current]);
  return current ? <Animation key={current.id} roll={current} room={room} /> : null;
}
export function TableProvider({
  room,
  master = false,
  send,
  children,
  connected,
}: {
  room: RoomState | null;
  master?: boolean;
  send: (p: unknown) => void;
  children: ReactNode;
  connected: boolean;
}) {
  const d = room?.digital;
  if (!room || !d) return <>{children}</>;
  const active = room.combatants.find((c) => c.id === room.presentation?.turn?.combatantId);
  const ready = connected && room.masterOnline && !d.busy;
  const canAct = !!(
    ready &&
    active &&
    active.hp > 0 &&
    !active.statuses.includes("Atordoado") &&
    !room.presentation?.turnNotice &&
    !room.presentation?.pendingTrapNotice &&
    (master ? active.type !== "hero" || !d.online.includes(active.id) : d.mine === active.id)
  );
  const table: Table = {
    room,
    d,
    master,
    connected: ready,
    canAct,
    play: (op, params) => {
      if (ready) send({ op, ...params, room: room.currentRoom, turn: d.turn });
    },
  };
  return (
    <Context.Provider value={table}>
      {children}
      <Effects key={room.arena?.match ?? room.currentRoom} {...table} />
      {!room.arena?.physical && d.locked && room.phase === "BATTLE" && !room.presentation?.pendingTrapNotice && (
        <Tray key={d.turn} {...table} />
      )}
    </Context.Provider>
  );
}
export function Party({ leave }: { leave: () => void }) {
  const { d, master, play, connected } = useTable()!;
  return (
    <main className="app-shell">
      <section className="screen selection-screen panel">
        <header className="dice-party">
          <small>
            {master ? "Mestre" : "Jogador"} · {d.heroes.length}/3
          </small>
          <h1>{master ? "Grupo da aventura" : "Escolha seu herói"}</h1>
        </header>
        {!master?<div className="campaign-picker"><HeroPicker ids={d.mine?[d.mine]:[]} title="Escolha seu herói" disabled={!connected||d.locked} isBlocked={id=>id!==d.mine&&(d.heroes.includes(id)||(!d.mine&&d.heroes.length>=3))} onPick={hero=>play("pick",{hero})}/></div>:<div className="selection-grid">
          {heroCatalog.map((h) => {
            const picked = d.heroes.includes(h.id),
              mine = d.mine === h.id;
            return (
              <CharacterSelectCard
                key={h.id}
                name={h.name}
                subtitle={
                  picked
                    ? mine
                      ? "Seu herói"
                      : d.online.includes(h.id)
                        ? "Reservado"
                        : master
                          ? "Liberar vaga"
                          : "Desconectado"
                    : h.className
                }
                hp={h.hp}
                ac={h.ac}
                initiative={h.initiative}
                selected={mine || (master && picked)}
                disabled={
                  !connected ||
                  d.locked ||
                  (master
                    ? !picked || d.online.includes(h.id)
                    : !mine && (picked || (!d.mine && d.heroes.length >= 3)))
                }
                onClick={() => play(master ? "release" : "pick", { hero: h.id })}
              />
            );
          })}
        </div>}
        <div className="action-stack compact-actions dice-party-actions">
          <Button
            variant="secondary"
            onClick={() => {
              if (d.mine) play("pick", { hero: d.mine });
              leave();
            }}
          >
            Sair da sala
          </Button>
          {master ? (
            <Button
              disabled={
                !connected || !d.heroes.length || d.heroes.length !== d.online.length || d.locked
              }
              onClick={() => play("start")}
            >
              Iniciar Dungeon
            </Button>
          ) : (<></>)}
        </div>
      </section>
    </main>
  );
}
function Vacancies() {
  const { room, d, master, connected, play } = useTable()!;
  if (room.arena) return null;
  return (
    <>
      {" "}
      {room.combatants
        .filter(
          (h) =>
            h.type === "hero" &&
            (master
              ? d.heroes.includes(h.id) && !d.online.includes(h.id)
              : !d.mine && !d.heroes.includes(h.id)),
        )
        .map((h) => (
          <button
            key={h.id}
            disabled={!connected}
            onClick={() => play(master ? "release" : "resume", { hero: h.id })}
          >
            {master ? "Liberar vaga de" : "Assumir"} {h.name}
          </button>
        ))}
    </>
  );
}
export function DoorRoll() {
  const { d, master, room, connected, play } = useTable()!;
  const living = room.combatants.some((h) => h.id === d.mine && h.hp > 0);
  return (
    <div className="dice-door">
      {master || !living ? (
        <>
          <span>Aguardando a rolagem do grupo</span>
          <Vacancies />
        </>
      ) : (
        <Button disabled={!connected || !!d.roller} onClick={() => play("door")}>
          Testar a sorte · 1d20
        </Button>
      )}
    </div>
  );
}
export function TrapRoll({ dc }: { dc: number }) {
  const { room, d, master, connected, play } = useTable()!;
  return (
    <div className="dice-saves">
      {room.combatants
        .filter((h) => h.type === "hero" && (h.hp > 0 || d.saves[h.id]))
        .map((h) => {
          const damage = d.rolls.find(r => r.room === room.currentRoom && r.who === h.id && r.label === "Pitfall");
          const n = d.saves[h.id],
            can = d.mine === h.id || (master && !d.online.includes(h.id));
          return (
            <div key={h.id}>
              {h.name}
              {n ? (
                <strong>
                  {n} · {n >= dc ? "Sucesso" : damage ? "−" + damage.total + " PV" : "Falha"}
                </strong>
              ) : can ? (
                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => play("save", { hero: h.id })}
                >
                  Rolar d20
                </button>
              ) : (
                <span>…</span>
              )}
            </div>
          );
        })}
    </div>
  );
}
function Tray({ room, d, master, play, canAct, connected }: Table) {
  const mine = room.arena?.seats.find(s=>s.slot===room.arena?.slot)?.hero ?? d.mine;
  const heroBonus = master ? 0 : Number(heroCatalog.find(hero => hero.id === mine)?.bonus ?? 0);
  const bonusInput = useRef<HTMLInputElement>(null);
  const [cooling, setCooling] = useState(false);
  useEffect(() => {
    if (!cooling) return;
    const timer = setTimeout(() => setCooling(false), 1350);
    return () => clearTimeout(timer);
  }, [cooling]);
  const [open, setOpen] = useState(false),
    [sides, setSides] = useState(20),
    [count, setCount] = useState(1),
    [mod, setMod] = useState(0),
    [secret, setSecret] = useState(false);
  const [mode, setMode] = useState("normal");
  const paired = sides === 20 && mode !== "normal";
  const quantity = paired ? 2 : count;
  const active = room.presentation?.turn?.combatantId;
  const free =
    room.phase === "BATTLE" &&
    connected &&
    (canAct || master) &&
    !room.presentation?.pendingTrapNotice &&
    !room.presentation?.turnNotice;
  return createPortal(
    <>
      <button
        className="dice-fab"
        data-ready={free}
        title={free ? "Rolar dados" : "Histórico de rolagens"}
        aria-label="Abrir dados"
        onClick={() => {
          setMod(heroBonus);
          if (!Number.isFinite(count)) setCount(1);
          setOpen(true);
        }}
      >
        <DieButtonIcon />
      </button>
      {open && (
        <HudOverlay className="dice-overlay" onDismiss={() => setOpen(false)}>
          <section
            data-hud-dialog-panel
            role="dialog"
            aria-label="Dados"
            tabIndex={-1}
            className="dice-tray"
          >
            <header>
              <h2>Dados</h2>
              <button onClick={() => setOpen(false)} aria-label="Fechar dados">
                ×
              </button>
            </header>
            {active && (
              <p>
                {canAct && !master ? "Sua vez · " : "Turno de "}
                {nameOf(room, active)}
              </p>
            )}
            {free && (
              <>
                <div className="dice-choices">
                  {[4, 6, 8, 10, 12, 20, 100].map((n) => (
                    <button
                      key={n}
                      aria-pressed={sides === n}
                      onClick={() => {
                        setSides(n);
                        if (n !== 20) setMode("normal");
                      }}
                    >
                      d{n}
                    </button>
                  ))}
                </div>
                {sides === 20 && (
                  <div className="d20-modes" role="group" aria-label="Modo do d20">
                    {Object.entries({
                      normal: "Normal",
                      advantage: "Vantagem",
                      disadvantage: "Desvantagem",
                    }).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={mode === key}
                        onClick={() => setMode(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="dice-counts">
                  {["Quantidade", "Bônus"].map((text, i) => (
                    <label key={text}>
                      {text}
                      <input
                        key={i === 0 && paired ? "pair" : "normal"}
                        disabled={i === 0 && paired}
                        type="number"
                        ref={i ? bonusInput : undefined}
                        min={i ? -99 : 1}
                        max={i ? 99 : 12}
                        defaultValue={i ? mod || 0 : quantity || 1}
                        onChange={(e) => (i ? setMod : setCount)(e.target.valueAsNumber)}
                      />
                    </label>
                  ))}
                  {heroBonus > 0 && (
                    <button type="button" style={{ alignSelf: "end" }}
                      aria-label={mod ? "Zerar bônus" : "Restaurar bônus do herói"}
                      onClick={() => {
                        const next = mod ? 0 : heroBonus;
                        if (bonusInput.current) bonusInput.current.value = String(next);
                        setMod(next);
                      }}>{mod ? "Zerar" : "+" + heroBonus}</button>
                  )}
                </div>
                {master && (
                  <label>
                    <input
                      type="checkbox"
                      checked={secret}
                      onChange={(e) => setSecret(e.target.checked)}
                    />{" "}
                    Só o mestre
                  </label>
                )}
                <Button
                  disabled={
                    cooling ||
                    !Number.isInteger(quantity) ||
                    !Number.isInteger(mod) ||
                    quantity < 1 ||
                    quantity > 12 ||
                    Math.abs(mod) > 99
                  }
                  onClick={() => {
                    setCooling(true);
                    play("free", { sides, count: quantity, mod, secret, mode });
                    setMode("normal");
                    setOpen(false);
                  }}
                >
                  Rolar {Number.isFinite(quantity) ? quantity : ""}d{sides}
                  {mod > 0 ? "+" : ""}
                  {mod || ""}
                </Button>
              </>
            )}
            <Vacancies />
            <h3>Histórico</h3>
            {d.rolls.length === 0 && <small>Nenhuma rolagem</small>}
            {[...d.rolls].reverse().map((r) => (
              <div className="dice-log" key={r.id}>
                {summary(room, r)}
              </div>
            ))}
          </section>
        </HudOverlay>
      )}
    </>,
    document.body,
  );
}
