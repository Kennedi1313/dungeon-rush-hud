import { editSummary, logBattle } from "../domain/battle-log";
import { createInitialState } from "../domain/initial-state";
import { getCardDetails } from "../features/cards/card-details";
import { roomLevel, BOSS_ROOM, ROOM_COUNT, defaultThreatBudget, threatBudgets, doorThreatTier, hasFreeTrap } from "../domain/dungeon";
import type { AppState, GamePhase, StatusName, TrapId } from "../domain/types";
import { abilityUseLimit, changeAbilityUse, type ManaChoice } from "../domain/ability-usage";
import type { CombatMarker } from "../domain/combat-markers";
import { advanceBattleTurn, nextTargetTurnRound, potionUser, turnChangeNotice } from "../domain/battle-turn";
import { expiresByDefault } from "../domain/statuses";
import { trapById } from "../data/traps";
import { trapReady } from "../domain/room-traps";
import { applyPotion } from "../domain/potions";
import { heroCatalog } from "../data/heroes";
import { monsterCatalog } from "../data/monsters";
import { bossCatalog } from "../data/bosses";
import { availableRewards, requiredRewardCount, rewardDrawCount } from "../domain/door-rewards";

export const MAX_HEROES = 3;

export type GameAction =
  | { type: "TRAP_RESULTS"; room: number; trap: TrapId; saves: Record<string, number>; rolls: import("../features/dice/rules").Roll[] }
  | { type:"DIGITAL"; event:import("../features/dice/rules").Command }
  | { type: "HYDRATE"; state: AppState }
  | { type: "NEW_GAME" }
  | { type: "OPEN_HERO_SELECTION" }
  | { type: "TOGGLE_HERO"; heroId: string }
  | { type: "CONFIRM_HEROES" }
  | { type: "START_DUNGEON" }
  | { type: "SET_DOOR_ROLL"; roll: number }
  | { type: "CLEAR_DOOR_ROLL" }
  | { type: "TOGGLE_DOOR_REWARD"; rewardId: string }
  | { type: "CHANGE_ABILITY_USE"; combatantId: string; abilityName: string; delta: 1 | -1 }
  | { type: "USE_REWARD"; rewardId: string }
  | { type: "USE_MANA_REWARD"; choices: ManaChoice[] }
  | { type: "SELECT_SACRIFICE"; heroId: string }
  | { type: "CONTINUE_DOOR" }
  | { type: "SELECT_TRAP"; trapId: TrapId }
  | { type: "TOGGLE_MONSTER"; monsterId: string }
  | { type: "START_COMBAT" }
  | { type: "SKIP_ROOM" }
  | { type: "REQUEST_SKIP_ROOM" }
  | { type: "CONFIRM_SKIP_ROOM" }
  | { type: "SELECT_COMBATANT"; combatantId: string }
  | { type: "CLOSE_COMBATANT" }
  | { type: "ADJUST_HP"; delta: number }
  | { type: "SET_HP"; value: number }
  | { type: "ADJUST_AC"; delta: number }
  | { type: "SET_AC"; value: number }
  | { type: "TOGGLE_STATUS"; status: StatusName }
  | { type: "SET_STATUS_TIMED"; status: StatusName; timed: boolean }
  | { type: "SET_MARKERS_DRAFT"; markers: CombatMarker[] }
  | { type: "ADVANCE_TURN" }
  | { type: "ACK_TURN_NOTICE" }
  | { type: "ACK_TRAP_NOTICE" }
  | { type: "CONFIRM_COMBATANT" }
  | { type: "ADVANCE_ROOM" }
  | { type: "END_DUNGEON" }
  | { type: "REQUEST_END_DUNGEON" }
  | { type: "CANCEL_CONFIRMATION" }
  | { type: "CONFIRM_END_DUNGEON" }
  | { type: "BACK_TO_HOME" }
  | { type: "BACK_TO_LOBBY" };

const screenFor = (screen: GamePhase | "home" | "cards"): AppState["ui"]["screen"] => screen;

