// Bets (Hans, 2026-12-25). The GM may only ACCEPT a bet the player offered; it
// never decides who won, so nobody can talk it into a payout. The engine holds
// the stake, and the player's own dice settle it:
//   - a bet on a fight is won if the foe is slain and lost if the player falls;
//     if the fight ends another way, more good rolls than bad wins, a tie returns
//     the stake;
//   - any other bet is the first to two good or two bad rolls.
// One bet per adventure, first run only, and the house limits the stake.
import { completionPayoutCp, formatCoin } from '../data/payouts';

const ROLLS_TO_SETTLE = 2;
const LEVEL_CAP = 18; // the payout curve is defined for 18 adventures
const BET_RE = /\b(?:bets?|betting|wagers?|wagering|stakes?|staking|gambl(?:e|es|ing))\b/i;
const UNIT_CP = { gp: 100, sp: 10, cp: 1 };

/** The most a player may stake: half an adventure's payout at their level. */
export const wagerLimitCp = (level) => Math.round(completionPayoutCp(Math.min(LEVEL_CAP, level || 1)) / 2);

const purse = (c = {}) => (c.gp ?? c.gold ?? 0) * 100 + (c.sp || 0) * 10 + (c.cp || 0);
const withCoin = (character, delta) => {
  const total = Math.max(0, purse(character.currency) + delta);
  const gp = Math.floor(total / 100);
  return { ...character, currency: { ...character.currency, gp, gold: gp, sp: Math.floor((total % 100) / 10), cp: total % 10 } };
};
const store = (character, adventureId, wager) => ({
  ...character,
  progression: { ...character.progression, wagers: { ...(character.progression?.wagers || {}), [adventureId]: wager } },
});

export const wagerFor = (character, adventureId) => character?.progression?.wagers?.[adventureId] || null;
export const openWager = (character, adventureId) => {
  const wager = wagerFor(character, adventureId);
  return wager?.status === 'open' ? wager : null;
};

const words = (m) => String(m?.content || '').replace(/\[[^\]]*\]/g, ' ');
/** Did the player themselves offer a bet in their last two messages? */
export const offeredBet = (history) => (history || []).filter((m) => m.role === 'user').slice(-2).some((m) => BET_RE.test(words(m)));

/** The bet a GM reply accepts, as { stakeCp, on }, or null when the rules forbid it. */
export function acceptedWager(character, adventureId, { amount, unit = 'gp', on = '' }, { history, inFight = false } = {}) {
  if (!adventureId || wagerFor(character, adventureId) || !offeredBet(history)) return null;
  if ((character.completed_adventures || []).includes(adventureId)) return null;
  const stakeCp = Math.min(Math.abs(Number(amount) || 0) * (UNIT_CP[unit] || 100), wagerLimitCp(character.stats?.level), purse(character.currency));
  if (!(stakeCp > 0)) return null;
  return { stakeCp, on: String(on).trim().slice(0, 80), inFight, good: 0, bad: 0, status: 'open' };
}

export const placeWager = (character, adventureId, wager) =>
  (wagerFor(character, adventureId) ? character : store(withCoin(character, -wager.stakeCp), adventureId, wager));

/** Count one engine roll. Easy (novice) checks prove nothing and do not count. */
export function countRoll(wager, entry) {
  if (wager?.status !== 'open') return wager;
  const good = entry.type === 'combat_attack' ? entry.hit : entry.success;
  if (typeof good !== 'boolean' || !['skill_check', 'combat_attack', 'combat_defense'].includes(entry.type)) return wager;
  if (entry.type === 'skill_check' && entry.difficulty === 'novice') return wager;
  const fight = wager.inFight || entry.type !== 'skill_check';
  return { ...wager, inFight: fight, [good ? 'good' : 'bad']: wager[good ? 'good' : 'bad'] + 1 };
}

const byRolls = ({ good, bad }) => (good === bad ? 'returned' : good > bad ? 'won' : 'lost');

/** 'won', 'lost', 'returned', or null while the bet is undecided. */
export function wagerVerdict(wager, { foeSlain = false, playerDown = false, fightOver = false, adventureOver = false } = {}) {
  if (wager?.status !== 'open') return null;
  if (playerDown) return 'lost';
  if (wager.inFight && foeSlain) return 'won';
  if (adventureOver || (wager.inFight && fightOver)) return byRolls(wager);
  if (!wager.inFight && Math.max(wager.good, wager.bad) >= ROLLS_TO_SETTLE) return byRolls(wager);
  return null;
}

/** The same count, applied to the bet stored on the character. */
export function countRollOn(character, adventureId, entry) {
  const wager = openWager(character, adventureId);
  const next = countRoll(wager, entry);
  return next === wager ? character : store(character, adventureId, next);
}

/** Pay a verdict once; a bet already settled changes nothing. */
export function settleWager(character, adventureId, verdict) {
  const wager = openWager(character, adventureId);
  if (!wager || !verdict) return character;
  const back = verdict === 'won' ? wager.stakeCp * 2 : verdict === 'returned' ? wager.stakeCp : 0;
  return store(withCoin(character, back), adventureId, { ...wager, status: verdict });
}

export const placedNote = (wager) => `[Bet Placed: ${formatCoin(wager.stakeCp)}${wager.on ? ` on ${wager.on}` : ''}. Your own rolls decide it.]`;
export const settledNote = (wager, verdict) => ({
  won: `[Bet Won: your stake of ${formatCoin(wager.stakeCp)} comes back with ${formatCoin(wager.stakeCp)} on top.]`,
  lost: `[Bet Lost: your stake of ${formatCoin(wager.stakeCp)} is gone.]`,
  returned: `[Bet Returned: nobody won, so your ${formatCoin(wager.stakeCp)} comes back.]`,
}[verdict]);

/** What the GM is told about betting this turn; sent, never stored or shown. */
export function wagerReminder(character, adventureId, history) {
  if (!adventureId) return '';
  const wager = wagerFor(character, adventureId);
  if (wager?.status === 'open') {
    return `[Engine: a bet of ${formatCoin(wager.stakeCp)}${wager.on ? ` on ${wager.on}` : ''} is open. The engine holds the stake and settles it by the player's rolls. Do not say who won it, and never charge or pay for it.]`;
  }
  if (!offeredBet(history)) return '';
  if (wager || (character?.completed_adventures || []).includes(adventureId)) {
    return '[Engine: no more bets for coin in this adventure. If the player offers one, have it politely turned down, and charge nothing.]';
  }
  return `[Engine: if the player is offering a bet for coin and someone accepts it now, include [wager: N gp | what it is on]. The house limit is ${formatCoin(wagerLimitCp(character?.stats?.level))}. Never use [currency] or [remove_gold] for a bet, and never decide or announce who wins it: the engine does.]`;
}
