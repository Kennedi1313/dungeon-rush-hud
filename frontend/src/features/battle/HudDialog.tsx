"use client";

import { useId, type ReactNode } from "react";
import { HudOverlay } from "../../components/ui/HudOverlay";

export function HudDialog({
  title,
  eyebrow,
  icon,
  children,
  actions,
  onDismiss,
  subtitle,
  wide = false,
  showClose = false,
  closeLabel = "Fechar",
  tone = "default",
}: {
  tone?: "default" | "warning" | "potion" | "trap";
  title: string;
  eyebrow: string;
  icon: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  onDismiss?: () => void;
  subtitle?: ReactNode;
  wide?: boolean;
  showClose?: boolean;
  closeLabel?: string;
}) {
  const titleId = useId();
  return (
    <HudOverlay className="hud-dialog-backdrop" onDismiss={onDismiss}>
      <section
        className={`hud-dialog ${wide ? "hud-dialog-wide" : ""}`}
        data-hud-dialog-panel
        data-tone={tone}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="hud-dialog-header">
          <span className="hud-dialog-icon">{icon}</span>
          <div>
            <p>{eyebrow}</p>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <div className="hud-dialog-subtitle">{subtitle}</div>}
          </div>
          {showClose && onDismiss && (
            <button
              type="button"
              className="hud-dialog-close"
              aria-label={closeLabel}
              onClick={onDismiss}
            >
              ×
            </button>
          )}
        </header>
        <div className="hud-dialog-body">{children}</div>
        {actions && <footer className="hud-dialog-actions">{actions}</footer>}
      </section>
    </HudOverlay>
  );
}

export function HudDialogButton({
  children,
  onClick,
  primary = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={primary ? "hud-dialog-primary" : "hud-dialog-secondary"}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
