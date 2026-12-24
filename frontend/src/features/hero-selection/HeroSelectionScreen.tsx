import type { AppState } from "../../domain/types";
import { heroCatalog } from "../../data";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/layout/PageHeader";
import { CharacterSelectCard } from "../../components/ui/CharacterSelectCard";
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
    <main className="app-shell">
      <section className="screen selection-screen panel">
        <PageHeader
          eyebrow="Aventura"
          title="Seleção de Heróis"
          description={`${state.selectedHeroIds.length}/${MAX_HEROES} heróis selecionados`}
        />

        <div className="selection-grid">
          {heroCatalog.map((hero) => {
            const isSelected = state.selectedHeroIds.includes(hero.id);
            const isDisabled = selectionLimitReached && !isSelected;

            return (
              <CharacterSelectCard key={hero.id} name={hero.name}
                subtitle={`${hero.race} · ${hero.className}`}
                hp={hero.hp} ac={hero.ac} initiative={hero.initiative}
                selected={isSelected} disabled={isDisabled} onClick={() => onToggleHero(hero.id)} />
            );
          })}
        </div>

        <div className="action-stack compact-actions">
          <span className="party-progress" role="status">{state.selectedHeroIds.length}/{MAX_HEROES} heróis</span>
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
