export type CombatantType = "hero" | "monster" | "boss";

export type GamePhase =
  "lobby" | "hero-selection" | "door-challenge" | "room-preparation" | "battle" | "victory" | "defeat";

export type RoomOutcome = "battle" | "treasure" | "sacrifice";

export type TrapId = keyof typeof import("../data/catalog.generated.json").traps;
export type RoomTrap = { id: TrapId };

export type StatusName = "Atordoado" | "Restrito" | "Vantagem" | "Desvantagem";

export type CatalogEntry = {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  ac: number;
  initiative: number;
  type: CombatantType | "item";
};

export type Hero = CatalogEntry & {
  type: "hero";
  className: string;
  race: string;
  bonus: string;
};

export type Enemy = CatalogEntry & {
  type: "monster" | "boss";
  threat?: number;
  damage?: string;
  ability?: string;
  bonus?: string;
};

export type Reward = {
  id: string;
  name: string;
  type: "item";
  category: "recompensa";
  effect: string;
};

export type Combatant = {
  id: string;
  name: string;
  type: CombatantType;
  className?: string;
  race?: string;
  hp: number;
  maxHp: number;
  ac: number;
  baseAc: number;
  initiative: number;
  damage?: string;
  statuses: StatusName[];
  statusExpiry?: Partial<Record<StatusName, number | null>>;
  markers?: import("./combat-markers").CombatMarker[];
  selectionOrder?: number;
};

export type GameEvent = {
  type: string;
  room: number;
  createdAt: string;
  payload?: Record<string, unknown>;
};

export type GameState = {
  digitalAck?: number;
  resolvedTrapHeroes?: string[];
  dungeonName: string;
  phase: GamePhase;
  currentRoom: number;
  heroes: Hero[];
  monsters: Enemy[];
  combatants: Combatant[];
  completedRooms: number[];
  roomOutcomes: Record<number, RoomOutcome>;
  heroProgress: Record<string, { hp: number; maxHp: number; statuses: StatusName[] }>;
  history: GameEvent[];
  doorChallenge?: { roll?: number; rewardIds?: string[]; sacrificeHeroId?: string };
  spentRewardIds?: string[];
  heldRewardIds?: string[];
  abilityUses?: import("./ability-usage").AbilityUses;
  turn?: import("./battle-turn").BattleTurn;
  turnNotice?: import("./battle-turn").TurnNotice;
  pendingTrapNotice?: TrapId;
  spentTrapIds?: TrapId[];
  lastDoorRoll?: number;
};

export type UiState = {
  screen: GamePhase | "home" | "cards";
  selectedId: string | null;
  modalDraft: { id: string; hp: number; ac: number; statuses: StatusName[]; initialStatuses?: StatusName[]; timedStatuses?: StatusName[]; renewedStatuses?: StatusName[]; markers?: import("./combat-markers").CombatMarker[] } | null;
  confirmation: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    confirmAction: string;
  } | null;
};

export type AppState = {
  ui: UiState;
  game: GameState | null;
  selectedHeroIds: string[];
  selectedMonsterIds: string[];
  threatBudget?: number;
  roomTrap?: RoomTrap;
  completedRooms: number[];
  combatants: Combatant[];
};
