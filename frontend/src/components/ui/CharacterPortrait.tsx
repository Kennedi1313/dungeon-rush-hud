import { cardAssetPath, cardNames, characterArtPath, itemArtPath } from "../../features/cards/CardViewer";

export function CharacterPortrait({ name, className = "" }: { name: string; className?: string }) {
  const normalized = name === "Kael’thyr" ? "Kaelthyr" : name;
  const index = cardNames.indexOf(normalized);
  if (index < 0)
    return (
      <span aria-hidden="true" className={`character-portrait portrait-fallback ${className}`}>
        {name.charAt(0)}
      </span>
    );
  const art = characterArtPath(normalized) ?? itemArtPath(normalized);
  const src = art ?? cardAssetPath(normalized);
  return (
    <span
      aria-hidden="true"
      className={`character-portrait ${art ? "has-art" : index >= 13 && index <= 32 ? "portrait-enemy" : ""} ${className}`}
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}
