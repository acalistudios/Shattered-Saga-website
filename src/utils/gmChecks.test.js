import { describe, expect, it } from 'vitest';
import { drainsFatigue, requestedCheck, shortName, stripCheckRequests, typedSpellSkill, withArticle } from './gmChecks';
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
});

describe('checks the GM asks for', () => {
  const text = "The dead are listening.\n\n[Check required: Divine Communion vs Bell Grief's Final Release]";
  it('finds the skill and hides the raw tag', () => {
    expect(requestedCheck(text, SKILLS_LIST)).toEqual({ skillId: 'divine_communion', skillName: 'Divine Communion', target: "Bell Grief's Final Release" });
    expect(stripCheckRequests(text)).not.toContain('[');
  });
  it('ignores unknown skills, plain narration and engine check results', () => {
    expect(requestedCheck('[Check required: Basket Weaving vs Goose]', SKILLS_LIST)).toBeNull();
    expect(requestedCheck('[Check: Lore vs Veteran Challenge. Success]', SKILLS_LIST)).toBeNull();
  });
});

describe('typed spells', () => {
  it.each([
    ['I press my emblem to their brow and channel divine power to quiet the grief', 'divine_manifestation'],
    ['I pour holy power into the silver socket', 'divine_manifestation'],
    ['I weave arcane energy around the lock', 'arcane_shaping'],
    ['I consecrate the names with Divine Communion', 'divine_communion'],
  ])('%s', (text, skill) => expect(typedSpellSkill(text)).toBe(skill));
  it.each([
    'I look at the holy light on the wall',
    'I say "I could channel divine power, if I had to"',
    'I use the ladder',
    'I search the holy books',
  ])('leaves ordinary actions alone: %s', (text) => expect(typedSpellSkill(text)).toBeNull());
});

it('tells a fatigue drain from a wound', () => {
  expect(drainsFatigue('2 Fatigue')).toBe(true);
  expect(drainsFatigue('1d6+1')).toBe(false);
});
