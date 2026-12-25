"use client";
import { useState } from "react";
import { HudIcon } from "../../components/ui/HudIcon";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { Button } from "../../components/ui/Button";
import { heroCatalog } from "../../data/heroes";
import { ArenaTray, useTable } from "../dice/Table";
import { CardViewer, characterArtPath } from "../cards/CardViewer";
import { RoomInvite } from "../room/RoomInvite";
import { HudDialog } from "../battle/HudDialog";
import { StatEditor } from "../battle/CombatantModal";
import { CombatantCard } from "../battle/CombatantCard";
import { BattleTurnBar } from "../battle/BattleTurnBar";
import type { SharedCombatant } from "../room/room-client";

const teams = ["Lua", "Sol"];
const team = (slot: number) => teams[Math.floor(slot / 2)];
const hero = (id?: string) => heroCatalog.find((h) => h.id === id);
function Life({ unit, close }: { unit: SharedCombatant; close: () => void }) {
  const { play, connected } = useTable()!;
  const [hp, set] = useState(unit.hp);
  return (
    <HudDialog
      title={unit.name}
      eyebrow="Ajustar combatente"
      icon={<CharacterPortrait name={unit.name} />}
      onDismiss={close}
      showClose
      actions={
        <Button
          disabled={!connected || hp === unit.hp}
          onClick={() => {
            play("adjust", { hp });
            close();
          }}
        >
          {hp === 0 ? "Confirmar nocaute" : "Confirmar"}
        </Button>
      }
    >
      <div className="combat-edit-body">
        <StatEditor
          label="Pontos de vida"
          value={hp}
          detail={"de " + unit.maxHp + " PV"}
          icon="heart"
          onAdjust={(delta) => set((v) => Math.min(unit.maxHp, Math.max(0, v + delta)))}
          max={unit.maxHp}
        />
      </div>
    </HudDialog>
  );
}

function Draft({ show }: { show: (name: string) => void }) {
  const { room, connected, play } = useTable()!;
  const a = room.arena!,
    me = a.seats.find((s) => s.slot === a.slot);
  const selected = hero(me?.hero);
  const count = a.seats.filter((s) => s.ready && s.online).length;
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
        <div className="draft-focus" key={selected?.id}>
          {selected && (
            <div
              className="draft-art"
              style={{ backgroundImage: "url(" + characterArtPath(selected.name) + ")" }}
            />
          )}
          <div>
            <small>{selected ? selected.race + " · " + selected.className : "Arena 2×2"}</small>
            <h1>
              {selected?.name ??
                (me
                  ? "Escolha seu herói"
                  : a.seats.length === 4
                    ? "Espectador"
                    : "Escolha sua dupla")}
            </h1>
            {selected && (
              <div className="draft-stats">
                <HudIcon name="heart" />
                {selected.hp}
                <HudIcon name="shield" />
                {selected.ac}
                <HudIcon name="initiative" />
                {selected.initiative}
                <button aria-label="Ver carta" onClick={() => show(selected.name)}>
                  <HudIcon name="card" />
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="draft-grid">
          {heroCatalog.map((h) => {
            const blocked = a.seats.some(
              (s) => s.hero === h.id && s !== me && team(s.slot) === team(a.slot),
            );
            return (
              <button
                key={h.id}
                aria-pressed={h === selected}
                disabled={!connected || !me || me.ready || blocked}
                data-blocked={blocked}
                onClick={() => play("pick", { target: h.id })}
              >
                <CharacterPortrait name={h.name} />
                <span>{h.name}</span>
              </button>
            );
          })}
        </div>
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
            <small>{count}/4</small>
          </div>
        )}
      </div>
    </div>
  );
}

export function ArenaScreen({ leave }: { leave: () => void }) {
  const { room, d, connected, canAct, play } = useTable()!;
  const a = room.arena!,
    lobby = !a.round,
    over = a.winner >= 0;
  const turn = room.presentation?.turn,
    actor = turn?.combatantId;
  const seat = (id?: string) => a.seats.find((s) => "seat-" + s.slot === id);
  const active = seat(actor),
    self = room.combatants.find((c) => c.id === d.mine);
  const [card, show] = useState(""),
    [editing, edit] = useState(false);
  const maySkip =
    connected && active && !active.online && self && team(active.slot) === team(a.slot);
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
              <h2>{over ? "Vitória da " + teams[a.winner] : "Ordem de iniciativa"}</h2>
            </div>
            {!over && <ArenaTray />}
          </div>
          <BattleTurnBar
            turn={turn}
            activeName={active ? hero(active.hero)?.name + " · " + team(active.slot) : undefined}
            onAdvance={canAct ? () => play("end") : maySkip ? () => play("passOffline") : undefined}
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
                    baseAc: c.ac,
                    race: name,
                    className: !s.online
                      ? "Offline"
                      : self === c
                        ? "Você"
                        : hero(s.hero)?.className,
                  }}
                  position={i + 1}
                  currentTurn={c.id === actor}
                  readOnly={over || !connected || self !== c}
                  onSelect={() => edit(true)}
                  onViewCard={show}
                />
              );
            })}
          </div>
          {over && a.host && (
            <Button disabled={!connected} onClick={() => play("rematch")}>
              Revanche
            </Button>
          )}
          <details className="duel-log">
            <summary>Registro do duelo</summary>
            {a.events.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </details>
          {editing && self && !over && <Life unit={self} close={() => edit(false)} />}
        </section>
      )}
      {card && (
        <CardViewer cardName={card === "Kael’thyr" ? "Kaelthyr" : card} onClose={() => show("")} />
      )}
    </main>
  );
}
