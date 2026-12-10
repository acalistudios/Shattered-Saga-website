// Deterministic reward-item engine: cooldowns, active effects, passive gear
// bonuses, and weapon profiles. Extracted from useGameState so the rules can be
// tested without mounting a React hook. Everything here is pure — callers pass a
// character in and get a new character (or a plain result) back.
import { getRewardItemByName } from '../data/rewardItems';
import { parseStrungBow, STARFALL_BOWSTRING } from './bowstring';
import { getWeaponType, isTwoHandedMelee, TWO_HAND_DAMAGE_BONUS } from '../data/gearStats';
import { getItemTextSkillBonus } from './itemTextBonuses';

// Canonical empty progression block. DEFAULT_CHARACTER in useGameState spreads
// this so the two cannot drift apart.
export const DEFAULT_PROGRESSION = {
  levelHpBonus: 0,
  boons: [],
  completedRewardClaims: [],
  pendingRewardChoices: [],
  completedObjectives: {},
  completedEndings: {},
  itemCooldowns: {},
  temporarySkillPenalties: {},
  activeItemEffects: [],
  // Resurrection state (see utils/resurrectionEngine.js). Permanent once set.
  undead: false,
  resurrectionCount: 0,
  npcReactionPenalty: 0,
  lostAttributes: [],
  pendingGearRecovery: null
};

// Base weapon stats come from data/gearStats.js (the same table the shop and
// inventory describe). Unknown hand items fall back to a 1d6 light weapon.
export function getWeaponProperties(weaponName) {
  if (!weaponName) return { name: "Unarmed Strike", dice: "1d3", skill: "brawling", hands: 1, traitHit: 0, type: null };
  const type = getWeaponType(weaponName);
  // traitHit is kept apart from attackBonus: attackBonus means "magic weapon"
  // elsewhere (it lets a blade hurt incorporeal foes), and a rapier is not magic.
  if (type) return { name: weaponName, dice: type.dice, skill: type.skill, damageType: type.damageType, hands: type.hands, ranged: !!type.ranged, traitHit: type.hitMod || 0, type };
  return { name: weaponName, dice: "1d6", skill: "light_weapons", hands: 1, traitHit: 0, type: null }; // default light weapon
}

export function getMagicBonus(itemName) {
  if (!itemName) return 0;
  const strung = parseStrungBow(itemName);
  if (strung) return strung.bonus;
  const match = itemName.match(/\+(\d+)\b/);
  return match ? parseInt(match[1], 10) : 0;
}

export function getGameHourStamp(day, hour) {
  return ((day || 1) - 1) * 24 + (hour || 0);
}

export function getAdventureStartClock(stats, adventure) {
  // Authored openings may advance the campaign, never rewind cooldowns or trails.
  const hours = Math.max(
    getGameHourStamp(stats?.day, stats?.hour),
    getGameHourStamp(adventure?.startingDay ?? 1, adventure?.startingHour ?? 13)
  );
  return { day: Math.floor(hours / 24) + 1, hour: hours % 24 };
}

export function getCharacterHourStamp(character) {
  return getGameHourStamp(character?.stats?.day || 1, character?.stats?.hour ?? 13.0);
}

export function getItemCooldownKey(itemName, effectId = 'primary') {
  const rewardItem = getRewardItemByName(itemName);
  return `${rewardItem?.id || itemName}:${effectId}`;
}

export function getCooldownReady(character, itemName, effectId = 'primary') {
  const key = getItemCooldownKey(itemName, effectId);
  const cooldown = character?.progression?.itemCooldowns?.[key];
  if (!cooldown) return true;
  if (cooldown.reset === 'rest') return false;
  return getCharacterHourStamp(character) >= (cooldown.readyAtHours || 0);
}

export function setItemCooldownOnCharacter(character, itemName, effectId = 'primary', reset = 'rest', hours = 0) {
  const key = getItemCooldownKey(itemName, effectId);
  const readyAtHours = reset === '8_hours' ? getCharacterHourStamp(character) + (hours || 8) : null;
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      itemCooldowns: {
        ...(character.progression?.itemCooldowns || {}),
        [key]: { reset, readyAtHours }
      }
    }
  };
}

