"use client";

import Image from "../../components/ui/GameImage";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  BOSS_ROOM,
  roomLevel,
  threatBudgets,
  doorThreatTier,
  doorEffect,
  hasFreeTrap,
} from "../../domain/dungeon";
import { roomDetails } from "../../domain/rooms";
import { Button } from "../../components/ui/Button";
import { HudIcon } from "../../components/ui/HudIcon";
import { ImmersionControls } from "../battle/ImmersionControls";
import { cue } from "../battle/immersion";
import { DoorDeckCard } from "./DoorDeckCard";
import { trapCatalog } from "../../data/traps";
import { availableTraps } from "../../domain/room-traps";
import type { TrapId } from "../../domain/types";
import { DoorRoll, useTable } from "../dice/Table";
import { availableRewards, requiredRewardCount, rewardDrawCount } from "../../domain/door-rewards";
import { rewardCatalog } from "../../data/rewards";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";

function resultFor(roll: number, room: number, heroes: number) {
  const budgets = threatBudgets(room, heroes);
  if (roll === 1)
    return {
      title: "Pacto de Sangue",
      text: "O grupo escolhe um herói vivo para pagar o preço do pacto. A sala termina e a jornada segue para a próxima porta.",
      tone: "danger",
    };
  if (roll === 18 || roll === 19)
    return {
      title: "Sala fácil + baú",
      text: `Escolham uma poção disponível. O Mestre dispõe de ${budgets[2]} pontos de ameaça para a sala fácil.`,
      tone: "reward",
    };
  if (roll === 20)
    return {
      title: "Bênção",
      text: "Escolham duas poções disponíveis. A jornada segue para a próxima porta sem combate.",
      tone: "reward",
    };
  const index = doorThreatTier(roll);
  if (index !== null) {
    return {
      title: `Ameaça ${["alta", "média", "baixa"][index]}`,
      text: `O Mestre dispõe de ${budgets[index]} pontos de ameaça para esta sala.`,
      tone: "threat",
    };
  }
  return { title: "A Porta da Sorte", text: "Registrem o resultado do dado.", tone: "threat" };
}

