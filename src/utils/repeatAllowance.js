// How many patrols or arena bouts are left. Completing an adventure replaces
// the allowance and unused tries never bank. With the whole campaign finished
// no adventure is left to do that, so the allowance comes back by the calendar
// instead: REFILL_DAYS game days after its first use (Hans 2026-12-26).
import { ADVENTURES_LIST } from '../data/adventures';

export const REFILL_DAYS = 7;

export const isCampaignFinished = (character) => {
  const done = new Set(character?.completed_adventures || []);
  return ADVENTURES_LIST.every(a => done.has(a.id));
};

/** `key` names the saved counter in progression: { completions, used, since }. */
export function getAllowance(character, key, limitFor) {
  const completions = new Set(character?.completed_adventures || []).size;
  const limit = limitFor(completions);
  const today = character?.stats?.day ?? 1;
  const saved = character?.progression?.[key];
  const weekly = isCampaignFinished(character);
  let used = saved?.completions === completions ? Math.max(0, saved.used || 0) : 0;
  let since = used ? saved.since ?? null : null;
  // A counter from before this rule has no day on it; it refills at once.
  if (weekly && used && (since === null || today >= since + REFILL_DAYS)) { used = 0; since = null; }
  return {
    completions, limit, used, remaining: Math.max(0, limit - used), weekly,
    // Days until the refill; null when only an adventure (or nothing) brings one.
    refillInDays: weekly && used ? since + REFILL_DAYS - today : null,
    since,
  };
}

/** The counter to save once one more try has been used. */
export const spendAllowance = (character, { completions, used, since }) => ({
  completions, used: used + 1, since: since ?? character?.stats?.day ?? 1,
});

/** What brings the next tries, for the player. */
export const refillText = ({ weekly, refillInDays }) => {
  if (!weekly) return 'Complete an adventure to reset.';
  return refillInDays === null
    ? `They refill every ${REFILL_DAYS} days.`
    : `They refill in ${refillInDays} day${refillInDays === 1 ? '' : 's'}.`;
};
