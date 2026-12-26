import { maxRemainingUses, type CardUsage } from "../../domain/ability-usage";
import type { AbilityTiming } from "./ability-markers";
import { abilityMarkers } from "./ability-markers";

const timingLabels: Record<AbilityTiming, string> = {
  action: "Ação normal", bonus: "Ação bônus", reaction: "Reação", passive: "Passiva",
};

function MarkerIcon({ kind }: { kind: AbilityTiming | "attack" }) {
  const paths = {
    action: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
    attack: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z" /><path d="m12 2 5 8-5 8-5-8 5-8ZM3 7l4 3-4 7 9 1 9-1-4-7 4-3M12 18v4" /></>,
    bonus: <><path d="m13 2-8 12h6l-1 8 9-13h-6l1-7Z" /></>,
    reaction: <><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v3" /></>,
    passive: <><path d="M8 8c-5 0-7 8-2 8 5 0 7-8 12-8s6 8 1 8-7-8-12-8" /></>,
  };
  return <svg className="ability-marker-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export function AbilityMarkers({ title, attackRoll, usage, defaultAction = false }: { title: string; attackRoll?: boolean; usage?: CardUsage; defaultAction?: boolean }) {
  const markers = abilityMarkers(title);
  const timing = markers.timing.length ? markers.timing : defaultAction ? ["action" as const] : [];
  const limit = markers.perRoom ?? (markers.kiPool ? markers.ki : undefined);
  const remaining = limit === undefined ? undefined : Math.max(0, limit - (usage?.used[title] ?? 0));
  return <div className="ability-title-row">
    <h4>{markers.name}</h4>
    {(attackRoll || timing.length > 0 || markers.perRoom || markers.ki) && <div className="ability-markers">
      {attackRoll && <span className="ability-marker marker-attack" role="img" aria-label="Teste de acerto" title="Teste de acerto">
        <MarkerIcon kind="attack" />
      </span>}
      {timing.map((kind) => <span className={`ability-marker marker-${kind}`} key={kind}
        role="img" aria-label={timingLabels[kind]} title={timingLabels[kind]}>
        <MarkerIcon kind={kind} />
      </span>)}
      {limit !== undefined && usage ? <span
        className={`ability-marker ability-use-counter ${usage.onChange ? "has-control" : ""} ${markers.kiPool ? "marker-ki" : "marker-room"}`}
        title={markers.kiPool ? "Ki restante" : "Usos restantes"}>
        {usage.onChange && (
          <button type="button" disabled={remaining === 0} aria-label={`Gastar uso de ${markers.name}`}
            onClick={() => usage.onChange?.(title, 1)}>−</button>
        )}
        <span aria-live="polite" aria-label={`${markers.name}, ${remaining} ${remaining === 1 ? "restante" : "restantes"}`}>{remaining}</span>
        {usage.onChange && (
          <button type="button" disabled={remaining === maxRemainingUses}
            aria-label={`${remaining !== undefined && remaining < limit ? "Devolver" : "Adicionar"} uso de ${markers.name}`}
            onClick={() => usage.onChange?.(title, -1)}>+</button>
        )}
      </span> : <>
        {markers.perRoom && <span className="ability-marker marker-room" role="img"
          aria-label={`${markers.perRoom} usos por sala`} title={`${markers.perRoom} usos por sala`}>
          {markers.perRoom}
        </span>}
        {markers.ki && <span className="ability-marker marker-ki" role="img"
          aria-label={markers.kiPool ? `${markers.ki} Ki por sala` : `Custo de ${markers.ki} Ki`}
          title={markers.kiPool ? `${markers.ki} Ki por sala` : `Custo de ${markers.ki} Ki`}>
          {markers.ki}
        </span>}
      </>}

    </div>}
  </div>;
}

