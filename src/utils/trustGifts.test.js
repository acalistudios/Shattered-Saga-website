import { describe, it, expect } from 'vitest';
import { TRUST_GIFTS } from '../data/trustGifts';
import { TRAINING_EXPERTS } from '../data/downtimeMerchants';
import { ADVENTURES_LIST } from '../data/adventures';
import { applyKeepsake, canChatToday, claimKeepsake, isTrustGiftTrainer, keepsakeStanding, lovesGift, recordChat, roadKeepsake } from './trustGifts';

const hero = (over = {}) => ({ inventory: [], progression: {}, stats: { day: 3 }, completed_adventures: [], ...over });
const search = { adventureId: 'ashveil_keep', skillId: 'perception', success: true, actionText: 'I search the shelves', location: 'Great Hall' };

describe('trust gifts', () => {
  it('gives every trainer two unique keepsakes from real adventures', () => {
    for (const name of Object.keys(TRAINING_EXPERTS)) expect(isTrustGiftTrainer(name), name).toBe(true);
    const all = Object.values(TRUST_GIFTS).flatMap(([a, b]) => [a, b]);
    expect(new Set(all.map(([item]) => item)).size).toBe(all.length);
    const ids = new Set(ADVENTURES_LIST.map(a => a.id));
    const questItems = new Set(ADVENTURES_LIST.flatMap(a => a.items || []));
    for (const [item, adventureId] of all) { expect(ids.has(adventureId), item).toBe(true); expect(questItems.has(item), item).toBe(false); }
  });
  it('two keepsakes are enough to be taught', () => {
    for (const [name, { reqReputation }] of Object.entries(TRAINING_EXPERTS)) expect(2 * keepsakeStanding(name)).toBeGreaterThanOrEqual(Math.abs(reqReputation));
  });
  it('is loved only by its own trainer', () => {
    expect(lovesGift('Breka', 'Clan Forge Token')).toBe(true);
    expect(lovesGift('Krag', 'Clan Forge Token')).toBe(false);
    expect(lovesGift('Breka', 'Halberd')).toBe(false);
    expect(lovesGift('Silas', 'Rubbing of the First Rune')).toBe(true);
  });
  it('turns up one to a place on a real, successful search', () => {
    expect(claimKeepsake(hero(), { ...search, success: false })).toBeNull();
    expect(claimKeepsake(hero(), { ...search, actionText: 'I hum' })).toBeNull();
    const one = applyKeepsake(hero(), claimKeepsake(hero(), search));
    expect(one.inventory).toHaveLength(1);
    expect(claimKeepsake(one, search)).toBeNull();
    const two = applyKeepsake(one, claimKeepsake(one, { ...search, location: 'Crypt' }));
    expect(new Set(two.inventory).size).toBe(2);
  });
  it('never strands a trainer: the road turns up what was missed', () => {
    expect(roadKeepsake(hero(), () => 0)).toBeNull();
    let c = hero({ completed_adventures: ['ashveil_keep'] });
    for (let i = 0; i < 20; i++) c = applyKeepsake(c, roadKeepsake(c, () => 0));
    expect(c.inventory).toHaveLength(6); // two for each of Ashveil's three trainers
    expect(roadKeepsake(c, () => 0)).toBeNull();
  });
  it('allows one chat a day', () => {
    const c = recordChat(hero(), 'Krag');
    expect(canChatToday(c, 'Krag')).toBe(false);
    expect(canChatToday(c, 'Breka')).toBe(true);
    expect(canChatToday({ ...c, stats: { day: 4 } }, 'Krag')).toBe(true);
  });
});
