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
 * May the GM's "adventure complete" stand? Most main steps must be recorded,
 * counting those marked in the same reply. The way out, for a GM that forgot a
 * tag or a quest that truly failed, is saying it again on a later turn.
 */
export function judgeCompletion(adventure, progression, stepIds = []) {
  const steps = adventure?.questSteps || [];
  const done = new Set([...(progression?.completedQuestSteps?.[adventure?.id] || []), ...stepIds].map(norm));
  const count = steps.filter(s => done.has(norm(s.id))).length;
  const held = !!progression?.heldCompletions?.[adventure?.id];
  return { accepted: held || count >= Math.ceil(steps.length * 0.6), count, total: steps.length };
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
 * Returns true if `roomName` is a secret room on `adventure`.
 */
export function isSecretRoom(adventure, roomName) {
  const secrets = adventure?.secretRooms;
  if (!secrets || !roomName) return false;
  return Object.keys(secrets).some(r => norm(r) === norm(roomName));
}

/**
 * Returns true if `roomName` is a secret room that has NOT yet been discovered
 * (hidden from the Area Map and Locations list until unlocked via [unlock_room: ...]).
 */
export function isSecretRoomHidden(adventure, roomName, progression = {}) {
  const secrets = adventure?.secretRooms;
  if (!secrets || !roomName) return false;
  const entry = Object.entries(secrets).find(([r]) => norm(r) === norm(roomName));
  if (!entry) return false;
  const unlocked = progression?.unlockedRooms?.[adventure.id] || [];
  return !unlocked.some(r => norm(r) === norm(entry[0]));
}

export function getSecretRoomInfo(adventure, roomName) {
  const secrets = adventure?.secretRooms;
  if (!secrets || !roomName) return null;
  const entry = Object.entries(secrets).find(([r]) => norm(r) === norm(roomName));
  return entry ? { room: entry[0], ...entry[1] } : null;
}

/**
 * Unlocks a locked room OR reveals a hidden secret room on
 * character.progression.unlockedRooms[adventure.id].
 */
export function unlockAdventureRoom(character, adventure, roomName) {
  if (!roomName) return { character, room: null, newlyUnlocked: false, isSecret: false };
  const locks = adventure?.roomLocks || {};
  const secrets = adventure?.secretRooms || {};
  const lockEntry = Object.entries(locks).find(([r]) => norm(r) === norm(roomName));
  const secretEntry = !lockEntry ? Object.entries(secrets).find(([r]) => norm(r) === norm(roomName)) : null;
  const match = lockEntry || secretEntry;
  if (!match) return { character, room: null, newlyUnlocked: false, isSecret: false };
  const canonicalRoom = match[0];
  const existing = character?.progression?.unlockedRooms?.[adventure.id] || [];
  if (existing.some(r => norm(r) === norm(canonicalRoom))) {
    return { character, room: canonicalRoom, newlyUnlocked: false, isSecret: Boolean(secretEntry) };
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
    isSecret: Boolean(secretEntry),
  };
}

/**
 * Awards +3 Reputation and +1 Bonus Skill Point (idempotently, once per room)
 * when the hero overcomes a secret room's special danger (type 'both' or 'danger').
 */
export function applySecretDangerCleared(character, adventure, roomName) {
  const info = getSecretRoomInfo(adventure, roomName);
  if (!info || (info.type !== 'both' && info.type !== 'danger')) {
    return { character, room: null, newlyCleared: false, reputationAwarded: 0, skillPointsAwarded: 0 };
  }
  const existing = character?.progression?.clearedSecretDangers?.[adventure.id] || [];
  if (existing.some(r => norm(r) === norm(info.room))) {
    return { character, room: info.room, newlyCleared: false, reputationAwarded: 0, skillPointsAwarded: 0 };
  }
  const reputationAwarded = Number(info.dangerReputation) || 3;
  const skillPointsAwarded = Number(info.dangerSkillPoints) || 1;
  return {
    character: {
      ...character,
      reputation: (character?.reputation || 0) + reputationAwarded,
      skillPoints: (character?.skillPoints || 0) + skillPointsAwarded,
      progression: {
        ...(character?.progression || {}),
        clearedSecretDangers: {
          ...(character?.progression?.clearedSecretDangers || {}),
          [adventure.id]: [...existing, info.room],
        },
      },
    },
    room: info.room,
    newlyCleared: true,
    reputationAwarded,
    skillPointsAwarded,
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