export function DoorChallengeScreen({
  room,
  heroes,
  roll,
  readOnly = false,
  waiting = false,
  spentRewardIds = [],
  rewardIds = [],
  spentTrapIds = [],
  selectedTrapId,
  onSelectTrap,
  sacrificeHeroId,
  heroOptions = [],
  onToggleReward,
  onSelectSacrifice,
  onRecord,
  onClear,
  onContinue,
}: {
  room: number;
  heroes: number;
  roll?: number;
  readOnly?: boolean;
  waiting?: boolean;
  spentRewardIds?: string[];
  spentTrapIds?: TrapId[];
  selectedTrapId?: TrapId;
  onSelectTrap?: (id: TrapId) => void;
  rewardIds?: string[];
  sacrificeHeroId?: string;
  heroOptions?: {
    id: string;
    name: string;
    hp: number;
    ac: number;
    initiative: number;
    className?: string;
  }[];
  onToggleReward?: (id: string) => void;
  onSelectSacrifice?: (id: string) => void;
  onRecord: (roll: number) => void;
  onClear: () => void;
  onContinue: () => void;
}) {
  const table = useTable();
  const boss = room === BOSS_ROOM;
  const effect = doorEffect(roll);
  const previous = useRef({ room, roll });
  useEffect(() => {
    const before = previous.current;
    previous.current = { room, roll };
    if (!effect || before.room !== room || before.roll === roll) return;
    // The digital die already plays its own cue on a natural 20.
    if (table && roll === 20) return;
    cue(
      (
        {
          pact: "fall",
          trap: "hit",
          high: "guard",
          medium: "turn",
          low: "turn",
          chest: "heal",
          blessing: "critical",
        } as const
      )[effect],
    );
  }, [room, roll, effect, table]);
  const levelUp = room > 1 && roomLevel(room) > roomLevel(room - 1);
  const details = roomDetails(room);
  const [value, setValue] = useState(roll?.toString() ?? "");
  const number = Number(value);
  const valid = Number.isInteger(number) && number >= 1 && number <= 20;
  const managed = readOnly || Boolean(onToggleReward && onSelectSacrifice);
  const result = roll ? resultFor(roll, room, heroes) : null;
  const rewards = availableRewards(spentRewardIds);
  const needed = requiredRewardCount(roll, spentRewardIds);
  const livingHeroes = heroOptions.filter((hero) => hero.hp > 0);
  const trapChoices = availableTraps(spentTrapIds);
  const needsTrap = Boolean(onSelectTrap && hasFreeTrap(roll) && trapChoices.length);
  const ready = !managed
    ? true
    : roll === 1
      ? Boolean(sacrificeHeroId)
      : rewardDrawCount(roll)
        ? rewardIds.length === needed
        : needsTrap
          ? trapChoices.some((trap) => trap.id === selectedTrapId)
          : true;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (valid) onRecord(number);
  }

  return (
    <main
      className="app-shell door-shell"
      data-viewer={readOnly || undefined}
      data-boss-room={boss}
    >
      <section className="door-screen" data-fate={effect}>
        <div className="door-art">
          <ImmersionControls />
          <Image
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/assets/porta-da-sorte.webp`}
            alt="Porta de pedra e ferro com um selo de vinte faces iluminado por luz violeta"
            width={1672}
            height={941}
            priority
            unoptimized
          />
          {effect && (
            <div className="door-sigil" key={roll} aria-hidden="true">
              <span>{roll}</span>
            </div>
          )}
        </div>
        <div className="door-content">
          <header className="door-heading">
            <p className="door-kicker">
              {boss ? "Sala final · Chefe" : `Sala ${room} · Nível ${roomLevel(room)}`}
            </p>
            <h1 className={boss ? undefined : "door-pixel-title"}>
              {boss ? details.name : "A Porta da Sorte"}
            </h1>
            {levelUp && (
              <div className="level-rise" role="status">
                <span aria-hidden="true">II</span>
                <div>
                  <strong>Nível 2 desbloqueado</strong>
                  <small>Novas habilidades disponíveis nas cartas dos heróis.</small>
                </div>
              </div>
            )}
            {!waiting && (
              <details className="door-lore">
                <summary>{boss ? "Sobre a sala" : details.name}</summary>
                <p className="door-story">{boss ? details.description : details.threshold}</p>
                {!boss && <p>{details.description}</p>}
              </details>
            )}
          </header>
          {waiting ? (
            <p className="door-wait" role="status">
              Aguardando a abertura da porta
            </p>
          ) : boss ? (
            readOnly ? (
              <p className="door-viewer-note">O mestre está preparando a batalha final.</p>
            ) : (
              <Button onClick={onContinue}>
                <HudIcon name="play" /> Preparar batalha do chefe
              </Button>
            )
          ) : result && roll ? (
            <>
              <div key={roll} className={`door-result ${result.tone}`} role="status">
                <div className="roll-medallion">{roll}</div>
                <span>
                  {effect === "trap"
                    ? "d20 · Armadilha"
                    : effect === "chest"
                      ? "d20 · Tesouro"
                      : "d20"}
                </span>
                <h2>{result.title}</h2>
                <p>{result.text}</p>
                {table?.d.roller && (
                  <small>{table.room.combatants.find((h) => h.id === table.d.roller)?.name}</small>
                )}
              </div>
              {readOnly && (
                <div className="door-viewer-note" role="status">
                  {sacrificeHeroId && (
                    <p>
                      Escolhido para o pacto ·{" "}
                      {heroOptions.find((hero) => hero.id === sacrificeHeroId)?.name ??
                        sacrificeHeroId}
                    </p>
                  )}
                  {selectedTrapId && (
                    <p>
                      Armadilha · {trapCatalog.find((trap) => trap.id === selectedTrapId)?.name}
                    </p>
                  )}
                  {rewardIds.map((id) => (
                    <p key={id}>
                      Poção · {rewardCatalog.find((reward) => reward.id === id)?.name ?? id}
                    </p>
                  ))}
                  <p>Aguardando a confirmação do mestre.</p>
                </div>
              )}
              {!readOnly && managed && roll === 1 && (
                <section className="door-choice">
                  <h2>Escolham o herói</h2>
                  <div className="door-choice-grid door-hero-grid">
                    {livingHeroes.map((hero) => (
                      <CharacterSelectCard
                        key={hero.id}
                        name={hero.name}
                        subtitle={hero.className}
                        hp={hero.hp}
                        ac={hero.ac}
                        initiative={hero.initiative}
                        selected={sacrificeHeroId === hero.id}
                        disabled={false}
                        onClick={() => onSelectSacrifice?.(hero.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {!readOnly && managed && rewardDrawCount(roll) > 0 && (
                <section className="door-choice">
                  <h2>
                    Baralho de poções{" "}
                    <small>
                      {rewardIds.length}/{needed}
                    </small>
                  </h2>
                  {rewards.length === 0 && (
                    <p>O baralho está vazio. Todas as poções já foram gastas.</p>
                  )}
                  {rewards.length > 0 && (
                    <>
                      {needed < rewardDrawCount(roll) && (
                        <p>Restam apenas {needed} poção disponível.</p>
                      )}
                    </>
                  )}
                  <div className="door-choice-grid">
                    {rewardCatalog.map((reward) => (
                      <DoorDeckCard
                        key={reward.id}
                        name={reward.name}
                        effect={reward.effect}
                        selected={rewardIds.includes(reward.id)}
                        spent={spentRewardIds.includes(reward.id)}
                        disabled={
                          spentRewardIds.includes(reward.id) ||
                          (!rewardIds.includes(reward.id) && rewardIds.length >= needed)
                        }
                        onClick={() => onToggleReward?.(reward.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {!readOnly && onSelectTrap && hasFreeTrap(roll) && (
                <section className="door-choice">
                  <h2>Baralho de armadilhas</h2>
                  {trapChoices.length === 0 && <p>O baralho de armadilhas está vazio.</p>}
                  <div className="door-choice-grid">
                    {trapCatalog.map((trap) => (
                      <DoorDeckCard
                        key={trap.id}
                        name={trap.name}
                        detail={`CD ${trap.dc}`}
                        effect={trap.effect}
                        selected={selectedTrapId === trap.id}
                        spent={spentTrapIds.includes(trap.id)}
                        disabled={spentTrapIds.includes(trap.id)}
                        onClick={() => onSelectTrap(trap.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {!readOnly && (
                <div className="door-actions">
                  {!table && (
                    <Button variant="secondary" onClick={onClear}>
                      Corrigir resultado
                    </Button>
                  )}
                  <Button disabled={!ready} onClick={onContinue}>
                    <HudIcon name="check" />{" "}
                    {managed && (roll === 1 || rewardDrawCount(roll) || needsTrap)
                      ? "Confirmar"
                      : "Continuar"}
                  </Button>
                </div>
              )}
            </>
          ) : table ? (
            <DoorRoll />
          ) : readOnly ? (
            <p className="door-viewer-note" role="status">
              Aguardando o mestre registrar o d20.
            </p>
          ) : (
            <form className="door-form" onSubmit={submit}>
              <label htmlFor="physical-roll">Resultado do d20 físico</label>
              <div className="door-input-row">
                <input
                  id="physical-roll"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  inputMode="numeric"
                  placeholder="1–20"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  required
                />
                <Button type="submit" disabled={!valid}>
                  Registrar resultado
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
