import { describe, it, expect } from 'vitest';
import { isTypedSearch } from './gmChecks';
import { isSearchAction } from '../data/payouts';

describe('a typed search is rolled', () => {
  it.each([
    'I search the village square carefully for anything lost or hidden.',
    'Search the desk',
    'I kneel and look under the altar.',
    'I look around for hidden doors',
    'Look for clues near the well',
    'I say "wait here" and rummage through the crates.',
  ])('%s', (text) => {
    expect(isTypedSearch(text)).toBe(true);
    expect(isSearchAction(text)).toBe(true); // so a good roll can also pay a find
  });

  it.each([
    'I ask Martha to search the shop.',
    '"Search the cellar," I say.',
    'I look for Vance at the forge.',
    'Should I search the crypt?',
    "I don't search the body.",
    'I join the search party.',
    'I give Martha a coin from my purse.',
    'I look at the keep.',
  ])('but not: %s', (text) => expect(isTypedSearch(text)).toBe(false));
});
