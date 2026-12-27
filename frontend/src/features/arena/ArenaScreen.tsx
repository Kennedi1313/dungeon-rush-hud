"use client";
import { useState, useReducer } from "react";
import { HeroPicker } from "../hero-selection/HeroPicker";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { Button } from "../../components/ui/Button";
import { heroCatalog } from "../../data/heroes";
import { useTable } from "../dice/Table";
import { CardViewer } from "../cards/CardViewer";
import { RoomInvite } from "../room/RoomInvite";
import { OutcomeScene } from "../outcome/OutcomeScreen";
import { BattleLog } from "../battle/BattleLog";
import { gameReducer } from "../../game/reducer";
import { createInitialState } from "../../domain/initial-state";
import { CombatantModal } from "../battle/CombatantModal";
import { ImmersionControls } from "../battle/ImmersionControls";
import { BattleSignals } from "../battle/BattleSignals";
import { CombatantCard } from "../battle/CombatantCard";
import { BattleTurnBar } from "../battle/BattleTurnBar";
import type { SharedCombatant } from "../room/room-client";

const teams = ["Lua", "Sol"];
const team = (slot: number) => teams[Math.floor(slot / 2)];
const hero = (id?: string) => heroCatalog.find((h) => h.id === id);
function ArenaEditor({ unit, close }: { unit: SharedCombatant; close: () => void }) {
  const { play, connected } = useTable()!;
  const [state, dispatch] = useReducer(gameReducer, unit, (c) =>
    gameReducer(
      {
        ...createInitialState(),
        combatants: [
          {
            ...c,
            baseAc: c.baseAc ?? c.ac,
            statusExpiry: Object.fromEntries(
              c.statuses.map((st) => [st, c.timedStatuses?.includes(st) ? 1 : null]),
            ),
          },
        ],
      },
      { type: "SELECT_COMBATANT", combatantId: c.id },
    ),
  );
  const draft = state.ui.modalDraft!;
  return (
    <CombatantModal
      combatant={{ ...state.combatants[0], ...draft }}
      onClose={close}
      disabled={!connected}
      onConfirm={() => {
        play("adjust", {
          hp: draft.hp,
          ac: draft.ac,
          statuses: draft.statuses,
          timedStatuses: draft.timedStatuses,
          markers: draft.markers,
        });
        close();
      }}
      onAdjustHp={(delta) => dispatch({ type: "ADJUST_HP", delta })}
      onAdjustAc={(delta) => dispatch({ type: "ADJUST_AC", delta })}
      onToggleStatus={(status) => dispatch({ type: "TOGGLE_STATUS", status })}
      timedStatuses={draft.timedStatuses ?? []}
      onStatusTimed={(status, timed) => dispatch({ type: "SET_STATUS_TIMED", status, timed })}
      onMarkersChange={(markers) => dispatch({ type: "SET_MARKERS_DRAFT", markers })}
    />
  );
}

