export const markerIcons = ["flame", "wave", "shield", "star", "skull", "diamond", "moon", "bolt", "target"] as const;
export const markerColors = ["#e7a36c", "#78bde8", "#a9d391", "#c5a3ec", "#e99591", "#e5cb81"] as const;
export type MarkerIcon = (typeof markerIcons)[number];
export type MarkerColor = (typeof markerColors)[number];
export type CombatMarker = {
  id: string;
  name?: string;
  icon: MarkerIcon;
  color: MarkerColor;
  kind: "marker" | "counter" | "duration";
  value?: number;
  max?: number;
};

export const markerIconLabels: Record<MarkerIcon, string> = {
  flame: "Chama", wave: "Onda", shield: "Escudo", star: "Estrela",
  skull: "Crânio", diamond: "Diamante", moon: "Lua", bolt: "Raio", target: "Alvo",
};

export function advanceMarkerDurations(markers: CombatMarker[]): CombatMarker[] {
  return markers.flatMap((marker) => {
    if (marker.kind !== "duration" || marker.value === undefined) return [marker];
    const value = (marker.value ?? 1) - 1;
    return value > 0 ? [{ ...marker, value }] : [];
  });
}
