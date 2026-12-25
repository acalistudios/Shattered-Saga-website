import { describe, it, expect } from 'vitest';
import {
  getQuestStepProgress,
  applyQuestStepCompletion,
  isRoomLocked,
  getRoomLockReason,
  isSecretRoom,
  isSecretRoomHidden,
  unlockAdventureRoom,
  applySideQuestCompletion,
  applySecretDangerCleared, judgeCompletion,
} from './adventureDepth';

const sampleAdventure = {
  id: 'sample_adv',
  settings: ['Square', 'Hall', 'Vault'],
  questSteps: [
    { id: 'step_1', title: 'Investigate Square', summary: 'Talk to locals.' },
    { id: 'step_2', title: 'Enter Hall', summary: 'Cross the gate.' },
    { id: 'step_3', title: 'Unlock Vault', summary: 'Reach the finale.' },
  ],
  roomLocks: {
    Vault: { reason: 'Sealed by an iron lock.' },
  },
  secretRooms: {
    'Hidden Crypt': { type: 'both', parentRoom: 'Hall', clue: 'Loose brick.', danger: 'Wraith', treasure: 'Silver' },
    'Quiet Cache': { type: 'treasure', parentRoom: 'Square', clue: 'False barrel.', treasure: 'Gems' },
  },
  sideQuests: [
    {
      id: 'craft_shiv',
      title: 'Forge a Shiv',
      hint: 'Find scrap steel.',
      rewardText: 'Redvein-Tempered Shiv +1',
      reward: { item: 'Redvein-Tempered Shiv +1', coinCp: 150, morality: 2, climaxNote: 'You have an edge in the finale.' },
    },
  ],
};

describe('adventureDepth engine', () => {
  it('tracks ordered main quest steps without revealing future steps', () => {
    const base = { progression: {} };
    const p0 = getQuestStepProgress(sampleAdventure, base.progression);
    expect(p0.completed).toEqual([]);
    expect(p0.active.id).toBe('step_1');
    expect(p0.remainingCount).toBe(3);

    const r1 = applyQuestStepCompletion(base, sampleAdventure, 'step_1');
    expect(r1.newlyCompleted).toBe(true);
    const p1 = getQuestStepProgress(sampleAdventure, r1.character.progression);
    expect(p1.completed.map(s => s.id)).toEqual(['step_1']);
    expect(p1.active.id).toBe('step_2');

    // Duplicate or unknown step IDs are safely ignored
    expect(applyQuestStepCompletion(r1.character, sampleAdventure, 'step_1').newlyCompleted).toBe(false);
    expect(applyQuestStepCompletion(r1.character, sampleAdventure, 'fake_step').newlyCompleted).toBe(false);
  });

  it('locks and unlocks rooms cleanly via roomLocks', () => {
    const base = { progression: {} };
    expect(isRoomLocked(sampleAdventure, 'Hall', base.progression)).toBe(false);
    expect(isRoomLocked(sampleAdventure, 'Vault', base.progression)).toBe(true);
    expect(getRoomLockReason(sampleAdventure, 'Vault')).toContain('iron lock');

    const unlocked = unlockAdventureRoom(base, sampleAdventure, 'vault');
    expect(unlocked.newlyUnlocked).toBe(true);
    expect(isRoomLocked(sampleAdventure, 'Vault', unlocked.character.progression)).toBe(false);
    expect(unlockAdventureRoom(unlocked.character, sampleAdventure, 'Vault').newlyUnlocked).toBe(false);
  });

  it('validates side quest completion, prevents double-claim, and grants authored rewards', () => {
    const base = { inventory: ['Torch'], currency: { gp: 1, sp: 0, cp: 0, gold: 1 }, morality: 0, progression: {} };
    const r = applySideQuestCompletion(base, sampleAdventure, 'craft_shiv');
    expect(r.newlyCompleted).toBe(true);
    expect(r.character.inventory).toContain('Redvein-Tempered Shiv +1');
    expect(r.character.currency).toMatchObject({ gp: 2, sp: 5, cp: 0 });
    expect(r.character.morality).toBe(2);
    expect(r.character.progression.sideQuestBoons.sample_adv).toContain('You have an edge in the finale.');

    // Double claim & unknown IDs rejected
    expect(applySideQuestCompletion(r.character, sampleAdventure, 'craft_shiv').newlyCompleted).toBe(false);
    expect(applySideQuestCompletion(r.character, sampleAdventure, 'invented_quest').newlyCompleted).toBe(false);
  });

  it('hides secret rooms until discovered and awards +3 Reputation + 1 Skill Point on clearing special dangers', () => {
    const base = { reputation: 0, skillPoints: 0, progression: {} };
    expect(isSecretRoom(sampleAdventure, 'Hidden Crypt')).toBe(true);
    expect(isSecretRoomHidden(sampleAdventure, 'Hidden Crypt', base.progression)).toBe(true);
    expect(isSecretRoomHidden(sampleAdventure, 'Hall', base.progression)).toBe(false);

    const revealed = unlockAdventureRoom(base, sampleAdventure, 'Hidden Crypt');
    expect(revealed.newlyUnlocked).toBe(true);
    expect(revealed.isSecret).toBe(true);
    expect(isSecretRoomHidden(sampleAdventure, 'Hidden Crypt', revealed.character.progression)).toBe(false);

    const cleared = applySecretDangerCleared(revealed.character, sampleAdventure, 'Hidden Crypt');
    expect(cleared.newlyCleared).toBe(true);
    expect(cleared.character.reputation).toBe(3);
    expect(cleared.character.skillPoints).toBe(1);

    // Idempotent & ignores treasure-only secret rooms
    expect(applySecretDangerCleared(cleared.character, sampleAdventure, 'Hidden Crypt').newlyCleared).toBe(false);
    expect(applySecretDangerCleared(cleared.character, sampleAdventure, 'Quiet Cache').newlyCleared).toBe(false);
  });
});

it('an adventure ends only with most main steps recorded, or when the GM says so twice', () => {
  const quest = { id: 'q', questSteps: ['a', 'b', 'c', 'd', 'e'].map(id => ({ id })) };
  const progress = (done, extra) => ({ completedQuestSteps: { q: done }, ...extra });
  expect(judgeCompletion(quest, progress(['a', 'b']))).toEqual({ accepted: false, count: 2, total: 5 });
  expect(judgeCompletion(quest, progress(['a', 'b', 'c'])).accepted).toBe(true);
  expect(judgeCompletion(quest, progress(['a', 'b']), ['C']).accepted).toBe(true); // marked in the same reply
  expect(judgeCompletion(quest, progress(['a']), ['a', 'made_up'])).toMatchObject({ accepted: false, count: 1 });
  expect(judgeCompletion(quest, progress([], { heldCompletions: { q: true } })).accepted).toBe(true);
  expect(judgeCompletion({ id: 'none' }, {}).accepted).toBe(true);
});
