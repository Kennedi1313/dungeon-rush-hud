import { rewardCatalog } from "../../data/rewards";

export function PotionInventory({ ids = [], canUse = false, onUse }: {
  ids?: string[]; canUse?: boolean; onUse?: (id: string) => void;
}) {
  const potions = rewardCatalog.filter((potion) => ids.includes(potion.id));
  if (!potions.length) return null;
  return <section className="room-section potion-inventory" aria-label="Poções disponíveis">
    <div className="room-section-label">Poções disponíveis</div>
    {potions.map((potion) => <div className="potion-entry" key={potion.id}>
      <strong>{potion.name}</strong><p>{potion.effect}</p>
      {canUse && onUse && <button type="button" className="secondary-button" onClick={() => onUse(potion.id)}>Marcar usada</button>}
    </div>)}
  </section>;
}
