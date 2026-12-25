export function DurationSwitch({ checked, onChange, label, ariaLabel }: {
  checked: boolean; onChange: (checked: boolean) => void; label?: string; ariaLabel: string;
}) {
  return <button type="button" className="duration-switch" role="switch" aria-checked={checked}
    aria-label={ariaLabel} onClick={() => onChange(!checked)}>
    <span className="duration-switch-track" aria-hidden="true"><span>∞</span></span>
    {label && <span>{label}</span>}
  </button>;
}
