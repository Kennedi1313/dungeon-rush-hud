import { battleLines } from "../../domain/battle-log";
import { type Digital } from "../dice/rules";
import type { AppState, Combatant, RoomOutcome, TrapId } from "../../domain/types";
import type { AbilityUses } from "../../domain/ability-usage";
import type { CombatMarker } from "../../domain/combat-markers";
import { currentBattleTurn, type BattleTurn, type TurnNotice } from "../../domain/battle-turn";
import { heroCatalog } from "../../data/heroes";

export type RoomAccess = {
  roomCode: string;
  token: string;
  role: "MASTER" | "VIEWER";
  arena?: boolean; digital?: boolean;
};
export const ROOM_ACCESS_KEY = "dungeon-rush-room";
export const ROOM_ACCESS_EVENT = "dungeon-rush-room-changed";

export function readRoomAccess(): RoomAccess | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(ROOM_ACCESS_KEY);
    return raw ? (JSON.parse(raw) as RoomAccess) : null;
  } catch {
    return null;
  }
}

const savedKey = "dungeon-rush-recent";
export function recentAccess(code?: string): RoomAccess | null {
  try {
    const latest = JSON.parse(localStorage.getItem(savedKey) ?? "null");
    const access = !code || latest?.roomCode === code ? latest :
      JSON.parse(localStorage.getItem(savedKey + "-" + code) ?? "null");
    if (code && access?.roomCode !== code) return null;
    return access?.token && /^[A-Z2-9]{6}$/.test(access.roomCode) ? access : null;
  } catch {
    return null;
  }
}

export function resumeRoom(access: RoomAccess, signal?: AbortSignal) {
  return request<{ save?: AppState; arena?: boolean; digital?: boolean }>(`/rooms/${access.roomCode}/resume`, {
    method: "POST",
    headers: { "X-Room-Token": access.token },
    signal,
  });
}

export function saveRoomAccess(access: RoomAccess | null) {
  if (access) {
    const previous = recentAccess();
    if (previous && previous.roomCode !== access.roomCode)
      localStorage.setItem(savedKey + "-" + previous.roomCode, JSON.stringify(previous));
    localStorage.setItem(savedKey, JSON.stringify(access));
  }
  if (access) sessionStorage.setItem(ROOM_ACCESS_KEY, JSON.stringify(access));
  else sessionStorage.removeItem(ROOM_ACCESS_KEY);
  window.dispatchEvent(new Event(ROOM_ACCESS_EVENT));
}

export const online = process.env.NEXT_PUBLIC_ONLINE === "true";

function apiUrl() {
  if (online && typeof window !== "undefined") return window.location.origin;
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  if (typeof window === "undefined") return "http://localhost:8080";
  return `${window.location.protocol}//${window.location.hostname}:8080`;
}

// Keep online credentials out of HTTP access logs and invitation URLs.
export function openRoomSocket(access: RoomAccess) {
  const endpoint = `${apiUrl().replace(/^http/, "ws")}/ws`;
  // A running LAN server may still speak the original handshake protocol.
  if (!online && endpoint.startsWith("ws://")) {
    const query = new URLSearchParams({ roomCode: access.roomCode, token: access.token });
    return new WebSocket(`${endpoint}?${query}`);
  }
  const socket = new WebSocket(endpoint);
  socket.addEventListener(
    "open",
    () => {
      socket.send(JSON.stringify({ type: "AUTH", roomCode: access.roomCode, token: access.token }));
    },
    { once: true },
  );
  return socket;
}

export type RoomPhase = "WAITING_FOR_MASTER" | "ROOM_PREPARATION" | "BATTLE" | "VICTORY" | "DEFEAT";
export type SharedCombatant = Pick<
  Combatant,
  "id" | "name" | "type" | "hp" | "maxHp" | "ac" | "initiative" | "statuses" | "markers"
> & {baseAc?:number;timedStatuses?:Combatant["statuses"]};
export type RoomPresentation = {
  ack?: number;
  catalog?: Record<string, string>;
  screen: "lobby" | "door" | "preparation" | "battle" | "outcome";
  roll?: number;
  budget?: number;
  trapId?: TrapId;
  spentTrapIds?: TrapId[];
  pendingTrapNotice?: TrapId;
  rewardIds: string[];
  heldRewardIds?: string[];
  drawnRewardIds?: string[];
  battleLog?: string[];
  abilityUses?: AbilityUses;
  combatMarkers?: Record<string, CombatMarker[]>;
  turn?: BattleTurn;
  turnNotice?: TurnNotice;
  sacrificeHeroId?: string;
  monsterIds: string[];
  completedRooms: number[];
  roomOutcomes: Record<number, RoomOutcome>;
};
export type RoomState = {
  arena?: {physical:boolean;host:boolean;slot:number;round:number;winner:number;match:number;events:string[];seats:{slot:number;hero:string;ready:boolean;online:boolean}[]};
  type: "ROOM_STATE";
  digital?: Digital;
  roomCode: string;
  phase: RoomPhase;
  currentRoom: number;
  role: "MASTER" | "VIEWER" | null;
  combatants: SharedCombatant[];
  presentation?: RoomPresentation | null;
  masterOnline: boolean;
  viewerCount: number;
  players?: Array<{ heroId: string | null; ready: boolean }>;
};

