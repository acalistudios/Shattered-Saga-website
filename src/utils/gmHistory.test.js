import { describe, expect, it } from 'vitest';
import { coinNote, handedItemNote, isRepeatCharge, historyForGm, latestSuggestions, quietFightNote, tidyGmReply } from './gmHistory';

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

describe('latestSuggestions', () => {
  it('belong to the latest reply only, and survive engine lines after it', () => {
    const suggestions = [{ text: 'Look around' }];
    const reply = { role: 'model', content: 'A room.', suggestions };
    expect(latestSuggestions([reply])).toBe(suggestions);
    expect(latestSuggestions([reply, { role: 'model', content: '[Pack Recovered: ...]' }])).toBe(suggestions);
    expect(latestSuggestions([reply, { role: 'user', content: 'I leave.' }, { role: 'model', content: '' }])).toEqual([]);
    expect(latestSuggestions(null)).toEqual([]);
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
  it('does not show the GM its own suggestion in another alphabet', () => {
    expect(historyForGm([{ role: 'model', content: 'He yields.\n[ सुझाव: Pin him | Athletics | professional]' }])).toEqual([{ role: 'model', content: 'He yields.' }]);
  });
  it('reads a suggestion whose label is in another alphabet, and leaves other text alone', () => {
    expect(tidyGmReply('He yields.\n[ सुझाव: Pin him to the bars | Athletics | professional]').text).toBe('He yields.\n[suggest: Pin him to the bars | Athletics | professional]');
    for (const other of [TAG, '[suggest: Wait | none | novice]', '[café: closed]', 'A sign reads [Ærun: a | b | c].']) expect(tidyGmReply(other).text).toBe(other);
  });
  it('mends a tag name spoiled by look-alike letters or stray spaces', () => {
    expect(tidyGmReply('Go. [ mor\u0430lity: +3] [ combat_end ] [\u0455uggest: Wait | none | novice]').text).toBe('Go. [morality: +3] [combat_end] [suggest: Wait | none | novice]');
    for (const same of ['[morality: +2]', '[Check required: Healing vs novice]', 'She writes [\u041c\u0438\u0440\u0430: friend].', TAG]) expect(tidyGmReply(same).text).toBe(same);
  });
  it('does not let a foe killed this turn come back, but lets another join', () => {
    const other = '[enemy_attack: Ash Hound | 2d4 | vs Dodge | dmg 1d4 | piercing]';
    const r = tidyGmReply(`It falls. [combat_start: Volcanic Warden] ${TAG} ${other}`, { slain: 'Volcanic Warden' });
    expect(r.text).not.toMatch(/combat_start|Volcanic Warden \|/);
    expect(r.attackTags).toEqual([other]);
  });
});

describe('quietFightNote', () => {
  const said = (content, attackTags) => ({ role: 'model', content, ...(attackTags ? { attackTags } : {}) });
  const did = (content) => ({ role: 'user', content });
  const quiet = [did('I bow.'), said('The crowd roars.'), did('I lift his arm.'), said('They stand.'), did('We walk off.')];
  it('asks the GM to close or continue a fight nobody is fighting', () => {
    expect(quietFightNote(quiet, foe)).toMatch(/2 replies.*Volcanic Warden.*\[combat_end\]/);
  });
  it('stays silent in a real fight, just after one, and when there is no foe', () => {
    expect(quietFightNote([...quiet, said('It swings.', [TAG]), did('I wait.')], foe)).toBe('');
    expect(quietFightNote([...quiet, did('[Combat Action: Melee Strike] I strike.'), said('A miss.'), did('I wait.')], foe)).toBe('');
    expect(quietFightNote([...quiet, said('*You brace yourself as it attacks!*'), did('I wait.'), said('It circles.')], foe)).toBe('');
    expect(quietFightNote([said('Dusk.'), said('Rain.'), { ...said('He lifts his staff.'), startsFight: true }, did('I bow.')], foe)).toBe('');
    expect(quietFightNote(quiet, null)).toBe('');
    expect(quietFightNote(quiet, { ...foe, hp: 0 })).toBe('');
  });
});

describe('coinNote and handedItemNote', () => {
  const offer = { role: 'user', content: 'I offer him ten gold for the keys.\n\n[Notice: Time passed: 1 mins.]' };
  it('reminds the GM to charge coin that was offered this turn or last', () => {
    expect(coinNote([offer], { gp: 262, sp: 7, cp: 8 })).toMatch(/\[currency: -N gp\].*262 gp, 7 sp, 8 cp/);
    expect(coinNote([offer, { role: 'model', content: 'He nods.' }, { role: 'user', content: 'I wait.' }], {})).not.toBe('');
    expect(coinNote([{ role: 'user', content: 'I read out every bribe. "What do they pay you?"' }], {})).toBe('');
    expect(coinNote([{ role: 'user', content: 'I pay the ferryman.' }], {})).not.toBe('');
    expect(coinNote([{ role: 'user', content: 'I search the golden altar.\n\n[Coin Found: 6 gp 1 sp]' }], {})).toBe('');
  });
  it('neither asks for nor allows the same charge twice', () => {
    const paid = [offer, { role: 'model', content: 'He takes it.\n\n[Currency Adjusted: -10 GP]' }, { role: 'user', content: 'I read the book aloud.' }];
    expect(coinNote(paid, {})).toBe('');
    expect(isRepeatCharge(paid, { amount: -10, unit: 'gp' })).toBe(true);
    expect(isRepeatCharge(paid, { amount: -1, unit: 'gp' })).toBe(false);
    expect(isRepeatCharge([...paid.slice(0, 2), offer], { amount: -10, unit: 'gp' })).toBe(false);
    expect(coinNote([...paid.slice(0, 2), offer], {})).not.toBe('');
  });
  it('asks about a highlighted adventure item the player does not have', () => {
    const history = [{ role: 'model', content: 'A rusted key: the **Underworks Key**.' }, { role: 'model', content: '[Pack Dropped: You set it down.]' }, { role: 'user', content: 'I take it.' }];
    expect(handedItemNote(history, ['Underworks Key', 'Gladiator Net'], [])).toMatch(/does NOT have Underworks Key\..*\[add_item: Underworks Key\]/);
    expect(handedItemNote(history, ['Underworks Key'], ['Underworks Key'])).toBe('');
    expect(handedItemNote(history, ['Gladiator Net'], [])).toBe('');
  });
});
