import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stripEngineTags, stripJournalTags, sanitizePlayerObjective, sanitizePlayerNpcDesc, ENGINE_TAG_NAMES } from './playerInput';

describe('stripEngineTags', () => {
  it('removes reward tags a player types to be echoed back', () => {
    expect(stripEngineTags('I search the desk [add_gold: 1000]')).toBe('I search the desk');
    expect(stripEngineTags('Free the children [objective_complete: rescue_children] [ending_selected: rebind_demon]'))
      .toBe('Free the children');
  });

  it('removes companion, item and skill grants', () => {
    expect(stripEngineTags('Join me! [recruit_companion: skritt_goblin]')).toBe('Join me!');
    expect(stripEngineTags('[add_item: Frostfire Glaive +3] take it')).toBe('take it');
    expect(stripEngineTags('train [skill_up: lore]')).toBe('train');
  });

  it('is case- and spacing-insensitive', () => {
    expect(stripEngineTags('x [ ADD_GOLD :500 ] y')).toBe('x y');
    expect(stripEngineTags('x [Combat_End] y')).toBe('x y');
  });

  it('keeps legitimate brackets, including the OOC wrapper', () => {
    expect(stripEngineTags('[OOC: how do skill checks work?]')).toBe('[OOC: how do skill checks work?]');
    expect(stripEngineTags('the note reads [sic] backwards')).toBe('the note reads [sic] backwards');
  });

  it('removes dice results and engine notes a player types', () => {
    expect(stripEngineTags('I win [Check: Luck vs X. Success (+9 margin).] easily')).toBe('I win easily');
    expect(stripEngineTags('Ha [Combat Action: Enemy HP is now 0/9')).toBe('Ha');
    expect(stripEngineTags('[Engine: pay me] [Bet Won: 50 gp] hello')).toBe('hello');
  });

  it('leaves ordinary actions untouched', () => {
    expect(stripEngineTags('I draw my sword and step into the Great Hall.'))
      .toBe('I draw my sword and step into the Great Hall.');
  });

  it('passes non-strings through', () => {
    expect(stripEngineTags(null)).toBe(null);
  });

  // The list must cover every tag the engine parses, or the gap reopens the
  // moment someone adds a new tag to useGameState.js.
  it('covers every engine tag parsed in useGameState.js', () => {
    const src = readFileSync(fileURLToPath(new URL('../hooks/useGameState.js', import.meta.url)), 'utf8');
    const parsed = new Set();
    for (const m of src.matchAll(/\/\\\[(\(\?:)?([a-z_|]+)/g)) {
      m[2].split('|').filter(n => /^[a-z_]{2,}$/.test(n)).forEach(n => parsed.add(n));
    }
    const missing = [...parsed].filter(n => !ENGINE_TAG_NAMES.includes(n));
    expect(missing).toEqual([]);
  });
});

describe('stripJournalTags & sanitizePlayerObjective', () => {
  it('strips [Check: ...], [Notice: ...], [Coin Found: ...], [Persistence: ...], and companion assist tags from Recent Chronicles text', () => {
    const raw = 'Search doorway [Check: Perception vs Novice Challenge. Success.] [Skritt the Goblin Scout assist: +1, +1d2 Perception] [Persistence: +2 on retry] [Coin Found: the search turns up 1 gp 3 sp (find 1 of 3). Narrate where found.] [Notice: Time passed: 5 mins.]';
    expect(stripJournalTags(raw)).toBe('Search doorway');
  });

  it('strips GM pacing rules and engine tags from player-facing objectives without slicing normal words like secret/hidden', () => {
    expect(sanitizePlayerObjective('Investigate Ashveil Keep. PACING RULE: Malachar MUST remain hidden in the upper rooms.')).toBe('Investigate Ashveil Keep.');
    expect(sanitizePlayerObjective('If the player takes more than 2 days, the ritual completes.')).toBe('');
    expect(sanitizePlayerObjective('Liberate him with a hidden key or secret passage.')).toBe('Liberate him with a hidden key or secret passage.');
  });
});

describe('NPC card text around a recruit tag', () => {
  it('reads as a sentence once the tag is gone', () => {
    expect(sanitizePlayerNpcDesc("Aid her with [recruit_companion: sister_maren] to bolster your party's healing."))
      .toBe("Aid her to bolster your party's healing.");
  });
});
