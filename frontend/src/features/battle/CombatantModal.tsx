import type { Combatant, StatusName } from "../../domain/types";
import type { CombatMarker } from "../../domain/combat-markers";
import { CombatMarkerEditor } from "./CombatMarkerEditor";
import { DurationSwitch } from "./DurationSwitch";
import { HudDialog } from "./HudDialog";
import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { HudIcon } from "../../components/ui/HudIcon";
import { StatusIcon } from "../../components/ui/StatusIcon";

import { statuses, statusDescriptions } from "../../domain/statuses";

type Props = {
  combatant: Combatant;
  onClose: () => void;
  onAdjustHp: (delta: number) => void;
  onAdjustAc: (delta: number) => void;
  onToggleStatus: (status: StatusName) => void;
  timedStatuses: StatusName[];
  onStatusTimed: (status: StatusName, timed: boolean) => void;
  onMarkersChange: (markers: CombatMarker[]) => void;
};

export function CombatantModal({
  combatant,
  onClose,
  onAdjustHp,
  onAdjustAc,
  onToggleStatus,
  timedStatuses,
  onStatusTimed,
  onMarkersChange,
}: Props) {
  return (
    <HudDialog
      title={combatant.name}
      eyebrow="Ajustar combatente"
      wide
      showClose
      onDismiss={onClose}
      icon={<CharacterPortrait name={combatant.name} />}
      subtitle={
        <>
          {combatant.type === "hero" ? "Herói" : combatant.type === "boss" ? "Chefe" : "Monstro"} ·
          Iniciativa {combatant.initiative}
          {combatant.className ? ` · ${combatant.className}` : ""}
        </>
      }
    >
      <div className="combat-edit-body">
        <div className="combat-edit-stats">
          <StatEditor
            label="Pontos de vida"
            value={combatant.hp}
            detail={`de ${combatant.maxHp} PV`}
            icon="heart"
            onAdjust={onAdjustHp}
            max={combatant.maxHp}
          />
          <StatEditor
            label="Classe de armadura"
            value={combatant.ac}
            detail={`Base ${combatant.baseAc}`}
            icon="shield"
            onAdjust={onAdjustAc}
          />
        </div>
        <section className="combat-edit-status">
          <h3>Condições</h3>
          <div className="combat-edit-status-grid">
            {statuses.map((status) => {
              const active = combatant.statuses.includes(status);
              return (
                <div className={`combat-status-option ${active ? "is-active" : ""}`} key={status}>
                  <button
                    type="button"
                    title={statusDescriptions[status]}
                    aria-pressed={active}
                    onClick={() => onToggleStatus(status)}
                  >
                    <StatusIcon status={status} />
                    {status}
                  </button>
                  {active && (
                    <DurationSwitch
                      label="Sem limite"
                      checked={!timedStatuses.includes(status)}
                      ariaLabel={`${status} sem duração automática`}
                      onChange={(unlimited) => onStatusTimed(status, !unlimited)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <CombatMarkerEditor markers={combatant.markers ?? []} onChange={onMarkersChange} />
      </div>
    </HudDialog>
  );
}

function StatEditor({
  label,
  value,
  detail,
  icon,
  onAdjust,
  max,
}: {
  label: string;
  value: number;
  detail: string;
  icon: "heart" | "shield";
  onAdjust: (delta: number) => void;
  max?: number;
}) {
  return (
    <section className={`combat-edit-stat stat-${icon}`}>
      <h3>
        <HudIcon name={icon} /> {label}
      </h3>
      <div className="combat-edit-counter">
        <button type="button" onClick={() => onAdjust(-1)} aria-label={`Diminuir ${label} em 1`}>
          −
        </button>
        <div aria-live="polite" aria-atomic="true">
          <strong key={value} className="stat-value-change">
            {value}
          </strong>
          <small>{detail}</small>
        </div>
        <button type="button" onClick={() => onAdjust(1)} aria-label={`Aumentar ${label} em 1`}>
          +
        </button>
      </div>
      {max !== undefined && (
        <div className="edit-health" aria-hidden="true">
          <span style={{ width: (100 * value) / max + "%" }} />
        </div>
      )}
      {max !== undefined && (
        <div className="combat-edit-shortcuts">
          <button type="button" onClick={() => onAdjust(-5)}>
            −5 PV
          </button>
          <button type="button" onClick={() => onAdjust(5)}>
            +5 PV
          </button>
        </div>
      )}
    </section>
  );
}
