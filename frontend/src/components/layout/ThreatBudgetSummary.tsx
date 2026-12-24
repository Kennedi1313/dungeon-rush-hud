import { SectionHeading } from "../ui/SectionHeading";

export function ThreatBudgetSummary({
  budget,
  spent,
  selectedCount,
}: {
  budget: number;
  spent: number;
  selectedCount: number;
}) {
  return (
    <section className="budget-summary" aria-label="Orçamento de ameaça">
      <SectionHeading>Orçamento de ameaça</SectionHeading>
      <div className="budget-picker">
        <div className="budget-details" aria-live="polite">
          <span>
            Monstros <strong>{selectedCount} / 3</strong>
          </span>
          <span className="budget-left">
            {budget - spent} {budget - spent === 1 ? "livre" : "livres"}
          </span>
          <span className="budget-total">
            <strong>{spent}</strong> / {budget} pontos
          </span>
        </div>
        <div
          className="budget-meter"
          role="progressbar"
          aria-label="Ameaça utilizada"
          aria-valuemin={0}
          aria-valuemax={budget}
          aria-valuenow={Math.min(spent, budget)}
        >
          <span style={{ width: `${Math.min(100, (spent / budget) * 100)}%` }} />
        </div>
      </div>
    </section>
  );
}
