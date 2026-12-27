import { ArtScenes } from "../src/components/ui/GameImage";
import type { Metadata } from "next";
import "./globals.css";
import "./adventure.css";
import "./encounter.css";
import "./dice.css";
import "./arena.css";
import "./immersion.css";
import "./transitions.css";
import { GameProvider } from "../src/game/GameProvider";

export const metadata: Metadata = {
  title: "Dungeon Rush Companion",
  description: "HUD de combate e acompanhamento de partidas de Dungeon Rush.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <head>
        {process.env.NEXT_PUBLIC_ART_ORIGIN && <link rel="preconnect" href={process.env.NEXT_PUBLIC_ART_ORIGIN} />}
        <ArtScenes />
      </head>
      <body>
        <GameProvider>{children}</GameProvider>
      </body>
    </html>
  );
}
