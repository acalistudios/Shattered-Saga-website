import { describe, expect, it } from 'vitest';
import { extractSuggestedActions } from './gmSuggestions';
import { ADVENTURES_LIST } from '../data/adventures';
import { SKILLS_LIST } from '../data/gms';

const VALID_SKILLS = new Set(SKILLS_LIST.map((s) => s.id));

describe('extractSuggestedActions', () => {
  it('extracts up to 3 validated suggestions and strips [suggest: ...] tags from narration', () => {
    const raw = [
      'A cold draft curls from the stairwell.',
      '[suggest: Listen at the cellar door | perception | novice]',
      '[suggest: Examine the torn banner | lore | professional]',
      '[suggest: Shout down the stairs | bogus_skill | veteran]',
      '[suggest: Fourth option should be ignored | stealth | novice]',
    ].join('\n');

    const { cleanedText, suggestions } = extractSuggestedActions(raw, VALID_SKILLS);
    expect(cleanedText).toBe('A cold draft curls from the stairwell.');
    expect(suggestions).toHaveLength(3);
    expect(suggestions[0]).toMatchObject({ text: 'Listen at the cellar door', skill: 'perception', difficulty: 'novice', fromGm: true });
    expect(suggestions[1]).toMatchObject({ text: 'Examine the torn banner', skill: 'lore', difficulty: 'professional' });
    expect(suggestions[2]).toMatchObject({ text: 'Shout down the stairs', skill: null, difficulty: 'veteran' });
  });

  it('handles whitespace inside brackets like [ suggest: ... ]', () => {
    const raw = 'Torches flicker along the stone corridor.\n[ suggest: Inspect the shadows | perception | novice ]';
    const { cleanedText, suggestions } = extractSuggestedActions(raw, VALID_SKILLS);
    expect(cleanedText).toBe('Torches flicker along the stone corridor.');
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).toMatchObject({ text: 'Inspect the shadows', skill: 'perception', difficulty: 'novice' });
  });
});

describe('18-adventure connected room maps (settingConnections)', () => {
  const playable = ADVENTURES_LIST.filter((a) => a.settings?.length && !a.isPatrol && !a.isArena);

  it('defines a fully connected bidirectional room graph for all 18 adventures', () => {
    expect(playable).toHaveLength(18);
    for (const adv of playable) {
      const rooms = adv.settings;
      const roomSet = new Set(rooms);
      expect(adv.settingConnections, `${adv.id} missing settingConnections`).toBeTruthy();

      for (const room of rooms) {
        const exits = adv.settingConnections[room];
        expect(Array.isArray(exits) && exits.length > 0, `${adv.id}:${room} must have >=1 exit`).toBe(true);
        for (const target of exits) {
          expect(roomSet.has(target), `${adv.id}:${room} -> unknown exit ${target}`).toBe(true);
        }
      }

      // BFS from opening room must reach every room in the adventure
      const visited = new Set([rooms[0]]);
      const queue = [rooms[0]];
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const next of adv.settingConnections[cur] || []) {
          if (!visited.has(next)) {
            visited.add(next);
            queue.push(next);
          }
        }
      }
      expect(visited.size, `${adv.id} has unreachable rooms`).toBe(rooms.length);
    }
  });
});
