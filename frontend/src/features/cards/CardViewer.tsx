"use client";

import { useEffect, useState } from "react";
import { HudOverlay } from "../../components/ui/HudOverlay";
import type { CardUsage } from "../../domain/ability-usage";
import { GameCardFace } from "./GameCardFace";

import { cardAssetPath, cardNames } from "./card-assets";
export { cardAssetPath, cardNames, characterArtPath, itemArtPath, basePath } from "./card-assets";

export function CardViewer({
  cardName,
  onClose,
  usage,
  room,
}: {
  room?: number;
  cardName: string;
  onClose: () => void;
  usage?: CardUsage;
}) {
  const [side, setSide] = useState<"front" | "back">("back");
  useEffect(() => {
    const body = document.body;
    const scrollY = window.scrollY;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    return () => {
      Object.assign(body.style, previous);
      window.scrollTo({ top: scrollY, behavior: "instant" });
    };
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") setSide("front");
      if (event.key === "ArrowRight") setSide("back");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const cardIndex = cardNames.indexOf(cardName);
  if (cardIndex < 0) return null;
  const cardFile = cardAssetPath(cardName);
  if (!cardFile) return null;
  return (
    <HudOverlay className="card-lightbox" label={`Carta de ${cardName}`} onDismiss={onClose}>
      <div className="card-viewer-panel" data-hud-dialog-panel tabIndex={-1}>
        <button
          className="lightbox-close"
          onClick={onClose}
          aria-label="Fechar carta"
          type="button"
        >
          ×
        </button>
        <div className="game-card-window">
          <div className="card-rotor" data-side={side}>
            {(["back", "front"] as const).map((face) => (
              <div key={face} className={`card-plane card-plane-${face}`} inert={face !== side}>
                <GameCardFace name={cardName} side={face} usage={usage} room={room} />
              </div>
            ))}
          </div>
        </div>
        <div className="card-switch" role="group" aria-label="Lado da carta">
          <button
            onClick={() => setSide("front")}
            aria-pressed={side === "front"}
            aria-label="Ver frente"
            type="button"
          >
            <span aria-hidden="true">‹</span> Frente
          </button>
          <button
            onClick={() => setSide("back")}
            aria-pressed={side === "back"}
            aria-label="Ver verso"
            type="button"
          >
            Verso <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>
    </HudOverlay>
  );
}
