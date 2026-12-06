// Pure engine helpers for deeper 45–75 turn adventures:
// 1. Ordered Main Quest Steps (questSteps + [quest_step_complete: id])
// 2. Optional Side Quests with engine-authoritative rewards ([side_quest_complete: id])
// 3. Locked Room Progression (roomLocks + [unlock_room: Room Name])

const norm = (s) => String(s || '').trim().toLowerCase();

/**
 * Returns { completed: step[], active: step | null, remainingCount: number }
 * without revealing future unreached steps to the UI.
 */
export function getQuestStepProgress(adventure, progression = {}) {
  const steps = Array.isArray(adventure?.questSteps) ? adventure.questSteps : [];
  if (steps.length === 0) return { completed: [], active: null, remainingCount: 0, total: 0 };
  const doneIds = new Set(progression?.completedQuestSteps?.[adventure.id] || []);
  const completed = steps.filter(s => doneIds.has(s.id));
  const active = steps.find(s => !doneIds.has(s.id)) || null;
  const remainingCount = steps.length - completed.length;
  return { completed, active, remainingCount, total: steps.length };
}

/**
 * Marks a validated quest step complete on character.progression.
 * Unknown step IDs or already-completed IDs are ignored safely.
 */
export function applyQuestStepCompletion(character, adventure, stepId) {
  const steps = Array.isArray(adventure?.questSteps) ? adventure.questSteps : [];
  const step = steps.find(s => norm(s.id) === norm(stepId));
  if (!step) return { character, step: null, newlyCompleted: false };
  const existing = character?.progression?.completedQuestSteps?.[adventure.id] || [];
  if (existing.includes(step.id)) return { character, step, newlyCompleted: false };
  const nextCompleted = [...existing, step.id];
  return {
    character: {
      ...character,
      progression: {
        ...(character?.progression || {}),
        completedQuestSteps: {
          ...(character?.progression?.completedQuestSteps || {}),
          [adventure.id]: nextCompleted,
        },
      },
    },
    step,
    newlyCompleted: true,
  };
}

/**
 * Returns true if `roomName` has a lock in `adventure.roomLocks` that has not
 * yet been unlocked in `progression.unlockedRooms[adventure.id]`.
 */
export function isRoomLocked(adventure, roomName, progression = {}) {
  const locks = adventure?.roomLocks;
  if (!locks || !roomName) return false;
  const lockEntry = Object.entries(locks).find(([r]) => norm(r) === norm(roomName));
  if (!lockEntry) return false;
  const unlocked = progression?.unlockedRooms?.[adventure.id] || [];
  return !unlocked.some(r => norm(r) === norm(lockEntry[0]));
}

export function getRoomLockReason(adventure, roomName) {
  const locks = adventure?.roomLocks;
  if (!locks || !roomName) return '';
  const lockEntry = Object.entries(locks).find(([r]) => norm(r) === norm(roomName));
  return lockEntry ? (lockEntry[1]?.reason || 'Locked — find a key, pick the lock, or find another route.') : '';
}

/**
 * Unlocks a locked room on character.progression.unlockedRooms[adventure.id].
 */
export function unlockAdventureRoom(character, adventure, roomName) {
  const locks = adventure?.roomLocks;
  if (!locks || !roomName) return { character, room: null, newlyUnlocked: false };
  const lockEntry = Object.entries(locks).find(([r]) => norm(r) === norm(roomName));
  if (!lockEntry) return { character, room: null, newlyUnlocked: false };
  const canonicalRoom = lockEntry[0];
  const existing = character?.progression?.unlockedRooms?.[adventure.id] || [];
  if (existing.some(r => norm(r) === norm(canonicalRoom))) {
    return { character, room: canonicalRoom, newlyUnlocked: false };
  }
  return {
    character: {
      ...character,
      progression: {
        ...(character?.progression || {}),
        unlockedRooms: {
          ...(character?.progression?.unlockedRooms || {}),
          [adventure.id]: [...existing, canonicalRoom],
        },
      },
    },
    room: canonicalRoom,
    newlyUnlocked: true,
  };
}

/**
 * Completes a validated optional side quest and applies its engine-authoritative
 * reward (item, coinCp, morality, climaxNote) once per adventure.
 */
export function applySideQuestCompletion(character, adventure, sideQuestId) {
  const list = Array.isArray(adventure?.sideQuests) ? adventure.sideQuests : [];
  const sq = list.find(q => norm(q.id) === norm(sideQuestId));
  if (!sq) return { character, sideQuest: null, newlyCompleted: false };
  const existing = character?.progression?.completedSideQuests?.[adventure.id] || [];
  if (existing.includes(sq.id)) return { character, sideQuest: sq, newlyCompleted: false };

  const reward = sq.reward || {};
  let nextInventory = [...(character?.inventory || [])];
  if (reward.item) {
    nextInventory.push(reward.item);
  }

  let nextCurrency = { ...(character?.currency || { gp: 0, sp: 0, cp: 0, gold: 0 }) };
  if (reward.coinCp && reward.coinCp > 0) {
    const curGp = nextCurrency.gp ?? nextCurrency.gold ?? 0;
    const totalCp = curGp * 100 + (nextCurrency.sp || 0) * 10 + (nextCurrency.cp || 0) + reward.coinCp;
    const gp = Math.floor(totalCp / 100);
    const sp = Math.floor((totalCp % 100) / 10);
    const cp = totalCp % 10;
    nextCurrency = { ...nextCurrency, gp, sp, cp, gold: gp };
  }

  const nextMorality = reward.morality
    ? Math.max(-100, Math.min(100, (character?.morality || 0) + reward.morality))
    : (character?.morality || 0);

  const prevNotes = character?.progression?.sideQuestBoons?.[adventure.id] || [];
  const nextNotes = reward.climaxNote ? [...new Set([...prevNotes, reward.climaxNote])] : prevNotes;

  return {
    character: {
      ...character,
      inventory: nextInventory,
      currency: nextCurrency,
      morality: nextMorality,
      progression: {
        ...(character?.progression || {}),
        completedSideQuests: {
          ...(character?.progression?.completedSideQuests || {}),
          [adventure.id]: [...existing, sq.id],
        },
        sideQuestBoons: {
          ...(character?.progression?.sideQuestBoons || {}),
          [adventure.id]: nextNotes,
        },
      },
    },
    sideQuest: sq,
    newlyCompleted: true,
  };
}
