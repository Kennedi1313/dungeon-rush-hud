import { roomLevel } from "../../domain/dungeon";
import Image from "../../components/ui/GameImage";
import type { CardUsage } from "../../domain/ability-usage";
import { HudIcon } from "../../components/ui/HudIcon";
import { getCardDetails } from "./card-details";
import { cardArtPosition, characterArtPath, itemArtPath } from "./card-assets";
import { AbilityMarkers } from "./AbilityMarkers";

const statNames: Record<string, string> = { PV: "Pontos de vida", CA: "Classe de armadura", INI: "Iniciativa" };

export function GameCardFace({
  name,
  side,
  usage,
  room,
}: {
  room?: number;
  name: string;
  side: "front" | "back";
  usage?: CardUsage;
}) {
  const card = getCardDetails(name);
  if (!card) return <p>Carta indisponível.</p>;
  const art = characterArtPath(name) ?? itemArtPath(name);

  return (
    <article
      className={`game-card-face game-card-${card.itemKind ?? card.type}`}
      aria-label={`${card.name}, ${side === "front" ? "frente" : "verso"}`}
    >
      <header className="game-card-heading">
        {side === "back" && art && <Image src={art} width={48} height={48} alt="" unoptimized />}
        {side === "front" && card.subtitle ? (
          <div className="game-card-identity">
            <h2>{card.name}</h2>
            <span>{card.subtitle}</span>
          </div>
        ) : <h2>{card.name}</h2>}
        {side === "back" &&
          card.stats
            .filter((stat) => stat.label === "Bônus")
            .map((stat) => (
              <div className="game-card-bonus" key={stat.label}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            ))}
      </header>
      {side === "front" ? (
        <>
          <div className="game-card-art">
            {art && (
              <Image src={art} alt="" width={695} height={690} unoptimized
                style={{ objectPosition: cardArtPosition(card.name) }} />
            )}
            {card.quote && <p className="game-card-quote">“{card.quote}”</p>}
          </div>
          {card.stats.some((stat) => stat.label !== "Bônus") && (
            <div className="game-card-stats">
              {card.stats
                .filter((stat) => stat.label !== "Bônus")
                .map((stat) => (
                  <div key={stat.label} title={statNames[stat.label] ?? stat.label}>
                    <HudIcon name={stat.icon} />
                    <span>{statNames[stat.label] ?? stat.label} </span>
                    <strong>{stat.value}</strong>
                  </div>
                ))}
            </div>
          )}
        </>
      ) : (
        <div
          className="game-card-abilities"
          key={name}
          tabIndex={0}
          aria-label="Habilidades da carta"
        >
          {card.groups.map((group) => {
            const locked = room !== undefined && roomLevel(room) === 1 && group.title.startsWith("Nível 2");
            return (
            <section key={group.title} aria-label={locked ? group.title + " bloqueado" : undefined} className={locked ? "level-locked" : undefined}>
              <h3>{group.title}</h3>
              {group.abilities.map((ability) => (
                <div className="game-card-ability" key={ability.name}>
                  <AbilityMarkers
                    title={ability.name}
                    attackRoll={ability.attackRoll}
                    usage={locked ? undefined : usage}
                    defaultAction={card.type !== "item"}
                  />
                  <p>{ability.text}</p>
                </div>
              ))}
            </section>
          );})}
        </div>
      )}
    </article>
  );
}
