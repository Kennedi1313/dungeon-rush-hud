import { rewardCatalog } from "../data/rewards";

export function rewardDrawCount(roll?: number) {
  return roll === 18 || roll === 19 ? 1 : roll === 20 ? 2 : 0;
}

export function availableRewards(spent: string[] = []) {
  return rewardCatalog.filter((reward) => !spent.includes(reward.id));
}

export function requiredRewardCount(roll: number | undefined, spent: string[] = []) {
  return Math.min(rewardDrawCount(roll), availableRewards(spent).length);
}
