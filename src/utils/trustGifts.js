// Earning a trainer's trust with keepsakes (Hans, 2026-12-25). Rules only; the
// list is data/trustGifts.js. The engine decides every find and every gift.
import { TRUST_GIFTS } from '../data/trustGifts';
import { TRAINING_EXPERTS, getTrainerConfig } from '../data/downtimeMerchants';
import { SEARCH_SKILLS, isSearchAction } from '../data/payouts';

export const ROAD_KEEPSAKE_CHANCE = 0.35;

const entries = Object.entries(TRUST_GIFTS).flatMap(([trainer, [first, second]]) =>
  [first, second].map(([item, adventureId], i) => ({ item, adventureId, trainer, home: i === 0 })));
const homeOf = Object.fromEntries(entries.filter(e => e.home).map(e => [e.trainer, e.adventureId]));
// Legacy trainer names in old saves share their successor's gifts.
const ALIASES = { 'Arena Quartermaster': 'Savax the Locker-Keeper', Silas: 'Crypt-keeper Silas', Thomas: 'Elder Thomas' };
const known = (name) => (TRUST_GIFTS[name] ? name : ALIASES[name] || null);

export const isTrustGiftTrainer = (name) => !!known(name) && !!TRAINING_EXPERTS[name];
/** Tavern talk: hints about the trainers who live in this adventure's town. */
export const townHints = (adventureId) => Object.keys(homeOf).filter(name => homeOf[name] === adventureId).map(giftHint);
export const giftHint = (name) => TRUST_GIFTS[known(name)]?.[2] || '';

/** Standing one keepsake earns: two are enough for any trainer who starts neutral. */
export const keepsakeStanding = (name) => Math.max(5, Math.ceil(Math.abs(getTrainerConfig(name)?.reqReputation ?? 10) / 2));

export const lovesGift = (name, item) => entries.some(e => e.item === item && e.trainer === known(name));

const found = (character) => character?.progression?.keepsakesFound || [];

/** The keepsake a successful search turns up, or null: one to a place, each only once. */
export function claimKeepsake(character, { adventureId, skillId, success, actionText, location }) {
  if (!success || !SEARCH_SKILLS.includes(skillId) || !isSearchAction(actionText)) return null;
  const place = `${adventureId}:${String(location || '').trim().toLowerCase()}`;
  if ((character?.progression?.keepsakePlaces || []).includes(place)) return null;
  // The adventure's own trainers come first, so theirs are the easiest to find.
  const left = entries.filter(e => e.adventureId === adventureId && !found(character).includes(e.item)).sort((a, b) => b.home - a.home);
  return left.length ? { item: left[0].item, place } : null;
}

/** A keepsake missed earlier, found on the road, for a trainer the player can already visit. */
export function roadKeepsake(character, rng = Math.random) {
  const done = character?.completed_adventures || [];
  const left = entries.filter(e => done.includes(homeOf[e.trainer]) && !found(character).includes(e.item));
  if (!left.length || rng() >= ROAD_KEEPSAKE_CHANCE) return null;
  return { item: left[Math.floor(rng() * left.length) % left.length].item, place: null };
}

export function applyKeepsake(character, find) {
  if (!find || found(character).includes(find.item)) return character;
  const p = character.progression || {};
  return {
    ...character,
    inventory: [...(character.inventory || []), find.item],
    progression: {
      ...p,
      keepsakesFound: [...found(character), find.item],
      ...(find.place ? { keepsakePlaces: [...(p.keepsakePlaces || []), find.place] } : {}),
    },
  };
}

/** One friendly chat per trader per game day. */
export const canChatToday = (character, name) => character?.localEconomy?.chatDays?.[name] !== (character?.stats?.day || 1);
export const recordChat = (character, name) => ({
  ...character,
  localEconomy: { ...(character.localEconomy || {}), chatDays: { ...(character.localEconomy?.chatDays || {}), [name]: character.stats?.day || 1 } },
});