export function addActiveItemEffectToCharacter(character, effect) {
  const effects = character.progression?.activeItemEffects || [];
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      activeItemEffects: [
        ...effects.filter(active => active.id !== effect.id),
        effect
      ]
    }
  };
}

export function removeActiveItemEffectsFromCharacter(character, effectIds) {
  const blockedIds = new Set(effectIds);
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      activeItemEffects: (character.progression?.activeItemEffects || []).filter(effect => !blockedIds.has(effect.id))
    }
  };
}

// Scene-scoped item effects (stances, underwater breathing, kindled flame) last
// until the scene turns over, not until the next rest. Without this they would
// keep applying for the rest of the day; rest recovery clears everything anyway.
export function clearSceneItemEffectsFromCharacter(character) {
  const effects = character?.progression?.activeItemEffects || [];
  if (!effects.some(effect => effect.expires === 'scene')) return character;
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      activeItemEffects: effects.filter(effect => effect.expires !== 'scene')
    }
  };
}

export function addTemporarySkillPenaltyToCharacter(character, skillId, amount = 1) {
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      temporarySkillPenalties: {
        ...(character.progression?.temporarySkillPenalties || {}),
        [skillId]: (character.progression?.temporarySkillPenalties?.[skillId] || 0) + amount
      }
    }
  };
}

export function clearRestItemCooldowns(character) {
  const currentCooldowns = character?.progression?.itemCooldowns || {};
  const itemCooldowns = Object.fromEntries(
    Object.entries(currentCooldowns).filter(([, cooldown]) => cooldown?.reset !== 'rest')
  );
  return {
    ...character,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(character.progression || {}),
      itemCooldowns
    }
  };
}

export function applyRewardRestRecovery(character) {
  const resetCharacter = clearRestItemCooldowns(character);
  return {
    ...resetCharacter,
    progression: {
      ...DEFAULT_PROGRESSION,
      ...(resetCharacter.progression || {}),
      temporarySkillPenalties: {},
      activeItemEffects: [],
      // Bend Luck recharges at rest (utils/luck.js).
      bendLuckUsed: 0,
      bendLuckArmed: false,
      // Counts ration rests (first one shows the first-camp painting).
      restsTaken: (resetCharacter.progression?.restsTaken || 0) + 1
    }
  };
}

export function getEquippedItemNames(character) {
  return Object.values(character?.equipment || {}).filter(Boolean);
}

export function characterHasAffinity(character, affinity) {
  return !!affinity && (character?.element || '').toLowerCase() === affinity;
}

/**
 * Skill bonuses from gear. Relics and adventure items are read from their own
 * text (utils/itemTextBonuses.js); companion parting gifts and shop kits are
 * below. `adventureId` is the adventure being played. Also returns `notes`
 * (what situational bonuses are meant for) and `onceUsed` (once-per-adventure
 * charms this check spends).
 */
