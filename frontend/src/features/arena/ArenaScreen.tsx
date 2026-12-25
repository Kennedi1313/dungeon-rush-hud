"use client";
import { HudIcon } from "../../components/ui/HudIcon";
import { useState } from "react";
import { heroCatalog } from "../../data/heroes";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";
import { useTable } from "../dice/Table";
import { CardViewer, characterArtPath } from "../cards/CardViewer";
import { RoomInvite } from "../room/RoomInvite";
import { HudDialog } from "../battle/HudDialog";
import { Button } from "../../components/ui/Button";

const teams = ["Lua", "Sol"];
function Life({ hp, max, close }: { hp: number; max: number; close: () => void }) {
  const { play, connected } = useTable()!;
  const [n, set] = useState(hp);
  return (
    <HudDialog
      title="Meus PV"
      eyebrow="Arena"
      icon="♥"
      onDismiss={close}
      showClose
      actions={
        <Button
          disabled={!connected || n === hp}
          onClick={() => {
            play("adjust", { hp: n });
            close();
          }}
        >
          {n === 0 ? "Confirmar nocaute" : "Confirmar"}
        </Button>
      }
    >
      <div className="ar-life">
        <strong>
          {n} / {max}
        </strong>
        {[-5, -1, 1, 5].map((i) => (
          <button key={i} onClick={() => set(Math.max(0, Math.min(max, n + i)))}>
            {i > 0 ? "+" : ""}
            {i}
          </button>
        ))}
      </div>
    </HudDialog>
  );
}
export function ArenaScreen({ leave }: { leave: () => void }) {
  const { room, d, canAct, connected, play } = useTable()!;
  const a = room.arena!,
    me = a.seats.find((s) => s.slot === a.slot),
    lobby = !a.round,
    over = a.winner >= 0;
  const actor = room.presentation?.turn?.combatantId,
    current = a.seats.find((s) => "seat-" + s.slot === actor);
  const self = room.combatants.find((c) => c.id === d.mine);
  const [card, show] = useState(""),
    [editing, edit] = useState(false);
  const living = room.combatants.filter((c) => c.hp > 0);
  const next = actor
    ? living[(living.findIndex((c) => c.id === actor) + 1) % living.length]?.id
    : null;
  const count = a.seats.filter((s) => s.ready && s.online).length;
  return (
    <main className="ar" data-fight={!lobby}>
      <div className="ar-wrap">
        <nav>
          <button onClick={leave}>‹ Sair</button>
          <b>{room.roomCode}</b>
          <RoomInvite code={room.roomCode} />
        </nav>
        <header aria-live="polite">
          <small>⚔　Arena 2×2　·　{lobby ? count + "/4 prontos" : "Rodada " + a.round}</small>
          <h1>
            {over
              ? "Vitória da " + teams[a.winner]
              : lobby
                ? me
                  ? me.ready
                    ? "Aguardando jogadores"
                    : "Escolha seu herói"
                  : a.seats.length === 4
                    ? "Espectador"
                    : "Escolha sua dupla"
                : canAct
                  ? "Sua vez"
                  : "Vez de " + room.combatants.find((c) => c.id === actor)?.name}
          </h1>
        </header>
        {lobby && (
          <div className="ar-teams">
            {teams.map((name, i) => (
              <section key={name}>
                <h2>
                  {i ? "☀" : "☾"} {name}
                </h2>
                {[2 * i, 2 * i + 1].map((slot) => {
                  const s = a.seats.find((t) => t.slot === slot),
                    h = heroCatalog.find((t) => t.id === s?.hero);
                  if (!s)
                    return (
                      <button
                        key={slot}
                        className="ar-empty"
                        disabled={!connected || me?.ready}
                        aria-label={"Entrar na " + name + " " + ((slot % 2) + 1)}
                        onClick={() => play("seat", { slot })}
                      >
                        ＋ Entrar
                      </button>
                    );
                  const release = lobby && !s.online && a.host;
                  return (
                    <button
                      key={slot}
                      className="ar-seat"

                      disabled={!h && !release}
                      onClick={() => (release ? play("release", { slot }) : show(h?.name ?? ""))}
                    >
                      {h && (
                        <span
                          style={{ backgroundImage: "url(" + characterArtPath(h.name) + ")" }}
                        />
                      )}
                      <div>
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
                      </div>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        )}
        {lobby && me && (
          <>
            <div className="ar-actions">
              <button disabled={!connected} onClick={() => play("leave")}>
                Deixar vaga
              </button>
              <button
                className="ar-gold"
                disabled={!connected || !me.hero}
                onClick={() => play("ready", { ready: !me.ready })}
              >
                {me.ready ? "Mudar escolha" : "Estou pronto"}
              </button>
            </div>
            {!me.ready && (
              <div className="screen ar-picker">
                <div className="selection-grid">
                  {heroCatalog.map((h) => (
                    <CharacterSelectCard
                      key={h.id}
                      name={h.name}
                      subtitle={h.className}
                      hp={h.hp}
                      ac={h.ac}
                      initiative={h.initiative}
                      selected={d.mine === h.id}
                      disabled={
                        !connected ||
                        (a.seats.some(
                          (s) =>
                            s.hero === h.id && Math.floor(s.slot / 2) === Math.floor(me.slot / 2),
                        ) &&
                          d.mine !== h.id)
                      }
                      onClick={() => play("pick", { target: h.id })}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        {!lobby && (
          <>
            <div className="ar-battle">
              <div className="ar-lines">
                {room.combatants.map((c, i) => {
                  const seat = a.seats.find((s) => "seat-" + s.slot === c.id)!;
                  const sun = seat.slot >= 2;
                  return (
                    <button
                      key={c.id}
                      className="ar-fighter"
                      onClick={() => show(c.name)}
                      data-sun={sun}
                      data-ko={!c.hp}
                      aria-current={actor === c.id ? "step" : undefined}
                    >
                      <span
                        className="ar-art"
                        style={{ backgroundImage: "url(" + characterArtPath(c.name) + ")" }}
                      >
                        <em>{i + 1}</em>
                      </span>
                      <span className="ar-info">
                        <span className="ar-meta">
                          <span>
                            {sun ? "☀ Sol" : "☾ Lua"}
                            {seat === me ? " · Você" : ""}
                          </span>
                          <strong>
                            {!c.hp
                              ? "Nocaute"
                              : !seat.online
                                ? "Offline"
                                : actor === c.id
                                  ? "◆ Agora"
                                  : next === c.id
                                    ? "Próximo"
                                    : ""}
                          </strong>
                        </span>
                        <span className="ar-name">
                          <b>{c.name}</b>
                          <span>
                            <HudIcon name="shield" />
                            {c.ac} <HudIcon name="initiative" />
                            {c.initiative}
                          </span>
                        </span>
                        <span className="ar-hp">
                          <span>
                            <i style={{ width: (100 * c.hp) / c.maxHp + "%" }} />
                          </span>
                          <b>
                            {c.hp} / {c.maxHp}
                          </b>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="ar-side">
                <div className="ar-actions">
                  {!over && self && (
                    <button disabled={!connected} onClick={() => edit(true)}>
                      Ajustar meus PV
                    </button>
                  )}
                  {canAct && (
                    <button className="ar-gold" onClick={() => play("end")}>
                      Passar vez
                    </button>
                  )}
                  {current &&
                    !current.online &&
                    me &&
                    Math.floor(me.slot / 2) === Math.floor(current.slot / 2) && (
                      <button disabled={!connected} onClick={() => play("passOffline")}>
                        Pular ausente
                      </button>
                    )}
                  {over && a.host && (
                    <button
                      className="ar-gold"
                      disabled={!connected}
                      onClick={() => play("rematch")}
                    >
                      Revanche
                    </button>
                  )}
                </div>
                <h2>Registro do duelo</h2>
                <ol>
                  {a.events.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ol>
              </div>
            </div>
            {editing && self && !over && (
              <Life hp={self.hp} max={self.maxHp} close={() => edit(false)} />
            )}
          </>
        )}
        {card && <CardViewer cardName={card} onClose={() => show("")} />}
      </div>
    </main>
  );
}
