import { COMPANIONS } from '../data/companions';

// The most one GM reply may do to the hero directly. The engine decides healing,
// costs and recovery; the prompt only offers the GM traps worth [damage: 1] to
// [damage: 3]. Before the 2026-12-25 audit these tags took any number, so one odd
// reply could kill, fully heal or refill a hero.
export const GM_LIMITS = { damage: 6, heal: 6, spellPoints: 1, fatigue: 10, roleplay: 1, morality: 10 };

const clamp = (n, low, high) => Math.max(low, Math.min(high, Number.isFinite(n) ? n : 0));

/** A total from the reply's tags, limited to what the GM may do. Costs to the player's SP are not limited. */
export const limitGm = {
  heal: (n) => clamp(n, 0, GM_LIMITS.heal),
  spellPoints: (n) => clamp(n, -Infinity, GM_LIMITS.spellPoints),
  fatigue: (n) => clamp(n, -GM_LIMITS.fatigue, GM_LIMITS.fatigue),
  roleplay: (n) => clamp(n, -GM_LIMITS.roleplay, GM_LIMITS.roleplay),
  morality: (n) => clamp(n, -GM_LIMITS.morality, GM_LIMITS.morality),
};

/** "Torch x3" as three names. No reply takes more than the pack holds, so "x999999999" cannot freeze the page. */
export function expandItemCounts(items, max) {
  return items.flatMap((item) => {
    const counted = item.match(/^(.*?)\s*[x*]\s*(\d+)$/i);
    return counted ? Array(Math.min(Number(counted[2]), max)).fill(counted[1].trim()) : [item];
  });
}

/** Only the documented tag finishes an adventure; "[milestone: act_two]" once did too. */
export const isCompletionMilestone = (name) => /^(?:(?:adventure|quest)[\s_-]*)?completed?$/i.test(name.trim());

/** The id of an authored companion given by id or name, or null: invented ones would add carrying room. */
export function companionIdFrom(text) {
  const wanted = text.trim().toLowerCase();
  return COMPANIONS.find((c) => c.id === wanted.replace(/[\s-]+/g, '_') || c.name.toLowerCase() === wanted)?.id ?? null;
}

const roomKey = (name) => name.toLowerCase().replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '');

/** The adventure's own name for a room the GM names, or null if it has no such room: that once left the hero off the map. */
export function roomFrom(rooms, text) {
  return rooms.find((room) => roomKey(room) === roomKey(text)) ?? null;
}
