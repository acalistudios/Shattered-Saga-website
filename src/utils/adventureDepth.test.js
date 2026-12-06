import { describe, it, expect } from 'vitest';
import {
  getQuestStepProgress,
  applyQuestStepCompletion,
  isRoomLocked,
  getRoomLockReason,
  unlockAdventureRoom,
  applySideQuestCompletion,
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
});
