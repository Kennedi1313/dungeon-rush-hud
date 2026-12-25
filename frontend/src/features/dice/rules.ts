export type Command =
  | {
      id: number;
      kind: "potion";
      room: number;
      hero: string;
      round: number;
      rewardId: string;
      targetId?: string;
      result?: Roll;
    }
  | {
      id: number;
      kind: "start" | "door";
      room: number;
      heroes?: string[];
      roll?: number;
    };
export type Roll = {
  id: number;
  room: number;
  who: string;
  label: string;
  values: number[];
  kept?: number;
  mod: number;
  sides: number;
  total: number;
  secret: boolean;
};
export type Digital = {
  readyHeroes?: string[];
  canStart?: boolean;
  mine: string;
  heroes: string[];
  online: string[];
  locked: boolean;
  busy: boolean;
  turn: string;
  roller: string;
  saves: Record<string, number>;
  rolls: Roll[];
  pending?: Command;
};