function Draft({ show }: { show: (name: string) => void }) {
  const { room, connected, play } = useTable()!;
  const a = room.arena!,
    me = a.seats.find((s) => s.slot === a.slot);
  const selected = hero(me?.hero);

  return (
    <div className="draft">
      <div className="draft-teams">
        {teams.map((name, i) => (
          <section key={name}>
            <h2>
              {i ? "☀" : "☾"} {name}
            </h2>
            {[2 * i, 2 * i + 1].map((slot) => {
              const s = a.seats.find((t) => t.slot === slot),
                h = hero(s?.hero);
              if (!s)
                return (
                  <button
                    key={slot}
                    className="ar-seat empty"
                    disabled={!connected || me?.ready}
                    aria-label={"Entrar na " + name + " " + ((slot % 2) + 1)}
                    onClick={() => play("seat", { slot })}
                  >
                    ＋ Entrar
                  </button>
                );
              const release = !s.online && a.host;
              return (
                <button
                  key={slot}
                  className="ar-seat"
                  data-mine={s === me}
                  disabled={!h && !release}
                  onClick={() => (release ? play("release", { slot }) : show(h?.name ?? ""))}
                >
                  {h && <CharacterPortrait name={h.name} />}
                  <span>
                    <b>{h?.name ?? "Escolhendo…"}</b>
                    <small>
                      {s === me ? "Você · " : ""}
                      {release
                        ? "Liberar vaga"
                        : !s.online
                          ? "Offline"
                          : s.ready
                            ? "✓ Pronto"
                            : "Em seleção"}
                    </small>
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
      <div className="draft-stage">
        <HeroPicker
          ids={selected ? [selected.id] : []}
          title={
            me ? "Escolha seu herói" : a.seats.length === 4 ? "Espectador" : "Escolha sua dupla"
          }
          eyebrow="Arena 2×2"
          disabled={!connected || !me || me.ready}
          isBlocked={(id) =>
            a.seats.some((s) => s.hero === id && s !== me && team(s.slot) === team(a.slot))
          }
          onPick={(target) => play("pick", { target })}
        />
        {me && (
          <div className="draft-actions">
            <button disabled={!connected} onClick={() => play("leave")}>
              Deixar vaga
            </button>
            <Button
              disabled={!connected || !selected}
              onClick={() => play("ready", { ready: !me.ready })}
            >
              {me.ready ? "Mudar escolha" : "Estou pronto"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ArenaScreen({ leave }: { leave: () => void }) {
  const { room, d, connected, play } = useTable()!;
  const a = room.arena!,
    lobby = !a.round,
    over = a.winner >= 0;
  const turn = room.presentation?.turn,
    actor = turn?.combatantId;
  const seat = (id?: string) => a.seats.find((s) => "seat-" + s.slot === id);
  const active = seat(actor),
    self = room.combatants.find((c) => c.id === d.mine);
  const [card, setCard] = useState<{ name: string; id?: string } | null>(null);
  const show = (name: string, id?: string) => setCard({ name, id });
  const [editing, edit] = useState(false);
  const maySkip =
    connected && active && !active.online && self && team(active.slot) === team(a.slot);
  if (over) {
    const spectator = a.slot < 0;
    const side = spectator ? a.winner : Math.floor(a.slot / 2);
    const heroes = room.combatants.filter((c) => Math.floor(seat(c.id)!.slot / 2) === side);
    return (
      <OutcomeScene
        result={side === a.winner ? "victory" : "defeat"}
        heroes={heroes}
        arena={{ winner: teams[a.winner], round: a.round, spectator }}
      >
        <Button onClick={leave}>Voltar ao menu</Button>
      </OutcomeScene>
    );
  }
  const nav = (
    <nav className="arena-nav">
      <button onClick={leave}>‹ Sair</button>
      <b>Arena 2×2 · {room.roomCode}</b>
      <RoomInvite code={room.roomCode} />
    </nav>
  );
  return (
    <main className={lobby ? "arena-draft" : "app-shell"}>
      {lobby ? (
        <>
          {nav}
          <Draft show={show} />
        </>
      ) : (
        <section className="screen battle-screen arena-duel">
          {nav}
          <div className="battle-section-heading">
            <div>
              <h2>Ordem de iniciativa</h2>
            </div>
            <ImmersionControls />
          </div>
          <BattleSignals turn={turn} />
          <BattleTurnBar
            turn={turn}
            activeName={active ? hero(active.hero)?.name + " · " + team(active.slot) : undefined}
            onAdvance={
              connected && actor === d.mine && self
                ? () => play("end")
                : maySkip
                  ? () => play("passOffline")
                  : undefined
            }
          />
          <div className="combat-list">
            {room.combatants.map((c, i) => {
              const s = seat(c.id)!,
                name = team(s.slot);
              return (
                <CombatantCard
                  key={c.id}
                  team={name}
                  combatant={{
                    ...c,
                    baseAc: c.baseAc ?? c.ac,
                    race: name,
                    className: !s.online
                      ? "Offline"
                      : self === c
                        ? "Você"
                        : hero(s.hero)?.className,
                  }}
                  position={i + 1}
                  currentTurn={c.id === actor}
                  readOnly={!connected || self !== c}
                  onSelect={() => edit(true)}
                  onViewCard={show}
                />
              );
            })}
          </div>
          <BattleLog lines={a.events} />
          {editing && self && <ArenaEditor unit={self} close={() => edit(false)} />}
        </section>
      )}
      {card && (
        <CardViewer
          cardName={card.name}
          onClose={() => setCard(null)}
          usage={
            card.id && !lobby
              ? {
                  used: room.presentation?.abilityUses?.[card.id] ?? {},
                  onChange:
                    connected && card.id === d.mine
                      ? (ability, delta) => play("use", { ability, delta })
                      : undefined,
                }
              : undefined
          }
        />
      )}
    </main>
  );
}
