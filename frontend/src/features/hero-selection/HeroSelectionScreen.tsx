import type { AppState } from "../../domain/types";
import { CampaignParty } from "./CampaignParty";
import { Button } from "../../components/ui/Button";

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
  return (
    <CampaignParty title="Grupo da aventura" heroes={state.selectedHeroIds} pick={onToggleHero}>
      <Button variant="secondary" onClick={onBack}>
        Voltar
      </Button>
      <Button disabled={state.selectedHeroIds.length === 0} onClick={onConfirm}>
        <HudIcon name="play" /> Iniciar Dungeon
      </Button>
    </CampaignParty>
  );
}
