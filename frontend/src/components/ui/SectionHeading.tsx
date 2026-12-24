export function SectionHeading({ children, count }: { children: string; count?: number }) {
  return <h3 className="section-heading">{children}{count !== undefined && <span className="section-heading-count">{count}</span>}</h3>;
}
