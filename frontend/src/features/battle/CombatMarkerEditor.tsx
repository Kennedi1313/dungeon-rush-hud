"use client";

import { useState } from "react";
import {
  markerColors,
  markerIcons,
  markerIconLabels,
  type CombatMarker,
  type MarkerColor,
  type MarkerIcon,
} from "../../domain/combat-markers";
import { CombatMarkerSymbol } from "./CombatMarkerSymbol";
import { DurationSwitch } from "./DurationSwitch";

export function CombatMarkerEditor({
  markers,
  onChange,
}: {
  markers: CombatMarker[];
  onChange: (markers: CombatMarker[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [icon, setIcon] = useState<MarkerIcon>("star");
  const [color, setColor] = useState<MarkerColor>(markerColors[0]);
  const [value, setValue] = useState(1);
  const [unlimited, setUnlimited] = useState(false);
  const durations = markers.filter((marker) => marker.kind === "duration");

  function apply() {
    onChange([
      ...markers,
      {
        id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10),
        kind: "duration",
        icon,
        color,
        ...(unlimited ? {} : { value }),
      },
    ]);
    setValue(1);
    setUnlimited(false);
    setAdding(false);
  }

  return (
    <section className="combat-marker-editor">
      <div className="combat-marker-editor-heading">
        <h3>Marcadores</h3>
      </div>
      {durations.length > 0 && (
        <div className="combat-marker-edit-list">
          {durations.map((marker) => (
            <div className="combat-marker-edit-row" key={marker.id}>
              <span className="combat-marker-preview" style={{ color: marker.color }}>
                <CombatMarkerSymbol icon={marker.icon} />
              </span>
              <span className="combat-marker-edit-name">
                <strong>{marker.name || markerIconLabels[marker.icon]}</strong>
              </span>
              <span
                className="combat-marker-duration-value"
                aria-label={
                  marker.value === undefined
                    ? "Sem limite"
                    : `${marker.value} ${marker.value === 1 ? "turno" : "turnos"}`
                }
              >
                {marker.value === undefined
                  ? "∞"
                  : `${marker.value} ${marker.value === 1 ? "turno" : "turnos"}`}
              </span>
              <button
                type="button"
                className="combat-marker-remove"
                aria-label={`Remover marcador ${marker.name || markerIconLabels[marker.icon]}`}
                onClick={() => onChange(markers.filter((entry) => entry.id !== marker.id))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {adding ? (
        <div className="combat-marker-form">
          <fieldset>
            <legend>Ícone</legend>
            <div className="combat-marker-choices">
              {markerIcons.map((option) => (
                <button
                  type="button"
                  key={option}
                  title={markerIconLabels[option]}
                  aria-label={markerIconLabels[option]}
                  aria-pressed={icon === option}
                  onClick={() => setIcon(option)}
                >
                  <CombatMarkerSymbol icon={option} />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Cor</legend>
            <div className="combat-marker-choices">
              {markerColors.map((option, index) => (
                <button
                  type="button"
                  key={option}
                  className="combat-marker-color"
                  style={{ backgroundColor: option }}
                  aria-label={["Laranja", "Azul", "Verde", "Lilás", "Coral", "Amarelo"][index]}
                  aria-pressed={color === option}
                  onClick={() => setColor(option)}
                />
              ))}
            </div>
          </fieldset>
          <div className="duration-settings">
            <div className="combat-marker-initial">
              <span>Quantidade de turnos</span>
              {!unlimited ? (
                <div className="combat-marker-stepper">
                  <button
                    type="button"
                    aria-label="Diminuir quantidade de turnos"
                    onClick={() => setValue(Math.max(1, value - 1))}
                  >
                    −
                  </button>
                  <strong>{value}</strong>
                  <button
                    type="button"
                    aria-label="Aumentar quantidade de turnos"
                    onClick={() => setValue(Math.min(99, value + 1))}
                  >
                    +
                  </button>
                </div>
              ) : null}
            </div>
            <DurationSwitch
              checked={unlimited}
              label="Sem limite de turnos"
              ariaLabel="Sem limite de turnos"
              onChange={setUnlimited}
            />
          </div>
          <div className="combat-marker-form-actions">
            <button type="button" onClick={() => setAdding(false)}>
              Cancelar
            </button>
            <button type="button" onClick={apply}>
              Aplicar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="combat-marker-add" onClick={() => setAdding(true)}>
          + Adicionar marcador
        </button>
      )}
    </section>
  );
}
