import type { AppState } from "../../domain/types";
import { HeroPicker } from "./HeroPicker";
import { Button } from "../../components/ui/Button";

import { MAX_HEROES } from "../../game/reducer";
import { HudIcon } from "../../components/ui/HudIcon";

type HeroSelectionScreenProps = {
  state: AppState;
  onBack: () => void;
  onToggleHero: (heroId: string) => void;
  onConfirm: () => void;
};

export function HeroSelectionScreen({
  state,
  onBack,
  onToggleHero,
  onConfirm,
}: HeroSelectionScreenProps) {
  const selectionLimitReached = state.selectedHeroIds.length >= MAX_HEROES;

  return (
    <main className="arena-draft">
      <section className="campaign-picker">
        <HeroPicker
          ids={state.selectedHeroIds}
          title="Seleção de Heróis"
          onPick={onToggleHero}
          isBlocked={(id) => selectionLimitReached && !state.selectedHeroIds.includes(id)}
        />
        <div className="draft-actions">
          <Button variant="secondary" onClick={onBack}>
            Voltar
          </Button>
          <Button disabled={state.selectedHeroIds.length === 0} onClick={onConfirm}>
            <HudIcon name="play" /> Iniciar Dungeon
          </Button>
        </div>
      </section>
    </main>
  );
}