export function getPassiveRewardSkillBonus(character, skillId, { adventureId = null } = {}) {
  if (!skillId) return { bonus: 0, labels: [], notes: [], onceUsed: [] };
  const equipped = getEquippedItemNames(character);
  const fromText = getItemTextSkillBonus(character, skillId, { adventureId });
  let bonus = fromText.bonus;
  const labels = [...fromText.labels];

  // Kaelen's parting gift, which must be equipped.
  equipped.forEach(itemName => {
    const lower = itemName.toLowerCase();
    let itemBonus = 0;
    if (lower.includes("kaelen's tempered sledge") && ['athletics', 'smithing'].includes(skillId)) itemBonus = 1;

    if (itemBonus > 0) {
      bonus += itemBonus;
      labels.push(`${itemName} +${itemBonus}`);
    }
  });

  // Portable parting boon relics & charms that grant bonuses when equipped or carried
  const allCarried = [
    ...equipped,
    ...(character?.inventory || [])
  ].map(i => (typeof i === 'string' ? i : i?.name || ''));

  const seenBoons = new Set();
  allCarried.forEach(itemName => {
    const lower = itemName.toLowerCase();
    if (seenBoons.has(lower)) return;
    seenBoons.add(lower);
    let boonBonus = 0;
    if (lower.includes("silas's bone fang") && ['animal_rapport', 'tracking'].includes(skillId)) boonBonus = 1;
    else if (lower.includes("skritt's lockpick shim") && ['thievery', 'trapping'].includes(skillId)) boonBonus = 1;
    else if (lower.includes('clockwork mainspring') && ['crafting', 'arcane_drawing'].includes(skillId)) boonBonus = 1;
    else if (lower.includes('consecrated healing draught') && ['negotiation', 'insight', 'leadership', 'empathy'].includes(skillId)) boonBonus = 1;
    // Shop tool kits & masterwork tools: carried, they help the work they are for.
    else if (/^crafting tools\b/.test(lower) && skillId === 'crafting') boonBonus = 1;
    else if (/^smithing tools\b/.test(lower) && skillId === 'smithing') boonBonus = 1;
    else if (/^masterwork tool kit\b/.test(lower) && !lower.includes('+2') && ['crafting', 'smithing'].includes(skillId)) boonBonus = 1;
    else if (/^masterwork lockpicks\b/.test(lower) && skillId === 'lockpicking') boonBonus = 1;
    // Fine clothes open doors: +1 to talk, bluff and perform.
    else if (/fine clothing|silk robes/.test(lower) && ['negotiation', 'deception', 'performance'].includes(skillId)) boonBonus = 1;

    if (boonBonus > 0) {
      bonus += boonBonus;
      labels.push(`${itemName} +${boonBonus}`);
    }
  });

  // Persistent companion parting boons & consumed-draught benedictions
  const cBoons = character?.progression?.companionBoons || {};
  if (cBoons.animalBonus && ['animal_rapport', 'tracking', 'survival'].includes(skillId)) {
    bonus += cBoons.animalBonus;
    labels.push(`Silas's Bond +${cBoons.animalBonus}`);
  }
  if (cBoons.localNpcSocialBonus && ['negotiation', 'insight', 'leadership', 'empathy'].includes(skillId) && !seenBoons.has('consecrated healing draught')) {
    bonus += cBoons.localNpcSocialBonus;
    labels.push(`Sister Maren's Benediction +${cBoons.localNpcSocialBonus}`);
  }

  return { bonus, labels, notes: fromText.notes, onceUsed: fromText.onceUsed };
}