export function gameReducer(state: AppState, action: GameAction): AppState {
  switch (action.type) {
    case "DIGITAL": {
      const event=action.event;
      if(event.kind==="start"){
        if(state.game || !event.heroes?.length)return state;
        const next=gameReducer({...state,selectedHeroIds:event.heroes},{type:"START_DUNGEON"});
        return {...next,game:{...next.game!,digitalAck:event.id}};
      }
      if(!state.game || state.game.currentRoom!==event.room || (state.game.digitalAck??0)>=event.id)return state;
      const next = { ...state, game: { ...state.game, digitalAck: event.id } };
      if (event.kind === "potion") {
        const ready = next;
        const game = ready.game;
        if (!game || ready.ui.screen !== "battle" || game.turnNotice || game.pendingTrapNotice ||
            !game.heldRewardIds?.includes(event.rewardId) || game.turn?.round !== event.round ||
            potionUser(game.turn, ready.combatants)?.id !== event.hero) return ready;
        const combatants = applyPotion(ready.combatants, game.turn, event);
        if (!combatants) return ready;
        return advanceTurnState({ ...ready, ui:{...ready.ui,selectedId:null,modalDraft:null}, combatants, game: { ...game,
          heldRewardIds: game.heldRewardIds.filter(id => id !== event.rewardId) } });
      }
      return gameReducer(next, { type: "SET_DOOR_ROLL", roll: event.roll! });
    }
    case "HYDRATE": {
      const saved = action.state;
      const uses = saved.game?.abilityUses;
      if (!saved.game || !uses?.echo) return saved;
      // Os contadores de partidas salvas usam o título completo da habilidade.
      const echo = { ...uses.echo };
      for (const [oldTitle, title] of [
        ["Riso Descontrolado · ação bônus · 2x por sala", "Riso Descontrolado · 2x por sala"],
        ["Solo Final · 1x por sala", "Solo Final · 2x por sala"],
      ]) {
        if (echo[oldTitle] === undefined) continue;
        echo[title] = Math.max(echo[title] ?? 0, echo[oldTitle]);
        delete echo[oldTitle];
      }
      return { ...saved, game: { ...saved.game, abilityUses: { ...uses, echo } } };
    }
    case "NEW_GAME": {
      const fresh = createInitialState();
      return { ...fresh, ui: { ...fresh.ui, screen: "lobby" } };
    }
    case "OPEN_HERO_SELECTION":
      return { ...state, ui: { ...state.ui, screen: screenFor("hero-selection") } };
    case "TOGGLE_HERO": {
      const isSelected = state.selectedHeroIds.includes(action.heroId);
      if (!isSelected && state.selectedHeroIds.length >= MAX_HEROES) return state;

      return {
        ...state,
        selectedHeroIds: isSelected
          ? state.selectedHeroIds.filter((id) => id !== action.heroId)
          : [...state.selectedHeroIds, action.heroId],
      };
    }
    case "CONFIRM_HEROES":
      return { ...state, ui: { ...state.ui, screen: "lobby" } };
    case "START_DUNGEON":
      return {
        ...state,
        ui: { ...state.ui, screen: "door-challenge" },
        threatBudget: undefined,
        game: {
          dungeonName: "Masmorra do Vale",
          phase: "door-challenge",
          doorChallenge: {},
          spentRewardIds: [],
          heldRewardIds: [],
          abilityUses: {},
          spentTrapIds: [],
          currentRoom: 1,
          heroes: heroCatalog.filter((hero) => state.selectedHeroIds.includes(hero.id)),
          monsters: [],
          combatants: [],
          completedRooms: [],
          roomOutcomes: {},
          heroProgress: Object.fromEntries(
            heroCatalog
              .filter((hero) => state.selectedHeroIds.includes(hero.id))
              .map((hero) => [hero.id, { hp: hero.hp, maxHp: hero.maxHp, statuses: [] }]),
          ),
          history: [{ type: "dungeon_started", room: 1, createdAt: new Date().toISOString() }],
        },
      };
    case "SET_DOOR_ROLL":
      if (state.ui.screen !== "door-challenge" || !state.game || state.game.currentRoom === BOSS_ROOM ||
        !Number.isInteger(action.roll) || action.roll < 1 || action.roll > 20) return state;
      return { ...state, roomTrap: undefined, game: { ...state.game, doorChallenge: { roll: action.roll } } };
    case "CLEAR_DOOR_ROLL":
      if (state.ui.screen !== "door-challenge" || !state.game) return state;
      return { ...state, roomTrap: undefined, game: { ...state.game, doorChallenge: {} } };
    case "TOGGLE_DOOR_REWARD": {
      const challenge = state.game?.doorChallenge;
      if (state.ui.screen !== "door-challenge" || !state.game || !challenge || !rewardDrawCount(challenge.roll)) return state;
      const spent = state.game.spentRewardIds ?? [];
      if (!availableRewards(spent).some((reward) => reward.id === action.rewardId)) return state;
      const selected = challenge.rewardIds ?? [];
      const rewardIds = selected.includes(action.rewardId) ? selected.filter((id) => id !== action.rewardId)
        : selected.length < requiredRewardCount(challenge.roll, spent) ? [...selected, action.rewardId] : selected;
      return { ...state, game: { ...state.game, doorChallenge: { ...challenge, rewardIds } } };
    }
    case "SELECT_SACRIFICE": {
      const challenge = state.game?.doorChallenge;
      if (state.ui.screen !== "door-challenge" || !state.game || challenge?.roll !== 1 ||
        !state.selectedHeroIds.includes(action.heroId) || (state.game.heroProgress[action.heroId]?.hp ?? 0) <= 0) return state;
      return { ...state, game: { ...state.game, doorChallenge: { ...challenge, sacrificeHeroId: action.heroId } } };
    }
    case "CONTINUE_DOOR": {
      if (state.ui.screen !== "door-challenge" || !state.game) return state;
      const game = state.game;
      const roll = game.doorChallenge?.roll;
      if (game.currentRoom !== BOSS_ROOM && !roll) return state;
      if (hasFreeTrap(roll) && !trapReady(state)) return state;
      if (roll === 1) {
        const heroId = game.doorChallenge?.sacrificeHeroId;
        if (!heroId || !state.selectedHeroIds.includes(heroId) || (game.heroProgress[heroId]?.hp ?? 0) <= 0) return state;
        const heroProgress = { ...game.heroProgress, [heroId]: { ...game.heroProgress[heroId], hp: 0 } };
        const alive = state.selectedHeroIds.some((id) => (heroProgress[id]?.hp ?? 0) > 0);
        if (!alive) return { ...state, ui: { ...state.ui, screen: "defeat" }, game: { ...game, heroProgress, phase: "defeat", lastDoorRoll: roll, doorChallenge: undefined } };
        return advanceRoom({ ...state, game: { ...game, heroProgress, lastDoorRoll: roll } }, "sacrifice");
      }
      let preparedGame = game;
      if (rewardDrawCount(roll) && game.currentRoom !== BOSS_ROOM) {
        const spent = game.spentRewardIds ?? [];
        const chosen = game.doorChallenge?.rewardIds ?? [];
        if (chosen.length !== requiredRewardCount(roll, spent) || new Set(chosen).size !== chosen.length ||
          chosen.some((id) => !availableRewards(spent).some((reward) => reward.id === id))) return state;
        preparedGame = { ...game, spentRewardIds: [...spent, ...chosen],
          heldRewardIds: [...(game.heldRewardIds ?? []), ...chosen], lastDoorRoll: roll };
        if (roll === 20) return advanceRoom({ ...state, game: preparedGame }, "treasure");
      }
      const budgets = threatBudgets(game.currentRoom, state.selectedHeroIds.length);
      const tier = roll === undefined ? null : doorThreatTier(roll);
      const budget = tier === null ? undefined : budgets[tier];
      const chosenTrap = hasFreeTrap(roll) && state.roomTrap && !game.spentTrapIds?.includes(state.roomTrap.id)
        ? state.roomTrap.id : undefined;
      return {
        ...state,
        ui: { ...state.ui, screen: "room-preparation" },
        threatBudget: budget ?? defaultThreatBudget(game.currentRoom, state.selectedHeroIds.length),
        roomTrap: chosenTrap ? { id: chosenTrap } : undefined,
        game: { ...preparedGame, phase: "room-preparation", doorChallenge: undefined, lastDoorRoll: roll,
          spentTrapIds: chosenTrap ? [...(game.spentTrapIds ?? []), chosenTrap] : game.spentTrapIds },
      };
    }
    case "CHANGE_ABILITY_USE": {
      if (state.ui.screen !== "battle" || !state.game || (action.delta !== 1 && action.delta !== -1)) return state;
      const unit = state.combatants.find((entry) => entry.id === action.combatantId);
      if (unit?.type === "hero" && roomLevel(state.game.currentRoom) === 1 &&
          getCardDetails(unit.name)?.groups.some(group => group.title.startsWith("Nível 2") &&
            group.abilities.some(ability => ability.name === action.abilityName))) return state;
      const limit = unit && abilityUseLimit(unit.name, action.abilityName);
      if (!limit) return state;
      const uses = state.game.abilityUses ?? {};
      const unitUses = uses[action.combatantId] ?? {};
      const used = changeAbilityUse(unitUses[action.abilityName] ?? 0, action.delta, limit);
      if(used===(unitUses[action.abilityName]??0))return state;
      return { ...state, game: { ...state.game, history:logBattle(state.game,unit.name+" · "+action.abilityName.split(" · ")[0]+" · "+(limit-used)+"/"+limit), abilityUses: { ...uses,
        [action.combatantId]: { ...unitUses, [action.abilityName]: used },
      } } };
    }
    case "USE_MANA_REWARD": {
      if (state.ui.screen !== "battle" || !state.game ||
        state.game.turnNotice || state.game.pendingTrapNotice || !potionUser(state.game.turn, state.combatants) ||
        !state.game.heldRewardIds?.includes("pocao-mana") || !action.choices.length) return state;
      const uses = { ...(state.game.abilityUses ?? {}) };
      const seen = new Set<string>();
      for (const choice of action.choices) {
        const unit = state.combatants.find((entry) => entry.id === choice.combatantId && entry.type === "hero");
        const used = uses[choice.combatantId]?.[choice.abilityName] ?? 0;
        if (!unit || seen.has(unit.id) || used < 1 || !abilityUseLimit(unit.name, choice.abilityName)) return state;
        seen.add(unit.id);
        uses[unit.id] = { ...uses[unit.id], [choice.abilityName]: used - 1 };
      }
      return advanceTurnState({ ...state, game: { ...state.game, abilityUses: uses,
        heldRewardIds: state.game.heldRewardIds.filter((id) => id !== "pocao-mana") } });
    }
    case "USE_REWARD":
      if (action.rewardId === "pocao-mana") return state;
      if (state.ui.screen !== "battle" || !state.game ||
        state.game.turnNotice || state.game.pendingTrapNotice || !potionUser(state.game.turn, state.combatants) ||
        !state.game.heldRewardIds?.includes(action.rewardId)) return state;
      return advanceTurnState({ ...state, game: { ...state.game, heldRewardIds: state.game.heldRewardIds.filter((id) => id !== action.rewardId) } });
    case "SELECT_TRAP": {
      if (state.ui.screen !== "door-challenge" || !state.game ||
        state.game.currentRoom === BOSS_ROOM || !hasFreeTrap(state.game.doorChallenge?.roll) || !trapById(action.trapId) ||
        state.game.spentTrapIds?.includes(action.trapId)) return state;
      if (state.roomTrap?.id === action.trapId) return state;
      return { ...state, roomTrap: { id: action.trapId } };
    }
    case "TOGGLE_MONSTER": {
      const isSelected = state.selectedMonsterIds.includes(action.monsterId);
      const selectionLimit = state.game?.currentRoom === BOSS_ROOM ? 1 : 3;
      if (!isSelected && state.selectedMonsterIds.length >= selectionLimit) return state;
      const room = state.game?.currentRoom ?? 1;
      if (room !== BOSS_ROOM && !isSelected) {
        const enemy = monsterCatalog.find((item) => item.id === action.monsterId);
        const spent = monsterCatalog.filter((item) => state.selectedMonsterIds.includes(item.id)).reduce((sum, item) => sum + (item.threat ?? 0), 0);
        if (!enemy || spent + (enemy.threat ?? 0) > (state.threatBudget ?? defaultThreatBudget(room, state.selectedHeroIds.length))) return state;
      }
      return {
        ...state,
        selectedMonsterIds: isSelected
          ? state.selectedMonsterIds.filter((id) => id !== action.monsterId)
          : [...state.selectedMonsterIds, action.monsterId],
      };
    }
    case "START_COMBAT": {
      if (state.ui.screen === "battle" || !state.game) return state;
      const heroProgress = { ...(state.game?.heroProgress ?? {}) };
      const heroes = heroCatalog.filter((hero) => state.selectedHeroIds.includes(hero.id));
      const enemies = (state.game?.currentRoom === BOSS_ROOM ? bossCatalog : monsterCatalog).filter(
        (enemy) => state.selectedMonsterIds.includes(enemy.id),
      );
      const combatants = [...heroes, ...enemies]
        .sort((a, b) => b.initiative - a.initiative)
        .map((unit) => ({
          id: unit.id,
          name: unit.name,
          type: unit.type,
          hp: unit.type === "hero" ? (heroProgress[unit.id]?.hp ?? unit.hp) : unit.hp,
          maxHp: unit.maxHp,
          ac: unit.ac,
          baseAc: unit.ac,
          initiative: unit.initiative,
          ...(unit.type !== "hero" && unit.damage ? { damage: unit.damage } : {}),
          statuses: unit.type === "hero" ? (heroProgress[unit.id]?.statuses ?? []) : [],
          ...(unit.type === "hero" ? { className: unit.className, race: unit.race } : {}),
        }));
      const defeated = !combatants.some((unit) => unit.type === "hero" && unit.hp > 0);
      const phase = defeated ? "defeat" : "battle";
      const firstTurn = combatants.find((unit) => unit.hp > 0)
        ? { combatantId: combatants.find((unit) => unit.hp > 0)!.id, round: 1 } : undefined;
      return {
        ...state,
        ui: { ...state.ui, screen: phase },
        game: state.game
          ? { ...state.game, phase, heroProgress, monsters: enemies, combatants,
              resolvedTrapHeroes: [], turn: firstTurn, turnNotice: turnChangeNotice(combatants, combatants, firstTurn),
              pendingTrapNotice: !defeated && state.roomTrap ? state.roomTrap.id : undefined }
          : state.game,
        combatants,
      };
    }
    case "SKIP_ROOM":
      if (state.game?.currentRoom === BOSS_ROOM) return state;
      return advanceRoom(state, "treasure");
    case "REQUEST_SKIP_ROOM":
      if (state.game?.currentRoom === BOSS_ROOM) return state;
      return {
        ...state,
        ui: {
          ...state.ui,
          confirmation: {
            title: "Sala vencida",
            message: "Os heróis vão avançar sem lutar. A sala atual será marcada como concluída.",
            confirmText: "Avançar",
            cancelText: "Cancelar",
            confirmAction: "CONFIRM_SKIP_ROOM",
          },
        },
      };
    case "CONFIRM_SKIP_ROOM":
      if (state.ui.screen === "door-challenge" || state.game?.currentRoom === BOSS_ROOM) return state;
      return advanceRoom({ ...state, ui: { ...state.ui, confirmation: null } }, "treasure");
    case "SELECT_COMBATANT": {
      const combatant = state.combatants.find((entry) => entry.id === action.combatantId);
      if (!combatant) return state;
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedId: action.combatantId,
          modalDraft: {
            id: combatant.id,
            hp: combatant.hp,
            ac: combatant.ac,
            statuses: [...combatant.statuses],
            initialStatuses: [...combatant.statuses],
            timedStatuses: combatant.statuses.filter((status) => combatant.statusExpiry?.[status] !== null &&
              (combatant.statusExpiry?.[status] !== undefined || expiresByDefault(status))),
            markers: [...(combatant.markers ?? [])],
          },
        },
      };
    }
    case "CLOSE_COMBATANT":
      return { ...state,ui:{...state.ui,selectedId:null,modalDraft:null} };
    case "ADJUST_HP":
      return updateModalDraft(state, (draft, combatant) => ({
        ...draft,
        hp: clamp(draft.hp + action.delta, 0, combatant.maxHp),
      }));
    case "SET_HP":
      return updateModalDraft(state, (draft, combatant) => ({
        ...draft,
        hp: clamp(action.value, 0, combatant.maxHp),
      }));
    case "ADJUST_AC":
      return updateModalDraft(state, (draft) => ({ ...draft, ac: draft.ac + action.delta }));
    case "SET_AC":
      return updateModalDraft(state, (draft) => ({ ...draft, ac: action.value }));
    case "TOGGLE_STATUS":
      if (action.status === "Atordoado" && !state.ui.modalDraft?.statuses.includes(action.status) &&
          state.combatants.some(unit => unit.id === state.ui.selectedId && unit.type === "boss")) return state;
      return updateModalDraft(state, (draft) => {
        const removing = draft.statuses.includes(action.status);
        return { ...draft,
          statuses: removing ? draft.statuses.filter((status) => status !== action.status) : [...draft.statuses, action.status],
          renewedStatuses: removing ? (draft.renewedStatuses ?? []).filter((status) => status !== action.status)
            : [...(draft.renewedStatuses ?? []), action.status],
          timedStatuses: removing ? (draft.timedStatuses ?? []).filter((status) => status !== action.status)
            : [...(draft.timedStatuses ?? []), ...(expiresByDefault(action.status) ? [action.status] : [])],
        };
      });
    case "SET_STATUS_TIMED":
      return updateModalDraft(state, (draft) => ({ ...draft, timedStatuses: action.timed
        ? [...new Set([...(draft.timedStatuses ?? []), action.status])]
        : (draft.timedStatuses ?? []).filter((status) => status !== action.status) }));
    case "SET_MARKERS_DRAFT":
      return updateModalDraft(state, (draft) => ({ ...draft, markers: action.markers }));
    case "ADVANCE_TURN": {
      if (state.ui.screen !== "battle" || !state.game || state.game.turnNotice || state.game.pendingTrapNotice) return state;
      return advanceTurnState(state);
    }
    case "ACK_TURN_NOTICE": {
      if (!state.game?.turnNotice) return state;
      const currentId = state.game.turn?.combatantId;
      const skipsTurn = state.game.turnNotice.entries.some((entry) => entry.kind === "stunned" && entry.combatantId === currentId);
      if (skipsTurn) return advanceTurnState(state, currentId);
      return { ...state, game: { ...state.game, turnNotice: undefined } };
    }
    case "TRAP_RESULTS": {
      const game = state.game;
      const trap = trapById(action.trap);
      if (!trap || game?.digitalAck === undefined || game.currentRoom !== action.room ||
          game.pendingTrapNotice !== trap.id || game.phase !== "battle") return state;
      const resolved = new Set(game.resolvedTrapHeroes);
      const originalSize = resolved.size;
      const heroProgress = { ...game.heroProgress };
      const combatants = state.combatants.map(unit => {
        const save = action.saves[unit.id];
        if (unit.type !== "hero" || unit.hp <= 0 || !save || resolved.has(unit.id)) return unit;
        const failed = save < trap.dc;
        const hit = failed && trap.damageDie ? action.rolls.find(roll =>
          roll.room === action.room && roll.who === unit.id && roll.label === "Pitfall") : undefined;
        if (failed && trap.damageDie && !hit) return unit;
        resolved.add(unit.id);
        if (!failed) return unit;
        const hp = Math.max(0, unit.hp - (hit?.total ?? 0));
        const statuses = [...new Set([...unit.statuses, ...trap.statuses])];
        const statusExpiry = { ...unit.statusExpiry };
        for (const status of trap.statuses) {
          if (statusExpiry[status] !== null) statusExpiry[status] = nextTargetTurnRound(game.turn, state.combatants, unit.id);
        }
        heroProgress[unit.id] = { hp, maxHp: unit.maxHp, statuses };
        return { ...unit, hp, statuses, statusExpiry };
      });
      if (resolved.size === originalSize) return state;
      const defeated = !combatants.some(unit => unit.type === "hero" && unit.hp > 0);
      const phase = defeated ? "defeat" : "battle";
      const first = combatants.find(unit => unit.hp > 0);
      const turn = first && !defeated ? { combatantId: first.id, round: 1 } : undefined;
      return { ...state, combatants, ui: { ...state.ui, screen: phase },
        game: { ...game, combatants, heroProgress, phase, turn, resolvedTrapHeroes: [...resolved],
          pendingTrapNotice: defeated ? undefined : trap.id, turnNotice: turnChangeNotice(combatants, combatants, turn) } };
    }
    case "ACK_TRAP_NOTICE":
      return state.game?.pendingTrapNotice ? { ...state, game: { ...state.game, pendingTrapNotice: undefined } } : state;
    case "CONFIRM_COMBATANT":
      return commitModalDraft(state);
    case "ADVANCE_ROOM":
      if (state.ui.screen === "door-challenge" || state.game?.currentRoom === BOSS_ROOM) return state;
      return advanceRoom(state, "battle");
    case "END_DUNGEON":
      return {
        ...state,
        ui: { ...state.ui, screen: "home", selectedId: null },
        game: null,
        selectedHeroIds: [],
        selectedMonsterIds: [],
        threatBudget: undefined,
        combatants: [],
      };
    case "REQUEST_END_DUNGEON":
      return {
        ...state,
        ui: {
          ...state.ui,
          confirmation: {
            title: "Encerrar Dungeon",
            message:
              "Tem certeza que deseja encerrar esta dungeon? O progresso atual será perdido.",
            confirmText: "Encerrar",
            cancelText: "Continuar",
            confirmAction: "CONFIRM_END_DUNGEON",
          },
        },
      };
    case "CANCEL_CONFIRMATION":
      return { ...state, ui: { ...state.ui, confirmation: null } };
    case "CONFIRM_END_DUNGEON":
      return {
        ...state,
        ui: { ...state.ui, confirmation: null, screen: "home" },
        game: null,
        selectedHeroIds: [],
        selectedMonsterIds: [],
        threatBudget: undefined,
        combatants: [],
      };
    case "BACK_TO_HOME":
      return { ...state, ui: { ...state.ui, screen: "home" }, game: null };
    case "BACK_TO_LOBBY":
      return { ...state, ui: { ...state.ui, screen: "lobby" } };
    default:
      return state;
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function updateModalDraft(
  state: AppState,
  update: (
    draft: NonNullable<AppState["ui"]["modalDraft"]>,
    combatant: AppState["combatants"][number],
  ) => NonNullable<AppState["ui"]["modalDraft"]>,
): AppState {
  const draft = state.ui.modalDraft;
  const combatant = state.combatants.find((entry) => entry.id === state.ui.selectedId);
  if (!draft || !combatant) return state;
  return { ...state, ui: { ...state.ui, modalDraft: update(draft, combatant) } };
}

