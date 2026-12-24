"use client";

import { useState, type ReactNode } from "react";
import { HudDialog } from "./HudDialog";
import { SectionHeading } from "../../components/ui/SectionHeading";

export function FloatingDeck({
  title,
  icon,
  count,
  children,
}: {
  title: string;
  icon: ReactNode;
  count: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className="deck-shortcut"
        aria-label={`Abrir ${title}, ${count} disponíveis`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {icon}
        {title}
        <span>{count}</span>
      </button>
      {open && (
        <HudDialog
          title={title}
          eyebrow="Baralho"
          icon={icon}
          showClose
          closeLabel={`Fechar ${title}`}
          onDismiss={close}
          tone={title === "Poções" ? "potion" : "trap"}
        >
          <div
            className="deck-content"
            onClick={(event) => {
              if ((event.target as Element).closest(".deck-entry-action")) close();
            }}
          >
            {children}
          </div>
        </HudDialog>
      )}
    </>
  );
}

export function DeckSection({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  children?: ReactNode;
}) {
  return (
    <section className="deck-section">
      <SectionHeading count={count}>{title}</SectionHeading>
      {count ? <div className="deck-list">{children}</div> : <p className="deck-empty">{empty}</p>}
    </section>
  );
}

export function DeckEntry({
  icon,
  name,
  detail,
  muted = false,
  action,
}: {
  icon: ReactNode;
  name: string;
  detail: string;
  muted?: boolean;
  action?: ReactNode;
}) {
  return (
    <article className={`deck-entry ${muted ? "is-used" : ""}`}>
      <span className="deck-entry-art">{icon}</span>
      <div className="deck-entry-text">
        <strong>{name}</strong>
        <p>{detail}</p>
      </div>
      {action}
    </article>
  );
}
