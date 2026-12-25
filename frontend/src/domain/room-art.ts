import { BOSS_ROOM } from "./dungeon";

const artwork = [
  { path: "/art/entrada.webp", alt: "Entrada da masmorra com uma escadaria e um arco de pedra" },
  { path: "/art/calabouco.webp", alt: "Calabouço subterrâneo com celas de ferro e luz azul" },
  { path: "/art/sala-de-tortura.webp", alt: "Sala de pedra com correntes, uma gaiola e luz violeta" },
  { path: "/art/cripta.webp", alt: "Cripta com um sarcófago sobre um altar iluminado por velas" },
];

export function roomArt(room: number) {
  if (room === BOSS_ROOM) return { path: "/assets/sala-do-trono.webp", alt: "Salão do Trono sob luz violeta" };
  return artwork[Math.max(0, Math.min(artwork.length - 1, room - 1))];
}
