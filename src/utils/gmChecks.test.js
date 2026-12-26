import { describe, expect, it } from 'vitest';
import { drainsFatigue, requestedCheck, shortName, speaksForCheck, stripCheckRequests, typedSpellSkill, withArticle, healsSomeoneElse, isHealingDeed, freshNames } from './gmChecks';
import * as DATA from '../data/adventures';

const ADVENTURES = Object.values(DATA).find((v) => Array.isArray(v) && v[0]?.npcs);
import { SKILLS_LIST } from '../data/gms';

describe('names', () => {
  it('drops a title but keeps ordinary first names', () => {
    expect(shortName('Sister Maren')).toBe('Maren');
    expect(shortName('Silas the Timber-Hound')).toBe('Silas');
    expect(shortName('Cog-Tail the Brass Familiar')).toBe('Cog-Tail');
  });
  it('never doubles an article', () => {
    expect(withArticle('The Bell Grief')).toBe('The Bell Grief');
    expect(withArticle('Goblin Scout', 'The')).toBe('The Goblin Scout');
  });
  it('gives a person no article, and a kind of foe always one', () => {
    for (const name of ['Sevrin the Chain-Breaker', 'Old Torvald Ironhide', 'Captain Rusk']) expect(withArticle(name)).toBe(name);
    expect(withArticle('Marra Two-Spears', 'the', 'The gate opens. Marra Two-Spears bows.')).toBe('Marra Two-Spears');
    expect(withArticle('Malrec', 'the', '“Enough.” Malrec’s blade rises.')).toBe('Malrec');
    expect(withArticle('Saltblood Guard', 'the', 'The Saltblood Guard steps out of the Saltblood mines. A Saltblood Guard shouts.')).toBe('the Saltblood Guard');
    expect(withArticle('Goblin Scout', 'the', 'Goblins! The goblin scout leaps.')).toBe('the Goblin Scout');
  });
});

describe('checks the GM asks for', () => {
  const text = "The dead are listening.\n\n[Check required: Divine Communion vs Bell Grief's Final Release]";
  it('finds the skill and hides the raw tag', () => {
    expect(requestedCheck(text, SKILLS_LIST)).toEqual({ skillId: 'divine_communion', skillName: 'Divine Communion', target: "Bell Grief's Final Release", difficulty: 'professional' });
    expect(stripCheckRequests(text)).not.toContain('[');
  });
  it('reads the difficulty the GM names', () => {
    const level = (t) => requestedCheck(`[Check required: Athletics vs ${t}]`, SKILLS_LIST).difficulty;
    expect(level('veteran')).toBe('veteran');
    expect(level('Novice climb')).toBe('novice');
    expect(level('the Gale')).toBe('professional');
  });
  it('ignores unknown skills, plain narration and engine check results', () => {
    expect(requestedCheck('[Check required: Basket Weaving vs Goose]', SKILLS_LIST)).toBeNull();
    expect(requestedCheck('[Check: Lore vs Veteran Challenge. Success]', SKILLS_LIST)).toBeNull();
  });
  it('lets spoken words answer a social roll in a fight, and nothing else', () => {
    const talk = requestedCheck('[Check required: Negotiation vs professional]', SKILLS_LIST);
    expect(speaksForCheck('"Stand down, Matron." I lower my shield.', talk)).toBe(true);
    expect(speaksForCheck('“Stand down.”', talk)).toBe(true);
    expect(speaksForCheck('I swing my hammer.', talk)).toBe(false);
    expect(speaksForCheck('"Die!"', requestedCheck('[Check required: Athletics vs veteran]', SKILLS_LIST))).toBe(false);
    expect(speaksForCheck('"Stand down."', null)).toBe(false);
  });
});

describe('typed spells', () => {
  it.each([
    ['I press my emblem to their brow and channel divine power to quiet the grief', 'divine_manifestation'],
    ['I pour holy power into the silver socket', 'divine_manifestation'],
    ['I lift the emblem and cast a divine working down the chain', 'divine_manifestation'],
    ['I shape a holy ward across the door', 'divine_manifestation'],
    ['I cast an arcane bolt at the crystal', 'arcane_shaping'],
    ['I weave arcane energy around the lock', 'arcane_shaping'],
    ['I consecrate the names with Divine Communion', 'divine_communion'],
  ])('%s', (text, skill) => expect(typedSpellSkill(text)).toBe(skill));
  it.each([
    'I look at the holy light on the wall',
    'I say "I could channel divine power, if I had to"',
    'I use the ladder',
    'I search the holy books',
    'I study the divine wards on the arch',
    'I draw my dagger and step past the holy ward',
  ])('leaves ordinary actions alone: %s', (text) => expect(typedSpellSkill(text)).toBeNull());
});

it('tells a fatigue drain from a wound', () => {
  expect(drainsFatigue('2 Fatigue')).toBe(true);
  expect(drainsFatigue('1d6+1')).toBe(false);
});

describe('healsSomeoneElse', () => {
  it.each([
    ['I hold out Healing Herbs and tend the frost on her hands.', true],
    ['I heal the novices one by one.', true],
    ['I say a healing prayer over Theron and heal Theron.', true],
    ['I use healing herbs to close my wound.', false],
    ['I heal myself, then look at her.', false],
    ['I say a healing prayer.', false],
    ['I heal us both.', false],
    ['I mend the wound with healing herbs.', false],
    ['I heal the deep gash.', false],
    ['I lay on hands and heal the miner.', true],
    ['I staunch the bleeding.', false],
  ])('%s -> %s', (text, other) => expect(healsSomeoneElse(text)).toBe(other));
});

describe('isHealingDeed', () => {
  it.each([
    ['I bind my own cut, then kneel by the assassin.', true],
    ['I bandage the wound.', true],
    ['I patch up my wounds.', true],
    ['I dress my bleeding wounds.', true],
    ['I lay on hands.', true],
    ['I say a healing prayer.', true],
    ['I treat Pell with respect.', false],
    ['I bind the assassin with rope.', false],
    ['I clean the altar.', false],
  ])('%s -> %s', (text, heals) => expect(isHealingDeed(text)).toBe(heals));
});

describe('freshNames', () => {
  const sets = ADVENTURES.map((a) => freshNames(a.id));
  it('gives eight different names, the same ones each turn', () => {
    for (const names of sets) expect(new Set(names).size).toBe(8);
    expect(freshNames('drowned_market')).toEqual(freshNames('drowned_market'));
  });
  it('never offers a name found anywhere in the game data', () => {
    const files = import.meta.glob(['../data/*.js', '!../data/*.test.js'], { query: '?raw', import: 'default', eager: true });
    const text = Object.values(files).join('\n');
    const offered = new Set([...sets.flat(), ...Array.from({ length: 200 }, (_, i) => freshNames('x' + i)).flat()]);
    expect([...offered].filter((n) => new RegExp(`\\b${n}\\b`).test(text))).toEqual([]);
    expect(offered.size).toBe(48);
  });
});
