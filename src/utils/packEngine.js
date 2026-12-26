// Pure helpers for tactical Drop Pack / Pick Up Pack in combat & exploration.
// Keeps equipped weapons, shield, armor, clothing, rings, amulets, and hip gear
// on the hero while setting down the backpack and all unequipped carried items
// so encumbrance drops immediately.

export function dropCharacterPack(character, { adventureId = null, location = 'Unknown' } = {}) {
  if (!character) return { character, dropped: null };
  const existing = character.progression?.droppedPack;
  if (existing && (existing.backpack || existing.items?.length)) {
    return { character, dropped: null };
  }

  const backpack = character.equipment?.backpack || null;
  const inventory = Array.isArray(character.inventory) ? [...character.inventory] : [];

  // Count every equipped item EXCEPT the backpack itself so we keep all worn/held gear.
  const keepCounts = new Map();
  Object.entries(character.equipment || {}).forEach(([slot, itemName]) => {
    if (slot === 'backpack' || !itemName) return;
    keepCounts.set(itemName, (keepCounts.get(itemName) || 0) + 1);
  });

  const keptInventory = [];
  const droppedItems = [];
  for (const item of inventory) {
    const remaining = keepCounts.get(item) || 0;
    if (remaining > 0) {
      keptInventory.push(item);
      keepCounts.set(item, remaining - 1);
    } else {
      droppedItems.push(item);
    }
  }

  // Nothing to drop (no backpack and no unequipped items)
  if (!backpack && droppedItems.length === 0) {
    return { character, dropped: null };
  }

  // Ensure the backpack itself is not duplicated if it was also in inventory
  const packItems = backpack
    ? (() => {
        const idx = droppedItems.indexOf(backpack);
        if (idx !== -1) {
          const copy = [...droppedItems];
          copy.splice(idx, 1);
          return copy;
        }
        return droppedItems;
      })()
    : droppedItems;

  const dropped = {
    adventureId,
    location,
    backpack,
    items: packItems,
  };

  return {
    dropped,
    character: {
      ...character,
      inventory: keptInventory,
      equipment: {
        ...(character.equipment || {}),
        backpack: null,
      },
      progression: {
        ...(character.progression || {}),
        droppedPack: dropped,
      },
    },
  };
}

export function pickUpCharacterPack(character, { adventureId = null, location = null } = {}) {
  const pack = character?.progression?.droppedPack;
  if (!pack) return { character, recovered: null };

  const sameAdv = !pack.adventureId || !adventureId || pack.adventureId === adventureId;
  const sameRoom = !pack.location || !location || pack.location.toLowerCase() === String(location).toLowerCase();
  if (!sameAdv || !sameRoom) {
    return { character, recovered: null };
  }

  const nextInventory = [...(character.inventory || [])];
  if (pack.backpack) nextInventory.push(pack.backpack);
  if (Array.isArray(pack.items)) nextInventory.push(...pack.items);

  const nextEquipment = { ...(character.equipment || {}) };
  if (pack.backpack && !nextEquipment.backpack) {
    nextEquipment.backpack = pack.backpack;
  }

  return {
    recovered: pack,
    character: {
      ...character,
      inventory: nextInventory,
      equipment: nextEquipment,
      progression: {
        ...(character.progression || {}),
        droppedPack: null,
      },
    },
  };
}

const PACK_BACK_RE = /\b(?:pick(?:ing)? up|grab|collect|retrieve|recover|gather|shoulder|sling|take|get|fetch|pull|haul|hoist|heave)\b([^.!?;]{0,40}?)\b(?:my|the) (?:back)?pack\b/i;

/**
 * True when the player's own words pick the dropped pack up again. The story used
 * to agree while the pack stayed behind, to be lost with everything in it.
 */
export function wantsPackBack(text) {
  const said = String(text || '').replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' '); // not what is said aloud
  const m = said.match(PACK_BACK_RE);
  if (!m || /\b(?:from|out of|of|in|into|inside|behind|near|by|beside|at|to|past|over|without|off)\s*$/i.test(m[1])) return false;
  return !/\b(?:don't|do not|not|never|without|instead of|before I|leave|leaving)\b[^.!?;]{0,20}$/i.test(said.slice(0, m.index));
}

const PACK_DOWN_RE = /\b(?:set|put|drop|lay|lean|rest|lower|dump|toss|throw|leave|unshoulder|shrug off|slip off|take off|sling off)\b([^.!?;]{0,25}?)\b(?:my|the) (?:heavy |whole )?(?:back)?pack\b(?! (?:horse|mule|animal|pony|donkey|strap))([^.!?;]{0,30})/i;
const MOVES_RE = /\b(?:enter|go|walk|step|cross|climb|follow|head|move|run|hurry|slip) (?!off\b)/i;

/**
 * True when the player's own words set the pack down, as { moving } when they walk
 * somewhere first. The story agreed while the engine went on counting the weight.
 */
export function wantsPackDown(text) {
  const said = String(text || '').replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' ');
  const m = said.match(PACK_DOWN_RE);
  if (!m || /\b(?:from|out of|of|in|into|inside|behind|near|by|beside|at|to|past|over|under|against|on)\s*$/i.test(m[1])) return null;
  if (/^\s*(?:back )?on\b(?! (?:the|a|my) )/i.test(m[2])) return null; // "I put my pack back on"
  const before = said.slice(0, m.index);
  if (/\b(?:don't|do not|not|never|without|instead of|won't|cannot|can't)\b[^.!?;]{0,20}$/i.test(before)) return null;
  return { moving: MOVES_RE.test(before) };
}

/** Move a pack just set down to the room the hero has walked into. */
export function movePackTo(character, location) {
  const pack = character?.progression?.droppedPack;
  if (!pack || !location) return character;
  return { ...character, progression: { ...character.progression, droppedPack: { ...pack, location } } };
}

/** Take back the pack set down in a scene that is over; `prefix` names the kind of scene ('patrol:'). */
export function gatherPackFrom(character, prefix) {
  const pack = character?.progression?.droppedPack;
  return pack && String(pack.adventureId || '').startsWith(prefix)
    ? pickUpCharacterPack(character)
    : { character, recovered: null };
}

export function forfeitDroppedPack(character) {
  const pack = character?.progression?.droppedPack;
  if (!pack) return { character, lost: null };
  return {
    lost: pack,
    character: {
      ...character,
      progression: {
        ...(character.progression || {}),
        droppedPack: null,
      },
    },
  };
}

/** GM prompt line saying where the hero's dropped pack lies, or '' if none. */
export function droppedPackNote(character, adventureId, location) {
  const pack = character?.progression?.droppedPack;
  if (!pack || pack.adventureId !== adventureId) return '';
  return pack.location === location
    ? "\nThe player's own pack lies here where they set it down. It is safe and in plain sight; they pick it up with the Pick Up Pack button."
    : `\nThe player's own pack is not here: they set it down in ${pack.location}.`;
}
