import Image from "./GameImage";
import { itemArtPath } from "../../features/cards/card-assets";
import { HudIcon } from "./HudIcon";

export function ItemArtwork({ name }: { name: string }) {
  const src = itemArtPath(name);
  return src ? <Image src={src} alt="" width={48} height={48} unoptimized /> : <HudIcon name="card" />;
}
