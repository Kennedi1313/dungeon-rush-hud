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
  const [counter, setCounter] = useState(false);
  const [name, setName] = useState("");
  const [initial, setInitial] = useState("0");
  const [maximum, setMaximum] = useState("");
  const max = maximum ? Number(maximum) : 99;
  const invalid = counter && (max < 1 || Number(initial) > max);
  const visible = markers.filter((marker) => marker.kind !== "marker");

  function adjust(id: string, delta: number) {
    onChange(
      markers.map((m) =>
        m.id !== id
          ? m
          : {
              ...m,
              value: Math.max(0, Math.min(m.max ?? 99, (m.value ?? 0) + delta)),
            },
      ),
    );
  }

  function apply() {
    onChange([
      ...markers,
      {
        id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10),
        kind: counter ? "counter" : "duration",
        icon,
        color,
        ...(counter
          ? {
              value: Number(initial),
              ...(name.trim() ? { name: name.trim() } : {}),
              ...(maximum ? { max } : {}),
            }
          : unlimited
            ? {}
            : { value }),
      },
    ]);
    setName("");
    setInitial("0");
    setMaximum("");
    setCounter(false);
    setValue(1);
    setUnlimited(false);
    setAdding(false);
  }

  return (
    <section className="combat-marker-editor">
      <div className="combat-marker-editor-heading">
        <h3>Marcadores</h3>
      </div>
      {visible.length > 0 && (
        <div className="combat-marker-edit-list">
          {visible.map((marker) => (
            <div className="combat-marker-edit-row" data-kind={marker.kind} key={marker.id}>
              <span className="combat-marker-preview" style={{ color: marker.color }}>
                <CombatMarkerSymbol icon={marker.icon} />
              </span>
              <span className="combat-marker-edit-name">
                <strong>{marker.name || markerIconLabels[marker.icon]}</strong>
              </span>
              {marker.kind === "counter" ? (
                <div className="combat-marker-stepper">
                  <button
                    type="button"
                    disabled={!marker.value}
                    aria-label={`Diminuir ${marker.name || markerIconLabels[marker.icon]}`}
                    onClick={() => adjust(marker.id, -1)}
                  >
                    −
                  </button>
                  <strong aria-live="polite">{marker.value ?? 0}</strong>
                  <button
                    type="button"
                    disabled={(marker.value ?? 0) >= (marker.max ?? 99)}
                    aria-label={`Aumentar ${marker.name || markerIconLabels[marker.icon]}`}
                    onClick={() => adjust(marker.id, 1)}
                  >
                    +
                  </button>
                </div>
              ) : (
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
              )}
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
          <div className="combat-marker-kind-options">
            <button type="button" aria-pressed={!counter} onClick={() => setCounter(false)}>
              Turnos
            </button>
            <button type="button" aria-pressed={counter} onClick={() => setCounter(true)}>
              Contador
            </button>
          </div>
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
          {counter ? (
            <div className="counter-fields">
              <label>
                Nome
                <input
                  value={name}
                  maxLength={24}
                  placeholder={markerIconLabels[icon]}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Inicial
                <input
                  inputMode="numeric"
                  maxLength={2}
                  value={initial}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setInitial(e.target.value.replace(/\D/g, ""))}
                />
              </label>
              <label>
                Máximo
                <input
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="99"
                  value={maximum}
                  onChange={(e) => setMaximum(e.target.value.replace(/\D/g, ""))}
                />
              </label>
              {invalid && (
                <small role="alert">
                  O máximo deve ser pelo menos {Math.max(1, Number(initial))}.
                </small>
              )}
            </div>
          ) : (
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
          )}
          <div className="combat-marker-form-actions">
            <button type="button" onClick={() => setAdding(false)}>
              Cancelar
            </button>
            <button type="button" disabled={invalid} onClick={apply}>
              Aplicar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="combat-marker-add"
          disabled={markers.length >= 32}
          onClick={() => setAdding(true)}
        >
          + Adicionar marcador
        </button>
      )}
    </section>
  );
}