// Publish live combatant values, never the private editor state.
export function publicRoomView(state: AppState, digital = false) {
  const phase: RoomPhase =
    state.ui.screen === "battle"
      ? "BATTLE"
      : state.ui.screen === "victory"
        ? "VICTORY"
        : state.ui.screen === "defeat"
          ? "DEFEAT"
          : state.game
            ? "ROOM_PREPARATION"
            : "WAITING_FOR_MASTER";
  const heroes: SharedCombatant[] = heroCatalog
    .filter((h) => state.selectedHeroIds.includes(h.id))
    .map((h) => ({
      id: h.id,
      name: h.name,
      type: "hero",
      hp: state.game?.heroProgress[h.id]?.hp ?? h.hp,
      maxHp: state.game?.heroProgress[h.id]?.maxHp ?? h.maxHp,
      ac: h.ac,
      initiative: h.initiative,
      statuses: state.game?.heroProgress[h.id]?.statuses ?? [],
    }));
  const combatants: SharedCombatant[] =
    (phase === "BATTLE" || phase === "VICTORY" || phase === "DEFEAT") && state.combatants.length
      ? state.combatants.map(({ id, name, type, hp, maxHp, ac, initiative, statuses }) => ({
          id,
          name,
          type,
          hp,
          maxHp,
          ac,
          initiative,
          statuses,
        }))
      : heroes;
  const screen: RoomPresentation["screen"] =
    phase === "BATTLE"
      ? "battle"
      : phase === "VICTORY" || phase === "DEFEAT"
        ? "outcome"
        : !state.game
          ? "lobby"
          : state.ui.screen === "door-challenge"
            ? "door"
            : "preparation";
  const challenge = screen === "door" ? state.game?.doorChallenge : undefined;
  const presentation: RoomPresentation = {
    ...(digital
      ? {
          ack: state.game?.digitalAck,
          catalog: Object.fromEntries(heroCatalog.map((h) => [h.id, h.name])),
        }
      : {}),
    screen,
    roll: challenge?.roll,
    budget: screen === "preparation" ? state.threatBudget : undefined,
    trapId:
      screen === "door" && challenge?.roll
        ? state.roomTrap?.id
        : screen === "preparation"
          ? state.roomTrap?.id
          : undefined,
    spentTrapIds: state.game?.spentTrapIds ?? [],
    pendingTrapNotice: screen === "battle" ? state.game?.pendingTrapNotice : undefined,
    rewardIds: challenge?.rewardIds ?? [],
    heldRewardIds: state.game?.heldRewardIds ?? [],
    drawnRewardIds: state.game?.spentRewardIds ?? [],
    battleLog: battleLines(state.game),
    abilityUses: state.game?.abilityUses ?? {},
    sacrificeHeroId: challenge?.sacrificeHeroId,
    monsterIds: screen === "preparation" ? state.selectedMonsterIds : [],
    turn: screen === "battle" ? currentBattleTurn(state.game?.turn, state.combatants) : undefined,
    turnNotice: screen === "battle" ? state.game?.turnNotice : undefined,
    combatMarkers:
      screen === "battle"
        ? Object.fromEntries(
            state.combatants
              .filter((unit) => unit.markers?.length)
              .map((unit) => [unit.id, unit.markers ?? []]),
          )
        : {},
    completedRooms: state.game?.completedRooms ?? [],
    roomOutcomes: state.game?.roomOutcomes ?? {},
  };
  return { phase, currentRoom: state.game?.currentRoom ?? 1, combatants, presentation };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (init?.signal?.aborted) cancel();
  init?.signal?.addEventListener("abort", cancel);
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`${apiUrl()}${path}`, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok)
      throw new Error(
        response.status === 429
          ? "Muitas tentativas. Aguarde um minuto e tente de novo."
          : response.status === 400
            ? "Código inválido. Confira os seis caracteres."
            : response.status === 404
              ? "Sala não encontrada."
              : response.status === 401 || response.status === 403
                ? "Acesso à sala expirado."
                : "Não foi possível abrir a sala. Tente de novo.",
      );
    return (await response.json()) as T;
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError)
      throw new Error("Sem resposta do servidor. Confira sua conexão e tente novamente.");
    throw error;
  } finally {
    clearTimeout(timeout);
    init?.signal?.removeEventListener("abort", cancel);
  }
}

export async function waitForBackend(
  onRetry?: (attempt: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const attempts = online ? 10 : 4;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    signal?.throwIfAborted();
    try {
      await request<{ status: string }>("/health", { signal });
      return;
    } catch {
      signal?.throwIfAborted();
      onRetry?.(attempt);
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, Math.min(attempt * 700, 2500)));
    }
  }
  throw new Error("Servidor indisponível. Confira sua conexão e tente novamente.");
}

export async function createRoom(signal?: AbortSignal, digital = false, arena = false) {
  const access = await request<RoomAccess>(arena ? "/rooms?arena=true&digital=" + digital : digital ? "/rooms?digital=true" : "/rooms", {
    method: "POST",
    signal,
  });
  return { ...access, arena, digital };
}
export function joinRoom(code: string, signal?: AbortSignal) {
  return request<RoomAccess>(`/rooms/${encodeURIComponent(code)}/join`, { method: "POST", signal });
}
