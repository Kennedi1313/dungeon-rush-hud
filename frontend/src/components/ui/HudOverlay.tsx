"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;
const panels: HTMLDivElement[] = [];

export function HudOverlay({
  children,
  className = "",
  label,
  onDismiss,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  onDismiss?: () => void;
}) {
  const mounted = useSyncExternalStore(subscribe, client, server);
  const root = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => {
    const panel = root.current;
    if (!mounted || !panel) return;
    const below = panels.at(-1);
    if (below) below.inert = true;
    panels.push(panel);
    const previous = document.activeElement as HTMLElement | null;
    const target =
      root.current?.querySelector<HTMLElement>("[data-hud-dialog-panel]") ?? root.current;
    target?.focus({ preventScroll: true });
    function keydown(event: KeyboardEvent) {
      if (panels.at(-1) !== panel || event.defaultPrevented) return;
      if (event.key === "Escape" && dismiss.current) {
        event.preventDefault();
        dismiss.current();
        return;
      }
      if (event.key !== "Tab" || !root.current) return;
      const items = Array.from(
        root.current.querySelectorAll<HTMLElement>(
          "button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled), [tabindex='0']",
        ),
      ).filter(item => !item.closest("[inert]") && item.getClientRects().length > 0);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === items[0] || document.activeElement === target)
      ) {
        event.preventDefault();
        items.at(-1)?.focus();
      } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
        event.preventDefault();
        items[0]?.focus();
      }
    }
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      const wasTop = panels.at(-1) === panel;
      const index = panels.indexOf(panel);
      if (index !== -1) panels.splice(index, 1);
      if (!wasTop) return;
      const next = panels.at(-1);
      if (next) next.inert = false;
      const restore = next && !next.contains(previous) ? next : previous;
      restore?.focus({ preventScroll: true });
    };
  }, [mounted]);
  if (!mounted) return null;
  return createPortal(
    <div
      ref={root}
      className={`hud-overlay ${className}`}
      tabIndex={-1}
      role={label ? "dialog" : undefined}
      aria-modal={label ? true : undefined}
      aria-label={label}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss?.();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
