// @ts-nocheck
/** Decayed win/loss/revenue. Priors stand in until a member has a record. */

export const HALF_LIFE_DAYS = 90;
export const PRIOR_STRENGTH = 4;
export const PRIOR_SCALE = 5;
export const LEAD_BONUS = 1.5;
export const OUTCOME_SCALE = 20;
export const REVENUE_CAP = 2.5;
export const MIN_PRIOR = 0.34;

export function decayWeight(at, now = Date.now()) {
  const then = new Date(at).getTime();
  if (!Number.isFinite(then)) return 1;
  const ageDays = Math.max(0, (now - then) / 86400000);
  return 0.5 ** (ageDays / HALF_LIFE_DAYS);
}

export function emptyStats() {
  return {
    wins: 0,
    losses: 0,
    revenue: 0,
    decayedWins: 0,
    decayedLosses: 0,
    decayedRevenue: 0,
    trials: 0,
  };
}

function round(n) {
  return Math.round(Number(n) * 100) / 100;
}

/**
 * taskType null totals every task type for that member.
 * Outcomes with no task type are ignored when a type is requested,
 * and included in the member total.
 */
export function statsFor(outcomes, memberId, taskType, now = Date.now()) {
  const stats = emptyStats();
  for (const outcome of outcomes || []) {
    const members = outcome.members || outcome.skills || [];
    if (!members.includes(memberId)) continue;
    const types = outcome.taskTypes || outcome.intents || [];
    if (taskType) {
      if (!types.includes(taskType)) continue;
    }
    const weight = decayWeight(outcome.at, now);
    const revenue = Number(outcome.revenue) || 0;
    if (outcome.win) {
      stats.wins += 1;
      stats.decayedWins += weight;
    } else {
      stats.losses += 1;
      stats.decayedLosses += weight;
    }
    stats.revenue += revenue;
    stats.decayedRevenue += weight * revenue;
  }
  stats.trials = stats.wins + stats.losses;
  stats.decayedWins = round(stats.decayedWins);
  stats.decayedLosses = round(stats.decayedLosses);
  stats.decayedRevenue = round(stats.decayedRevenue);
  stats.revenue = round(stats.revenue);
  return stats;
}

/**
 * Cold start uses fit (triggers, prior, playbook lead).
 * Each decayed outcome pulls the score toward the win rate,
 * so a member who keeps missing this task type loses the seat.
 */
export function blendScore(fit, stats, prior) {
  const decayedTrials = (stats?.decayedWins || 0) + (stats?.decayedLosses || 0);
  if (decayedTrials <= 0) return fit;
  const priorRate = prior >= MIN_PRIOR ? prior : 0.5;
  const winRate = (stats.decayedWins + priorRate * PRIOR_STRENGTH) / (decayedTrials + PRIOR_STRENGTH);
  const revenuePoints = Math.min(REVENUE_CAP, Math.log10((stats.decayedRevenue || 0) + 1));
  const outcome = winRate * OUTCOME_SCALE + revenuePoints;
  const confidence = decayedTrials / (decayedTrials + PRIOR_STRENGTH);
  return (1 - confidence) * fit + confidence * outcome;
}

export function formatRecord(stats) {
  if (!stats || !stats.trials) return "Record: no outcomes yet.";
  const rate = Math.round((stats.wins / stats.trials) * 100);
  const money = stats.revenue ? `, $${Math.round(stats.revenue)} collected` : "";
  const faded =
    stats.decayedWins + stats.decayedLosses < stats.trials - 0.05
      ? " Older results count less."
      : "";
  return `Record: ${stats.wins}W-${stats.losses}L (${rate}%${money}).${faded}`;
}

export function winRate(stats) {
  if (!stats?.trials) return null;
  return stats.wins / stats.trials;
}
