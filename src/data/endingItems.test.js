import { describe, it, expect } from 'vitest';
import { ENDING_ITEMS, endingItemsOwed, knownEnding } from './endingItems';
import { ADVENTURES_LIST } from './adventures';

const find = (id) => ADVENTURES_LIST.find(a => a.id === id);

describe('ending items', () => {
  it('pays only real items that the ending text names', () => {
    for (const [id, endings] of Object.entries(ENDING_ITEMS)) for (const [ending, items] of Object.entries(endings)) {
      const text = [].concat(find(id).rewards[ending]).join(' ').toLowerCase();
      for (const item of items) {
        expect(find(id).items, `${id} ${ending}`).toContain(item);
        expect(text, `${id} ${ending}`).toContain(item.toLowerCase());
      }
    }
  });
  it('matches the lower-cased id a tag gives', () => {
    expect(knownEnding(find('merrin_abbey_plague_bells'), 'cure')).toBe('cure');
    expect(knownEnding(find('sunken_spire'), 'freevaelin')).toBe('freeVaelin');
    expect(knownEnding(find('sunken_spire'), 'made_up')).toBeNull();
  });
  it('pays the last ending once, and never an item already carried', () => {
    const vault = find('obsidian_vault');
    expect(endingItemsOwed(vault, ['stabilize'])).toEqual(['Flame-ward Shield +2']);
    expect(endingItemsOwed(vault, ['steal', 'stabilize'])).toEqual(['Flame-ward Shield +2']);
    expect(endingItemsOwed(vault, ['stabilize'], ['flame-ward shield +2'])).toEqual([]);
    expect(endingItemsOwed(vault, ['destroy'])).toEqual([]);
    expect(endingItemsOwed(vault, ['forge_heart'])).toEqual([]);
    expect(endingItemsOwed(null, ['stabilize'])).toEqual([]);
  });
});
