type IconName = "warning" | "heart" | "shield" | "initiative" | "edit" | "card" | "play" | "check" | "plus" | "threat" | "users" | "book" | "stunned" | "restrained" | "frightened" | "inspiration" | "advantage" | "disadvantage" | "dice";

const paths: Record<IconName, React.ReactNode> = {
  warning: <path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1" /></>,
  book: <><path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13" /></>,
  threat: <path d="M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-4 3-6 5-9 0 3 1 4 2 5 1-3 0-5-1-8Z" />,
  stunned: <><path d="m12 2 2.3 5.2L20 6l-3 4.8 4 4-5.7.4L13 21l-3-5.1-5.6 1.3 2.9-5.1L3 8l5.8-.3L12 2Z" /><path d="m11 9 3 4m0-4-3 4" /></>,
  restrained: <><path d="m9 8 3-3a4 4 0 0 1 6 6l-3 3m-6-4-3 3a4 4 0 0 0 6 6l3-3" /><path d="m9 15 6-6" /></>,
  frightened: <><path d="M4 12s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6Z" /><path d="M12 9v4m0 2h.01" /></>,
  dice: <><path d="m12 2 9 6-3 11-6 3-6-3L3 8l9-6Z" /><path d="m12 2-6 11 6 9 6-9-6-11ZM3 8l18 0M6 13h12" /></>,
  advantage: <><path d="m5 16 7-7 7 7m-14-5 7-7 7 7" /></>,
  disadvantage: <><path d="m5 8 7 7 7-7m-14 5 7 7 7-7" /></>,
  inspiration: <><path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z" /><path d="M19 17v4m-2-2h4" /></>,
  play: <path d="m8 4 12 8-12 8V4Z" />,
  check: <path d="m4 12 5 5L20 6" />,
  heart: (
    <path d="M20.8 8.6c0 4.5-8.8 10-8.8 10S3.2 13.1 3.2 8.6a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z" />
  ),
  shield: <path d="M12 3 4.5 6v5.5c0 4.5 3.2 7.7 7.5 9.5 4.3-1.8 7.5-5 7.5-9.5V6L12 3Z" />,
  initiative: <path d="m13 2-8 12h6l-1 8 9-13h-6l1-7Z" />,
  edit: (
    <>
      <path d="m4 20 4.5-1 11-11-3.5-3.5-11 11L4 20Z" />
      <path d="m13.5 7 3.5 3.5" />
    </>
  ),
  card: (
    <>
      <rect x="6" y="3" width="13" height="17" rx="2" />
      <path d="M3 7v13a2 2 0 0 0 2 2h10" />
      <path d="m12.5 7 3 4-3 4-3-4 3-4Z" />
    </>
  ),
};

export function HudIcon({ name }: { name: IconName }) {
  return (
    <svg
      className={`hud-icon icon-${name}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
