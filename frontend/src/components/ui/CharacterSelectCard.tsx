import { CharacterPortrait } from "./CharacterPortrait";
import { HudIcon } from "./HudIcon";

type Props = {
  name: string;
  subtitle?: string;
  hp?: number;
  ac?: number;
  initiative?: number;
  dc?: number;
  description?: string;
  threat?: number;
  damage?: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
};

export function CharacterSelectCard({ name, subtitle, hp, ac, initiative, threat, damage, dc, description, selected, disabled, onClick }: Props) {
  return (
    <button type="button" className={`select-card character-select-card ${selected ? "selected" : ""} ${disabled ? "is-disabled" : ""}`}
      aria-pressed={selected} disabled={disabled} onClick={onClick}>
      <CharacterPortrait name={name} />
      <div className="character-select-info">
        <div className="character-select-heading">
          <h3>{name}</h3>
          <span className="character-select-mark" aria-hidden="true"><HudIcon name={selected ? "check" : "plus"} /></span>
        </div>
        {subtitle && <p>{subtitle}</p>}
        {description && <p>{description}</p>}
        {(hp !== undefined || ac !== undefined || initiative !== undefined || threat !== undefined || dc !== undefined || damage) &&
          <div className="character-select-stats">
            {hp !== undefined && <span title="Pontos de vida" role="img" aria-label={`Pontos de vida ${hp}`}><HudIcon name="heart" />{hp}</span>}
            {ac !== undefined && <span title="Classe de armadura" role="img" aria-label={`Classe de armadura ${ac}`}><HudIcon name="shield" />{ac}</span>}
            {initiative !== undefined && <span title="Iniciativa" role="img" aria-label={`Iniciativa ${initiative}`}><HudIcon name="initiative" />{initiative}</span>}
            {damage && <span title="Dano do ataque" role="img" aria-label={`Dano do ataque ${damage}`}><HudIcon name="dice" />{damage}</span>}
            {threat !== undefined && <span title="Ameaça" role="img" aria-label={`Ameaça ${threat}`}><HudIcon name="threat" />{threat}</span>}
            {dc !== undefined && <span title="Classe de dificuldade" role="img" aria-label={`Classe de dificuldade ${dc}`}><HudIcon name="dice" />{dc}</span>}
          </div>}
      </div>
    </button>
  );
}