function advanceTurnState(state: AppState, skippedStunnedId?: string): AppState {
  if (!state.game) return state;
  const next = advanceBattleTurn(state.game.turn, state.combatants);
  const notice = turnChangeNotice(state.combatants, next.units, next.turn);
  // O aviso de turno perdido já explica a saída de Atordoado nesse turno.
  const entries = notice?.entries.filter((entry) => !(entry.combatantId === skippedStunnedId &&
    entry.kind === "expired" && entry.status === "Atordoado"));
  const turnNotice = notice && entries?.length ? { ...notice, entries } : undefined;
  const heroProgress = { ...state.game.heroProgress };
  next.units.filter((unit) => unit.type === "hero").forEach((unit) => {
    heroProgress[unit.id] = { hp: unit.hp, maxHp: unit.maxHp, statuses: unit.statuses };
  });
  return { ...state, combatants: next.units,
    game: { ...state.game, history:logBattle(state.game,(state.combatants.find(c=>c.id===state.game?.turn?.combatantId)?.name??"Combatente")+" encerrou o turno"), combatants: next.units, heroProgress, turn: next.turn, turnNotice } };
}

function commitModalDraft(state: AppState): AppState {
  const draft = state.ui.modalDraft;
  if (!draft || !state.combatants.some(c=>c.id===draft.id)) return state;
  const combatants = state.combatants.map((combatant) =>
    combatant.id === draft.id
      ? { ...combatant, hp: draft.hp, ac: draft.ac, statuses: draft.statuses,
          statusExpiry: Object.fromEntries(draft.statuses.map((status) => [status,
            draft.timedStatuses?.includes(status)
              ? (!draft.renewedStatuses?.includes(status) && combatant.statuses.includes(status) && typeof combatant.statusExpiry?.[status] === "number"
                ? combatant.statusExpiry[status] : nextTargetTurnRound(state.game?.turn, state.combatants, combatant.id))
              : null,
          ])),
          markers: draft.markers ?? [] }
      : combatant,
  );
  const heroProgress = { ...(state.game?.heroProgress ?? {}) };
  const hero = combatants.find(
    (combatant) => combatant.id === draft.id && combatant.type === "hero",
  );
  if (hero) heroProgress[hero.id] = { hp: hero.hp, maxHp: hero.maxHp, statuses: hero.statuses };
  const heroesAlive = combatants.some((combatant) => combatant.type === "hero" && combatant.hp > 0);
  const enemiesAlive = combatants.some(
    (combatant) => combatant.type !== "hero" && combatant.hp > 0,
  );
  const phase = !heroesAlive
    ? "defeat"
    : !enemiesAlive && state.game?.currentRoom === BOSS_ROOM
      ? "victory"
      : state.ui.screen;
  const currentId = state.game?.turn?.combatantId;
  const newlyStunned = draft.id === currentId && draft.statuses.includes("Atordoado") &&
    !(draft.initialStatuses ?? state.combatants.find((unit) => unit.id === currentId)?.statuses ?? []).includes("Atordoado");
  return {
    ...state,
    combatants,
    ui: { ...state.ui, selectedId: null, modalDraft: null, screen: phase },
    game: state.game
      ? {
          ...state.game,
          combatants,
          heroProgress,
          history: logBattle(state.game, editSummary(state.combatants.find(c=>c.id===draft.id)!,combatants.find(c=>c.id===draft.id)!)),
          turnNotice: phase === "battle" && newlyStunned
            ? turnChangeNotice(combatants, combatants, state.game.turn) : state.game.turnNotice,
          phase: phase === "victory" || phase === "defeat" ? phase : state.game.phase,
        }
      : state.game,
  };
}

function advanceRoom(state: AppState, outcome: "battle" | "treasure" | "sacrifice"): AppState {
  if (!state.game) return state;
  const room = state.game.currentRoom;
  if (room >= ROOM_COUNT) return state;
  return {
    ...state,
    ui: { ...state.ui, screen: "door-challenge", selectedId: null, confirmation: null },
    selectedMonsterIds: [],
    threatBudget: undefined,
    roomTrap: undefined,
    combatants: [],
    game: {
      ...state.game,
      heroProgress: Object.fromEntries(Object.entries(state.game.heroProgress).map(
        ([id, progress]) => [id, { ...progress, statuses: [] }],
      )),
      phase: "door-challenge",
      abilityUses: {},
      turn: undefined,
      turnNotice: undefined,
      pendingTrapNotice: undefined,
      doorChallenge: {},
      currentRoom: Math.min(room + 1, ROOM_COUNT),
      completedRooms: [...state.game.completedRooms, room],
      roomOutcomes: { ...state.game.roomOutcomes, [room]: outcome },
    },
  };
}
