import { rewardCatalog } from "../../data/rewards";
import { trapById } from "../../data/traps";
import type { TrapId } from "../../domain/types";
import { DeckEntry, DeckSection } from "../../features/battle/FloatingDeck";
import { ItemArtwork } from "../ui/ItemArtwork";

export function DungeonInventory({ heldRewardIds = [], roomTrapId }: {
  heldRewardIds?: string[]; roomTrapId?: TrapId;
}) {
  const potions = rewardCatalog.filter((potion) => heldRewardIds.includes(potion.id));
  const trap = trapById(roomTrapId);
  if (!potions.length && !trap) return null;
  return <div className="room-section dungeon-inventory">
    {potions.length > 0 && <DeckSection title="Poções na mão" count={potions.length} empty="Nenhuma poção na mão.">
      {potions.map((potion) => <DeckEntry key={potion.id} icon={<ItemArtwork name={potion.name} />}
        name={potion.name} detail={potion.effect} />)}
    </DeckSection>}
    {trap && <DeckSection title="Armadilha da sala" count={1} empty="Nenhuma armadilha na sala.">
      <DeckEntry icon={<ItemArtwork name={trap.name} />} name={trap.name} detail={`CD ${trap.dc} · ${trap.effect}`} />
    </DeckSection>}
  </div>;
}
