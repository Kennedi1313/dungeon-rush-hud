import { CharacterPortrait } from "../../components/ui/CharacterPortrait";
import { HudIcon } from "../../components/ui/HudIcon";

export function DoorDeckCard({ name, effect, detail, selected, spent, disabled, onClick }: {
  name: string; effect: string; detail?: string; selected: boolean; spent: boolean;
  disabled: boolean; onClick: () => void;
}) {
  return <button type="button"
    className={`select-card character-select-card ${selected ? "selected" : ""} ${spent ? "is-spent" : ""}`}
    aria-pressed={selected} disabled={disabled} onClick={onClick}>
    <CharacterPortrait name={name} />
    <div className="character-select-info">
      <div className="character-select-heading"><h3>{name}</h3>
        <span className="character-select-mark" aria-hidden="true"><HudIcon name={spent || selected ? "check" : "plus"} /></span>
      </div>
      {spent && <p className="door-choice-spent">Já escolhida</p>}
      {detail && <p>{detail}</p>}
      <p>{effect}</p>
    </div>
  </button>;
}
