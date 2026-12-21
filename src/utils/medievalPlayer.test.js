import { expect, it } from 'vitest';
import { ADVENTURE_MUSIC } from '../data/adventureMusic';
import { scoreFor, sceneFor, themeIds, moods } from '../data/medievalScore';
import { barNotes, voice } from './medievalPlayer';

it('has distinct adventure melodies and local village and inn arrangements', () => {
  const ids = Object.keys(ADVENTURE_MUSIC);
  expect(ids.length).toBe(18);
  const calls = ids.map(id => {
    const hub = { id };
    const village = sceneFor({ screen: 'adventure_selection', hub });
    const inn = sceneFor({ screen: 'adventure_selection', hub: { id, tavern: true } });
    expect(village.key).toBe(id);
    expect(inn.answer).toBe(village.call.slice(0, 6));
    return village.call + village.answer;
  });
  expect(new Set(calls).size).toBe(18);
});

it('uses actual combat, camp, patrol, arena and travel state, ignoring loading', () => {
  const play = { screen: 'play', adventure: 'saltblood_mines' };
  expect(sceneFor({ ...play, isLoading: true })).toEqual(sceneFor(play));
  expect(sceneFor({ ...play, fighting: true }).id).toBe('climax');
  expect(sceneFor({ ...play, camp: true }).key).toBe('camp');
  expect(sceneFor({ ...play, arena: {} }).key).toBe('arena');
  expect(sceneFor({ ...play, patrol: { regionId: 'region3' } }).key).toBe('region3');
  expect(sceneFor({ screen: 'adventure_selection', map: 'crossing' }).key).toBe('crossing');
});

it('keeps every bar in range with a sustained voice bridging the loop', () => {
  for (const key of themeIds) for (const mood of moods) {
    const score = scoreFor(key, mood);
    const seconds = score.durationSeconds / 32;
    for (let bar = 0; bar < 32; bar++) {
      const notes = barNotes(score, bar);
      if (!notes.every(n => n.at >= 0 && n.at < seconds && Number.isFinite(n.midi))) throw Error(key);
      if (!notes.some(n => n.at === 0 && n.length > seconds)) throw Error(key);
    }
    expect(barNotes(score, 32)).toEqual(barNotes(score, 0));
  }
});

it('renders finite audible samples and releases each note', () => {
  const ctx = { createBuffer: (_, n) => {
    const samples = new Float32Array(n);
    return { getChannelData: () => samples };
  }};
  for (const name of ['lute','viol','pipe','bell','drum']) {
    const samples = voice(ctx, name, 55, 1).getChannelData(0);
    expect(samples.every(Number.isFinite)).toBe(true);
    expect(samples.some(x => Math.abs(x) > .1)).toBe(true);
    expect(Math.abs(samples.at(-1))).toBeLessThan(.001);
  }
});
