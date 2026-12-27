import { VitalChanges } from "./BattleEffects";
import { HudIcon } from "../../components/ui/HudIcon";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { StatusIcon } from "../../components/ui/StatusIcon";
import type { Combatant } from "../../domain/types";
import { markerIconLabels } from "../../domain/combat-markers";
import { CombatMarkerSymbol } from "./CombatMarkerSymbol";

type Props = {
  combatant: Combatant;
  position: number;
  team?: string;
  readOnly?: boolean;
  currentTurn?: boolean;
  onSelect: (id: string) => void;
  onViewCard: (name: string, id: string) => void;
};

export function CombatantCard({
  combatant,
  position,
  team,
  readOnly = false,
  currentTurn = false,
  onSelect,
  onViewCard,
}: Props) {
  const excess = combatant.hp - combatant.maxHp;
  const hpPercent = Math.max(0, Math.min(100, (combatant.hp / combatant.maxHp) * 100));
  const acClass =
    combatant.ac > combatant.baseAc
      ? "ac-buffed"
      : combatant.ac < combatant.baseAc
        ? "ac-debuffed"
        : "";
  return (
    <article
      className={`combatant-card ${combatant.type} ${combatant.hp <= 0 ? "is-defeated" : ""} ${currentTurn ? "is-current-turn" : ""}`}
      data-team={team}
      aria-current={currentTurn ? "step" : undefined}
      aria-label={`${combatant.name}, posição ${position} na iniciativa`}
    >
      <VitalChanges hp={combatant.hp} ac={combatant.ac} />
      <span aria-hidden="true" className="initiative-number">
        {position}
      </span>
      <CharacterPortrait name={combatant.name} className="combatant-art" />
      {combatant.hp > 0 && combatant.statuses.map((status) => (
        <span key={status} aria-hidden="true" className="status-aura" data-condition={status}>
          {status === "Atordoado" && <StatusIcon status={status} />}
        </span>
      ))}
      <div className="combatant-header">
        <div className="combatant-identity">
          <h3 className="combatant-name">{combatant.name}</h3>
          {combatant.hp > 0 && !combatant.className && (
            <span className="combatant-subtitle">
              {combatant.type === "boss"
                ? "Chefe"
                : combatant.type === "monster"
                  ? "Monstro"
                  : "Herói"}
            </span>
          )}
          {combatant.hp <= 0 && <span className="combatant-type">Derrotado</span>}
          {combatant.className && (
            <div className="combatant-subtitle">
              {combatant.race} · {combatant.className}
            </div>
          )}
        </div>
      </div>
      <div className="combatant-vitals" data-overheal={excess > 0 || undefined}>
        <div className="hp-text">
          <span className="stat-label" title="Vida" aria-label="Vida">
            <HudIcon name="heart" /> Vida
          </span>
          <span>
            {excess>0&&<small aria-hidden="true" className="extra-hp">+{excess}</small>}
            <strong className="hp-current">{combatant.hp}</strong>
            <span className="hp-max"> / {combatant.maxHp}</span>
          </span>
        </div>
        <div
          className="hp-bar"
          role="progressbar"
          aria-label={`Vida de ${combatant.name}`}
          aria-valuenow={combatant.hp}
          aria-valuemin={0}
          aria-valuemax={Math.max(combatant.hp, combatant.maxHp)}
          aria-valuetext={excess > 0 ? `${combatant.hp} PV, ${excess} acima do máximo` : undefined}
        >
          <div
            className={`hp-fill ${hpPercent >= 70 ? "hp-high" : hpPercent >= 30 ? "hp-medium" : "hp-low"}`}
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>
      <div className="combatant-meta-right">
        <span className={acClass} title="Classe de armadura">
          <HudIcon name="shield" />
          <strong>{combatant.ac}</strong>
        </span>
        <span title="Iniciativa">
          <HudIcon name="initiative" />
          <strong>{combatant.initiative}</strong>
        </span>
      </div>
      {(combatant.statuses.length > 0 ||
        !!combatant.markers?.some((marker) => marker.kind !== "marker")) && (
        <div className="combatant-indicators" aria-label="Condições e marcadores">
          {combatant.statuses.map((status) => (
            <span
              className={`status-pill ${status
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")}`}
              key={status}
              title={status}
              role="img"
              aria-label={status}
            >
              <StatusIcon status={status} />
            </span>
          ))}
          {combatant.markers
            ?.filter((marker) => marker.kind !== "marker")
            .map((marker) => {
              const content = (
                <>
                  <CombatMarkerSymbol icon={marker.icon} />
                  {marker.kind !== "marker" && <strong>{marker.value ?? "∞"}</strong>}
                </>
              );
              const label =
                (marker.name || markerIconLabels[marker.icon]) +
                (marker.kind === "duration"
                  ? marker.value === undefined
                    ? ", sem prazo"
                    : `, ${marker.value} turnos`
                  : marker.kind === "counter"
                    ? `, ${marker.value} pontos`
                    : "");
              return readOnly ? (
                <span
                  className={`combatant-marker-chip ${marker.kind}`}
                  key={marker.id}
                  style={{ color: marker.color }}
                  title={label}
                  aria-label={label}
                >
                  {content}
                </span>
              ) : (
                <button
                  type="button"
                  className={`combatant-marker-chip ${marker.kind}`}
                  key={marker.id}
                  style={{ color: marker.color }}
                  title={label}
                  aria-label={`Editar ${label}`}
                  onClick={() => onSelect(combatant.id)}
                >
                  {content}
                </button>
              );
            })}
        </div>
      )}
      <div className="combatant-actions">
        {!readOnly && (
          <button
            type="button"
            onClick={() => onSelect(combatant.id)}
            aria-label={`Ajustar ${combatant.name}`}
            title="Ajustar combatente"
          >
            <HudIcon name="edit" /> <span className="action-label">Ajustar</span>
          </button>
        )}
        <button
          type="button"
          className="card-view-button"
          aria-label={`Ver carta de ${combatant.name}`}
          title="Ver carta"
          onClick={() =>
            onViewCard(combatant.name, combatant.id)
          }
        >
          <HudIcon name="card" /> <span className="action-label">Carta</span>
        </button>
      </div>
    </article>
  );
}