export function getRewardWeaponProfile(rawWeaponName, character, enemy = null, activeAdventureId = null) {
  // A Starfall-strung bow keeps its own traits under the base name; the
  // installed string sets its bonus (utils/bowstring.js).
  const strung = parseStrungBow(rawWeaponName);
  const weaponName = strung ? strung.baseName : rawWeaponName;
  const base = getWeaponProperties(weaponName);
  const lower = (weaponName || '').toLowerCase();
  const effects = [];
  let dice = base.dice;
  let skill = base.skill;
  // Prefer the reward table's declared bonus over parsing "+N" out of the display
  // name: not every rewarded weapon spells its bonus in its name (Black-Crown
  // Longbow and Glass Thorn Dagger are both +1 but read as +0 by name alone).
  const rewardEntry = getRewardItemByName(weaponName);
  let attackBonus = Math.max(getMagicBonus(weaponName), rewardEntry?.bonus || 0);
  // Two-handed melee weapons get a flat damage bonus (data/gearStats.js).
  let damageBonus = isTwoHandedMelee(base) ? TWO_HAND_DAMAGE_BONUS : 0;

  // Named two-handers start from at least the 1d10 of an ordinary one, so a
  // reward is never weaker than a shop weapon of the same kind.
  if (lower.includes('champion maul +2')) {
    dice = '1d10+1';
    skill = 'heavy_weapons';
  } else if (lower.includes("kaelen's tempered sledge")) {
    dice = '1d10';
    skill = 'heavy_weapons';
  } else if (lower.includes('aether-wrench')) {
    dice = '1d6';
    skill = 'light_weapons';
    attackBonus = Math.max(1, attackBonus);
    base.damageType = 'blunt';
  } else if (lower.includes('runic ice-chisel')) {
    dice = '1d4';
    skill = 'light_weapons';
    attackBonus = Math.max(1, attackBonus);
    base.damageType = 'piercing';
    attackBonus = Math.max(attackBonus, 1);
  } else if (lower.includes('frostfire glaive +3')) {
    dice = '1d10';
    skill = 'heavy_weapons';
    if (getCooldownReady(character, weaponName, 'frostfire_strike')) {
      damageBonus += 3;
      effects.push({ type: 'cooldown', itemName: weaponName, effectId: 'frostfire_strike', reset: 'rest', text: '+3 frostfire damage' });
    }
  } else if (lower.includes('dawnbound sickle +3')) {
    dice = '1d6';
    skill = 'light_weapons';
    const targetText = `${activeAdventureId || ''} ${enemy?.name || ''} ${enemy?.role || ''} ${enemy?.desc || ''}`.toLowerCase();
    if (/(harvest_hill_hunger|hunger|root|vine|famine|pact-bound|pact)/.test(targetText)) {
      damageBonus += 2;
      effects.push({ type: 'passive', text: '+2 damage vs pact-bound growth' });
    }
  } else if (lower.includes('basalt warhammer +2')) {
    dice = '1d10';
    skill = 'heavy_weapons';
    if (getCooldownReady(character, weaponName, 'fire_core_strike')) {
      damageBonus += 2;
      effects.push({
        type: 'cooldown',
        itemName: weaponName,
        effectId: 'fire_core_strike',
        reset: characterHasAffinity(character, 'fire') ? '8_hours' : 'rest',
        text: '+2 fire damage'
      });
    }
  } else if (lower.includes('black-crown longbow')) {
    dice = '1d6';
    skill = 'marksmanship';
    damageBonus += 1;
    if (characterHasAffinity(character, 'fire') && getCooldownReady(character, weaponName, 'fire_arrow')) {
      damageBonus += 2;
      effects.push({ type: 'cooldown', itemName: weaponName, effectId: 'fire_arrow', reset: '8_hours', text: '+2 fire damage' });
    }
  } else if (lower.includes('sky-stalker composite bow +2')) {
    dice = '1d8+1';
    skill = 'marksmanship';
  } else if (lower.includes('glass thorn dagger')) {
    dice = '1d4';
    skill = 'light_weapons';
    effects.push({
      type: 'poison',
      chance: characterHasAffinity(character, 'water') ? 0.75 : 0.5,
      text: characterHasAffinity(character, 'water') ? '75% poison chance' : '50% poison chance'
    });
  }

  if (strung) {
    attackBonus = strung.bonus;
    const targetText = `${activeAdventureId || ''} ${enemy?.name || ''} ${enemy?.role || ''} ${enemy?.desc || ''}`.toLowerCase();
    if (/(astral|flying|airborne|incorporeal|spirit|wraith|ghost)/.test(targetText) && getCooldownReady(character, STARFALL_BOWSTRING, 'starfall_shot')) {
      damageBonus += 3;
      effects.push({
        type: 'cooldown',
        itemName: STARFALL_BOWSTRING,
        effectId: 'starfall_shot',
        reset: 'rest',
        text: characterHasAffinity(character, 'air') ? '+3 starfall damage; ignores cover' : '+3 starfall damage vs astral/flying/incorporeal target'
      });
    }
  }

  return { ...base, dice, skill, attackBonus, damageBonus, effects };
}

export const PEARL_MEMORY_REROLL_SKILLS = ['lore', 'insight', 'perception', 'negotiation', 'deception'];
export const PEARL_MEMORY_REROLL_BONUS = 2;

