import type { MarkerIcon } from "../../domain/combat-markers";

export function CombatMarkerSymbol({ icon }: { icon: MarkerIcon }) {
  const paths = {
    target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
    flame: <path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-4 3-7 5-10 0 3 1 4 2 5 2-3 1-5-1-8Z" />,
    wave: <path d="M2 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3h2M2 15c3 0 3-3 6-3s3 3 6 3 3-3 6-3h2" />,
    shield: <path d="m12 3-8 3v6c0 5 4 8 8 10 4-2 8-5 8-10V6l-8-3Z" />,
    star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" />,
    skull: <><path d="M5 11a7 7 0 0 1 14 0c0 3-1 5-4 6v4H9v-4c-3-1-4-3-4-6Z" /><path d="M8 11h2m4 0h2m-4 3v2" /></>,
    diamond: <path d="m12 2 9 10-9 10-9-10 9-10Zm-9 10h18M12 2l-4 10 4 10 4-10-4-10Z" />,
    moon: <path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" />,
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z" />,
  };
  return <svg className="combat-marker-symbol" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[icon]}</svg>;
}
