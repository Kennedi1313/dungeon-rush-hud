import { useId } from "react";

export function DieButtonIcon() {
  const id = useId();
  return (
    <svg viewBox="0 0 80 88" aria-hidden="true" fill="none" strokeLinejoin="round">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".4" y2="1">
          <stop stopColor="var(--die-light)" />
          <stop offset=".48" stopColor="var(--die-mid)" />
          <stop offset="1" stopColor="var(--die-dark)" />
        </linearGradient>
      </defs>
      <path d="M40 3 76 23v42L40 85 4 65V23Z" stroke="#100b18" strokeWidth="6" />
      <g fill={`url(#${id})`} stroke="var(--die-line)" strokeWidth="1.5">
        <path d="M40 3 76 23v42L40 85 4 65V23Z" />
        <path d="M4 23 40 15 76 23 66 61 40 85 14 61Z" fill="var(--die-dark)" />
        <path d="M4 23 14 61 4 65ZM40 3 40 15 76 23ZM40 85 66 61 76 65Z" fill="var(--die-mid)" />
        <path d="M4 23 40 15 14 61ZM40 15 76 23 66 61ZM14 61H66L40 85Z" fillOpacity=".55" />
        <path d="M40 15 66 61H14Z" strokeWidth="2" />
        <path d="M14 61 4 65M66 61 76 65M40 15V3" />
      </g>
      <path d="M6 23 40 5 68 20 40 10Z" fill="#fff" opacity=".46" />
      <path d="M21 59 40 22 59 59Z" fill="var(--die-face)" />
      <text
        x="40"
        y="55"
        textAnchor="middle"
        fontFamily="Georgia,serif"
        fontWeight="bold"
        fontSize="21"
        fill="var(--die-ink)"
      >
        20
      </text>
      <path
        className="die-glint"
        d="m15 12 1.8 7.2L24 21l-7.2 1.8L15 30l-1.8-7.2L6 21l7.2-1.8Z"
        fill="#fffbea"
      />
    </svg>
  );
}
