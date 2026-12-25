import { describe, expect, it } from 'vitest';
import { historyForGm, tidyGmReply } from './gmHistory';

const NOTE = '[Combat: Enemy is attacking! Defense roll required. Attacks queued: 1]';
const TAG = '[enemy_attack: Volcanic Warden | 2d6 | vs Block | dmg 1d8 | blunt | basalt fist]';
const foe = { name: 'Volcanic Warden', hp: 2 };

describe('historyForGm', () => {
  it('gives the GM its own tags back and moves engine notes to the player side', () => {
    const sent = historyForGm([
      { role: 'model', content: `It swings.\n\n[Item Removed: Healing Herbs]\n\n${NOTE}`, attackTags: [TAG], checkDetails: null },
      { role: 'model', content: '*You brace yourself as the Volcanic Warden attacks!* \n\n[Defense Check: Block]' },
      { role: 'user', content: 'I strike.' },
    ]);
    expect(sent).toHaveLength(2);
    expect(sent[0].content).toContain(TAG);
    expect(JSON.stringify(sent[0])).not.toMatch(/Attacks queued|Item Removed/);
    expect(sent[1].role).toBe('user');
    expect(sent[1].content).toMatch(/Item Removed: Healing Herbs[\s\S]*Defense Check[\s\S]*I strike\.$/);
  });
  it('drops the old note when no tag was stored, and leaves plain prose alone', () => {
    expect(historyForGm([{ role: 'model', content: `It swings.\n\n${NOTE}` }])).toEqual([{ role: 'model', content: 'It swings.' }]);
    const plain = [{ role: 'user', content: 'Hi' }, { role: 'model', content: 'Hello. [tension]' }];
    expect(historyForGm(plain)).toEqual(plain);
  });
});

describe('tidyGmReply', () => {
  it('turns a copied attack note into the attack it stands for', () => {
    const r = tidyGmReply(`One last blow.\n\n${NOTE}`, { history: [{ role: 'model', content: '', attackTags: [TAG] }], foe });
    expect(r.attackTags).toEqual([TAG]);
    expect(r.text).not.toContain('Attacks queued');
    expect(tidyGmReply(NOTE, { foe }).attackTags[0]).toMatch(/^\[enemy_attack: Volcanic Warden \|/);
  });
  it('never doubles a real attack or attacks when no foe is standing', () => {
    expect(tidyGmReply(`${TAG}\n${NOTE}`, { foe }).attackTags).toEqual([TAG]);
    expect(tidyGmReply(NOTE, {}).attackTags).toEqual([]);
  });
  it('carries out copied item, objective and ending notes', () => {
    const { text } = tidyGmReply('Done. [Item Removed: Rope, Torch] [Objective Recorded: free_miners] [Ending Recorded: mercy]');
    for (const tag of ['[remove_item: Rope]', '[remove_item: Torch]', '[objective_complete: free_miners]', '[ending_selected: mercy]']) expect(text).toContain(tag);
  });
  it('does not let a foe killed this turn come back, but lets another join', () => {
    const other = '[enemy_attack: Ash Hound | 2d4 | vs Dodge | dmg 1d4 | piercing]';
    const r = tidyGmReply(`It falls. [combat_start: Volcanic Warden] ${TAG} ${other}`, { slain: 'Volcanic Warden' });
    expect(r.text).not.toMatch(/combat_start|Volcanic Warden \|/);
    expect(r.attackTags).toEqual([other]);
  });
});
