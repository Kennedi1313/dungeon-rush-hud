import { useArt } from "./GameImage";
import { characterArtPath, itemArtPath } from "../../features/cards/card-assets";

export function CharacterPortrait({ name, className = "" }: { name: string; className?: string }) {
  const src = useArt(characterArtPath(name) ?? itemArtPath(name));
  if (!src)
    return (
      <span aria-hidden="true" className={`character-portrait portrait-fallback ${className}`}>
        {name.charAt(0)}
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className={`character-portrait has-art ${className}`}
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}