/**
 * Executes an immediate +2 reroll of the last failed mental/social check using Pearl Memory Scale.
 * Pure & testable: accepts an injected opposed-check runner (executeOpposedCheck in production).
 */
export function executePearlMemoryReroll(character, lastCheck, itemName, checkRunner) {
  if (!lastCheck || lastCheck.success || lastCheck.rerolled || !PEARL_MEMORY_REROLL_SKILLS.includes(lastCheck.skillId)) {
    return {
      ok: false,
      error: 'Pearl Memory Scale can only be used immediately after a failed Lore, Insight, Perception, Negotiation, or Deception check.',
    };
  }
  if (!getCooldownReady(character, itemName, 'memory_reroll')) {
    return { ok: false, error: `${itemName} is on cooldown until your next rest.` };
  }

  const skillName = lastCheck.skillName || lastCheck.skillId;
  const primaryAttrRaw = lastCheck.primaryAttr || 'intellect';
  const secondaryAttrRaw = lastCheck.secondaryAttr || 'empathy';
  const primaryAttr = primaryAttrRaw.charAt(0).toUpperCase() + primaryAttrRaw.slice(1);
  const secondaryAttr = secondaryAttrRaw.charAt(0).toUpperCase() + secondaryAttrRaw.slice(1);
  const primaryScore = Number(lastCheck.primaryScore ?? character?.attributes?.[primaryAttrRaw] ?? 2);
  const secondaryScore = Number(lastCheck.secondaryScore ?? character?.attributes?.[secondaryAttrRaw] ?? 2);
  const skillRanks = Number(lastCheck.skillRanks ?? character?.skills?.[lastCheck.skillId] ?? 0);
  const difficulty = lastCheck.difficulty || 'professional';
  const roleplayModifier = Number(lastCheck.roleplayModifier || 0) + PEARL_MEMORY_REROLL_BONUS;
  const resistanceModifier = Number(lastCheck.resistanceModifier || 0);
  const potencyModifier = Number(lastCheck.potencyModifier || 0);

  const rerollResult = checkRunner({
    skillName,
    primaryAttr,
    primaryScore,
    secondaryAttr,
    secondaryScore,
    skillRanks,
    difficulty,
    roleplayModifier,
    resistanceModifier,
    potencyModifier,
  });

  const isAether = characterHasAffinity(character, 'aether');
  let nextCharacter = setItemCooldownOnCharacter(character, itemName, 'memory_reroll', 'rest');
  if (!isAether) {
    nextCharacter = addTemporarySkillPenaltyToCharacter(nextCharacter, lastCheck.skillId, 1);
  }

  const nextLastCheck = {
    ...lastCheck,
    success: Boolean(rerollResult.success),
    playerRoll: rerollResult.playerTotal,
    resistanceRoll: rerollResult.resistanceTotal,
    rerolled: true,
  };

  const outcomeLabel = rerollResult.success
    ? `SUCCESS (margin +${rerollResult.margin})`
    : `FAILURE (margin ${rerollResult.margin})`;
  const costText = isAether
    ? 'Aether affinity waives the memory-cost penalty.'
    : `Memory cost: -1 to ${skillName} until your next rest.`;
  const logText = `[Reward Item Used: ${itemName}. Immediate +${PEARL_MEMORY_REROLL_BONUS} Reroll on ${skillName} (${difficulty}): Rolled ${rerollResult.playerTotal} vs ${rerollResult.resistanceTotal} — ${outcomeLabel}. ${costText} Cooldown: once per rest.]`;

  return {
    ok: true,
    nextCharacter,
    rerollResult,
    nextLastCheck,
    costText,
    logText,
    meta: {
      skillId: lastCheck.skillId,
      skillName,
      primaryAttr: primaryAttrRaw,
      primaryScore,
      secondaryAttr: secondaryAttrRaw,
      secondaryScore,
      skillRanks,
      difficulty,
      roleplayModifier,
    },
  };
}
