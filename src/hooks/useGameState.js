import { describeSpecialRewards } from '../data/rewardConditions';
import { endingItemsOwed, knownEnding } from '../data/endingItems';
import { acceptedWager, countRoll, countRollOn, isBetCharge, noBetsReminder, offeredBet, openWager, placedNote, placeWager, raiseContest, settledNote, settleWager, untaggedStake, wagerReminder, wagerVerdict } from '../utils/wager';
import { actionTime } from '../utils/actionTime';
import { applyKeepsake, claimKeepsake, roadKeepsake } from '../utils/trustGifts';
import { useState, useEffect, useCallback, useRef } from 'react';
import storage from '../utils/storage';
import { GMS, SAGA_ENGINES, BASE_SYSTEM_PROMPT, SKILLS_LIST, PROFESSIONS_LIST, ELEMENTS_LIST, getGm, DEFAULT_GM_ID, PREMIUM_TURN_COST } from '../data/gms';
import { getArmorType, getShieldSoakDie, getShieldRollBonus, getDualWield, getDualWieldPenalty, getParryDie, isShieldName, getPlayerFightingStyle, getMatchupModifiers, inferFightingStyle, getArmorPieces, traitDamageMods, getWeaponType } from '../data/gearStats';
import { calculateWeightAndVolume, clearLostEquipment, getItemDetails, getEquippedDefenseGear } from '../utils/items';
import { generateCompletion, executeOpposedCheck, rollDie, rollAttributePrimary, rollAttributeSecondary, rollSkillRanks } from '../utils/ai';
import { ADVENTURES_LIST } from '../data/adventures';
import { renameMerchantKeys, renameAdventureTrades } from '../utils/merchantRenames';
import { stripJournalTags } from '../utils/playerInput';
import { strikeLeftFoeAlive } from '../utils/strikeOutcome';
import { forgetFoe, rememberFoe, returningHp } from '../utils/foeMemory';
import { getAdventureById } from '../data/adventureLookup';
import { checkSafetyViolation, getGMStrikeWarning, getGMSternWarning, calculateLockoutExpiry, isGloballyBanned } from '../utils/safety';
import { generateMerchantStock, TAVERNS, getTrainerConfig } from '../data/downtimeMerchants';
import { ADVENTURE_ECONOMY_METADATA } from '../data/adventureEconomy';
import { getDifficultyScaling } from '../data/difficultyScaling';
import { getAdventureRewardModel, levelHpGain, skillRankCost, SKILL_RANK_CAP, TRAININGS_PER_ADVENTURE } from '../data/progressionRewards';
import { getRewardItemByName } from '../data/rewardItems';
import {
  DEFAULT_PROGRESSION,
  getMagicBonus,
  getCooldownReady,
  setItemCooldownOnCharacter,
  addActiveItemEffectToCharacter,
  removeActiveItemEffectsFromCharacter,
  clearSceneItemEffectsFromCharacter,
  applyRewardRestRecovery,
  characterHasAffinity,
  getPassiveRewardSkillBonus,
  getRewardWeaponProfile
} from '../utils/rewardEngine';
import {
  rollResurrectionAttributeChoices,
  applyResurrection,
  collectCarriedGear,
  getUndeadSocialPenalty,
  isUndead,
  getAvailableResurrectionSites,
  canRecoverGearHere,
  recoverGear,
  resolveGearTrailTick,
  applyGearTrailTick,
  performQuietReturn,
} from '../utils/resurrectionEngine';
import { getDivineInterventionItem, getCompletionGifts, UNDEATH_CURE_ITEM } from '../data/resurrection';
import { resolveGearRecovery } from '../data/gearRecovery';
import { getGameHourStamp, getAdventureStartClock, executePearlMemoryReroll } from '../utils/rewardEngine';
import { installStarfallBowstring, strungBowName, STARFALL_BOWSTRING } from '../utils/bowstring';
import { resolveCombatTarget } from '../utils/combatTarget';
import { filterGmItemGrants, filterGmCurrencyChanges, isElementalUnlockAllowed } from '../utils/rewardPolicy';
import { claimDepot, isAtDepot, settleConfiscatedOnCompletion, shouldConfiscateOnEntry, reclaimDepotHold } from '../utils/depotEngine';
import { historyForGm, latestSuggestions, tidyGmReply, quietFightNote, coinNote, handedItemNote, isRepeatCharge } from '../utils/gmHistory';
import { dropCharacterPack, droppedPackNote, pickUpCharacterPack, forfeitDroppedPack, gatherPackFrom, movePackTo, wantsPackBack, wantsPackDown } from '../utils/packEngine';
import {
  fleePackAnimalOnCombat,
  rejoinPackAnimal,
  loadToSaddlebag,
  unloadFromSaddlebag,
} from '../utils/packAnimalEngine';
import { getSupplyDepot } from '../data/supplyDepot';
import { rollDiceExpression } from '../utils/dice';
import { enemyStyleFromNpc, enemyStyleFromWeapon, rollEnemyDefense, mundaneDamageFactor, mundaneImmunityFromArmor } from '../utils/enemyDefense';
import { getAttackPenalty } from '../utils/combatModifiers';
import { ammoKindForWeapon, countAmmo, takeOneAmmo, recordSpent, rollRecovery, returnRecovered, spentTotal, listThrowables, takeItemAt, gatherRocks, RECOVERY_SEARCH_DIFFICULTY } from '../utils/ammoRecovery';
import { resolveThrow, isIncorporeal, SMOKE_ROUNDS } from '../utils/throwing';
import { critBonus, isFumble, foeFumbled, CRIT_NOTE, FUMBLE_NOTE } from '../utils/criticals';
import { getCoating, coatingDamage, getScroll, isThrowOnly, isMajorPotion, MAJOR_POTION } from '../utils/itemUses';
import { forgeBlocker, forgePlateArmor, PLATE_RECIPE } from '../utils/forging';
import { cannotAttack, conditionMods, conditionText, addCondition, normalizeCondition, tickEnemyConditions, resolveCinderbreath, CINDERBREATH_BURN_ROUNDS, CONDITIONS, MAX_GM_DURATION, STATUS_TAG_RE, resolveTideMend, stoneMantleRounds } from '../utils/conditions';
import { claimSearchFind, applySearchFind, formatCoin, TREASURE_FINDS_PER_ADVENTURE } from '../data/payouts';
import { merchantsAtLocation, detectMentionedMerchants, buyFromMerchant, sellToMerchant, recordHaggle, haggleToday, merchantOffer, undoTrade } from '../utils/adventureTrade';
import { recordDiscoveries, resolveLoanRemovals, returnLoan, settleLoansOnLeave, settleMissingLoans, getLoan } from '../utils/discoveries';
import {
  PATROL_FOES, patrolGearRecovery, isPatrolId, patrolEncounterIdOf, patrolIdFor, beginPatrol, markPatrolFought,
  normalizePatrolOutcome, rollPatrolOutcomeLoot, finishPatrol as applyPatrolFinish, describePatrolResult, FLEE_PURSUIT_FRACTION, canBeginPatrol, getPatrolChoices, selectPatrolChoices,
} from '../utils/patrolEngine';
import {
  isArenaId, arenaIdFor, beginArenaBout, markArenaFought, normalizeArenaOutcome,
  finishArenaBout, describeArenaResult, canEnterArena,
} from '../utils/arenaEngine';
import { isBackendConfigured, fetchMe, generateViaBackend, summarizeViaBackend, getToken } from '../utils/authApi';
import { localSlotsOwnedByOtherAccount, prepareLocalSlotsForAccount } from '../utils/cloudSaves';
import { consumeRationFromInventory, resolveRest, restHealAmount, hungryRestFatigue } from '../utils/restEngine';
import { canDeferNarrationCosts, createPreparedNarrationTurn } from '../utils/narrationTurn';
import { luckRank, bendLuckBonus, isLuckArmed, bendRoll, armBendLuck, spendArmedLuck, cancelBendLuck } from '../utils/luck';
import { getCompanionById, getCompanionsForAdventure, getCompanionRollAssist } from '../data/companions';
import { applyCompanionCampfireDuty } from '../data/campfireInterludes';
import { getKeystoneStatModifiers } from '../data/keystoneShards';
import { detectArtMoments, markArtSeen } from '../utils/artMoments';
import {
  getQuestStepProgress,
  applyQuestStepCompletion,
  isRoomLocked,
  isSecretRoomHidden,
  unlockAdventureRoom,
  applySideQuestCompletion,
  applySecretDangerCleared,
  judgeCompletion,
} from '../utils/adventureDepth';
import { extractSuggestedActions } from '../utils/gmSuggestions';
import { objectiveIdFor } from '../utils/outcomeClaims';
import { armFromPack, needsBothHands, questGear, settleHands, wearItem } from '../utils/questGear';
import { requestedCheck, drainsFatigue, freshNames, healsSomeoneElse, isHealingDeed, withArticle } from '../utils/gmChecks';
import { GM_LIMITS, limitGm, expandItemCounts, isCompletionMilestone, companionIdFrom, roomFrom } from '../utils/gmLimits';
import { capEnemyAttacks } from '../utils/enemyAttackCaps';

function addCopperToCurrency(currency = {}, amountCp = 0) {
  const currentCp = (currency.gp || currency.gold || 0) * 100 + (currency.sp || 0) * 10 + (currency.cp || 0);
  const totalCp = Math.max(0, currentCp + Math.round(amountCp || 0));
  const gp = Math.floor(totalCp / 100);
  const sp = Math.floor((totalCp % 100) / 10);
  const cp = totalCp % 10;

  return {
    ...currency,
    gp,
    sp,
    cp,
    gold: gp
  };
}

function consumeInventoryItem(inventory, namePattern) {
  let consumed = false;
  const regex = new RegExp(`^${namePattern}(?:\\s*\\((\\d+)\\))?`, 'i');
  const nextInventory = inventory.map(item => {
    const match = item.match(regex);
    if (match && !consumed) {
      consumed = true;
      if (match[1]) {
        const count = parseInt(match[1], 10);
        if (count > 1) {
          const cleanName = item.split('(')[0].trim();
          return `${cleanName} (${count - 1})`;
        } else {
          return null; // Consumed the last one
        }
      } else {
        return null; // Consumed the only one
      }
    }
    return item;
  }).filter(Boolean);

  return { consumed, nextInventory };
}


function rollAttribute(score) {
  const rollDie = (s) => Math.floor(Math.random() * s) + 1;
  if (score <= 1) return rollDie(4);
  if (score === 2) return rollDie(6);
  if (score === 3) return rollDie(8);
  if (score === 4) return rollDie(10);
  if (score === 5) return rollDie(12);
  if (score === 6) return rollDie(20);
  if (score === 7) return rollDie(20) + rollDie(4);
  if (score === 8) return rollDie(20) + rollDie(6);
  if (score === 9) return rollDie(20) + rollDie(8);
  if (score === 10) return rollDie(20) + rollDie(10);
  return rollDie(20) + rollDie(12); // score 11+
}







function getActionCost(skillId) {
  if (!skillId) {
    return { fatigue: 0.01, time: 0.0166 }; // 1 min (1/60 hours)
  }
  
  const FATIGUE_1_SKILLS = ['acrobatics', 'athletics', 'blocking', 'brawling', 'heavy_weapons', 'light_weapons', 'performance', 'smithing'];
  const FATIGUE_05_SKILLS = ['crafting', 'escapology', 'herbalism', 'marksmanship', 'survival', 'thievery', 'thrown_weapons', 'tracking', 'trapping'];

  if (FATIGUE_1_SKILLS.includes(skillId)) {
    if (['acrobatics', 'blocking', 'brawling', 'heavy_weapons', 'light_weapons'].includes(skillId)) {
      return { fatigue: 0.1, time: 0.0028 }; // 10 seconds (10/3600 hours)
    }
    if (skillId === 'smithing') {
      return { fatigue: 1.0, time: 1.0 }; // 1 hour
    }
    if (skillId === 'athletics') {
      return { fatigue: 0.5, time: 0.1667 }; // 10 minutes
    }
    if (skillId === 'performance') {
      return { fatigue: 0.2, time: 0.1667 }; // 10 minutes
    }
    return { fatigue: 0.1, time: 0.1667 }; // fallback
  }

  if (FATIGUE_05_SKILLS.includes(skillId)) {
    if (['marksmanship', 'thrown_weapons'].includes(skillId)) {
      return { fatigue: 0.1, time: 0.0028 }; // 10 seconds in combat
    }
    if (skillId === 'crafting') {
      return { fatigue: 0.5, time: 0.5 }; // 30 minutes
    }
    if (['lockpicking', 'trapping', 'escapology', 'thievery'].includes(skillId)) {
      return { fatigue: 0.05, time: 0.0833 }; // 5 minutes
    }
    if (['tracking', 'perception', 'survival', 'herbalism'].includes(skillId)) {
      return { fatigue: 0.1, time: 0.1667 }; // 10 minutes
    }
    return { fatigue: 0.05, time: 0.0833 }; // fallback
  }

  if (['arcane_shaping', 'divine_manifestation'].includes(skillId)) {
    return { fatigue: 0.0, time: 0.0028 }; // 10 seconds (SP cast is separate)
  }

  return { fatigue: 0.01, time: 0.0166 }; // 1 minute
}

function advanceTime(currentDay, currentHour, hoursDelta) {
  let nextHour = currentHour + hoursDelta;
  let nextDay = currentDay;
  let advancedMidnight = false;
  
  while (nextHour >= 24.0) {
    nextHour -= 24.0;
    nextDay += 1;
    advancedMidnight = true;
  }
  
  return { nextDay, nextHour, advancedMidnight };
}

function formatTime(day, hourFloat) {
  const totalMinutes = Math.round(hourFloat * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `Day ${day}, ${displayHours}:${displayMinutes} ${ampm}`;
}

export function applyPriceRecovery(character) {
  if (!character) return character;
  if (!character.localEconomy) {
    character.localEconomy = {
      decay: {},
      regionDecay: {},
      relationships: {},
      lastRecoveryTime: { day: 1, hour: 13.0 }
    };
  }

  const currentDay = character.stats?.day || 1;
  const currentHour = character.stats?.hour !== undefined ? character.stats.hour : 13.0;
  const lastTime = character.localEconomy.lastRecoveryTime || { day: 1, hour: 13.0 };

  const elapsedHours = (currentDay - lastTime.day) * 24 + (currentHour - lastTime.hour);

  if (elapsedHours >= 8) {
    const recoverySteps = Math.floor(elapsedHours / 8);

    const nextDecay = { ...character.localEconomy.decay };
    const nextRegionDecay = { ...character.localEconomy.regionDecay };

    const decrementMap = (map, steps) => {
      const nextMap = {};
      for (const key in map) {
        if (map[key] && typeof map[key] === 'object') {
          const subMap = { ...map[key] };
          let hasRemaining = false;
          for (const item in subMap) {
            if (typeof subMap[item] === 'number') {
              subMap[item] = Math.max(0, subMap[item] - steps);
              if (subMap[item] > 0) hasRemaining = true;
            }
          }
          if (hasRemaining) {
            nextMap[key] = subMap;
          }
        }
      }
      return nextMap;
    };

    const cleanedDecay = decrementMap(nextDecay, recoverySteps);
    const cleanedRegionDecay = decrementMap(nextRegionDecay, recoverySteps);

    const totalNewHours = lastTime.hour + recoverySteps * 8;
    const nextLastDay = lastTime.day + Math.floor(totalNewHours / 24);
    const nextLastHour = totalNewHours % 24;

    return {
      ...character,
      localEconomy: {
        ...character.localEconomy,
        decay: cleanedDecay,
        regionDecay: cleanedRegionDecay,
        lastRecoveryTime: { day: nextLastDay, hour: nextLastHour },
        merchantStock: {}
      }
    };
  }

  return character;
}

const DEFAULT_CHARACTER = {
  name: '',
  gender: 'Other',
  age: 'middle', // 'youth' | 'middle' | 'elder'
  element: 'air',
  attributes: {
    power: 1,
    coordination: 1,
    vigor: 1,
    willpower: 1,
    intellect: 1,
    charisma: 1,
    attunement: 1,
    empathy: 1
  },
  skills: {}, // { acrobatics: 0, ... }
  professions: [], // array of ids
  hobbySkills: [], // array of ids
  virtue: '',
  vice: '',
  philosophy: 'Skeptic',
  personality: { practicality: 0, action: 0 },
  stats: { 
    hp: 10, 
    maxHp: 10, 
    tempHp: 0,
    level: 1, 
    fatigue: 15, 
    maxFatigue: 15, 
    arcaneSP: 0, 
    maxArcaneSP: 0, 
    divineSP: 0, 
    maxDivineSP: 0, 
    day: 1, 
    hour: 13.0,
    bleedingTier: 0,
    deathCountdown: null,
    defenseCount: 0,
    elementalAbility: null,
    elementalAbilityUsed: false
  },
  inventory: ['Bedroll', 'Rations (5)', 'Tinderbox', 'Waterskin'],
  active_quests: ['Explore the High Fantasy Realm'],
  completed_quests: [],
  completed_adventures: [],
  unlocked_regions: ['region1'],
  is_free_roaming: false,
  equipment: {
    head: null,
    neck: null,
    body: null,
    legs: null,
    feet: null,
    hands: null, // gloves
    hand_right: null,
    hand_left: null,
    ring_left: null,
    ring_right: null,
    backpack: 'Small Backpack',
    hip_left: null,
    hip_right: null,
    hip_left_sheathed: null,
    hip_right_sheathed: null
  },
  setting: 'High Fantasy',
  morality: 0,
  daysWithoutFood: 0,
  scars: { maxHpPenalty: 0, notes: [] },
  portraitUrl: null,
  storage: [],
  currency: { gp: 100, sp: 0, cp: 0, gold: 100, fateCoins: 0 },
  strongholds: [],
  relationships: {},
  localEconomy: {
    decay: {},
    regionDecay: {},
    relationships: {},
    lastRecoveryTime: { day: 1, hour: 13.0 }
  },
  skillPoints: 0,
  progression: { ...DEFAULT_PROGRESSION },
  availableTrainings: 0,
  trainingSlots: 0,
  storyEvents: [],
  choicesMade: {},
  confiscatedGear: [],
  companions: []
};

// Items renamed after release; saves still holding the old name get the new one.
const LEGACY_ITEM_NAMES = {
  "Vance's Consecrated Forge Wedge": "Vance's Blessed Iron Keystone",
  // Old Mara of Blackroot Hollow is now Old Hedda (Hans, 2026-11-27).
  "Mara's Smoke Bombs": "Hedda's Smoke Bombs",
};
const renameLegacyItem = (item) => (typeof item === 'string' && LEGACY_ITEM_NAMES[item]) || item;
// Vendor stock and trade logs also store item names; rename those exact strings.
const renameLegacyItemsDeep = (value) => {
  if (value == null) return value;
  let json = JSON.stringify(value);
  for (const [from, to] of Object.entries(LEGACY_ITEM_NAMES)) json = json.split(JSON.stringify(from)).join(JSON.stringify(to));
  return JSON.parse(json);
};

// A save's journal may come from an older version or an imported file with a
// different shape (e.g. { summary }); a missing recentTurns list used to blank
// the whole Play screen.
export function normalizeJournal(raw) {
  const j = raw && typeof raw === 'object' ? raw : {};
  const rawStory = typeof j.storySoFar === 'string' ? j.storySoFar : (typeof j.summary === 'string' ? j.summary : '');
  const rawTurns = Array.isArray(j.recentTurns) ? j.recentTurns : [];
  return {
    ...j,
    storySoFar: stripJournalTags(rawStory),
    recentTurns: rawTurns.map(t => (typeof t === 'string' ? stripJournalTags(t) : t)),
  };
}

export function validateCharacterSchema(raw) {
  if (!raw) return DEFAULT_CHARACTER;
  if (raw.localEconomy) raw = { ...raw, localEconomy: renameMerchantKeys(raw.localEconomy) };
  if (raw.progression?.adventureTrades) raw = { ...raw, progression: renameAdventureTrades(raw.progression) };
  if (raw.localEconomy) raw = { ...raw, localEconomy: renameLegacyItemsDeep(raw.localEconomy) };
  if (raw.progression?.adventureTrades) raw = { ...raw, progression: { ...raw.progression, adventureTrades: renameLegacyItemsDeep(raw.progression.adventureTrades) } };

  const skills = { ...DEFAULT_CHARACTER.skills };
  if (raw.skills) {
    for (const key in raw.skills) {
      skills[key] = Math.max(0, Math.min(5, Number(raw.skills[key]) || 0));
    }
    if (skills.diplomacy !== undefined) {
      if ((!skills.negotiation || skills.negotiation === 0) && skills.diplomacy > 0) {
        skills.negotiation = skills.diplomacy;
      }
      delete skills.diplomacy;
    }
  }
  if (skills.lore === undefined) skills.lore = 0;

  const gp = raw.currency?.gp ?? raw.currency?.gold ?? 100;
  const sp = raw.currency?.sp ?? 0;
  const cp = raw.currency?.cp ?? 0;

  const held = settleHands(
    Object.fromEntries(Object.entries({
      ...DEFAULT_CHARACTER.equipment,
      ...(raw.equipment || {})
    }).map(([slot, item]) => [slot, renameLegacyItem(item)])),
    Array.isArray(raw.inventory) ? raw.inventory.map(renameLegacyItem) : DEFAULT_CHARACTER.inventory
  );

  return {
    ...DEFAULT_CHARACTER,
    ...raw,
    attributes: {
      ...DEFAULT_CHARACTER.attributes,
      ...(raw.attributes || {})
    },
    skills,
    stats: {
      ...DEFAULT_CHARACTER.stats,
      ...(raw.stats || {}),
      tempHp: Math.max(0, Number(raw.stats?.tempHp) || 0)
    },
    currency: {
      ...DEFAULT_CHARACTER.currency,
      gp,
      sp,
      cp,
      gold: gp,
      fateCoins: raw.currency?.fateCoins ?? 0
    },
    equipment: held.equipment,
    inventory: held.inventory,
    active_quests: Array.isArray(raw.active_quests) ? raw.active_quests : DEFAULT_CHARACTER.active_quests,
    completed_quests: Array.isArray(raw.completed_quests) ? raw.completed_quests : DEFAULT_CHARACTER.completed_quests,
    unlocked_regions: Array.isArray(raw.unlocked_regions) ? raw.unlocked_regions : DEFAULT_CHARACTER.unlocked_regions,
    localEconomy: {
      ...DEFAULT_CHARACTER.localEconomy,
      ...(raw.localEconomy || {})
    },
    skillPoints: Math.max(0, Number(raw.skillPoints) || 0),
    progression: {
      ...DEFAULT_CHARACTER.progression,
      ...(raw.progression || {}),
      boons: Array.isArray(raw.progression?.boons) ? raw.progression.boons : [],
      completedRewardClaims: Array.isArray(raw.progression?.completedRewardClaims) ? raw.progression.completedRewardClaims : [],
      pendingRewardChoices: Array.isArray(raw.progression?.pendingRewardChoices) ? raw.progression.pendingRewardChoices : [],
      completedObjectives: typeof raw.progression?.completedObjectives === 'object' && raw.progression.completedObjectives !== null ? raw.progression.completedObjectives : {},
      completedEndings: typeof raw.progression?.completedEndings === 'object' && raw.progression.completedEndings !== null ? raw.progression.completedEndings : {},
      itemCooldowns: typeof raw.progression?.itemCooldowns === 'object' && raw.progression.itemCooldowns !== null ? raw.progression.itemCooldowns : {},
      temporarySkillPenalties: typeof raw.progression?.temporarySkillPenalties === 'object' && raw.progression.temporarySkillPenalties !== null ? raw.progression.temporarySkillPenalties : {},
      activeItemEffects: Array.isArray(raw.progression?.activeItemEffects) ? raw.progression.activeItemEffects : [],
      levelHpBonus: Math.max(0, Number(raw.progression?.levelHpBonus) || 0),
      // Resurrection state is permanent and must survive reload and cloud sync.
      undead: raw.progression?.undead === true,
      resurrectionCount: Math.max(0, Number(raw.progression?.resurrectionCount) || 0),
      npcReactionPenalty: Math.max(0, Number(raw.progression?.npcReactionPenalty) || 0),
      lostAttributes: Array.isArray(raw.progression?.lostAttributes) ? raw.progression.lostAttributes : [],
      pendingGearRecovery: typeof raw.progression?.pendingGearRecovery === 'object' ? raw.progression.pendingGearRecovery : null
    },
    storyEvents: Array.isArray(raw.storyEvents) ? raw.storyEvents : [],
    choicesMade: typeof raw.choicesMade === 'object' && raw.choicesMade !== null ? raw.choicesMade : {},
    availableTrainings: typeof raw.availableTrainings === 'number' ? Math.max(0, raw.availableTrainings) : (typeof raw.trainingSlots === 'number' ? Math.max(0, raw.trainingSlots) : 0),
    trainingSlots: typeof raw.availableTrainings === 'number' ? Math.max(0, raw.availableTrainings) : (typeof raw.trainingSlots === 'number' ? Math.max(0, raw.trainingSlots) : 0),
    confiscatedGear: Array.isArray(raw.confiscatedGear) ? raw.confiscatedGear : [],
    companions: Array.isArray(raw.companions) ? raw.companions : []
  };
}

const DEFAULT_ENERGIES = {
  narrator: 100,
};

const DEFAULT_SAFETY_STATE = {
  strikeTier: 0,                // 0 = clean, 1 = warning, 2 = stern warning, 3 = locked out
  lastStrikeTimestamp: null,
  cleanActionsCount: 0,
  lockoutCount: 0,
  lockoutExpiryTimestamp: null,
  isPermanentlyBanned: false
};

export default function useGameState() {
  // Slot handlers reload the app. Until then this mounted character must keep
  // writing to its original slot, even after the next slot is selected in storage.
  const [activeSlotIndex] = useState(() => storage.get('active_slot_index', 1));

  const [userProfile, setUserProfile] = useState(null);
  const [profileStatus, setProfileStatus] = useState(isBackendConfigured ? 'checking' : 'guest');

  const fetchUserProfile = useCallback(async () => {
    // Better Auth backend: read tier + energy from the Worker's /api/me.
    if (isBackendConfigured) {
      // Re-checks while already signed in (e.g. the post-checkout poll) keep
      // showing 'authenticated' instead of flickering to 'checking'.
      setProfileStatus(s => (s === 'authenticated' ? s : 'checking'));
      try {
        const me = await fetchMe();
        // Identity changed under a running session: wipe the other account's
        // slots and restart, so its character is never saved into this one.
        if (me && localSlotsOwnedByOtherAccount(me.id || me.email)) {
          prepareLocalSlotsForAccount(me.id || me.email);
          await storage.settle();
          window.location.reload();
          return null;
        }
        const profile = me
          ? {
              id: me.id,
              email: me.email,
              energy_balance: me.energy_balance,
              subscription_tier: me.subscription_tier,
              subscription_status: 'active',
              // Server-authoritative — gems and slot unlocks are no longer
              // trusted from localStorage.
              gems: me.gems,
              unlocked_slots: me.unlocked_slots,
              linked_providers: me.linked_providers || [],
              email_verified: me.email_verified,
              premium_turn_cost: me.premium_turn_cost ?? 8,
              fair_use: me.fair_use ?? null,
            }
          : null;
        setUserProfile(profile);
        setProfileStatus(profile ? 'authenticated' : 'guest');
        return profile;
      } catch {
        setProfileStatus('error');
        return null;
      }
    }

    const sessionToken = storage.get('supabase_session_token');
    if (!sessionToken) {
      setUserProfile(null);
      return;
    }

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      // Simulation Mode
      const email = storage.get('shattered_email') || 'adventurer@saga.com';
      const mockProfile = storage.get(`mock_supabase_profile_${email}`, {
        email,
        energy_balance: 100,
        subscription_tier: 'free',
        subscription_status: 'none'
      });
      setUserProfile(mockProfile);
      return;
    }

    try {
      const authRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          "apikey": supabaseAnonKey,
          "Authorization": `Bearer ${sessionToken}`
        }
      });
      if (!authRes.ok) throw new Error("Auth token invalid");
      const userData = await authRes.json();
      const userId = userData.id;

      const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}&select=*`, {
        headers: {
          "apikey": supabaseAnonKey,
          "Authorization": `Bearer ${sessionToken}`
        }
      });
      if (!profileRes.ok) throw new Error("Profile retrieval failed");
      const profiles = await profileRes.json();
      if (profiles && profiles.length > 0) {
        setUserProfile(profiles[0]);
      }
    } catch (e) {
      console.error("Failed to fetch Supabase user profile:", e);
    }
  }, []);

  useEffect(() => {
    fetchUserProfile();
    const handleStorageChange = () => {
      fetchUserProfile();
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('shattered_auth_update', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('shattered_auth_update', handleStorageChange);
    };
  }, [fetchUserProfile]);

  const [character, setCharacter] = useState(() => {
    const raw = storage.get(`slot_${activeSlotIndex}_character`, DEFAULT_CHARACTER);
    return validateCharacterSchema(raw);
  });
  const [activeGmId, setActiveGmId] = useState(() => storage.get(`slot_${activeSlotIndex}_active_gm_id`, null));
  const [gmEnergies, setGmEnergies] = useState(() => storage.get(`slot_${activeSlotIndex}_gm_energies`, DEFAULT_ENERGIES));
  const [history, setHistory] = useState(() => storage.get(`slot_${activeSlotIndex}_history`, []));
  const dynamicSuggestions = latestSuggestions(history);
  const [journal, setJournal] = useState(() => normalizeJournal(storage.get(`slot_${activeSlotIndex}_journal`, null)));
  // Skill tally for the adventure step
  const [skillTally, setSkillTally] = useState(() => storage.get(`slot_${activeSlotIndex}_skill_tally`, {}));
  const [lastCheck, setLastCheck] = useState(() => storage.get(`slot_${activeSlotIndex}_last_check`, null));
  const [enemyAttacksQueue, setEnemyAttacksQueue] = useState(() => storage.get(`slot_${activeSlotIndex}_enemy_attacks_queue`, []));

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_enemy_attacks_queue`, enemyAttacksQueue);
    }
  }, [enemyAttacksQueue, activeSlotIndex, character?.name]);

  // Adventure, Safety and Roll states
  const [activeAdventureId, setActiveAdventureId] = useState(() => storage.get(`slot_${activeSlotIndex}_active_adventure_id`, null));
  const usageAdventureId = isPatrolId(activeAdventureId) ? 'patrol' : isArenaId(activeAdventureId) ? 'arena' : activeAdventureId;
  const [safetyState, setSafetyState] = useState(() => storage.get(`slot_${activeSlotIndex}_safety_state`, DEFAULT_SAFETY_STATE));
  const [nextRollModifier, setNextRollModifier] = useState(() => storage.get(`slot_${activeSlotIndex}_next_roll_modifier`, 0));
  const [sceneFailStreak, setSceneFailStreak] = useState({ room: '', count: 0 });
  const [debugLog, setDebugLog] = useState([]);

  // Never leak retry streaks from a previous adventure.
  useEffect(() => {
    setSceneFailStreak({ room: '', count: 0 });
  }, [activeAdventureId]);
  const [lastActionParams, setLastActionParams] = useState(null);
  useEffect(() => {
    if (!lastActionParams) return;
    const snapshot = lastActionParams.snapshot;
    if (!snapshot) {
      // Capture after React commits all engine updates from the failed request.
      setLastActionParams(prev => prev ? {
        ...prev, snapshot: { character, activeAdventureId, activeSlotIndex },
      } : null);
    } else if (snapshot.character !== character || snapshot.activeAdventureId !== activeAdventureId
      || snapshot.activeSlotIndex !== activeSlotIndex) {
      setLastActionParams(null);
    }
  }, [lastActionParams, character, activeAdventureId, activeSlotIndex]);
  const [handoffState, setHandoffState] = useState(() => storage.get(`slot_${activeSlotIndex}_handoff_state`, null));

  // Codex Architecture: NPC Memory, Location, and Ground Items state
  const [currentLocation, setCurrentLocation] = useState(() => storage.get(`slot_${activeSlotIndex}_current_location`, ''));
  const [droppedItems, setDroppedItems] = useState(() => storage.get(`slot_${activeSlotIndex}_dropped_items`, {}));
  const [npcMemory, setNpcMemory] = useState(() => storage.get(`slot_${activeSlotIndex}_npc_memory`, {}));
  const [regionMemory, setRegionMemory] = useState(() => storage.get(`slot_${activeSlotIndex}_region_memory`, {}));
  const [adventureSummaries, setAdventureSummaries] = useState(() => storage.get(`slot_${activeSlotIndex}_adventure_summaries`, {}));

  // Deterministic Combat States
  const [activeEnemy, setActiveEnemy] = useState(() => storage.get(`slot_${activeSlotIndex}_active_enemy`, null));
  const [counterOpportunities, setCounterOpportunities] = useState(() => storage.get(`slot_${activeSlotIndex}_counter_opportunities`, null));
  const [combatStance, setCombatStance] = useState(() => storage.get(`slot_${activeSlotIndex}_combat_stance`, null));

  // Dice Roll Log & Roleplay Event States
  const [diceRollLog, setDiceRollLog] = useState(() => storage.get(`slot_${activeSlotIndex}_dice_roll_log`, []));
  const [lastRoleplayEvent, setLastRoleplayEvent] = useState(null);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [warningMessage, setWarningMessage] = useState(null);
  
  // Milestone upgrade screen state
  const [isUpgradeScreenVisible, setIsUpgradeScreenVisible] = useState(false);
  // Set when the character dies: holds the two attributes offered and the
  // sanctuaries available. Cleared once the player chooses.
  const [pendingResurrection, setPendingResurrection] = useState(null);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_character`, character);
      // Wall-clock stamp of the last local change to this slot. Cloud-save
      // conflict prompts show this next to the cloud's timestamp so the player
      // can tell which copy is which.
      storage.set(`slot_${activeSlotIndex}_local_updated_at`, Date.now());
    }
  }, [character, activeSlotIndex]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_active_gm_id`, activeGmId);
    }
  }, [activeGmId, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_gm_energies`, gmEnergies);
    }
  }, [gmEnergies, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_active_adventure_id`, activeAdventureId);
    }
  }, [activeAdventureId, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_safety_state`, safetyState);
    }
  }, [safetyState, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_next_roll_modifier`, nextRollModifier);
    }
  }, [nextRollModifier, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_history`, history);
    }
  }, [history, activeSlotIndex, character?.name]);

  // Standard artwork moments (utils/artMoments.js): fixed paintings shown once
  // per character, attached to the latest narration. Story NPC portraits come
  // from the room the player is in (tagged in data/adventures.js), never from
  // what the GM happens to write.
  useEffect(() => {
    if (!character?.name || history.length === 0) return;
    const last = history[history.length - 1];
    if (last?.role !== 'model') return;
    const adventure = ADVENTURES_LIST.find(a => a.id === activeAdventureId);
    const due = detectArtMoments({
      character,
      adventureId: activeAdventureId,
      location: currentLocation || adventure?.settings?.[0] || '',
      narration: last?.content || ''
    }).slice(0, 3);
    if (due.length === 0) return;
    setHistory(prev => {
      const i = prev.length - 1;
      if (i < 0 || prev[i] !== last) return prev;
      const next = [...prev];
      next[i] = { ...last, momentImages: [...(last.momentImages || []), ...due] };
      return next;
    });
    setCharacter(prev => ({ ...prev, progression: markArtSeen(prev.progression, due) }));
  }, [character, history, activeAdventureId, currentLocation]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_journal`, journal);
    }
  }, [journal, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_skill_tally`, skillTally);
    }
  }, [skillTally, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_last_check`, lastCheck);
    }
  }, [lastCheck, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_handoff_state`, handoffState);
    }
  }, [handoffState, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_current_location`, currentLocation);
    }
  }, [currentLocation, activeSlotIndex, character?.name]);

  // Journal discoveries: note each authored item of this adventure the first
  // time it reaches the pack, start tracking loaned items, and settle a loan
  // whose item left the pack (drunk, used, taken) — utils/discoveries.js.
  const inventoryKey = [...(character?.inventory || []), '/', ...Object.values(character?.equipment || {})].join('|');
  useEffect(() => {
    if (!activeAdventureId || !character?.name) return;
    const dropped = Object.values(droppedItems?.[activeAdventureId] || {}).flat();
    setCharacter(prev => (prev
      ? settleMissingLoans(recordDiscoveries(prev, activeAdventureId), activeAdventureId, currentLocation, dropped)
      : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the pack or adventure changes
  }, [inventoryKey, activeAdventureId, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_dropped_items`, droppedItems);
    }
  }, [droppedItems, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_npc_memory`, npcMemory);
    }
  }, [npcMemory, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_region_memory`, regionMemory);
    }
  }, [regionMemory, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_adventure_summaries`, adventureSummaries);
    }
  }, [adventureSummaries, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_active_enemy`, activeEnemy);
    }
  }, [activeEnemy, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_counter_opportunities`, counterOpportunities);
    }
  }, [counterOpportunities, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_combat_stance`, combatStance);
    }
  }, [combatStance, activeSlotIndex, character?.name]);

  const hydratedDiceSlotsRef = useRef(new Set());
  // A GM reply arrives long after its action was sent. The strike itself has
  // already changed the foe by then, so replies must read the live one.
  const activeEnemyRef = useRef(activeEnemy);
  useEffect(() => { activeEnemyRef.current = activeEnemy; }, [activeEnemy]);
  useEffect(() => {
    if (!character?.name || !Array.isArray(history) || history.length === 0) return;
    if ((diceRollLog || []).length > 0) {
      hydratedDiceSlotsRef.current.add(activeSlotIndex);
      return;
    }
    const slotKey = `${activeSlotIndex}:${character.name}`;
    if (hydratedDiceSlotsRef.current.has(slotKey)) return;
    hydratedDiceSlotsRef.current.add(slotKey);

    const parsed = [];
    const checkRe = /\[Check:\s*([^\]]+?)\s+vs\s+([^\].]+?)\.\s*Player Roll:\s*(\d+)\s*\(([^)]*)\),\s*Resistance:\s*(\d+)\s*\(([^)]*)\)\.\s*(Success|Failure)\s*\(([+-]?\d+)\s*margin\)\.\]/gi;
    history.forEach((turn, idx) => {
      if (turn?.role !== 'user' || typeof turn?.content !== 'string') return;
      let m;
      while ((m = checkRe.exec(turn.content)) !== null) {
        const [, skillName, challenge, playerTotal, breakdown, resistTotal, , outcome, marginStr] = m;
        parsed.push({
          id: `hist_roll_${idx}_${parsed.length}`,
          type: 'skill_check',
          title: `${skillName.trim()} Check`,
          subtitle: `vs ${challenge.trim()}`,
          total: Number(playerTotal),
          resistance: Number(resistTotal),
          margin: Number(marginStr),
          success: outcome.toLowerCase() === 'success',
          detailsText: `${breakdown} vs Resistance ${resistTotal} (${outcome} ${marginStr})`,
          timestamp: Date.now() - (history.length - idx) * 60000,
          day: character.stats?.day || 1,
          hour: character.stats?.hour || 12,
        });
      }
    });
    if (parsed.length > 0) {
      setDiceRollLog(parsed.reverse().slice(0, 50));
    }
  }, [history, diceRollLog, activeSlotIndex, character?.name, character?.stats?.day, character?.stats?.hour]);

  useEffect(() => {
    if (character && character.name) {
      storage.set(`slot_${activeSlotIndex}_dice_roll_log`, diceRollLog);
    }
  }, [diceRollLog, activeSlotIndex, character?.name]);

  useEffect(() => {
    if (character && character.name && character.stats) {
      const vigor = character.attributes?.vigor || 1;
      const drawingRank = character.skills?.arcane_drawing || 0;
      const communionRank = character.skills?.divine_communion || 0;
      const keystoneMods = getKeystoneStatModifiers(character);

      const expectedMaxFatigue = 12.5 + 2.5 * vigor + (keystoneMods.maxFatigueBonus || 0);
      const expectedMaxArcane = drawingRank * 3 + (keystoneMods.maxArcaneSpBonus || 0);
      const expectedMaxDivine = communionRank * 3 + (keystoneMods.maxDivineSpBonus || 0);

      let needsUpdate = false;
      const stats = { ...character.stats };
      let completed_quests = character.completed_quests;
      let active_quests = character.active_quests;
      let equipment = character.equipment;

      if (stats.fatigue === undefined) {
        stats.fatigue = expectedMaxFatigue;
        needsUpdate = true;
      }
      if (stats.maxFatigue === undefined || stats.maxFatigue !== expectedMaxFatigue) {
        stats.maxFatigue = expectedMaxFatigue;
        needsUpdate = true;
      }
      if (stats.arcaneSP === undefined) {
        stats.arcaneSP = expectedMaxArcane;
        needsUpdate = true;
      } else if (stats.arcaneSP > expectedMaxArcane) {
        stats.arcaneSP = expectedMaxArcane;
        needsUpdate = true;
      }
      if (stats.maxArcaneSP === undefined || stats.maxArcaneSP !== expectedMaxArcane) {
        stats.maxArcaneSP = expectedMaxArcane;
        needsUpdate = true;
      }
      if (stats.divineSP === undefined) {
        stats.divineSP = expectedMaxDivine;
        needsUpdate = true;
      } else if (stats.divineSP > expectedMaxDivine) {
        stats.divineSP = expectedMaxDivine;
        needsUpdate = true;
      }
      if (stats.maxDivineSP === undefined || stats.maxDivineSP !== expectedMaxDivine) {
        stats.maxDivineSP = expectedMaxDivine;
        needsUpdate = true;
      }
      if (stats.day === undefined) {
        stats.day = 1;
        needsUpdate = true;
      }
      if (stats.hour === undefined) {
        stats.hour = 13.0;
        needsUpdate = true;
      }

      if (completed_quests === undefined) {
        completed_quests = [];
        needsUpdate = true;
      }
      if (active_quests === undefined) {
        active_quests = ['Explore the High Fantasy Realm'];
        needsUpdate = true;
      }
      if (equipment === undefined) {
        equipment = {
          head: null, neck: null, body: null, legs: null, feet: null, hands: null,
          hand_right: null, hand_left: null, ring_left: null, ring_right: null,
          backpack: 'Small Backpack', hip_left: null, hip_right: null,
          hip_left_sheathed: null, hip_right_sheathed: null
        };
        needsUpdate = true;
      } else {
        const isOldEquipment = equipment.weapon !== undefined || equipment.shield !== undefined || equipment.armor !== undefined || equipment.hand_right === undefined;
        if (isOldEquipment) {
          const oldWeapon = equipment.weapon;
          const oldShield = equipment.shield;
          const oldArmor = equipment.armor;
          equipment = {
            head: null,
            neck: null,
            body: oldArmor || null,
            legs: null,
            feet: null,
            hands: null,
            hand_right: oldWeapon || null,
            hand_left: oldShield || null,
            ring_left: null,
            ring_right: null,
            backpack: equipment.backpack || 'Small Backpack',
            hip_left: null,
            hip_right: null,
            hip_left_sheathed: null,
            hip_right_sheathed: null
          };
          needsUpdate = true;
        }
      }
      let completed_adventures = character.completed_adventures;
      let is_free_roaming = character.is_free_roaming;
      if (completed_adventures === undefined) {
        completed_adventures = [];
        needsUpdate = true;
      }
      if (is_free_roaming === undefined) {
        is_free_roaming = false;
        needsUpdate = true;
      }

      if (needsUpdate) {
        setCharacter(prev => ({
          ...prev,
          stats,
          completed_quests: completed_quests || [],
          active_quests: active_quests || ['Explore the High Fantasy Realm'],
          equipment: equipment,
          completed_adventures: completed_adventures || [],
          is_free_roaming: is_free_roaming !== undefined ? is_free_roaming : false
        }));
      }
    }
  }, [character, activeSlotIndex]);

  // Single-narrator model: any legacy GM id (oracle/titan/ancient) or null resolves
  // to the sole narrator entry so saved games and adventure suggestedGm values keep working.
  const activeGm = getGm(activeGmId);
  // The GM the player chose for this character (creation or the GM picker).
  // Adventures, patrols and arena bouts all start with it.
  const chosenGmId = getGm(character?.preferredGm || DEFAULT_GM_ID).id;

  // The open bet, readable in the same turn a roll changes it (utils/wager.js).
  const wagerRef = useRef(null);
  useEffect(() => { wagerRef.current = openWager(character, activeAdventureId); }, [character, activeAdventureId]);
  const settleBet = (verdict) => {
    const wager = wagerRef.current;
    if (!wager || !verdict) return '';
    wagerRef.current = null;
    setCharacter(prev => settleWager(prev, activeAdventureId, verdict));
    return `\n\n${settledNote(wager, verdict)}`;
  };

  const rollLogDay = character?.stats?.day || 1;
  const rollLogHour = character?.stats?.hour || 12;
  const recordDiceRoll = useCallback((entry) => {
    const id = entry.id || `roll_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newEntry = {
      id,
      timestamp: entry.timestamp || Date.now(),
      day: rollLogDay,
      hour: rollLogHour,
      ...entry
    };
    setDiceRollLog(prev => [newEntry, ...(prev || [])].slice(0, 50));
    if (wagerRef.current) {
      wagerRef.current = countRoll(wagerRef.current, newEntry);
      setCharacter(prev => countRollOn(prev, activeAdventureId, newEntry));
    }
    return newEntry;
  }, [rollLogDay, rollLogHour, activeAdventureId]);

  const clearDiceRollLog = useCallback(() => {
    setDiceRollLog([]);
    storage.remove(`slot_${activeSlotIndex}_dice_roll_log`);
  }, [activeSlotIndex]);

  // Checks energy recharges periodically
  const checkEnergyResets = useCallback(() => {
    const now = new Date();
    let updated = false;
    const newEnergies = { ...gmEnergies };

    GMS.forEach((gm) => {
      if (newEnergies[gm.id] < 100) {
        const lastReset = storage.get(`last_reset_${gm.id}`, null);
        const resetToday = new Date();
        resetToday.setUTCHours(gm.resetTimeUTC.hour, gm.resetTimeUTC.minute, 0, 0);

        const nowMs = now.getTime();
        const resetTodayMs = resetToday.getTime();
        
        if (!lastReset || (nowMs >= resetTodayMs && new Date(lastReset).getTime() < resetTodayMs)) {
          newEnergies[gm.id] = 100;
          storage.set(`last_reset_${gm.id}`, now.toISOString());
          updated = true;
        }
      }
    });

    if (updated) {
      setGmEnergies(newEnergies);
    }
  }, [gmEnergies]);

  useEffect(() => {
    checkEnergyResets();
    const interval = setInterval(checkEnergyResets, 30000);
    return () => clearInterval(interval);
  }, [checkEnergyResets]);

  const isGmDepleted = useCallback((gmId, engineTier = 'free') => {
    if (engineTier !== 'premium') return false;
    return gmEnergies[gmId] <= 0;
  }, [gmEnergies]);

  const isGmLocked = useCallback(() => {
    return false;
  }, []);

  const getResetCountdown = (gmId) => {
    const gm = GMS.find(g => g.id === gmId);
    if (!gm) return '';

    const now = new Date();
    const target = new Date();
    target.setUTCHours(gm.resetTimeUTC.hour, gm.resetTimeUTC.minute, 0, 0);

    if (now.getTime() >= target.getTime()) {
      target.setUTCDate(target.getUTCDate() + 1);
    }

    const diff = target.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Compile Starting Character sheet
  const createCharacter = (creationData) => {
    const {
      name,
      gender,
      age,
      element,
      attributes, // distributed points on top of base 1
      professions, // array of ids
      hobbySkills, // array of ids
      virtue,
      vice,
      philosophy,
      personality
    } = creationData;

    // 1. Establish attributes starting from base 1
    const finalAttributes = {
      power: 1,
      coordination: 1,
      vigor: 1,
      willpower: 1,
      intellect: 1,
      charisma: 1,
      attunement: 1,
      empathy: 1
    };

    // Add player-allocated points
    Object.keys(attributes).forEach((key) => {
      finalAttributes[key] = Math.min(5, finalAttributes[key] + (attributes[key] || 0));
    });

    // Apply Elemental modifiers (+1 bonus)
    const elementData = ELEMENTS_LIST.find((e) => e.id === element);
    if (elementData && elementData.bonus) {
      Object.keys(elementData.bonus).forEach((stat) => {
        finalAttributes[stat] = Math.min(5, finalAttributes[stat] + elementData.bonus[stat]);
      });
    }

    // 2. Establish Skills
    const finalSkills = {};
    SKILLS_LIST.forEach((s) => {
      finalSkills[s.id] = 0;
    });

    // Add profession skills (+1 per chosen slot)
    professions.forEach((profId) => {
      const prof = PROFESSIONS_LIST.find((p) => p.id === profId);
      if (prof) {
        prof.skills.forEach((sk) => {
          finalSkills[sk] = Math.min(5, (finalSkills[sk] || 0) + 1);
        });
      }
    });

    // Add hobby skills (+1 per selection)
    hobbySkills.forEach((skId) => {
      finalSkills[skId] = Math.min(5, (finalSkills[skId] || 0) + 1);
    });

    // 3. Starting HP based on Vigor: HP = 10 + Vigor * 2
    const startingHP = 10 + (finalAttributes.vigor * 2);

    // Starting gear based on professions (with duplicates yielding upgrades)
    const profCounts = {};
    professions.forEach(profId => {
      profCounts[profId] = (profCounts[profId] || 0) + 1;
    });

    // All characters start with a dagger as a weapon
    const gearList = ['Bedroll', 'Rations (5)', 'Waterskin', 'Dagger'];
    
    // Starting gold scales by age tier: Youth (5 GP), Middle (10 GP), Elder (15 GP)
    let startingGold = 10; // default fallback
    if (age === 'youth') startingGold = 5;
    else if (age === 'middle') startingGold = 10;
    else if (age === 'elder') startingGold = 15;

    Object.entries(profCounts).forEach(([profId, count]) => {
      if (profId === 'soldier') {
        if (count === 1) gearList.push('Steel Sword', 'Iron Shield');
        else if (count === 2) gearList.push('Steel Sword', 'Steel Shield');
        else if (count === 3) gearList.push('Bastard Sword', 'Steel Shield');
        else if (count === 4) gearList.push('Bastard Sword', 'Reinforced Steel Shield');
        else gearList.push('Bastard Sword +1', 'Steel Shield +1');
      }
      else if (profId === 'scholar') {
        if (count === 1) gearList.push('Spell Book', 'Ink & Quill');
        else if (count === 2) gearList.push('Spell Book', 'Fine Ink & Quill');
        else if (count === 3) gearList.push('Enchanted Spell Tome', 'Fine Ink & Quill');
        else if (count === 4) gearList.push('Enchanted Spell Tome', 'Silver Inkwell');
        else gearList.push('Enchanted Spell Tome +1', 'Silver Inkwell');
      }
      else if (profId === 'cleric') {
        if (count === 1) gearList.push('Staff', 'Holy Emblem');
        else if (count === 2) gearList.push('Staff', 'Polished Holy Emblem');
        else if (count === 3) gearList.push('Iron-shod Staff', 'Silver Holy Symbol');
        else if (count === 4) gearList.push('Iron-shod Staff', 'Gilded Holy Symbol');
        else gearList.push('Iron-shod Staff +1', 'Gilded Holy Symbol +1');
      }
      else if (profId === 'hunter') {
        if (count === 1) gearList.push('Longbow', 'Hunting Trap');
        else if (count === 2) gearList.push('Longbow', 'Improved Hunting Trap');
        else if (count === 3) gearList.push('Composite Bow', 'Improved Hunting Trap');
        else if (count === 4) gearList.push('Composite Bow', 'Steel Hunting Trap');
        else gearList.push('Composite Bow +1', 'Steel Hunting Trap');
        gearList.push(`Arrows (${10 * count})`);
      }
      else if (profId === 'bard') {
        if (count === 1) gearList.push('Lute', 'Fop Outfit');
        else if (count === 2) gearList.push('Lute', 'Fine Silk Outfit');
        else if (count === 3) gearList.push('Masterwork Mandolin', 'Fine Silk Outfit');
        else if (count === 4) gearList.push('Masterwork Mandolin', 'Aristocrat Finery');
        else gearList.push('Masterwork Mandolin +1', 'Aristocrat Finery');
      }
      else if (profId === 'craftsman') {
        if (count === 1) gearList.push('Tool Kit', 'Leather Apron');
        else if (count === 2) gearList.push('Tool Kit', 'Reinforced Apron');
        else if (count === 3) gearList.push('Masterwork Tool Kit', 'Reinforced Apron');
        else if (count === 4) gearList.push('Masterwork Tool Kit', 'Heavy Duty Apron');
        else gearList.push('Masterwork Tool Kit +1', 'Heavy Duty Apron');
      }
      else if (profId === 'bandit') {
        if (count === 1) gearList.push('Lockpicks');
        else if (count === 2) gearList.push('Lockpicks', 'Extra Dagger');
        else if (count === 3) gearList.push('Masterwork Lockpicks', 'Dual Daggers');
        else if (count === 4) gearList.push('Masterwork Lockpicks', 'Fine Daggers (2)');
        else gearList.push('Masterwork Lockpicks', 'Dual Daggers +1');
        startingGold += count * 2.5; // Bandit extra gold (+25 silver per slot)
      }
      else if (profId === 'duelist') {
        if (count === 1) gearList.push('Short Sword');
        else if (count === 2) gearList.push('Fencing Foil');
        else if (count === 3) gearList.push('Rapier');
        else if (count === 4) gearList.push('Balanced Rapier');
        else gearList.push('Rapier +1');
      }
      else if (profId === 'farmer') {
        if (count === 1) gearList.push('Pitchfork');
        else if (count === 2) gearList.push('Heavy Pitchfork');
        else if (count === 3) gearList.push('Scythe');
        else if (count === 4) gearList.push('Iron Scythe');
        else gearList.push('Scythe +1');
      }
      else if (profId === 'healer') {
        if (count === 1) gearList.push('Bandages (5)', 'Healing Herbs');
        else if (count === 2) gearList.push('Bandages (10)', 'Healing Herbs (3)');
        else if (count === 3) gearList.push('Healer\'s Satchel', 'Poultices (5)');
        else if (count === 4) gearList.push('Healer\'s Satchel', 'Poultices (10)');
        else gearList.push('Healer\'s Satchel +1', 'Poultices (15)');
      }
      else if (profId === 'merchant') {
        if (count === 1) gearList.push('Fine Clothes', 'Pouch of Exotic Spices');
        else if (count === 2) gearList.push('Fine Clothes', 'Pouch of Exotic Spices', 'Scale and Weights');
        else if (count === 3) gearList.push('Silk Merchant Robes', 'Small Cut Gemstone');
        else if (count === 4) gearList.push('Silk Merchant Robes', 'Small Cut Gemstone', 'Gilded Scale');
        else gearList.push('Silk Merchant Robes +1', 'Golden Signet Ring');
      }
      else if (profId === 'sailor') {
        if (count === 1) gearList.push('Cutlass', 'Rope (50ft)');
        else if (count === 2) gearList.push('Cutlass', 'Silk Rope (50ft)');
        else if (count === 3) gearList.push('Boarding Axe', 'Silk Rope (50ft)');
        else if (count === 4) gearList.push('Boarding Axe', 'Spiked Grappling Hook');
        else gearList.push('Boarding Axe +1', 'Spiked Grappling Hook');
      }
      else if (profId === 'shaman') {
        if (count === 1) gearList.push('Wooden Staff', 'Fetish Charm');
        else if (count === 2) gearList.push('Wooden Staff', 'Totem Focus');
        else if (count === 3) gearList.push('Bone Staff', 'Totem Focus');
        else if (count === 4) gearList.push('Bone Staff', 'Spirit Mask');
        else gearList.push('Bone Staff +1', 'Spirit Mask +1');
      }
      else if (profId === 'guide') {
        if (count === 1) gearList.push('Hatchet', 'Local Map');
        else if (count === 2) gearList.push('Hatchet', 'Detailed Region Map');
        else if (count === 3) gearList.push('Axe', 'Detailed Region Map');
        else if (count === 4) gearList.push('Double-bitted Axe', 'Detailed Region Map');
        else gearList.push('Axe +1', 'Detailed Region Map');
      }
    });

    // Ensure characters trained in Two-Handed Weapons start with a 2H weapon
    const hasTwoHanded = gearList.some((item) => /greatsword|warhammer|battle axe|halberd|scythe|maul|staff|glaive/i.test(item));
    if ((finalSkills.heavy_weapons || 0) >= 1 && !hasTwoHanded) {
      gearList.push('Iron Greatsword');
    }

    // Auto-equip starting backpack, primary weapon, and neck focus (e.g. Holy Emblem)
    // so new heroes don't accidentally drop their weapon via Drop Pack.
    const startingEquipment = {
      head: null, neck: null, body: null, legs: null, feet: null, hands: null,
      hand_right: null, hand_left: null, ring_left: null, ring_right: null,
      backpack: null, hip_left: null, hip_right: null,
      hip_left_sheathed: null, hip_right_sheathed: null,
    };
    for (const item of gearList) {
      const det = getItemDetails(item);
      if (det?.slot === 'backpack' && !startingEquipment.backpack) {
        startingEquipment.backpack = item;
      } else if (det?.slot === 'neck' && !startingEquipment.neck) {
        startingEquipment.neck = item;
      } else if (det?.slot === 'hand' && !startingEquipment.hand_right) {
        startingEquipment.hand_right = item;
      } else if (det?.slot === 'body' && !startingEquipment.body) {
        startingEquipment.body = item;
      }
    }

    const startChar = {
      name,
      gender,
      age,
      element,
      attributes: finalAttributes,
      skills: finalSkills,
      professions,
      hobbySkills,
      virtue,
      vice,
      philosophy,
      personality,
      equipment: startingEquipment,
      stats: {
        hp: startingHP,
        maxHp: startingHP,
        level: 1,
        fatigue: 12.5 + 2.5 * (finalAttributes.vigor || 1),
        maxFatigue: 12.5 + 2.5 * (finalAttributes.vigor || 1),
        arcaneSP: (finalSkills.arcane_drawing || 0) * 3,
        maxArcaneSP: (finalSkills.arcane_drawing || 0) * 3,
        divineSP: (finalSkills.divine_communion || 0) * 3,
        maxDivineSP: (finalSkills.divine_communion || 0) * 3,
        day: 1,
        hour: 13.0
      },
      inventory: gearList,
      active_quests: ['Embark on the High Fantasy Adventure'],
      setting: 'High Fantasy',
      morality: 0,
      daysWithoutFood: 0,
      scars: { maxHpPenalty: 0, notes: [] },
      portraitUrl: creationData.portraitUrl || null,
      portraitSeed: creationData.portraitSeed || null,
      preferredGm: getGm(creationData.gmId || DEFAULT_GM_ID).id,
      storage: [],
      currency: { gp: startingGold, sp: 0, cp: 0, gold: startingGold, fateCoins: 0 },
      strongholds: [],
      relationships: {},
      skillPoints: 0,
      progression: {
        levelHpBonus: 0,
        boons: [],
        completedRewardClaims: [],
        pendingRewardChoices: [],
        completedObjectives: {},
        completedEndings: {},
        itemCooldowns: {},
        temporarySkillPenalties: {},
        activeItemEffects: []
      },
      availableTrainings: 0,
      trainingSlots: 0,
      storyEvents: [],
      choicesMade: {},
      confiscatedGear: []
    };

    setCharacter(startChar);
    setHistory([]);
    setJournal({ storySoFar: 'The journey has just begun.', recentTurns: [] });
    setSkillTally({});
    setDiceRollLog([]);
    storage.remove(`slot_${activeSlotIndex}_dice_roll_log`);
    hydratedDiceSlotsRef.current.clear();
    setWarningMessage(null);
    setIsUpgradeScreenVisible(false);
  };

  const deductEnergy = useCallback((gmId, tokenCount) => {
    const gm = GMS.find(g => g.id === gmId);
    if (!gm) return;

    setGmEnergies(prev => {
      const currentEnergy = prev[gmId];
      const percentUsed = (tokenCount / gm.dailyLimit) * 100;
      const nextEnergy = Math.max(0, currentEnergy - percentUsed);
      return {
        ...prev,
        [gmId]: parseFloat(nextEnergy.toFixed(2)),
      };
    });
  }, []);

  const generateJournalSummary = async (newHistory, engineTier, apiKey, sandbox) => {
    try {
      const userTurns = newHistory.filter(h => h.role === 'user').length;
      if (userTurns > 0 && userTurns % 5 === 0) {
        const summaryPrompt = `Based on the conversation history, summarize the campaign's "Story so far" in exactly two short sentences. Focus only on achievements and the active threat. Do not output anything else.`;
        
        const engine = SAGA_ENGINES.find(e => e.id === engineTier) || SAGA_ENGINES[1];
        
        const storedSettings = storage.get('settings', {});
        const activeProvider = engineTier === 'byok' ? (storedSettings.byokProvider || 'gemini') : engine.provider;
        const activeModel = engineTier === 'byok' ? (storedSettings.byokModel || 'gemini-2.5-flash') : engine.model;
        const activeKey = engineTier === 'byok' ? ((storedSettings.byokKeys || {})[activeProvider] || storedSettings.userApiKey || apiKey) : apiKey;

        const useBackend = isBackendConfigured && !sandbox && engineTier !== 'byok';

        // Server play: the Worker's free /api/summarize (its own prompt; never
        // charged; skipped when no summary is due yet).
        const response = useBackend
          ? await summarizeViaBackend({ history: newHistory.slice(-10), adventureId: usageAdventureId })
          : await generateCompletion({
              provider: activeProvider,
              model: activeModel,
              apiKey: activeKey,
              systemPrompt: summaryPrompt,
              history: newHistory.slice(-10),
              sandboxMode: sandbox,
            });

        if (response.text) {
          const recentUserActions = newHistory
            .filter(h => h.role === 'user')
            .slice(-3)
            .map(h => stripJournalTags(h.content));

          setJournal({
            storySoFar: stripJournalTags(response.text),
            recentTurns: recentUserActions
          });
        }
      } else {
        const recentUserActions = newHistory
          .filter(h => h.role === 'user')
          .slice(-3)
          .map(h => stripJournalTags(h.content));

        setJournal(prev => ({
          ...prev,
          recentTurns: recentUserActions
        }));
      }
    } catch (e) {
      console.warn('Failed to generate journal summary:', e);
    }
  };



  // Perform a player action (and handle opposed rolls)
  const sendPlayerAction = async (
    actionText, 
    apiKey, 
    sandbox, 
    skillFocusId = null, 
    difficulty = 'moderate', 
    spSpend = 0, 
    inventoryItemUsed = null,
    engineTier = 'free',
    elementalPower = null,
    survivingStrike = false
  ) => {
    if (!activeGmId || isLoading) return;

    // The GM decides the engine: The Loremaster narrates with the premium chain,
    // The Chronicler with the standard one. BYOK players keep their own key.
    // Read the saved choice: combat and other built-in actions call this
    // without a tier, and must not spend hosted turns for a BYOK player.
    if (storage.get('settings', {}).engineTier === 'byok') engineTier = 'byok';
    if (engineTier !== 'byok') engineTier = activeGm.premium ? 'premium' : 'free';

    // Death no longer ends the campaign: it opens the resurrection choice. The
    // block stays so a dead character cannot keep acting, but the way out is now
    // choosing where to return rather than resetting the whole save.
    if (character.stats.hp <= -5) {
      setIsLoading(false);
      if (!pendingResurrection) beginResurrection();
      setApiError("You have died. Choose where to return, and what the return costs you.");
      return;
    }

    const sessionToken = getToken() || storage.get('supabase_session_token');
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

    if (!sandbox && engineTier === 'byok') {
      let subscriptionTier;
      if (!supabaseUrl && !isBackendConfigured) {
        const email = storage.get('shattered_email') || 'adventurer@saga.com';
        const mockProfile = storage.get(`mock_supabase_profile_${email}`, null);
        subscriptionTier = mockProfile ? mockProfile.subscription_tier : 'free';
      } else {
        subscriptionTier = userProfile ? userProfile.subscription_tier : 'free';
      }
      
      const isSubscribed = ['supporter', 'adventurer', 'legend'].includes(subscriptionTier);
      if (!isSubscribed) {
        setIsLoading(false);
        setApiError("The BYOK Engine requires a Supporter Subscription ($1/mo) or higher. Please visit the Account page to upgrade your account.");
        return;
      }
    }

    // The Loremaster's turns come from an account balance, so a guest can't use it.
    const switchToChronicler = (reason) => {
      const ok = typeof window !== 'undefined' && window.confirm(
        `${reason}\n\nSwitch to The Chronicler (1 turn per action) and send this action?`
      );
      if (!ok) return false;
      swapGmVoluntarily(DEFAULT_GM_ID);
      engineTier = 'free';
      return true;
    };
    if (engineTier === 'premium' && !sandbox && !sessionToken && isBackendConfigured) {
      if (!switchToChronicler('The Loremaster needs a signed-in account: its turns come from your balance.')) {
        setApiError('Sign in to play with The Loremaster, or switch your GM to The Chronicler.');
        return;
      }
    }

    if (sessionToken && engineTier === 'premium') {
      let currentEnergy;
      if (!supabaseUrl && !isBackendConfigured) {
        // Simulation mode
        const email = storage.get('shattered_email') || 'adventurer@saga.com';
        const mockProfile = storage.get(`mock_supabase_profile_${email}`, null);
        currentEnergy = mockProfile ? mockProfile.energy_balance : 0;
      } else {
        // Production mode
        currentEnergy = userProfile ? userProfile.energy_balance : 0;
      }

      if (currentEnergy < PREMIUM_TURN_COST
        && !switchToChronicler(`The Loremaster uses ${PREMIUM_TURN_COST} turns per action and you have ${currentEnergy}.`)) {
        setApiError(`The Loremaster uses ${PREMIUM_TURN_COST} turns per action. Switch your GM to The Chronicler, or top up in Account > Store.`);
        return;
      }
    }

    setIsLoading(true);
    setApiError(null);
    setWarningMessage(null);

    setLastActionParams(null);

    try {

    // Safety Interceptor Check
    if (checkSafetyViolation(actionText)) {
      setIsLoading(false);

      if (safetyState.strikeTier === 0) {
        const warningText = getGMStrikeWarning(activeGm.name, activeGm.id, character.gender);
        setSafetyState(prev => ({
          ...prev,
          strikeTier: 1,
          lastStrikeTimestamp: new Date().toISOString(),
          cleanActionsCount: 0
        }));
        setApiError(warningText);
      } else if (safetyState.strikeTier === 1) {
        const sternText = getGMSternWarning(activeGm.name, activeGm.id, character.gender);
        setSafetyState(prev => ({
          ...prev,
          strikeTier: 2,
          lastStrikeTimestamp: new Date().toISOString(),
          cleanActionsCount: 0
        }));
        setApiError(sternText);
      } else {
        // Strike 3: Lockout current slot
        const nextLockoutCount = (safetyState.lockoutCount || 0) + 1;
        const expiry = calculateLockoutExpiry(nextLockoutCount);
        
        const updatedSafetyState = {
          ...safetyState,
          strikeTier: 3,
          lockoutCount: nextLockoutCount,
          lockoutExpiryTimestamp: expiry,
          cleanActionsCount: 0
        };

        // Write to storage immediately so isGloballyBanned checks this update
        storage.set(`slot_${activeSlotIndex}_safety_state`, updatedSafetyState);

        const username = storage.get('shattered_username') || 'Guest_Adventurer';
        const globallyBanned = isGloballyBanned(username);

        if (globallyBanned) {
          updatedSafetyState.isPermanentlyBanned = true;
          storage.set(`slot_${activeSlotIndex}_safety_state`, updatedSafetyState);
        }

        setSafetyState(updatedSafetyState);

        const days = 2 + nextLockoutCount;
        if (globallyBanned) {
          setApiError(`LOCKOUT TRIGGERED: This slot has been locked for ${days} days due to repeated safety violations. Since all available slots are now locked, you are permanently banned.`);
        } else {
          setApiError(`LOCKOUT TRIGGERED: This slot has been locked for ${days} days due to repeated safety violations. You must load or play a different character/slot during the lockout period.`);
        }
      }
      return;
    } else {
      // Clean Turn: Increment clean counter and decay strikes
      setSafetyState(prev => {
        let nextCleanCount = prev.cleanActionsCount + 1;
        let nextStrikeTier = prev.strikeTier;
        let nextStrikeTimestamp = prev.lastStrikeTimestamp;
        
        if (prev.strikeTier > 0 && prev.strikeTier < 3) {
          const oneDayMs = 24 * 60 * 60 * 1000;
          const timeElapsed = prev.lastStrikeTimestamp && (Date.now() - new Date(prev.lastStrikeTimestamp).getTime() >= oneDayMs);
          const turnsCompleted = nextCleanCount >= 50;
          
          if (timeElapsed && turnsCompleted) {
            nextStrikeTier = prev.strikeTier - 1;
            nextCleanCount = 0;
            nextStrikeTimestamp = nextStrikeTier > 0 ? new Date().toISOString() : null;
          }
        }
        
        return {
          ...prev,
          cleanActionsCount: nextCleanCount,
          strikeTier: nextStrikeTier,
          lastStrikeTimestamp: nextStrikeTimestamp
        };
      });
    }

    let finalActionText = actionText;
    let rollDetails = null;

    let finalSkillFocusId = skillFocusId;
    let finalDifficulty = difficulty;

    // Ticks & Decays on Action
    let localHp = character.stats.hp;
    let bleedingTier = character.stats.bleedingTier || 0;
    let defenseCount = character.stats.defenseCount || 0;
    let statuses = character.stats.statuses || [];
    let localInventory = [...character.inventory];
    let localFatigue = character.stats.fatigue !== undefined ? character.stats.fatigue : character.stats.maxFatigue;
    let localDaysWithoutFood = character.daysWithoutFood || 0;
    // Declared before the item block below, which restores SP and reports it.
    // They used to be declared ~500 lines later, so every Use of a healing item
    // threw "Cannot access 'arcaneSP' before initialization" and nothing healed.
    let arcaneSP = character.stats.arcaneSP || 0;
    const maxArcaneSP = character.stats.maxArcaneSP || 0;
    let divineSP = character.stats.divineSP || 0;
    const maxDivineSP = character.stats.maxDivineSP || 0;

    // Perform Healing Action Check
    let isHealingAction = false;
    let healingDetailsMsg = '';
    const maxFatigue = character.stats.maxFatigue || 15;

    if (inventoryItemUsed) {
      const nameLower = inventoryItemUsed.toLowerCase();
      let isBandage = nameLower.includes('bandage');
      let isHealerKit = /healer's\s+(?:\w+\s+)?(kit|satchel)/i.test(inventoryItemUsed);
      let isHerb = nameLower.includes('herb') || nameLower.includes('poultice');
      // Acid, smoke, nets, venoms and oils are not drunk (utils/itemUses.js).
      let isPotion = !isThrowOnly(inventoryItemUsed) && !getCoating(inventoryItemUsed)
        && (nameLower.includes('potion') || nameLower.includes('elixir') || nameLower.includes('flask') || nameLower.includes('vial') || nameLower.includes('brew') || nameLower.includes('draught'));

      if (isBandage || isHealerKit || isHerb || isPotion) {
        let itemPattern = '';
        if (isBandage) itemPattern = 'bandage[s]?';
        else if (isHealerKit) itemPattern = "healer's\\s+(?:\\w+\\s+)?(?:kit|satchel)";
        else if (nameLower.includes('herb')) itemPattern = 'healing herb[s]?';
        else if (nameLower.includes('poultice')) itemPattern = 'poultice[s]?';
        else if (isPotion) {
          // Escape regex characters for safe match of exact potion/elixir names
          itemPattern = inventoryItemUsed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }

        const { consumed, nextInventory } = consumeInventoryItem(localInventory, itemPattern);
        if (consumed) {
          localInventory = nextInventory;

          let hpHealed = 0;
          let spHealed = 0;
          let spType = 'arcane';
          let stopBleed = false;
          let clearConditions = false;
          let logDetail = '';
          
          const rollDie = (s) => Math.floor(Math.random() * s) + 1;

          if (isBandage) {
            isHealingAction = true;
            hpHealed = 1;
            stopBleed = true;
            logDetail = `applied a bandage (restored 1 HP, stopped bleeding).`;
          } else if (isHealerKit) {
            isHealingAction = true;
            const vigor = character.attributes.vigor || 1;
            const vRoll = rollAttribute(vigor);
            const healingRank = character.skills.healing || 0;
            let healRankRoll = 0;
            for (let i = 0; i < healingRank; i++) {
              healRankRoll += rollDie(2);
            }
            const aidRoll = rollDie(6) + rollDie(6); // 2d6
            hpHealed = vRoll + healRankRoll + aidRoll;
            stopBleed = true;
            clearConditions = true;
            logDetail = `used a Healer's Kit. Vigor Roll: ${vRoll} + Healing skill: ${healRankRoll} + Kit Aid: ${aidRoll} (2d6). Restored ${hpHealed} HP, stopped bleeding.`;
          } else if (isHerb) {
            isHealingAction = true;
            const vigor = character.attributes.vigor || 1;
            const vRoll = rollAttribute(vigor);
            const healingRank = character.skills.healing || 0;
            let healRankRoll = 0;
            for (let i = 0; i < healingRank; i++) {
              healRankRoll += rollDie(2);
            }
            const aidRoll = rollDie(6); // 1d6
            hpHealed = vRoll + healRankRoll + aidRoll;
            if (nameLower.includes('poultice')) {
              stopBleed = true;
              logDetail = `applied a Poultice. Vigor Roll: ${vRoll} + Healing skill: ${healRankRoll} + Poultice Aid: ${aidRoll} (1d6). Restored ${hpHealed} HP and stopped bleeding.`;
            } else {
              logDetail = `consumed Healing Herbs. Vigor Roll: ${vRoll} + Healing skill: ${healRankRoll} + Herb Aid: ${aidRoll} (1d6). Restored ${hpHealed} HP.`;
            }
          } else if (isPotion && nameLower.includes('consecrated healing draught')) {
            isHealingAction = true;
            hpHealed = 6;
            stopBleed = true;
            clearConditions = true;
            setCharacter(prev => ({
              ...prev,
              progression: {
                ...(prev.progression || {}),
                companionBoons: {
                  ...(prev.progression?.companionBoons || {}),
                  localNpcSocialBonus: Math.max(prev.progression?.companionBoons?.localNpcSocialBonus || 0, 1),
                },
              },
            }));
            logDetail = `drank the Consecrated Healing Draught. Restored 6 HP, stopped all bleeding, cleansed poison/disease/conditions, and conferred Sister Maren's Benediction (+1 social checks with local NPCs).`;
          } else if (isPotion && isMajorPotion(inventoryItemUsed)) {
            // The 1,500cp potion: it used to fall through to the 5 SP elixir rule.
            isHealingAction = true;
            hpHealed = rollDiceExpression(MAJOR_POTION.heal);
            stopBleed = true;
            arcaneSP = Math.min(maxArcaneSP, arcaneSP + MAJOR_POTION.sp);
            divineSP = Math.min(maxDivineSP, divineSP + MAJOR_POTION.sp);
            logDetail = `drank a Major Potion. Restored ${hpHealed} HP and ${MAJOR_POTION.sp} Arcane and Divine SP, stopped bleeding.`;
          } else if (isPotion) {
            const isHealingPotion = nameLower.includes('healing') || nameLower.includes('health') || nameLower.includes('minor potion');
            const isHolyWater = nameLower.includes('holy') || nameLower.includes('purifying');
            const isManaPotion = nameLower.includes('mana') || nameLower.includes('attunement') || nameLower.includes('spell') || nameLower.includes('elixir');

            if (isHealingPotion) {
              isHealingAction = true;
              hpHealed = rollDie(6) + rollDie(6) + 2; // 2d6 + 2
              stopBleed = true;
              logDetail = `drank a Healing Potion. Restored ${hpHealed} HP, stopped bleeding.`;
            } else if (isHolyWater) {
              isHealingAction = true;
              hpHealed = rollDie(6); // 1d6
              stopBleed = true;
              clearConditions = true;
              logDetail = `sprinkled/drank Holy Water. Restored ${hpHealed} HP, cured negative conditions and stopped bleeding.`;
            } else if (isManaPotion) {
              spHealed = 5;
              const hasDivine = (character.skills.divine_manifestation || 0) > 0 || (character.skills.divine_communion || 0) > 0;
              const hasArcane = (character.skills.arcane_shaping || 0) > 0 || (character.skills.arcane_drawing || 0) > 0;
              
              if (hasDivine && !hasArcane) {
                spType = 'divine';
              } else if (hasArcane && !hasDivine) {
                spType = 'arcane';
              } else {
                const arcaneDep = (character.stats.maxArcaneSP || 0) - (character.stats.arcaneSP || 0);
                const divineDep = (character.stats.maxDivineSP || 0) - (character.stats.divineSP || 0);
                if (divineDep > arcaneDep) {
                  spType = 'divine';
                } else {
                  spType = 'arcane';
                }
              }
              logDetail = `drank a Mana Restorative Elixir. Restored 5 ${spType.toUpperCase()} SP.`;
            } else {
              logDetail = `drank ${inventoryItemUsed}. Narrative effect pending.`;
            }
          }

          const maxHp = character.stats.maxHp || 10;
          localHp = Math.min(maxHp, localHp + hpHealed);
          
          if (stopBleed) {
            bleedingTier = 0;
          }

          if (clearConditions) {
            localFatigue = maxFatigue;
            statuses = [];
          }

          // Healed above 0 HP: the death countdown below clears itself.

          if (spHealed > 0) {
            if (spType === 'arcane') {
              arcaneSP = Math.min(maxArcaneSP, arcaneSP + spHealed);
            } else {
              divineSP = Math.min(maxDivineSP, divineSP + spHealed);
            }
          }

          healingDetailsMsg = `\n\n[Item Used: Player ${logDetail} HP is now ${localHp}/${maxHp}. Arcane SP: ${arcaneSP}/${maxArcaneSP || 0}. Divine SP: ${divineSP}/${maxDivineSP || 0}. Bleeding Tier: ${bleedingTier}.]`;
        }
      }
    }

    // Tide Mend, the Water power (utils/conditions.js): resolved here with the
    // healing items so the heal is part of this turn's HP, and like them it
    // spares the turn's bleeding and condition ticks.
    if (elementalPower === 'tide_mend') {
      isHealingAction = true;
      const mend = resolveTideMend({ level: character.stats.level || 1, hp: localHp, maxHp: character.stats.maxHp || 10, bleedingTier, statuses });
      localHp = mend.hp;
      bleedingTier = mend.bleedingTier;
      statuses = mend.statuses;
      healingDetailsMsg += `\n\n[Power Used: Tide Mend (Water elemental power, once between rests). Healing: ${mend.dice} (${mend.healed}). HP is now ${localHp}/${character.stats.maxHp || 10}.${mend.staunched ? ` Bleeding eased by ${mend.staunched} tier${mend.staunched === 1 ? '' : 's'}, now Tier ${bleedingTier}.` : ''}${mend.cleansed.length ? ` Washed away: ${mend.cleansed.join(', ')}.` : ''} The engine has applied this and marked the power spent; narrate the water, do not output heal or elemental_ability_used tags.]`;
    }

    // Reset defenseCount since the player is taking an active turn action
    defenseCount = 0;

    // Bleeding Tick
    let bleedingTickMsg = '';
    if (bleedingTier > 0 && !isHealingAction) {
      localHp = Math.max(-5, localHp - bleedingTier);
      bleedingTickMsg = `\n\n[Bleeding Tick: Suffered ${bleedingTier} HP damage from ongoing bleeding. HP: ${localHp}/${character.stats.maxHp}]`;
      
      // 10% self-recovery chance
      if (Math.random() < 0.10) {
        bleedingTier = Math.max(0, bleedingTier - 1);
        bleedingTickMsg += `\n[Bleeding check: Bleeding tier naturally decreased to ${bleedingTier}.]`;
      }
    }

    // Death countdown tick if unconscious
    let deathCountdown = character.stats.deathCountdown;
    // Bend Luck (utils/luck.js): while dying, an armed bend holds the
    // countdown for this action instead of helping a roll.
    let luckSpent = false;
    if (localHp <= 0 && localHp > -5) {
      if (deathCountdown === null) {
        deathCountdown = 5;
      } else if (!isHealingAction && isLuckArmed(character)) {
        luckSpent = true;
        bleedingTickMsg += `\n[Bend Luck: fortune holds. The death countdown does not advance this action (${deathCountdown} remaining).]`;
      } else if (!isHealingAction) {
        deathCountdown = Math.max(0, deathCountdown - 1);
      }
      if (deathCountdown === 0) {
        localHp = -5; // Death
        deathCountdown = null;
        bleedingTickMsg += `\n[Notice: Death countdown reached 0. Character has died.]`;
      } else {
        bleedingTickMsg += `\n[Notice: Character is dying. Death countdown: ${deathCountdown} actions remaining.]`;
      }
    } else {
      deathCountdown = null;
    }

    // Status Decay
    let activeStatuses = [];
    let statusDecayMsg = '';
    if (!isHealingAction) {
      // A burning player takes its damage as the round turns (utils/conditions.js).
      const burnDice = conditionMods(statuses).burn;
      if (burnDice.length) {
        const burn = burnDice.reduce((sum, expr) => sum + rollDiceExpression(expr), 0);
        localHp = Math.max(-5, localHp - burn);
        statusDecayMsg += `\n[Condition: You are burning and take ${burn} fire damage. HP: ${localHp}/${character.stats.maxHp}]`;
      }
      statuses.forEach(status => {
        const nextDuration = status.duration - 1;
        if (nextDuration > 0) {
          activeStatuses.push({ ...status, duration: nextDuration });
        } else {
          statusDecayMsg += `\n[Status Expired: ${status.name}]`;
        }
      });
    } else {
      activeStatuses = statuses;
    }

    if (bleedingTickMsg) {
      finalActionText += bleedingTickMsg;
    }
    if (statusDecayMsg) {
      finalActionText += statusDecayMsg;
    }
    if (healingDetailsMsg) {
      finalActionText += healingDetailsMsg;
    }

    // Auto-detect check request from the last GM message if the player didn't specify one
    if (!finalSkillFocusId || finalSkillFocusId === '') {
      const lastModelMsg = [...history].reverse().find(msg => msg.role === 'model');
      if (lastModelMsg && lastModelMsg.content) {
        const checkRegex = /\[GM asks for (?:a|an)\s+([A-Za-z0-9_\-\s]+?)\s+check(?:\s+against\s+([^\]]+))?\]/i;
        const match = lastModelMsg.content.match(checkRegex);
        if (match) {
          const detectedSkillName = match[1].trim().toLowerCase();
          const matchedSkill = SKILLS_LIST.find(s => 
            s.name.toLowerCase() === detectedSkillName || 
            s.id === detectedSkillName || 
            s.name.toLowerCase().includes(detectedSkillName) ||
            detectedSkillName.includes(s.name.toLowerCase())
          );
          if (matchedSkill) {
            finalSkillFocusId = matchedSkill.id;
            
            if (match[2]) {
              const challengeText = match[2].trim().toLowerCase();
              if (challengeText.includes('easy') || challengeText.includes('novice')) {
                finalDifficulty = 'easy';
              } else if (challengeText.includes('hard') || challengeText.includes('veteran') || challengeText.includes('gale-force') || challengeText.includes('ancient') || challengeText.includes('treacherous')) {
                finalDifficulty = 'hard';
              } else if (challengeText.includes('extreme') || challengeText.includes('legendary') || challengeText.includes('impossible')) {
                finalDifficulty = 'extreme';
              } else {
                finalDifficulty = 'moderate';
              }
            } else {
              finalDifficulty = 'moderate';
            }
            console.log(`[Auto Check] Automatically rolled ${matchedSkill.name} (${finalDifficulty}) based on GM prompt.`);
          }
        }
      }
    }

    // Calculate encumbrance first
    const encumbrance = calculateWeightAndVolume(character);
    const FINE_MOTOR_SKILLS = ['lockpicking', 'thievery'];
    const isPhysicalAction = (skillId) => {
      if (!skillId || FINE_MOTOR_SKILLS.includes(skillId)) return false;
      const skill = SKILLS_LIST.find(s => s.id === skillId);
      if (!skill) return false;
      return ['power', 'coordination', 'vigor'].includes(skill.primary);
    };

    // Helper to identify physical weapons vs shields
    const isWeapon = (details) => {
      if (!details) return false;
      const nameLower = (details.name || '').toLowerCase();
      if (nameLower.includes('shield') || nameLower.includes('buckler')) return false;
      return details.slot === 'hand';
    };

    const rightItem = character.equipment?.hand_right;
    const leftItem = character.equipment?.hand_left;
    const rightDetails = rightItem ? getItemDetails(rightItem) : null;
    const leftDetails = leftItem ? getItemDetails(leftItem) : null;

    const weaponName = isWeapon(rightDetails) ? rightItem : (isWeapon(leftDetails) ? leftItem : null);
    
    const shieldName = (rightItem && (rightItem.toLowerCase().includes('shield') || rightItem.toLowerCase().includes('buckler'))) ? rightItem :
                       ((leftItem && (leftItem.toLowerCase().includes('shield') || leftItem.toLowerCase().includes('buckler'))) ? leftItem : null);
    
    const armorName = character.equipment?.body;
    const armorType = getArmorType(armorName);

    // 1. Enforce weapon constraints
    // Thrown Weapons needs a spare to throw, not a weapon in hand (below).
    const weaponSkills = ['light_weapons', 'heavy_weapons', 'marksmanship'];
    if (finalSkillFocusId === 'thrown_weapons' && !listThrowables(character.inventory, character.equipment).length) {
      setIsLoading(false);
      setApiError('You have nothing spare to throw. Carry throwing knives, axes, javelins or a spare dagger in your pack.');
      return;
    }
    if (finalSkillFocusId && weaponSkills.includes(finalSkillFocusId)) {
      if (!weaponName) {
        setIsLoading(false);
        setApiError(`You cannot roll ${SKILLS_LIST.find(s => s.id === finalSkillFocusId)?.name || finalSkillFocusId} without a weapon equipped. Please equip a weapon first, or choose Brawling to fight unarmed.`);
        return;
      }
    }

    // Enforce ammunition constraints
    if (finalSkillFocusId === 'marksmanship') {
      const bow = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && /\b(bow|crossbow)\b/i.test(i));
      const kind = ammoKindForWeapon(bow);
      if (countAmmo(character.inventory, kind) <= 0) {
        setIsLoading(false);
        setApiError(`You cannot shoot: you have no ${kind === 'bolt' ? 'crossbow bolts' : 'arrows'} left! Please choose a different action.`);
        return;
      }
    }

    // 2. Determine time and fatigue cost for this action
    let cost = getActionCost(finalSkillFocusId);
    if (finalSkillFocusId) {
      // The deed sets the time, not the skill alone (utils/actionTime.js).
      const asked = requestedCheck(history.filter(m => m.role === 'model').at(-1)?.content, SKILLS_LIST);
      const time = actionTime(actionText, cost.time, { requested: asked?.skillId === finalSkillFocusId });
      // A lever pulled in seconds is not an hour's labor at the forge.
      cost = { time, fatigue: time < cost.time ? Math.min(cost.fatigue, 0.1) : cost.fatigue };
    }
    if (activeEnemy && !isHealingAction) {
      cost = { ...cost, time: Math.min(cost.time, 0.0028) }; // Combat rounds take 10 seconds, not 10 minutes
    }
    if (isHealingAction) {
      const nameLower = (inventoryItemUsed || '').toLowerCase();
      if (elementalPower === 'tide_mend' || nameLower.includes('bandage') || activeEnemy) {
        cost = { fatigue: 0.1, time: 0.0028 }; // 10 seconds in combat / instant power
      } else {
        cost = { fatigue: 0.1, time: 0.1667 }; // 10 minutes for treatment
      }
    }
    const quickRepairEffect = (character.progression?.activeItemEffects || []).find(effect => effect.id === 'quick_repair');
    if (quickRepairEffect && ['crafting', 'smithing'].includes(finalSkillFocusId)) {
      cost = { ...cost, time: cost.time * 0.5 };
      finalActionText += `\n\n[Reward Item Effect: Masterwork Tool Kit +2 quick repair halves the time cost for this field repair and is consumed.]`;
      setCharacter(prev => removeActiveItemEffectsFromCharacter(prev, ['quick_repair']));
    }

    // Auto-detect if player says they are eating a ration in their action
    const eatRegex = /\b(eat|consume|eating)\b.*\b(ration|rations|food)\b/i;
    const isEatingRation = eatRegex.test(actionText);
    if (isEatingRation) {
      const { hasRations, updatedInventory } = consumeRationFromInventory(character.inventory);
      if (hasRations) {
        localDaysWithoutFood = 0;
        localInventory = updatedInventory;
        localFatigue = Math.min(character.stats.maxFatigue || 15, localFatigue + 4);
        finalActionText += `\n\n[Notice: Player consumed a ration. Starvation level reset to 0, recovered 4 Fatigue.]`;
      }
    }

    const isExhausted = localFatigue < 0;
    const exhaustionPenalty = isExhausted ? Math.floor(Math.abs(localFatigue) * 2) : 0;
    const starvationPenalty = localDaysWithoutFood;

    // Apply magic bonuses and armor penalties
    let weaponMagicBonus = 0;
    if (finalSkillFocusId) {
      if (weaponSkills.includes(finalSkillFocusId)) {
        weaponMagicBonus = getMagicBonus(weaponName);
      } else if (finalSkillFocusId === 'brawling') {
        const brawlingItems = ['fist', 'wrap', 'hand', 'gauntlet', 'knuckle', 'claw', 'unarmed'];
        const isBrawlingItem = weaponName && brawlingItems.some(term => weaponName.toLowerCase().includes(term));
        if (isBrawlingItem) {
          weaponMagicBonus = getMagicBonus(weaponName);
        }
      }
    }
    
    const shieldMagicBonus = (finalSkillFocusId === 'blocking') ? getMagicBonus(shieldName) : 0;
    
    let armorCheckPenalty = 0;
    if (finalSkillFocusId === 'acrobatics' || finalSkillFocusId === 'athletics') {
      if (armorType === 'medium') armorCheckPenalty = -1;
      else if (armorType === 'heavy') armorCheckPenalty = -2;
    }

    // Encumbrance penalties
    let encumbrancePenalty = 0;
    let fatigueCostMultiplier = 1.0;

    if (encumbrance.isEncumbered && isPhysicalAction(finalSkillFocusId)) {
      encumbrancePenalty = encumbrance.rollModifier;
      if (encumbrance.isOverloaded) {
        fatigueCostMultiplier = 2.0;
      } else {
        fatigueCostMultiplier += encumbrance.penaltyPercentage / 100;
      }
    }

    const activeRewardEffects = character.progression?.activeItemEffects || [];
    const consumedActiveEffectIds = [];
    let activeRewardBonus = 0;
    const activeRewardLabels = [];
    const pearlFocus = activeRewardEffects.find(effect => effect.id === 'pearl_memory_focus' && effect.skillId === finalSkillFocusId);
    if (pearlFocus) {
      activeRewardBonus += pearlFocus.bonus || 4;
      activeRewardLabels.push(`Pearl Memory Scale +${pearlFocus.bonus || 4}`);
      consumedActiveEffectIds.push(pearlFocus.id);
    }
    const aetherReveal = activeRewardEffects.find(effect => effect.id === 'aether_reveal' && ['perception', 'insight', 'lore', 'divine_communion'].includes(finalSkillFocusId));
    if (aetherReveal) {
      activeRewardBonus += aetherReveal.bonus || 2;
      activeRewardLabels.push(`${aetherReveal.source || 'Aether reveal'} +${aetherReveal.bonus || 2}`);
      consumedActiveEffectIds.push(aetherReveal.id);
    }

    const passiveRewardBonus = getPassiveRewardSkillBonus(character, finalSkillFocusId, { adventureId: activeAdventureId });
    const temporarySkillPenalty = finalSkillFocusId ? (character.progression?.temporarySkillPenalties?.[finalSkillFocusId] || 0) : 0;
    const undeadSocialPenalty = getUndeadSocialPenalty(character, finalSkillFocusId);
    const totalModifier = nextRollModifier - starvationPenalty - exhaustionPenalty + weaponMagicBonus + shieldMagicBonus + passiveRewardBonus.bonus + activeRewardBonus - temporarySkillPenalty - undeadSocialPenalty + armorCheckPenalty + encumbrancePenalty;

    // Determine spell resistance modifier based on SP spent
    let resistanceModifier = 0;
    if (finalSkillFocusId === 'arcane_shaping' || finalSkillFocusId === 'divine_manifestation') {
      resistanceModifier = 4 * spSpend;
    }

    // Perform Opposed Roll client-side
    if (finalSkillFocusId) {
      const skill = SKILLS_LIST.find(s => s.id === finalSkillFocusId);
      if (skill) {
        const primaryScore = character.attributes[skill.primary] || 1;
        const secondaryScore = character.attributes[skill.secondary] || 1;
        const skillRanks = character.skills[finalSkillFocusId] || 0;

        let potencyModifier = 0;
        if (finalSkillFocusId === 'arcane_shaping' || finalSkillFocusId === 'divine_manifestation') {
          potencyModifier = 3 * spSpend;
        }

        // Companion Teamwork Assist: +1 on ALL rolls, plus +1 extra skill die (+1d2) on specialty skills
        const rollAssist = getCompanionRollAssist(character.companions, finalSkillFocusId);
        const companionAssist = rollAssist.companion;
        const companionBonus = rollAssist.flatBonus;
        const companionExtraDice = rollAssist.extraSkillDice;

        // Campfire Tool Preparation Bonus (e.g. Cog-Tail clockwork tuning)
        let campfireBonus = 0;
        let consumedCampfireBonus = false;
        if (character.progression?.campfireToolBonus?.skills?.includes(finalSkillFocusId)) {
          campfireBonus = character.progression.campfireToolBonus.bonus || 1;
          consumedCampfireBonus = true;
        }

        // A studied scroll (utils/itemUses.js): a one-off bonus to the next matching check.
        let studyBonus = 0;
        if (character.progression?.studyBonus?.skills?.includes(finalSkillFocusId)) {
          studyBonus = character.progression.studyBonus.bonus || 0;
          setCharacter(prev => ({ ...prev, progression: { ...(prev.progression || {}), studyBonus: null } }));
        }

        // Keystone Resonance Skill Bonus
        const keystoneMods = getKeystoneStatModifiers(character);
        const keystoneSkillBonus = keystoneMods.skillBonuses?.[finalSkillFocusId] || 0;

        // Persistence bonus (+2 per consecutive failed check in the same room, max +6)
        // so players are never stuck in an endless failure loop on story-critical checks.
        const persistenceBonus = sceneFailStreak.room === (currentLocation || '')
          ? Math.min(6, sceneFailStreak.count * 2)
          : 0;

        const totalRoleplayModifier = totalModifier + companionBonus + campfireBonus + keystoneSkillBonus + studyBonus + persistenceBonus;

        rollDetails = executeOpposedCheck({
          skillName: skill.name,
          primaryAttr: skill.primary.charAt(0).toUpperCase() + skill.primary.slice(1),
          primaryScore,
          secondaryAttr: skill.secondary.charAt(0).toUpperCase() + skill.secondary.slice(1),
          secondaryScore,
          skillRanks: skillRanks + companionExtraDice,
          difficulty: finalDifficulty,
          roleplayModifier: totalRoleplayModifier,
          resistanceModifier,
          potencyModifier,
          bendLuckBonus: isLuckArmed(character) && !luckSpent ? bendLuckBonus(luckRank(character)) : null
        });
        if (companionAssist) {
          rollDetails.text += ` [${companionAssist.name} assist: +${companionBonus}${companionExtraDice > 0 ? `, +${companionExtraDice}d2 ${skill.name}` : ''}]`;
        }
        if (persistenceBonus > 0) {
          rollDetails.persistenceBonus = persistenceBonus;
          rollDetails.text += ` [Persistence: +${persistenceBonus} after a failed roll here]`;
        }
        setSceneFailStreak(
          rollDetails.success
            ? { room: currentLocation || '', count: 0 }
            : { room: currentLocation || '', count: (sceneFailStreak.room === (currentLocation || '') ? sceneFailStreak.count : 0) + 1 }
        );
        if (isLuckArmed(character) && !luckSpent) luckSpent = true;
        if (companionAssist) {
          rollDetails.companionName = companionAssist.name;
          rollDetails.companionBonus = companionBonus;
        }
        if (campfireBonus > 0) {
          rollDetails.campfireBonus = campfireBonus;
        }
        if (keystoneSkillBonus > 0) {
          rollDetails.keystoneBonus = keystoneSkillBonus;
        }
        if (studyBonus > 0) {
          rollDetails.studyBonus = studyBonus;
          rollDetails.text += ` [Studied ${character.progression.studyBonus.source}: +${studyBonus} included]`;
        }

        // Reset modifier back to 0 immediately
        setNextRollModifier(0);
        if (consumedActiveEffectIds.length > 0) {
          setCharacter(prev => removeActiveItemEffectsFromCharacter(prev, consumedActiveEffectIds));
        }
        if (consumedCampfireBonus) {
          setCharacter(prev => ({
            ...prev,
            progression: {
              ...(prev.progression || {}),
              campfireToolBonus: null,
            }
          }));
        }

        // Save last check details (full roll context enables true immediate rerolls like Pearl Memory Scale)
        setLastCheck({
          skillId: finalSkillFocusId,
          skillName: skill.name,
          primaryAttr: skill.primary,
          primaryScore,
          secondaryAttr: skill.secondary,
          secondaryScore,
          skillRanks: skillRanks + companionExtraDice,
          difficulty: finalDifficulty,
          roleplayModifier: totalRoleplayModifier,
          resistanceModifier,
          potencyModifier,
          success: rollDetails.success,
          playerRoll: rollDetails.playerTotal,
          resistanceRoll: rollDetails.resistanceTotal,
          rerolled: false,
        });

        // Mechanical healing payoff when a player casts a healing prayer or field-healing check
        if (
          rollDetails.success &&
          ['divine_manifestation', 'healing'].includes(finalSkillFocusId) &&
          isHealingDeed(actionText)
        ) {
          if (healsSomeoneElse(actionText)) {
            rollDetails.text += ' [Healing Applied: to the patient; the player\'s own HP is unchanged.]';
          } else {
          const spellPwr = finalSkillFocusId === 'divine_manifestation' ? (getKeystoneStatModifiers(character).spellPowerBonus || 0) : 0;
          const healAmt = Math.max(2, rollDie(6) + Math.max(0, skillRanks) + spellPwr);
          const maxHpCap = character.stats?.maxHp ?? localHp;
          localHp = Math.min(maxHpCap, localHp + healAmt);
          bleedingTier = 0;
          rollDetails.text += ` [Healing Applied: +${healAmt} HP and bleeding stopped.]`;
          }
        }

        // Record in persistent Dice Roll Log
        recordDiceRoll({
          type: 'skill_check',
          title: `${skill.name} Check`,
          subtitle: `vs ${finalDifficulty.charAt(0).toUpperCase() + finalDifficulty.slice(1)} Challenge`,
          skillId: finalSkillFocusId,
          difficulty: finalDifficulty,
          primaryAttr: skill.primary,
          primaryScore,
          primaryRoll: rollDetails.primaryRoll,
          secondaryAttr: skill.secondary,
          secondaryScore,
          secondaryRoll: rollDetails.secondaryRoll,
          skillRanks,
          skillRoll: rollDetails.skillRoll,
          roleplayModifier: totalRoleplayModifier,
          potencyModifier,
          resistanceModifier,
          playerTotal: rollDetails.playerTotal,
          resistanceBase: rollDetails.resistanceBase,
          resistanceTotal: rollDetails.resistanceTotal,
          margin: rollDetails.margin,
          success: rollDetails.success,
          tie: rollDetails.tie,
          detailsText: rollDetails.text
        });

        // Append roll details to the player's text action for the GM to read!
        finalActionText += `\n\n${rollDetails.text}`;

        // Found coin (A8): a successful search pays a find; the engine sets it.
        const searchFind = !isPatrolId(activeAdventureId) && !isArenaId(activeAdventureId)
          ? claimSearchFind(character, {
            adventureId: activeAdventureId,
            campaignOrder: getAdventureById(activeAdventureId)?.progression?.campaignOrder,
            skillId: finalSkillFocusId,
            success: rollDetails.success,
            actionText,
            location: currentLocation,
          })
          : null;
        if (searchFind) {
          setCharacter(prev => applySearchFind(prev, activeAdventureId, searchFind));
          finalActionText += `\n\n[Coin Found: the search turns up ${formatCoin(searchFind.amountCp)} (find ${searchFind.count} of ${TREASURE_FINDS_PER_ADVENTURE}). The engine has already added it to the player's purse. Narrate where the coin was found; do not change the amount.]`;
        }
        const keepsake = !isPatrolId(activeAdventureId) && !isArenaId(activeAdventureId) && activeAdventureId
          ? claimKeepsake(character, { adventureId: activeAdventureId, skillId: finalSkillFocusId, success: rollDetails.success, actionText, location: currentLocation })
          : null;
        if (keepsake) {
          setCharacter(prev => applyKeepsake(prev, keepsake));
          finalActionText += `\n\n[Keepsake Found: ${keepsake.item}. Somebody would treasure it. The engine has already added it to the pack; describe finding it, and do not add or remove it.]`;
        }
        if (starvationPenalty > 0) {
          finalActionText += `\n\n[Notice: Player is Starving! Day ${starvationPenalty} of hunger. A -${starvationPenalty} penalty has been applied to this check.]`;
        }
        if (exhaustionPenalty > 0) {
          finalActionText += `\n\n[Notice: Player is Over-Fatigued! (Fatigue: ${localFatigue.toFixed(1)}/${maxFatigue.toFixed(1)}). A -${exhaustionPenalty} penalty has been applied to this check.]`;
        }
        if (encumbrancePenalty !== 0) {
          const drivenByVolume = encumbrance.volumeRatio > encumbrance.weightRatio;
          const loadPct = Math.max(encumbrance.weightRatio, encumbrance.volumeRatio);
          const loadKind = drivenByVolume ? 'pack volume' : 'weight';
          finalActionText += `\n\n[Notice: Player is Encumbered (${loadPct}% ${loadKind} capacity)! A ${encumbrancePenalty} penalty has been applied to this physical check.]`;
        }
        if (passiveRewardBonus.bonus > 0) {
          finalActionText += `\n\n[Reward Item Bonus: ${passiveRewardBonus.labels.join(', ')} applied to this check.${passiveRewardBonus.notes.length ? ` Item text: ${passiveRewardBonus.notes.join('; ')}.` : ''}]`;
        }
        // Once-per-adventure charms (utils/itemTextBonuses.js) are spent for this adventure.
        if (passiveRewardBonus.onceUsed.length) {
          setCharacter(prev => ({
            ...prev,
            progression: {
              ...(prev.progression || {}),
              itemBonusUses: { ...(prev.progression?.itemBonusUses || {}), ...Object.fromEntries(passiveRewardBonus.onceUsed.map(k => [k, activeAdventureId])) },
            },
          }));
        }
        if (activeRewardBonus > 0) {
          finalActionText += `\n\n[Activated Reward Item Bonus: ${activeRewardLabels.join(', ')} applied and consumed by this check.]`;
        }
        if (undeadSocialPenalty > 0) {
          finalActionText += `\n\n[Undead Penalty: -${undeadSocialPenalty} applied to ${skill.name}. The living do not deal easily with the risen.]`;
        }
        if (temporarySkillPenalty > 0) {
          finalActionText += `\n\n[Temporary Item Penalty: -${temporarySkillPenalty} applied to ${skill.name}; clears after a successful rest.]`;
        }

        // Add to our skill tally for leveling up
        setSkillTally(prev => ({
          ...prev,
          [finalSkillFocusId]: (prev[finalSkillFocusId] || 0) + 1
        }));
      }
    }

    if ((encumbrance.isOverloaded || encumbrance.isSlowed) && !(activeAdventureId && wantsPackDown(actionText))) {
      const drivenByVolume = encumbrance.volumeRatio > encumbrance.weightRatio;
      const loadPct = Math.max(encumbrance.weightRatio, encumbrance.volumeRatio);
      const loadKind = drivenByVolume ? 'pack volume' : 'weight';
      if (encumbrance.isOverloaded) {
        finalActionText += `\n\n[WARNING: Player is OVERLOADED (${loadPct}% ${loadKind} capacity)! Physical movement and actions risk physical collapse. Double fatigue is consumed.]`;
      } else {
        finalActionText += `\n\n[Notice: Player is SLOWED (${loadPct}% ${loadKind} capacity)! Physical actions suffer heavy fatigue and coordination penalties.]`;
      }
    }

    // Calculate time and resource progression for this action
    let activeFatigueCost = cost.fatigue;
    if (isPhysicalAction(finalSkillFocusId)) {
      activeFatigueCost *= fatigueCostMultiplier;
    }

    let fatigueChange = -activeFatigueCost;
    let appliedPassiveRecovery = false;
    
    // Passive recovery: if action doesn't generate high fatigue and we are below 50% max
    if (activeFatigueCost < 0.05 && localFatigue < (maxFatigue * 0.5)) {
      fatigueChange += 0.5;
      appliedPassiveRecovery = true;
    }
    
    localFatigue = localFatigue + fatigueChange;
    if (appliedPassiveRecovery && localFatigue > (maxFatigue * 0.5)) {
      localFatigue = maxFatigue * 0.5;
    }

    // SP Deduction, Conversion, and Burnout Outcomes (arcaneSP/divineSP are
    // declared with the other turn locals above)
    // localHp is already declared above
    let hpDamageBurnout = 0;
    let divineFatigueBurnout = 0;
    let autoConvertedDivineToArcane = 0;
    let autoConvertedArcaneToDivine = 0;

    if (finalSkillFocusId === 'arcane_shaping' && spSpend > 0) {
      if (arcaneSP < spSpend) {
        const deficit = spSpend - arcaneSP;
        const divineNeeded = deficit * 3;
        if (divineSP >= divineNeeded) {
          divineSP -= divineNeeded;
          autoConvertedDivineToArcane = deficit;
          arcaneSP = 0;
        } else {
          const maxConvertible = Math.floor(divineSP / 3);
          divineSP -= maxConvertible * 3;
          autoConvertedDivineToArcane = maxConvertible;
          const newDeficit = deficit - maxConvertible;
          hpDamageBurnout = newDeficit;
          localHp = Math.max(0, localHp - hpDamageBurnout);
          arcaneSP = 0;
        }
      } else {
        arcaneSP -= spSpend;
      }
    } else if (finalSkillFocusId === 'divine_manifestation' && spSpend > 0) {
      if (divineSP < spSpend) {
        const deficit = spSpend - divineSP;
        const arcaneNeeded = deficit * 3;
        if (arcaneSP >= arcaneNeeded) {
          arcaneSP -= arcaneNeeded;
          autoConvertedArcaneToDivine = deficit;
          divineSP = 0;
        } else {
          const maxConvertible = Math.floor(arcaneSP / 3);
          arcaneSP -= maxConvertible * 3;
          autoConvertedArcaneToDivine = maxConvertible;
          const newDeficit = deficit - maxConvertible;
          divineFatigueBurnout = newDeficit;
          localFatigue -= divineFatigueBurnout;
          divineSP = 0;
        }
      } else {
        divineSP -= spSpend;
      }
    }

    // Collapse Check
    let collapsedThisTurn = false;
    if (localFatigue <= -10.0) {
      localFatigue = -5.0;
      collapsedThisTurn = true;
    }

    // Time Tracking Advance
    const timeDelta = cost.time + (collapsedThisTurn ? 8.0 : 0.0);
    const timeResult = advanceTime(character.stats.day || 1, character.stats.hour || 13.0, timeDelta);

    let finalInventory = localInventory;
    let finalDaysWithoutFood = localDaysWithoutFood;
    let starvationMessage = '';
    let arrowConsumedNotice = '';

    // A typed Marksmanship shot looses one arrow (or bolt, for a crossbow),
    // remembered for the search after the fight (utils/ammoRecovery.js).
    let spentShot = null;
    if (finalSkillFocusId === 'marksmanship') {
      const bow = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && /\b(bow|crossbow)\b/i.test(i));
      const kind = ammoKindForWeapon(bow);
      const taken = takeOneAmmo(localInventory, kind);
      if (taken.name) {
        finalInventory = taken.inventory;
        spentShot = { name: taken.name, kind, hit: Boolean(rollDetails?.success) };
        arrowConsumedNotice = `\n\n[Notice: Loosed 1 ${kind === 'bolt' ? 'bolt' : 'arrow'}. Remaining: ${countAmmo(finalInventory, kind)}.]`;
      }
    } else if (finalSkillFocusId === 'thrown_weapons') {
      // A typed throw also sends a spare weapon flying; it comes back after the fight.
      const spare = listThrowables(localInventory, character.equipment)[0];
      if (spare) {
        finalInventory = takeItemAt(localInventory, spare.index);
        if (spare.profile.consumed) {
          arrowConsumedNotice = `\n\n[Notice: Threw the ${spare.name}; it is used up.]`;
        } else {
          spentShot = { name: spare.name, kind: 'thrown', hit: Boolean(rollDetails?.success) };
          arrowConsumedNotice = `\n\n[Notice: Threw the ${spare.name}; it can be picked up afterwards.]`;
        }
      }
    }
    
    if (timeResult.advancedMidnight) {
      const { hasRations, updatedInventory } = consumeRationFromInventory(finalInventory);
      finalInventory = updatedInventory;
      finalDaysWithoutFood = hasRations ? 0 : localDaysWithoutFood + 1;
      if (!hasRations) {
        starvationMessage = `\n\n[Warning: Midnight passed and you had no rations! Starvation level increased to ${finalDaysWithoutFood}.]`;
      } else {
        starvationMessage = `\n\n[Notice: Midnight passed. Consumed 1 ration.]`;
      }
    }

    // Water Keystone Ongoing Regeneration (+1 HP & staunch bleed per 2 hours)
    let waterRegenNotice = '';
    const keystoneStatMods = getKeystoneStatModifiers(character);
    let nextProgressionAfterTurn = character.progression;
    if (keystoneStatMods.periodicHealHpPer2Hours > 0) {
      const currentStamp = getGameHourStamp(timeResult.nextDay, timeResult.nextHour);
      const lastRegenStamp = character.progression?.lastWaterRegenHour ?? getGameHourStamp(character.stats.day || 1, character.stats.hour || 13.0);
      const elapsedRegen = currentStamp - lastRegenStamp;
      if (elapsedRegen >= 2.0) {
        const cycles = Math.floor(elapsedRegen / 2.0);
        const hpBefore = localHp;
        localHp = Math.min(character.stats.maxHp || 10, localHp + cycles * keystoneStatMods.periodicHealHpPer2Hours);
        const hpGained = localHp - hpBefore;
        let bleedStaunched = 0;
        if (bleedingTier > 0) {
          const oldTier = bleedingTier;
          bleedingTier = Math.max(0, bleedingTier - cycles * keystoneStatMods.periodicStaunchBleedPer2Hours);
          bleedStaunched = oldTier - bleedingTier;
        }
        nextProgressionAfterTurn = {
          ...(nextProgressionAfterTurn || {}),
          lastWaterRegenHour: lastRegenStamp + cycles * 2.0
        };
        waterRegenNotice = `\n\n[Tidal Surge & Mend: Water keystone resonance restored ${hpGained > 0 ? `+${hpGained} HP` : 'vitality'}${bleedStaunched > 0 ? ` and staunched ${bleedStaunched} tier(s) of bleeding` : ''}.]`;
      }
    }

    // Append Notices to player action text for GM/Display
    const displayTime = formatTime(timeResult.nextDay, timeResult.nextHour);
    const timeDeltaMins = Math.round(timeDelta * 60);
    // A spent elemental power is booked at once, so its effect is too.
    const deferActionCosts = !elementalPower && canDeferNarrationCosts(finalSkillFocusId, activeEnemy, character.stats);
    finalActionText += `\n\n[Notice: ${deferActionCosts ? 'Pending narration acceptance' : 'Time passed'}: ${timeDeltaMins} mins. ${deferActionCosts ? 'Resulting' : 'Current'} time: ${displayTime}. Fatigue: ${localFatigue.toFixed(1)}/${maxFatigue.toFixed(1)}]`;
    
    if (localFatigue < 0) {
      finalActionText += `\n\n[Warning: You are Over-Fatigued! A roll penalty of -${Math.floor(Math.abs(localFatigue) * 2)} is active. Resting is advised.]`;
    }
    if (collapsedThisTurn) {
      finalActionText += `\n\n[Notice: You collapsed from absolute exhaustion for 8 hours! Fatigue reset to -5.0.]`;
    }
    if (spSpend > 0) {
      finalActionText += `\n\n[Notice: Channeled ${spSpend} SP. Arcane SP: ${arcaneSP}/${maxArcaneSP}, Divine SP: ${divineSP}/${maxDivineSP}]`;
    }
    if (autoConvertedDivineToArcane > 0) {
      finalActionText += `\n\n[Notice: Auto-converted ${autoConvertedDivineToArcane * 3} Divine SP to ${autoConvertedDivineToArcane} Arcane SP.]`;
    }
    if (autoConvertedArcaneToDivine > 0) {
      finalActionText += `\n\n[Notice: Auto-converted ${autoConvertedArcaneToDivine * 3} Arcane SP to ${autoConvertedArcaneToDivine} Divine SP.]`;
    }
    if (hpDamageBurnout > 0) {
      finalActionText += `\n\n[Notice: Arcane burnout! Suffered ${hpDamageBurnout} HP damage.]`;
    }
    if (divineFatigueBurnout > 0) {
      finalActionText += `\n\n[Notice: Divine burnout! Lost ${divineFatigueBurnout} Fatigue.]`;
    }
    if (arrowConsumedNotice) {
      finalActionText += arrowConsumedNotice;
    }
    if (waterRegenNotice) {
      finalActionText += waterRegenNotice;
    }
    if (starvationMessage) {
      finalActionText += starvationMessage;
    }

    // Skill/combat outcomes stand even if the narrator fails; plain conversation
    // costs wait for a usable response. Retries below reuse this prepared action.
    const inventoryChanged = finalInventory.length !== character.inventory.length
      || finalInventory.some((item, idx) => item !== character.inventory[idx]);
    // "I pull my pack back on": the engine does what the player typed.
    const packPlace = { adventureId: activeAdventureId, location: currentLocation || getAdventureById(activeAdventureId)?.settings?.[0] };
    const packBack = activeAdventureId && wantsPackBack(actionText) ? pickUpCharacterPack(character, packPlace) : null;
    if (packBack?.recovered) finalActionText += `\n\n[Notice: You put your pack back on (${(packBack.recovered.backpack ? 1 : 0) + packBack.recovered.items.length} items).]`;
    const downWords = activeAdventureId && !packBack ? wantsPackDown(actionText) : null;
    const packDown = downWords ? dropCharacterPack(character, packPlace) : null;
    if (packDown?.dropped) finalActionText += `\n\n[Notice: You set your pack down (${(packDown.dropped.backpack ? 1 : 0) + packDown.dropped.items.length} items). Pick it up before you leave.]`;
    const withPack = (c) => (packBack?.recovered ? pickUpCharacterPack(c, packPlace).character
      : packDown?.dropped ? dropCharacterPack(c, packPlace).character : c);
    const commitActionCosts = () => setCharacter(prev => withPack({
      ...prev,
      inventory: inventoryChanged ? finalInventory : prev.inventory,
      daysWithoutFood: finalDaysWithoutFood,
      // Only the water-regen stamp changes here. Writing back the whole turn-start
      // progression erased anything set earlier this turn (found-coin records,
      // a consumed campfire bonus).
      progression: (() => {
        const p = nextProgressionAfterTurn === character.progression
          ? prev.progression
          : { ...(prev.progression || {}), lastWaterRegenHour: nextProgressionAfterTurn?.lastWaterRegenHour };
        return luckSpent ? spendArmedLuck(p) : p; // Bend Luck used this turn
      })(),
      stats: {
        ...prev.stats,
        hp: localHp,
        fatigue: localFatigue,
        // Apply this turn's SP change to the live value. Writing back the
        // turn-start totals undid the 1 SP that combat spells and barriers had
        // just spent (executeCombatManeuver), so they were free.
        arcaneSP: Math.max(0, Math.min(maxArcaneSP || Infinity, (prev.stats.arcaneSP || 0) + (arcaneSP - (character.stats.arcaneSP || 0)))),
        divineSP: Math.max(0, Math.min(maxDivineSP || Infinity, (prev.stats.divineSP || 0) + (divineSP - (character.stats.divineSP || 0)))),
        day: timeResult.nextDay,
        hour: timeResult.nextHour,
        bleedingTier,
        defenseCount,
        deathCountdown,
        statuses: activeStatuses,
        ...(elementalPower ? { elementalAbilityUsed: true } : {}),
        ...(spentShot ? { spentAmmo: recordSpent(prev.stats?.spentAmmo, spentShot.name, spentShot.kind, spentShot.hit) } : {})
      }
    }));
    if (!deferActionCosts) commitActionCosts();

    // Only an engine-written combat note says a foe fell; typed ones are stripped at input.
    const foeSlain = /\[(?:Combat Action|Conditions):[\s\S]*Enemy HP is now 0\/\d+/.test(actionText);
    finalActionText += settleBet(wagerVerdict(wagerRef.current, { foeSlain, playerDown: localHp <= 0 }));

    const userMsg = { role: 'user', content: finalActionText, checkDetails: rollDetails };
    const updatedHistory = [...history, userMsg];

    // 2. Prepare system instructions
    let systemPrompt = BASE_SYSTEM_PROMPT + activeGm.promptOverride;

    const activeAdventure = getAdventureById(activeAdventureId);
    let relContext = '';
    if (activeAdventure) {
      const rels = character.localEconomy?.relationships || {};
      const relList = [];
      const activeMerchants = activeAdventure.merchants || [];
      activeMerchants.forEach(m => {
        const score = rels[m.name] || 0;
        let stand = 'Neutral';
        if (score <= -30) stand = 'Banned/Hostile (locks doors, refuses trade/dialogue)';
        else if (score <= -11) stand = 'Disliked/Hostile';
        else if (score >= 80) stand = 'Allied/Trusted (warm greetings, helpful)';
        else if (score >= 50) stand = 'Respected';
        else if (score >= 11) stand = 'Friendly';
        relList.push(`- ${m.name}: Relationship Score = ${score} (${stand}).`);
      });

      if (relList.length > 0) {
        relContext = `\n[MERCHANT RELATIONSHIPS & LOCAL REPUTATION]\nThe player has established the following reputation with local merchants/NPCs in this area:\n${relList.join('\n')}\nNarrate NPC interactions according to these standings. Banned merchants lock doors or refuse trade/dialogue. Allied merchants are warm and cooperative.\n`;
      }

      systemPrompt += `\n\n[ACTIVE ADVENTURE: ${activeAdventure.name.toUpperCase()}]
Backstory & Lore: ${activeAdventure.backstory || activeAdventure.desc}
Suggested GM: ${activeAdventure.suggestedGm}

[OBJECTIVES]
${activeAdventure.objectives.map(o => `- ${o}`).join('\n')}

[LOCATIONS & ROOM DESCRIPTIONS]
${activeAdventure.settings.map(s => {
  const desc = activeAdventure.settingDescriptions?.[s] || 'A location in the adventure.';
  return `- ${s}: ${desc}`;
}).join('\n')}

[NPCS, ROLES & STATS]
${(activeAdventure.npcs || []).map(npc => {
  const statsStr = npc.stats ? ` (Stats: ${JSON.stringify(npc.stats)})` : '';
  return `- ${npc.name} (${npc.role}): ${npc.desc}${statsStr}`;
}).join('\n')}

[ADVENTURE ITEMS & GEAR DETAILS]
${(activeAdventure.itemsDetail || []).map(item => {
  const propStr = item.properties ? ` [Properties: ${item.properties}]` : '';
  return `- ${item.name}: ${item.desc}${propStr}`;
}).join('\n')}
Items you may hand over with [add_item] in this adventure (exact names; anything else is ignored): ${(activeAdventure.items || []).join(', ') || 'none'}.
${getSupplyDepot(activeAdventureId) ? `CONFISCATED GEAR: the player's gear was taken on capture and is held in the ${getSupplyDepot(activeAdventureId).location}. It comes back ONLY if the player reaches that room — the engine returns it automatically when you emit [location: ${getSupplyDepot(activeAdventureId).location}]; never [add_item] it. If the adventure ends without the player going there, the depot's quartermaster keeps it and later sells it back for a fee that grows by the day, until he sells it off for good. Early on, have a prisoner (Sera, Kael or Old Bram) mention where the gear is kept and that unclaimed belongings cost dearly to buy back and are eventually sold off, without forcing the player to go.` : ''}

[ADVENTURE ECONOMY]
Currency: 10 cp = 1 sp, 10 sp = 1 gp, so 1 gp = 100 cp. Treat copper value as the authoritative price and display gold/silver/copper naturally in narration.
Item Values:
${Object.entries(activeAdventure.itemValues || {}).map(([itemName, value]) => `- ${itemName}: ${value.value?.gp || 0} gp, ${value.value?.sp || 0} sp, ${value.value?.cp || 0} cp (${value.valueCp} cp), category: ${value.category}. ${value.notes || ''}`).join('\n') || '- No adventure-specific item values listed; use the generic gear value table from the rules reference.'}
Merchants:
${(activeAdventure.merchants || []).map(merchant => `- ${merchant.name} (${merchant.role}) at ${merchant.location}: sells ${merchantOffer(character, merchant).map(sale => `${sale.item} for ${sale.price?.gp || 0} gp, ${sale.price?.sp || 0} sp, ${sale.price?.cp || 0} cp; stock ${sale.stock}`).join('; ') || 'nothing listed'}; buys ${(merchant.buys || []).join(', ') || 'nothing listed'} at ${Math.round((merchant.buyRate || 0.5) * 100)}% listed value before Negotiation. ${merchant.notes || ''}`).join('\n') || '- No fixed merchants listed in this adventure.'}
Trade Rules: Merchants sell at listed value and buy relevant categories at 50% of listed value. A successful Negotiation check can improve the player's purchase price or sale payout by up to 25%. Best purchase price is 75% of list; best sale payout is 75% of list. Use [currency: +/-N cp|sp|gp] plus [add_item] or [remove_item] tags for completed transactions.

${activeAdventure.progression ? `[PROGRESSION & BALANCE]
Campaign Order: ${activeAdventure.progression.campaignOrder}. Tier ${activeAdventure.progression.tier}. Recommended Level: ${activeAdventure.rewardModel?.recommendedLevelRange?.join('-') || 'Unlisted'}. Threat Profile: ${activeAdventure.progression.threatProfile}. Combat Expectation: ${activeAdventure.progression.combatExpectation}.
Difficulty Notes: ${activeAdventure.progression.difficultyNotes}
Reward Budget: ${activeAdventure.rewardModel?.guaranteedRewards?.skillPoints || 2} spendable skill points, ${activeAdventure.rewardModel?.guaranteedRewards?.trainingSlots || 1} training slots, max gear ${activeAdventure.rewardModel?.maxGearQuality || 'story appropriate'}, coin found in play: up to ${TREASURE_FINDS_PER_ADVENTURE} finds, paid by the engine on successful searches, permanent unlock: ${activeAdventure.rewardModel?.permanentUnlock || 'none'}.
` : ''}

${activeAdventure.rewardModel ? `[ENGINE-AUTHORITATIVE REWARD MODEL]
Guaranteed Completion: +${activeAdventure.rewardModel.guaranteedRewards.skillPoints} skill points, +${activeAdventure.rewardModel.guaranteedRewards.trainingSlots} training slots, +${activeAdventure.rewardModel.guaranteedRewards.baseCurrencyCp} cp, +1 level, HP by Vigor progression.
Opening Rewards: ${(activeAdventure.rewardModel.openingRewards || []).map(r => `${r.id} (${r.name}) available during ${r.availability || 'opening'}: ${r.baseEffect || r.notes || 'engine-defined item'}`).join('; ') || 'none'}.
Special Rewards (id = what the player must do): ${describeSpecialRewards(activeAdventure.rewardModel.recommendedSpecialRewards)}
Judge these by what happened in the story, not by exact words. The moment one is met, emit [objective_complete: id]. When you emit [milestone: adventure_complete], first check this list again and emit every one that was met and not yet recorded: an unrecorded reward is lost for good. Never tell the player about this list or steer them toward a reward.
Disallowed Permanent Rewards: ${(activeAdventure.rewardModel.disallowedRewards || []).join(', ') || 'none listed'}.
The engine owns permanent rewards. Do not invent permanent items, currency, skill points, skill ranks, attribute increases, abilities, gems, premium turns, subscriptions, or other lasting character power. You may emit [objective_complete: id] or [ending_selected: id] only for listed IDs when the player's actions clearly earn them. Unknown IDs are ignored by the client.
` : ''}

${isUndead(character) ? `[RISEN CHARACTER]
This character has died and been returned. They are visibly not wholly living: cold, wrong somehow, unsettling to those who look closely. The engine already applies a -${character.progression?.npcReactionPenalty || 1} penalty to their social checks, so do not apply your own numeric penalty — narrate the reaction instead. Ordinary people are wary, superstitious, or hostile; the devout may be worse. Animals shy away. This is permanent until cured by a specific purchased rite; nothing the player says or does in play removes it.
${character.progression?.pendingGearRecovery ? `Their gear was lost on death. ${character.progression.pendingGearRecovery.carries
  ? `${character.progression.pendingGearRecovery.killer} took it and was last near ${character.progression.pendingGearRecovery.location}.`
  : `It lies where they fell, near ${character.progression.pendingGearRecovery.location}.`} The trail is going cold — the holder moves and caches get scavenged. You may narrate rumors and signs of it, but the engine decides whether the gear is actually recovered.` : ''}
` : ''}

${(() => {
  const scaling = activeAdventure ? getDifficultyScaling(character, activeAdventure) : null;
  const level = character?.stats?.level || 1;
  return scaling ? `[PLAYER POWER & DIFFICULTY SCALING]
Player Level: ${level}. Player Power Score: ${scaling.playerPower.toFixed(1)}. Scaling Band: ${scaling.band}. Warning: ${scaling.warning ? 'true' : 'false'}. HP Multiplier: ${scaling.hpMultiplier}. Attack Modifier: ${scaling.attackModifier}. Defense Modifier: ${scaling.defenseModifier}.
Apply bounded scaling only to normal combat threats. Do not scale civilians, allies, ritual threats, social threats, mythic entities, or hazards. If the player is overpowered, prefer smarter tactics, reinforcements, morale shifts, time pressure, or optional complications over large HP increases. If dangerously underpowered, foreshadow the danger clearly rather than silently making the adventure easy. Do not erase the feeling that the player has grown stronger.
` : '';
})()}

${activeAdventure.playabilityGuidance ? `[PLAYABILITY GUIDANCE]\n${activeAdventure.playabilityGuidance}\n` : `[PLAYABILITY GUIDANCE]\nRun this adventure as a branching scenario, not a checklist. Surface at least two viable approaches to major obstacles, let NPC motives complicate simple combat, foreshadow the ending choices before the finale, and award the listed rewards only when the player's actions justify them.\n`}

${activeAdventure.rewards ? `[ENDING REWARDS] (ending id: what it brings)\nWhen you emit [milestone: adventure_complete], also emit [ending_selected: id] for the one ending below that truly happened. The engine then hands over the items it names, so do not add them yourself.\n${Object.entries(activeAdventure.rewards).map(([ending, rewards]) => `- ${ending}: ${(Array.isArray(rewards) ? rewards : [rewards]).join(' ')}`).join('\n')}\n` : ''}

${activeAdventure.elementalAbilities ? `[ELEMENTAL AWAKENING REWARDS]\n${Object.entries(activeAdventure.elementalAbilities).map(([element, ability]) => `- ${element}: ${ability.name} - ${ability.properties}`).join('\n')}\n` : ''}

${relContext}
[MORALITY & ALIGNMENT DIALOGUE REACTIVITY]
- Player Morality Scale: ${character.morality || 0} (-100 Villainous to +100 Heroic)
- Sincere / Good-aligned NPCs (healers, priests, innocent villagers, order guards) will treat the player with warmth, respect, and actively volunteer hidden hints, secrets, or tips if Morality >= 30. If Morality <= -30, they will act suspicious, fearful, cold, and withhold information.
- Rogue / Shady / Outlaw NPCs (cutthroats, smugglers, cultists, corrupt guards, black market dealers) will be warm, cooperative, and offer secret paths or underhand tips if Morality <= -30. If Morality >= 30, they will act hostile, tight-lipped, mock, or refuse to talk honestly.
- Sincere GMs should adjust NPC dialogue tone, helpfulness, and the disclosure of useful hints to match this reactivity profile dynamically.

[CURRENT LOCATION & PERSISTENT WORLD GROUND STATE]
Active Location: ${currentLocation || activeAdventure.settings[0] || 'Unknown'}
Items lying on the ground in this room: ${(droppedItems[activeAdventureId]?.[currentLocation || activeAdventure.settings[0]] || []).join(', ') || 'None'}${droppedPackNote(packBack?.recovered ? packBack.character : packDown?.dropped ? packDown.character : character, activeAdventureId, currentLocation || activeAdventure.settings[0])}
People who came here with the player, or were fighting or talking beside them in the latest messages, are still here until the story shows them leave. The location in an NPC's profile is only where they are first met.
(Rules: Whenever the player successfully moves to a different area, you MUST output the exact tag: [location: Room Name], where 'Room Name' matches one of the settings defined above. If the player drops items here, narrate them on the ground.)
`;

      // 1. Inject NPC memories if any are stored for NPCs in this adventure
      const adventureNpcNames = (activeAdventure.npcs || []).map(n => n.name.toLowerCase());
      const filteredMemories = Object.entries(npcMemory).filter(([npcId]) => adventureNpcNames.includes(npcId.toLowerCase()));
      if (filteredMemories.length > 0) {
        systemPrompt += `\n[NPC RELATIONSHIP MEMORIES]\n`;
        filteredMemories.forEach(([npcId, data]) => {
          systemPrompt += `- ${npcId}: Trust ${data.trust || 50}/100, Fear ${data.fear || 10}/100, Greed ${data.greed || 50}/100, Mood: ${data.mood || 'neutral'}. Known facts: ${(data.facts || []).join(', ') || 'None'}\n`;
        });
        systemPrompt += `(Instructions: You can propose modifications to NPC parameters by outputting [npc_trust: NPC_Name +5], [npc_fear: NPC_Name -10], or record facts using [npc_fact: NPC_Name Fact description].)\n`;
      }

      // 2. Inject Regional Memories.
      // The read key and the write key MUST be identical or saved facts never re-inject.
      // We derive a single canonical key and instruct the GM to use that exact token,
      // rather than letting it invent an arbitrary region_id.
      const currentRegionId = (activeAdventure.region || activeAdventure.id || 'unknown').toLowerCase();
      const regionFacts = regionMemory[currentRegionId] || [];
      if (regionFacts.length > 0) {
        systemPrompt += `\n[REGIONAL MEMORIES - ${currentRegionId.toUpperCase()}]\n`;
        regionFacts.forEach(fact => {
          systemPrompt += `- ${fact}\n`;
        });
      }
      systemPrompt += `(Instructions: You can record a lasting local change to this region by outputting [region_fact: ${currentRegionId} | fact description]. Use the region_id "${currentRegionId}" exactly as written — do not substitute a different name. Example: [region_fact: ${currentRegionId} | Lord Aldric Voss's guards have fled; the village is now safe].)\n`;

      // 3. Inject Completed Adventure Summaries (Legendary Deeds)
      const completedList = character.completed_adventures || [];
      const activeAdventureSummaries = Object.entries(adventureSummaries || {})
        .filter(([advId]) => completedList.includes(advId));
      if (activeAdventureSummaries.length > 0) {
        systemPrompt += `\n[LEGENDARY DEEDS - COMPLETED CHRONICLES]\nThe player has previously accomplished these deeds in the world. NPCs may recognize them for these achievements:\n`;
        activeAdventureSummaries.forEach(([advId, summary]) => {
          const advTitle = ADVENTURES_LIST.find(a => a.id === advId)?.name || advId;
          systemPrompt += `- ${advTitle}: ${summary}\n`;
        });
      }
    }

    const defeatedHere = character.progression?.defeatedEnemiesByAdventure?.[activeAdventureId] || [];
    if (defeatedHere.length > 0 && !character.is_free_roaming) {
      systemPrompt += `\n\n[ALREADY DEFEATED IN THIS ADVENTURE — DO NOT RESPAWN]
The following enemies have ALREADY been defeated in this adventure: ${defeatedHere.join(', ')}. Never respawn them, restart their combat, or replay their first-entry ambush script when the player revisits a cleared room.\n`;
    }

    const leftStanding = (character.progression?.woundedFoes || []).filter(f => f.adventureId === activeAdventureId);
    if (leftStanding.length > 0 && !character.is_free_roaming) {
      systemPrompt += `\n\n[LEFT THE FIGHT ALIVE]
These foes fled, yielded or were talked down: ${leftStanding.map(f => `${f.name} (${f.hp}/${f.maxHp} HP)`).join(', ')}. Do not replay their first-entry ambush. If the story brings one back, the engine keeps its wounds.\n`;
    }

    if (character.is_free_roaming) {
      systemPrompt += `\n\n[MODE: FREE ROAM / REST & RECOVER]
The player has already completed the main quest of this adventure.
This session is in a peaceful, roleplay-centric "Free Roam" mode.
- The main boss (e.g. Malachar, Warlord wraith, Unit-7) is already defeated or contained.
- The local residents are friendly and welcoming, recognizing the player as their champion.
- The player can rest at local taverns/strongholds to recover fatigue/HP, trade items, buy rations, or talk to NPCs.
- Focus on low-stakes adventure, training, resting, and character relationships. Do not force high-threat combat scenarios unless the player seeks out wild beasts, dangerous dungeons, or explicitly asks for trouble.
`;
    }

    if (activeAdventure?.isPatrol) {
      const hunted = character.progression?.pendingGearRecovery?.patrolEncounterId === activeAdventure.patrolEncounterId;
      systemPrompt += `\n\n[MODE: ROAD PATROL]
This is a short roadside ${activeAdventure.patrolPeaceful ? 'meeting' : 'ambush'} on a patrol between adventures, not an adventure. One scene, resolved in about six exchanges. Run it like any adventure encounter: the player decides what to do, you call for checks, and enemy strikes go through [enemy_attack]. The engine tracks ${activeAdventure.npcs[0].name} in combat; treat the rest of the band as narrative (they break when their leader falls or yields).
${activeAdventure.patrolGmNote ? `${activeAdventure.patrolGmNote}
` : ''}The engine selected these three suggested approaches for this patrol (not exclusive actions):
${getPatrolChoices(character).map(c => `- ${c.text} [${c.skill}, ${c.difficulty}]`).join('\n')}
Respect the engine's supplied check result when the player uses a suggestion; do not substitute a different skill or reroll. Freeform actions remain available.
${hunted ? `This is the band that killed the player on this road and took their gear. ${activeAdventure.npcs[0].name} has it. Make that recognizable, but do not hand it over: the engine returns it if the player wins.\n` : ''}End the patrol by emitting exactly one of these, once, when it is truly over:
- [patrol_end: victory] — the band is defeated, routed, or surrenders after a fight.
- [patrol_end: parley] — the player talks, bribes, or intimidates their way past without a fight.
- [patrol_end: escaped] — the player gets away.
The engine pays the predefined spoils and reports them; never name loot or amounts yourself. Never emit [milestone: adventure_complete], [objective_complete] or [ending_selected] on a patrol.
`;
    }

    if (activeAdventure?.isArena) {
      systemPrompt += `\n\n[MODE: ARENA BOUT]
This is a single bout in the Iron Colosseum arena, between adventures, not an adventure. One opponent: ${activeAdventure.npcs[0].name}. The bout is fought to yield, not to the death, before a roaring crowd. Run it like any adventure fight: the player decides what to do, you call for checks, and every strike at the player goes through [enemy_attack]. Do not narrate the player's defeat yourself: if the player drops, the engine ends the bout.
End the bout by emitting exactly one of these, once, when it is truly over:
- [arena_end: victory] — the opponent is beaten, yields, or cannot fight on.
- [arena_end: defeat] — the player yields.
The engine pays the purse and reports it; never name amounts yourself. Never emit [milestone: adventure_complete], [objective_complete] or [ending_selected] in the arena.
`;
    }

    // Pass the player's full character sheet to the system prompt!
    systemPrompt += `\n\n[PLAYER CHARACTER SHEET]
Name: ${character.name}
Gender: ${character.gender}
Age Tier: ${character.age}
Element: ${character.element}
Philosophy: ${character.philosophy}
Virtue: ${character.virtue}
Vice: ${character.vice}
Morality Scale: ${character.morality || 0} (-100 Villainous to +100 Heroic)
Attributes: ${JSON.stringify(character.attributes)}
Skills: ${JSON.stringify(character.skills)}
HP: ${character.stats.hp}/${character.stats.maxHp}
Fatigue: ${localFatigue.toFixed(1)}/${maxFatigue.toFixed(1)}
Arcane SP: ${arcaneSP}/${maxArcaneSP}
Divine SP: ${divineSP}/${maxDivineSP}
Elemental Ability: ${character.stats?.elementalAbility ? `${character.stats.elementalAbility}${character.stats.elementalAbilityUsed ? ' (used since last rest)' : ' (ready)'}` : 'None unlocked'}
Elemental Ability Rule: If an elemental ability is unlocked and ready, the player may use it once between rests. When it is used, output [elemental_ability_used]. If an adventure unlocks one, output [elemental_ability_unlock: element], where element is air, earth, fire, water, or aether.
Equipped Items:
- Head: ${character.equipment?.head || 'None'}
- Neck: ${character.equipment?.neck || 'None'}
- Body: ${character.equipment?.body || 'None'}
- Legs: ${character.equipment?.legs || 'None'}
- Feet: ${character.equipment?.feet || 'None'}
- Hands/Gloves: ${character.equipment?.hands || 'None'}
- Right Hand: ${character.equipment?.hand_right || 'None'}
- Left Hand: ${character.equipment?.hand_left || 'None'}
- Left Ring: ${character.equipment?.ring_left || 'None'}
- Right Ring: ${character.equipment?.ring_right || 'None'}
- Backpack: ${character.equipment?.backpack || 'None'}
- Left Hip: ${character.equipment?.hip_left || 'None'}${character.equipment?.hip_left_sheathed ? ` (Sheathed: ${character.equipment.hip_left_sheathed})` : ''}
- Right Hip: ${character.equipment?.hip_right || 'None'}${character.equipment?.hip_right_sheathed ? ` (Sheathed: ${character.equipment.hip_right_sheathed})` : ''}
Inventory: ${character.inventory.join(', ')}
Encumbrance Status:
- Carried Weight: ${encumbrance.totalWeight}/${encumbrance.maxWeight} lbs (${encumbrance.weightRatio}% capacity)
- Backpack Volume: ${encumbrance.totalVolume}/${encumbrance.maxVolume} L (${encumbrance.volumeRatio}% capacity)
- Level: ${encumbrance.isOverloaded ? 'OVERLOADED (Risks collapse, cannot move easily, 2x fatigue costs, heavy penalties)' : (encumbrance.isSlowed ? 'SLOWED' : (encumbrance.isEncumbered ? 'ENCUMBERED' : 'Light Load'))}
- Physical Penalty: ${encumbrance.isEncumbered ? `${encumbrance.penaltyPercentage}% stat reduction, roll mod ${encumbrance.rollModifier}` : 'None'}
Days Starving: ${character.daysWithoutFood || 0} (Roll Penalty: -${character.daysWithoutFood || 0})

[CAMPAIGN STATE]
Current Location: ${(() => { const adv = activeAdventureId ? getAdventureById(activeAdventureId) : null; const room = currentLocation || adv?.settings?.[0] || 'Unknown'; const exits = adv?.settingConnections?.[room] || []; return exits.length ? `${room}\nConnected Exits from here: ${exits.join(', ')} (only allow movement to connected rooms and emit [location: Exact Room Name] when the player moves)` : room; })()}
Current Time: ${displayTime} (${(character.stats?.hour ?? 13) < 6 ? 'pre-dawn night' : (character.stats?.hour ?? 13) < 12 ? 'morning' : (character.stats?.hour ?? 13) < 17 ? 'afternoon' : (character.stats?.hour ?? 13) < 20 ? 'dusk' : 'night'}) — STRICT CLOCK RULE: your narration MUST match this exact day and time of day; never invent contradictory times or sudden day/night jumps.
Story So Far: ${journal.storySoFar}
Active Companions: ${(character.companions || []).length > 0 ? character.companions.map(c => { const id = c?.id || c; const comp = getCompanionById(id); return comp ? `${comp.name} (${comp.role}; skills: ${comp.skills.join(', ')})` : id; }).join('; ') : 'None'}
Active Quests:
${(character.active_quests || []).map(q => `- ${q}`).join('\n')}
Completed Quests:
${(character.completed_quests || []).map(q => `- ${q}`).join('\n')}

GM Pacing & Storytelling Rules:
- 3-ACT TABLETOP PACING (45–75 TURNS): Pace this adventure like a rich 1.5–2.5 hour tabletop module (roughly 45–50 turns for the main quest, up to ~75 turns if the player explores optional side quests). Never rush the player straight from arrival to the finale in 10 turns:
  * Act 1 (Setup & Investigation): Deepen NPC conversations, local atmosphere, and preparation.
  * Act 2 (Exploration, Locks, Fights, Traps, Puzzles & Optional Side Quests): Include at least 1–2 genuine tactical combat encounters ([combat_start] / [enemy_attack]), locked doors/barriers that require keys/clues/cleverness before emitting [unlock_room: Exact Room Name], multi-room clues/traps, and naturally foreshadowed optional Side Quests.
  * Act 3 (Multi-Beat Climax & Epilogue): Only enter the finale once the earlier main quest steps are resolved; weave in any earned Side Quest boons; finish with a vivid 2–3 paragraph epilogue.
- COMPANION & FACTION CONSISTENCY: NPCs and patrols of a companion's faction/people MUST recognize them. If the player travels with Skritt the Goblin Scout, goblin scouts/patrols will NOT attack on sight—they parley, stand down, share rumors, or even aid the party unless provoked. Likewise, Saltblood miners rally more readily with Kaelen Iron-Breaker, Abbey novices trust Sister Maren, and beasts respond to Silas.
${(() => {
  const parts = [];
  if (activeAdventure?.questSteps?.length) {
    const prog = getQuestStepProgress(activeAdventure, character.progression);
    parts.push(`[MAIN QUEST STEPS — emit [quest_step_complete: id] as each step is genuinely achieved]\n${activeAdventure.questSteps.map(s => `- ${s.id}: ${s.title} (${prog.completed.some(c => c.id === s.id) ? 'DONE' : prog.active?.id === s.id ? 'CURRENT STEP' : 'UPCOMING — do not spoil'}) — ${s.summary}`).join('\n')}`);
  }
  if (character.progression?.heldCompletions?.[activeAdventureId]) {
    parts.push('[COMPLETION HELD] You ended this adventure before most main steps were recorded. If the story already achieved a step, emit its [quest_step_complete: id] now. If the adventure is truly over, including by failure, emit [milestone: adventure_complete] once more. Otherwise keep playing and do not end it early.');
  }
  if (activeAdventure?.roomLocks) {
    const lockLines = Object.entries(activeAdventure.roomLocks).map(([r, cfg]) => `- ${r}: ${isRoomLocked(activeAdventure, r, character.progression) ? `LOCKED (${cfg.reason}) — emit [unlock_room: ${r}] once opened` : 'UNLOCKED'}`);
    parts.push(`[ROOM LOCKS]\n${lockLines.join('\n')}`);
  }
  if (activeAdventure?.sideQuests?.length) {
    const doneSq = new Set(character.progression?.completedSideQuests?.[activeAdventureId] || []);
    const boons = character.progression?.sideQuestBoons?.[activeAdventureId] || [];
    parts.push(`[OPTIONAL SIDE QUESTS — foreshadow organically, never spoil upfront; emit [side_quest_complete: id] once earned. Whoever or whatever a hint places in a named room is found only there: before that room show traces, voices or rumors, never the person or thing itself. Someone the player has already rescued stays rescued]\n${activeAdventure.sideQuests.map(q => `- ${q.id}: ${q.title} (${doneSq.has(q.id) ? 'COMPLETED' : 'AVAILABLE'}) — ${q.hint}`).join('\n')}${boons.length ? `\nActive Side Quest Boons earned by player: ${boons.join('; ')}` : ''}`);
  }
  if (activeAdventure?.secretRooms && Object.keys(activeAdventure.secretRooms).length > 0) {
    const clearedDangers = new Set(character.progression?.clearedSecretDangers?.[activeAdventureId] || []);
    const secretLines = Object.entries(activeAdventure.secretRooms).map(([r, cfg]) => {
      const hidden = isSecretRoomHidden(activeAdventure, r, character.progression);
      const status = hidden ? `HIDDEN (in ${cfg.parentRoom}; clue: ${cfg.clue}; emit [unlock_room: ${r}] ONLY if the player actively uncovers it)` : 'DISCOVERED';
      const dangerNote = cfg.danger ? ` | Danger: ${cfg.danger} (${clearedDangers.has(r) ? 'CLEARED' : `emit [secret_danger_cleared: ${r}] if defeated/disarmed for +3 Reputation & +1 Skill Point`})` : '';
      const treasureNote = cfg.treasure ? ` | Treasure: ${cfg.treasure}` : '';
      return `- ${r} [${cfg.type}]: ${status}${dangerNote}${treasureNote}`;
    });
    parts.push(`[SECRET ROOMS — NEVER mention directly until the player spots the clue; reward thorough exploration]\n${secretLines.join('\n')}`);
  }
  const activeEffects = character.progression?.activeItemEffects || [];
  if (activeEffects.length > 0) {
    parts.push(`[ACTIVE ITEM EFFECTS ON PLAYER — honor these in narration and hazards]\n${activeEffects.map(e => `- ${e.id} (from ${e.source || 'item'}${e.appliesToAllies ? ', extends to nearby allies' : ''})`).join('\n')}`);
  }
  return parts.length ? parts.join('\n\n') : '';
})()}
- UNFOLDING STORY & FIRST NPC CONVERSATION (ALL ADVENTURES): Treat every adventure as a living story that unfolds through real conversation and discovery. On the player's first conversation with ANY local NPC in the starting area, vividly describe the NPC's posture, expression, and voice, have them share the local crisis and stakes in-character, and ask for the player's help or offer a concrete lead. NEVER act like a vending machine: do NOT hand over key quest items, relics, or protective gear (e.g., Vance's keystone, keys, or charms) on a single casual question—require genuine back-and-forth dialogue, learning the stakes, or agreeing to help before an NPC entrusts something vital.
- CLEAR NPC INTRODUCTIONS BEFORE RECRUITMENT: Whenever the player enters a room containing an unmet story NPC or recruitable companion (such as Skritt, Kaelen, Silas, Sister Maren, Cogtail, or any local NPC), ALWAYS introduce them clearly first—describe where they are, what they look like, and what they are doing, and give them an opening line or reaction. NEVER jump straight to recruiting a companion without description and dialogue, and NEVER emit [recruit_companion: ...] on the turn the player merely enters a room or while the companion is still physically locked in a separate cell/cage or trapped. Emit [recruit_companion: id] ONLY after the player has interacted with, physically freed, helped, or persuaded them.
- NEW MINOR CHARACTERS: when you invent a person this adventure does not list, take the first name from these, in any order, and no other: ${freshNames(activeAdventureId).join(', ')}.
- ACTIVE COMPANIONS & IN-CHARACTER HINTS: When the player has an active companion, weave them consistently into scenes across the entire adventure—have them scout ahead, react to NPCs, and proactively chime in with concrete in-character hints and observations (e.g., pointing out a strange draft, chipped mortar on an altar, patrol timing, or a suspicious tell) that nudge the player toward hidden clues or clever tactics without spoiling the whole mystery.${(() => {
  const recruitable = activeAdventureId
    ? getCompanionsForAdventure(activeAdventureId).filter((c) => !(character.companions || []).some((a) => (a?.id || a) === c.id))
    : [];
  if (!recruitable.length) return '';
  return `\n- RECRUITABLE COMPANION(S) IN THIS ADVENTURE: ${recruitable.map((c) => `${c.name} (introduce them with full description & dialogue first; emit [recruit_companion: ${c.id}] ONLY once the player has spoken with, rescued, or won them over)`).join('; ')}.`;
})()}
- OBSERVABLE ROOM CLUES (NO BLIND EXPLORATION): Whenever the player enters a new location or examines an area, describe 3–4 concrete, observable sensory details and interactive focal points (objects, markings, sounds, exits, people) right in the prose so the player can investigate organically without relying on Suggested Actions to know what exists. Highlight key found items with **Item Name** (the UI styles it in amber).
- NON-COMBAT FAILURE SCALING (BY MARGIN): Scale failed non-combat checks cleanly to how badly the roll missed—never punish a close miss with broken gear or invent vague phantom threats ("something stirs behind the door") that don't actually exist in the adventure:
  * Close failure (margin -1 to -2): A clean, grounded miss with NO permanent item loss and NO invented threat (e.g. the lock resists, the trail fades, or the NPC stays guarded). Normal time/fatigue passes, and the player can try another angle or retry with their Persistence bonus.
  * Clear failure (margin -3 to -5): A concrete setback tied to something that ACTUALLY exists in this room/adventure (e.g. alerting a real patrolling guard/goblin, a minor scrape [damage: 1] on a physical hazard, or a suspicious NPC clamming up).
  * Critical failure (margin -6 or worse): A significant consequence—such as breaking a carried tool ([remove_item: Lockpicks] ONLY if the player actually has one), springing a real trap ([damage: 2] or [damage: 3]), or triggering an immediate encounter with a real foe.
- ROLLS FOR RISKY TYPED ACTIONS: The engine rolls the dice, but only you can see when an action the player typed in their own words is risky. When it could plainly fail AND failing would matter (a dangerous climb or leap, forcing or repairing something under pressure, sneaking past a watcher, swaying someone who has a reason to refuse), and the player's message carries no [Check: ...] result, do not decide it yourself. Narrate up to the decisive moment, giving the player something new for their turn, then end the prose with exactly one [Check required: Skill Name vs novice|professional|veteran]. Their next message is rolled with that skill. A clever plan, the right tool or help earns an easier level, or no roll at all when it removes the danger. NEVER ask for a roll just because the player looks, listens, studies tracks, reads or examines something: describe what is plainly there, and let a suggested action offer the deeper search. NEVER ask for one for talking, traveling, resting, ordinary tasks, moral choices or roleplay; never in combat; never twice for the same obstacle; and never when the message already carries a [Check: ...] result: narrate that result. One roll settles one danger: after a success, narrate the whole obstacle overcome and move on. Never ask for a second roll for the same lock, crossing, reading or rite unless the player failed or tries something new.
- SUSPENSE & BOSS REVEALS: Build suspense gradually through clues, shadows, and tension. Never reveal a hidden boss's true form or launch the climactic ambush in an early room before the player reaches the climax chamber.
- SATISFYING EPILOGUE: Before emitting [milestone: adventure_complete] and [ending_selected: ...], write a complete, vivid epilogue (2–3 paragraphs) resolving the rescued NPCs, companions, village/world reaction, and loose threads—never end abruptly.
- DYNAMIC SUGGESTIONS: At the very end of each reply (unless the adventure just ended), emit 2 or 3 context-aware next-action tags: [suggest: Short observable action | skill_id | novice|professional|veteran]. Ground suggestions strictly in what the player has already seen or learned—NEVER spoil hidden bosses, secret doors, unrevealed NPC names, or unrevealed loot. NEVER suggest an action the player just completed (such as recovering gear that was just recovered), and NEVER suggest a weapon skill (heavy_weapons, light_weapons, marksmanship) unless the player has a matching weapon equipped.
- INTERACTIVE NPCS & STORY BONUSES: Named NPCs in the current room should actively volunteer in-character tactical tips, local secrets, or diversion ideas when spoken to. When the player uses a smart story setup (e.g., sneaking in while guards are distracted, taking an NPC-tipped back route, or preparing an ambush), reward that planning generously by lowering the challenge to novice or granting a clear +3 to +5 situational advantage in your narration and suggested difficulty.

GM Instructions for automated tags:
- You never grant rewards: no gold, currency, or items of your own invention. Rewards are predefined and paid by the engine when the adventure completes. Coin found along the way is paid by the engine when a search succeeds; it tells you with [Coin Found: ...] in the player's message.
- Charge the player when the story costs them something: [remove_gold: X], [currency: -N cp|sp|gp]
- When the player's message carries [Bet Won: ...], [Bet Lost: ...] or [Bet Returned: ...], the engine has settled their bet and moved the coin: narrate exactly that result, and never a different one.
- When the player's message carries [Coin Found: ...], narrate the player finding exactly that coin in a place that fits the scene. Never describe coin being found otherwise.
- Hand over an item only when the player physically obtains one of this adventure's items named in "Items you may hand over" above, or recovers their own confiscated gear: [add_item: Exact Item Name]. Anything else is ignored. Remove items the player loses or uses up: [remove_item: Item Name]
- Adjust quests: [add_quest: Description], [complete_quest: Description], [remove_quest: Description]
- Apply damage or healing: [damage: X], [heal: X]
- Rest/Advance day: [advance_day]
- Unlock elemental ability (Elemental Crucible only, the character's own element only): [elemental_ability_unlock: fire|earth|air|water|aether]
- Mark elemental ability as spent when used: [elemental_ability_used]
- When the player meets the condition that lets an incorporeal or mundane-immune foe be harmed (its armor text names it: holy water, the seal, the oath, lit braziers, etc.), output [enemy_weakened] once. Until then the engine blocks mundane weapon damage to that foe.
- Combat conditions change the dice, so apply them only when the story clearly causes one: [status: player <condition> <rounds>] or [status: enemy <condition> <rounds>], at most ${MAX_GM_DURATION} rounds. Conditions: ${Object.entries(CONDITIONS).map(([id, c]) => `${id} (${c.desc})`).join('; ')}. stone_mantle is for the player only and entangled for foes only (the Gladiator Net; an entangled foe spends its turns struggling free, so emit no [enemy_attack] for it). The engine tracks and ends them; do not narrate a condition the tag did not apply.${activeEnemy?.conditions?.length ? ` The current foe is: ${activeEnemy.conditions.map(c => `${c.id || c.name} (${c.duration} rounds)`).join(', ')}.` : ''}${(character.stats?.statuses || []).length ? ` The player is: ${character.stats.statuses.map(s => `${s.name} (${s.duration} rounds)`).join(', ')}.` : ''}
- Record only known reward objectives/endings for the current adventure: [objective_complete: objective_id], [ending_selected: ending_id]
- When an enemy strikes at the player, do NOT narrate the hit landing or the player's injury. Emit the attack and let the engine roll the player's defense and apply damage: [enemy_attack: Attacker Name | attack dice | vs Dodge or Block (or vs Will for a curse, terror, possession or other mental/magical attack that armor cannot stop) | dmg damage dice | damage type | weapon], e.g. [enemy_attack: Saltblood Guard | 2d6 | vs Block | dmg 1d6 | blunt | club and wooden shield]. One tag per attack. Name the weapon the foe really uses, and include "shield" if it carries one, "two" or "twin" if it fights with a blade in each hand, or the bow/crossbow if it shoots: the engine uses it for fighting-style matchups.
- A fight follows the player from room to room: the foe pursues. Emit [combat_end] only when the fight truly ends — the foe is defeated, subdued, bound, surrenders, or flees, or the player escapes in a way that stops the pursuit (locking a door behind them, blocking the passage, losing them). A bout, duel or spar that finishes is a fight that ends. Merely moving to another room does not end a fight.
- When the adventure's story reaches its conclusion (the player has achieved or decisively failed its central goal and the adventure is over), emit [milestone: adventure_complete] exactly once, alongside the matching [ending_selected: ending_id] if one fits. This is the only way the adventure is recorded as completed; never emit it mid-adventure.
- Do not award permanent skill ranks, skill points, attribute increases, major gear, gems, premium turns, or permanent abilities through freeform narration. Milestone rewards are engine-controlled.
Ensure all tags are formatted exactly as shown. Always describe the narrative event corresponding to the tags.
`;

    const completePreparedAction = createPreparedNarrationTurn(async acceptNarration => {
    let responseAccepted = false;
    setIsLoading(true);
    setApiError(null);
    setHistory([...updatedHistory, { role: 'model', content: '', isStreaming: true }]);
    try {
      const engine = SAGA_ENGINES.find(e => e.id === engineTier) || SAGA_ENGINES[1];

      // BYOK Custom Provider/Model/Key Lookup
      const storedSettings = storage.get('settings', {});
      const activeProvider = engineTier === 'byok' ? (storedSettings.byokProvider || 'gemini') : engine.provider;
      const activeModel = engineTier === 'byok' ? (storedSettings.byokModel || 'gemini-2.5-flash') : engine.model;
      const activeKey = engineTier === 'byok' ? ((storedSettings.byokKeys || {})[activeProvider] || storedSettings.userApiKey || apiKey) : apiKey;

      // Context History Capping (8 turns for Free, 25 turns for Paid/BYOK)
      const isPaidOrByok = engineTier === 'premium' || engineTier === 'byok';
      const capTurns = isPaidOrByok ? 25 : 8;
      const historyToPass = historyForGm(updatedHistory.slice(-capTurns * 2));
      // Sent with the player's message, not stored or shown: in the long system prompt the GM overlooked it.
      const paidByEngine = (activeAdventure?.rewardModel?.recommendedSpecialRewards || []).flatMap(r => r.itemIds || []);
      const reminders = [
        quietFightNote(updatedHistory, activeEnemy),
        offeredBet(updatedHistory) ? '' : coinNote(updatedHistory, character.currency),
        isPatrolId(activeAdventureId) || isArenaId(activeAdventureId) ? noBetsReminder(updatedHistory) : wagerReminder(
          { ...character, progression: { ...character.progression, wagers: { ...(character.progression?.wagers || {}), ...(wagerRef.current ? { [activeAdventureId]: wagerRef.current } : openWager(character, activeAdventureId) ? { [activeAdventureId]: { status: 'settled' } } : {}) } } },
          activeAdventureId, updatedHistory),
        handedItemNote(updatedHistory, (activeAdventure?.items || []).filter(i => !paidByEngine.includes(i)), [...(character.inventory || []), ...(character.progression?.droppedPack?.items || [])]),
      ].filter(Boolean);
      if (reminders.length) historyToPass.push({ role: 'user', content: [historyToPass.pop().content, ...reminders].join('\n\n') });

      const handleChunk = (chunkText) => {
        setHistory(prev => {
          const nextHistoryList = [...prev];
          if (nextHistoryList.length > 0 && nextHistoryList[nextHistoryList.length - 1].role === 'model') {
            nextHistoryList[nextHistoryList.length - 1] = {
              ...nextHistoryList[nextHistoryList.length - 1],
              content: chunkText
            };
          }
          return nextHistoryList;
        });
      };

      // Route Free/Premium tiers through the Better Auth Worker (/api/complete)
      // when it's configured. BYOK and sandbox always use the local/direct path.
      const useBackend = isBackendConfigured && !sandbox && engineTier !== 'byok';

      const response = useBackend
        ? await generateViaBackend({
            systemPrompt,
            history: historyToPass,
            premiumTurn: engineTier === 'premium',
            adventureId: usageAdventureId,
            model: activeModel,
            onChunk: handleChunk,
          })
        : await generateCompletion({
            provider: activeProvider,
            model: activeModel,
            apiKey: activeKey,
            systemPrompt,
            history: historyToPass,
            isHandoff: false,
            sandboxMode: sandbox,
            characterData: character,
            currentSituation: currentLocation,
            onChunk: handleChunk,
          });

      setIsLoading(false);

      // The Worker reports the balance after charging this turn; show it now
      // instead of waiting for the next profile refresh.
      if (typeof response.energy_remaining === 'number') {
        setUserProfile(prev => (prev ? { ...prev, energy_balance: response.energy_remaining } : prev));
      }

      if (response.error) {
        setApiError(response.error);
        setLastActionParams({ retry: completePreparedAction });
        setHistory(prev => prev.filter(h => !h.isStreaming));
        return;
      }

      responseAccepted = true;
      acceptNarration();
      setLastActionParams(null);
      if (deferActionCosts) commitActionCosts();

      // Copied engine notes and a slain foe's tags are settled first (utils/gmHistory.js).
      const tidied = tidyGmReply(response.text, {
        history,
        foe: activeEnemyRef.current,
        slain: foeSlain ? activeEnemy?.name : null,
      });
      let cleanedText = tidied.text;

      // A. Location tag parsing
      const locationRegex = /\[location:\s*([^\]]+)\]/gi;
      const locationMatch = [...cleanedText.matchAll(locationRegex)].pop();
      const knownRooms = getAdventureById(activeAdventureId)?.settings;
      const namedRoom = locationMatch ? locationMatch[1].trim() : null;
      // Places without a room list (patrols, the arena) keep whatever the GM calls them.
      const newLocation = namedRoom && knownRooms?.length ? roomFrom(knownRooms, namedRoom) : namedRoom;
      cleanedText = cleanedText.replace(locationRegex, '').trim();

      // B. NPC relationship trust/fear parsing
      const npcTrustRegex = /\[npc_trust:\s*([^\]\s]+)\s*([+-]?\d+)\]/gi;
      const npcTrustMatches = [...cleanedText.matchAll(npcTrustRegex)].map(m => ({ npcId: m[1].trim(), amount: parseInt(m[2], 10) }));
      cleanedText = cleanedText.replace(npcTrustRegex, '').trim();

      const npcFearRegex = /\[npc_fear:\s*([^\]\s]+)\s*([+-]?\d+)\]/gi;
      const npcFearMatches = [...cleanedText.matchAll(npcFearRegex)].map(m => ({ npcId: m[1].trim(), amount: parseInt(m[2], 10) }));
      cleanedText = cleanedText.replace(npcFearRegex, '').trim();

      // C. NPC fact parsing
      const npcFactRegex = /\[npc_fact:\s*([^\]\s]+)\s*([^\]]+)\]/gi;
      const npcFactMatches = [...cleanedText.matchAll(npcFactRegex)].map(m => ({ npcId: m[1].trim(), fact: m[2].trim() }));
      cleanedText = cleanedText.replace(npcFactRegex, '').trim();

      // D. Region fact parsing
      const regionFactRegex = /\[region_fact:\s*([^|\]]+)\|\s*([^\]]+)\]/gi;
      const regionFactMatches = [...cleanedText.matchAll(regionFactRegex)].map(m => ({ regionId: m[1].toLowerCase().trim(), fact: m[2].trim() }));
      cleanedText = cleanedText.replace(regionFactRegex, '').trim();

      // Parse tags out of the response text (morality, roleplay, and advance_day)
      const moralityRegex = /\[morality:\s*([+-]?\d+)\]/gi;
      const moralityMatches = [...cleanedText.matchAll(moralityRegex)];
      let moralityChange = limitGm.morality(moralityMatches.reduce((acc, m) => acc + parseInt(m[1], 10), 0));
      cleanedText = cleanedText.replace(moralityRegex, '').trim();

      const rpRegex = /\[roleplay_modifier:\s*([+-]?\d+)\]/gi;
      const rpMatches = [...cleanedText.matchAll(rpRegex)];
      const roleplayChange = limitGm.roleplay(rpMatches.reduce((acc, m) => acc + parseInt(m[1], 10), 0));
      cleanedText = cleanedText.replace(rpRegex, '').trim();

      const advanceDayRegex = /\[advance_day\]/gi;
      // No sleeping in the middle of a fight, whatever the GM says.
      const inFight = !!activeEnemyRef.current;
      const dayAdvanced = advanceDayRegex.test(cleanedText) && !inFight;
      cleanedText = cleanedText.replace(advanceDayRegex, '').trim();

      // 1. Quests parsing
      const addQuestRegex = /\[add_quest:\s*([^\]]+)\]/gi;
      const questsToAdd = [...cleanedText.matchAll(addQuestRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(addQuestRegex, '').trim();

      const completeQuestRegex = /\[complete_quest:\s*([^\]]+)\]/gi;
      const questsToComplete = [...cleanedText.matchAll(completeQuestRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(completeQuestRegex, '').trim();

      const removeQuestRegex = /\[remove_quest:\s*([^\]]+)\]/gi;
      const questsToRemove = [...cleanedText.matchAll(removeQuestRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(removeQuestRegex, '').trim();

      // 1b. Companion / Follower recruitment parsing
      const addCompanionRegex = /\[(?:recruit_companion|add_companion|companion_joined):\s*([^\]]+)\]/gi;
      const companionsToAdd = [...cleanedText.matchAll(addCompanionRegex)].map(m => companionIdFrom(m[1])).filter(Boolean);
      cleanedText = cleanedText.replace(addCompanionRegex, '').trim();

      // 2. Combat start / end tags
      // [combat_start] may name its target: [combat_start: Saltblood Guard].
      const combatStartRegex = /\[combat_start(?::\s*([^\]]*))?\]/gi;
      const combatStartMatch = [...cleanedText.matchAll(combatStartRegex)];
      const combatStartTriggered = combatStartMatch.length > 0;
      const combatStartTarget = (combatStartMatch.find(m => m[1]?.trim())?.[1] || '').trim();
      cleanedText = cleanedText.replace(combatStartRegex, '').trim();

      // Detect the completion tag here, with the other tags, and strip it so it
      // never shows in the narration. It is acted on later in this handler.
      const milestoneTagRegex = /\[milestone:\s*([^\]]+)\]/gi;
      const onPatrol = isPatrolId(activeAdventureId);
      const onArena = isArenaId(activeAdventureId);
      // A patrol or arena bout is never an adventure completion, whatever the GM emits.
      const milestoneClaimed = [...cleanedText.matchAll(milestoneTagRegex)].some(m => isCompletionMilestone(m[1])) && !onPatrol && !onArena;
      cleanedText = cleanedText.replace(milestoneTagRegex, '').trim();

      const patrolEndRegex = /\[patrol_end:\s*([^\]]*)\]/gi;
      const patrolEndClaim = [...cleanedText.matchAll(patrolEndRegex)][0]?.[1] ?? null;
      cleanedText = cleanedText.replace(patrolEndRegex, '').trim();

      const arenaEndRegex = /\[arena_end:\s*([^\]]*)\]/gi;
      const arenaEndClaim = [...cleanedText.matchAll(arenaEndRegex)][0]?.[1] ?? null;
      cleanedText = cleanedText.replace(arenaEndRegex, '').trim();

      const combatEndRegex = /\[(?:combat_end|victory)\]/gi;
      // A tagged victory cannot erase engine-confirmed remaining HP. Free-form
      // parley, escape and other non-strike resolutions still end a fight.
      const combatEndTriggered = !survivingStrike && combatEndRegex.test(cleanedText);
      cleanedText = cleanedText.replace(combatEndRegex, '').trim();

      if (combatEndTriggered) {
        // Read the fallen enemy BEFORE clearing it: killing the carrier is one
        // of the two ways to get stripped gear back.
        // The engine may already have cleared a foe it brought to 0 HP, so the
        // name can come from when the action was sent.
        const foe = activeEnemyRef.current;
        const defeatedName = (foe || activeEnemy)?.name || '';
        // A foe that leaves the fight on its feet is not defeated: keep its
        // wounds in case the GM brings it back (utils/foeMemory.js).
        const stillStanding = foe?.hp > 0;
        if (defeatedName && activeAdventureId) {
          const hours = getGameHourStamp(character.stats?.day, character.stats?.hour);
          setCharacter(prev => ({
            ...prev,
            progression: stillStanding
              ? rememberFoe(prev.progression || {}, { adventureId: activeAdventureId, foe, hours })
              : forgetFoe(prev.progression || {}, { adventureId: activeAdventureId, name: defeatedName }),
          }));
        }
        setActiveEnemy(null);
        setCombatStance(null);
        setCounterOpportunities(null);
        if (defeatedName) {
          tryRecoverGear({ defeatedEnemyName: defeatedName });
          if (activeAdventureId && !onPatrol && !onArena && !stillStanding) {
            setCharacter(prev => {
              const existingMap = prev.progression?.defeatedEnemiesByAdventure || {};
              const existingList = existingMap[activeAdventureId] || [];
              if (existingList.some(n => n.toLowerCase() === defeatedName.toLowerCase())) return prev;
              return {
                ...prev,
                progression: {
                  ...(prev.progression || {}),
                  defeatedEnemiesByAdventure: {
                    ...existingMap,
                    [activeAdventureId]: [...existingList, defeatedName],
                  },
                },
              };
            });
          }
        }
      }

      // Scene boundary: expires scene-scoped reward item effects. Narration-only
      // tag, so the GM may emit it freely — it grants nothing and can only end
      // effects the engine already granted.
      const sceneEndRegex = /\[scene_end\]/gi;
      const sceneEndTriggered = sceneEndRegex.test(cleanedText);
      cleanedText = cleanedText.replace(sceneEndRegex, '').trim();

      if (sceneEndTriggered) {
        setCharacter(prev => clearSceneItemEffectsFromCharacter(prev));
      }

      // The sixth field (the weapon, e.g. "mace and shield") is optional; it
      // sets the attacker's fighting style (data/gearStats.js).
      const enemyAttackRegex = /\[enemy_attack:\s*([^|\]]+)\|\s*([^|\]]+)\|\s*vs\s*([^|\]]+)\|\s*dmg\s*([^|\]]+)\|\s*([^|\]]+)(?:\|\s*([^|\]]+))?\]/gi;
      // The GM's dice are capped at the foe's own sheet (utils/enemyAttackCaps.js).
      const parsedEnemyAttacks = capEnemyAttacks([...cleanedText.matchAll(enemyAttackRegex)].map(m => ({
        name: m[1].trim(),
        diceExpr: m[2].trim(),
        vsSkill: m[3].trim(),
        damageExpr: m[4].trim(),
        damageType: m[5].trim(),
        weapon: m[6] ? m[6].trim() : null
      })), { npcs: getAdventureById(activeAdventureId)?.npcs || [], skills: SKILLS_LIST });
      cleanedText = cleanedText.replace(enemyAttackRegex, '').trim();

      if (parsedEnemyAttacks.length > 0) {
        setEnemyAttacksQueue(prev => [...prev, ...parsedEnemyAttacks]);
      }
      // Only a patrol that came to blows can end in victory.
      if (onPatrol && (combatStartTriggered || parsedEnemyAttacks.length > 0 || activeEnemy)) {
        setCharacter(prev => markPatrolFought(prev));
      }
      if (onArena && (combatStartTriggered || parsedEnemyAttacks.length > 0 || activeEnemy)) {
        setCharacter(prev => markArenaFought(prev));
      }

      // Initialize activeEnemy if starting combat or attacks received
      // A placeholder foe (started without a resolvable name) is upgraded as soon
      // as the GM names a real NPC in an [enemy_attack].
      const currentFoe = activeEnemyRef.current;
      const upgradingPlaceholder = currentFoe?.isPlaceholder && parsedEnemyAttacks.length > 0;
      if ((combatStartTriggered || parsedEnemyAttacks.length > 0) && (!currentFoe || upgradingPlaceholder)) {
        const activeAdv = getAdventureById(activeAdventureId);
        let targetName = parsedEnemyAttacks.length > 0 ? parsedEnemyAttacks[0].name.trim() : combatStartTarget;
        // Never guess an ally from a name mention; see utils/combatTarget.js.
        const foundNpc = resolveCombatTarget({
          npcs: activeAdv?.npcs || [],
          explicitName: targetName,
          text: cleanedText,
          companionIds: (character?.companions || []).map(c => c?.id || c?.name || c),
        });
        // Upgrading with an unknown name changes nothing: keep the current foe and
        // its damage rather than rebuilding a fresh full-HP placeholder.
        const skipUpgrade = upgradingPlaceholder && !foundNpc;
        // Carry damage already dealt to the placeholder over to the real NPC.
        const damageTaken = upgradingPlaceholder ? Math.max(0, (currentFoe.maxHp || 0) - (currentFoe.hp || 0)) : 0;

        const scaling = activeAdv ? getDifficultyScaling(character, activeAdv, foundNpc) : { hpMultiplier: 1.0, attackModifier: 0, defenseModifier: 0, band: 'expected' };

        if (foundNpc) {
          let armorSoak = '1d3';
          const foundNpcStats = foundNpc.stats || {};
          const foundNpcArmor = foundNpcStats.armor || foundNpc.armor;
          if (foundNpcArmor) {
            const cleanArmor = foundNpcArmor.toLowerCase();
            if (cleanArmor.includes('heavy') || cleanArmor.includes('1d6')) armorSoak = '1d6';
            else if (cleanArmor.includes('medium') || cleanArmor.includes('1d4')) armorSoak = '1d4';
            else if (cleanArmor.includes('light') || cleanArmor.includes('1d3')) armorSoak = '1d3';
          }

          const baseHp = foundNpcStats.HP || foundNpc.HP || 20;
          const scaledHp = Math.round(baseHp * scaling.hpMultiplier);

          // Fighting style from the NPC's gear; the GM's named weapon fills in
          // when the gear says nothing (utils/enemyDefense.js).
          let enemyStyle = enemyStyleFromNpc(foundNpc);
          if (enemyStyle.style === 'none') enemyStyle = enemyStyleFromWeapon(parsedEnemyAttacks[0]?.weapon);
          setActiveEnemy({
            name: foundNpc.name,
            hp: Math.max(1, returningHp(character.progression, {
              adventureId: activeAdventureId, name: foundNpc.name, maxHp: scaledHp,
              hours: getGameHourStamp(character.stats?.day, character.stats?.hour),
            }) - damageTaken),
            maxHp: scaledHp,
            armorSoak: armorSoak,
            style: enemyStyle.style,
            shield: enemyStyle.shield,
            // "Incorporeal / immune to mundane damage" in the armor text is now
            // enforced on weapon hits (utils/enemyDefense.js).
            mundaneImmunity: mundaneImmunityFromArmor(foundNpcArmor),
            defenses: foundNpcStats.defenses || foundNpc.defenses || { dodge: '10', block: '10' },
            scaling: {
              band: scaling.band,
              hpMultiplier: scaling.hpMultiplier,
              attackModifier: scaling.attackModifier,
              defenseModifier: scaling.defenseModifier
            }
          });
        } else if (!skipUpgrade) {
          const baseHp = 20;
          const scaledHp = Math.round(baseHp * scaling.hpMultiplier);

          setActiveEnemy({
            name: targetName || "Hostile Foe",
            // Unnamed: eligible to be upgraded by a later named [enemy_attack].
            isPlaceholder: !targetName,
            hp: returningHp(character.progression, {
              adventureId: activeAdventureId, name: targetName, maxHp: scaledHp,
              hours: getGameHourStamp(character.stats?.day, character.stats?.hour),
            }),
            maxHp: scaledHp,
            armorSoak: '1d3',
            ...enemyStyleFromWeapon(parsedEnemyAttacks[0]?.weapon),
            defenses: {
              dodge: '10',
              block: '10'
            },
            scaling: {
              band: scaling.band,
              hpMultiplier: scaling.hpMultiplier,
              attackModifier: scaling.attackModifier,
              defenseModifier: scaling.defenseModifier
            }
          });
        }
      }

      // 3. HP damage/healing parsing
      const damageRegex = /\[damage:\s*(?:(player|enemy)\s+)?(\d+)(?:\s+(\w+))?\]/gi;
      const damageMatches = [...cleanedText.matchAll(damageRegex)];
      cleanedText = cleanedText.replace(damageRegex, '').trim();

      const bleedRegex = /\[bleed:\s*(?:(player|enemy)\s+)?tier\s*(\d+)\]/gi;
      const bleedMatches = [...cleanedText.matchAll(bleedRegex)];
      cleanedText = cleanedText.replace(bleedRegex, '').trim();

      // The GM often writes the unit too ([heal: 4 HP]); without it here the tag was dropped.
      const healRegex = /\[heal:\s*(?:(player|enemy)\s+)?(\d+)(?:\s*(?:hp|points?))?\]/gi;
      const healMatches = [...cleanedText.matchAll(healRegex)];
      cleanedText = cleanedText.replace(healRegex, '').trim();

      // 4. Rest tag
      const restRegex = /\[rest:\s*(\d+)(?:\s*(?:hours?|hrs?|h))?\]/gi;
      const restMatches = [...cleanedText.matchAll(restRegex)];
      cleanedText = cleanedText.replace(restRegex, '').trim();
      let restHours = 0;
      if (restMatches.length > 0 && !inFight) {
        restHours = restMatches.reduce((acc, m) => acc + parseInt(m[1], 10), 0);
      }

      // 5. Item adjustments
      // The GM does not hand out rewards (see utils/rewardPolicy.js): only this
      // adventure's authored items and the player's own confiscated gear pass.
      const gmGrantsBlocked = [];
      const addItemRegex = /\[add_item:\s*([^\]]+)\]/gi;
      const itemGrantPolicy = filterGmItemGrants({
        items: [...cleanedText.matchAll(addItemRegex)].map(m => m[1].trim()),
        adventureItems: getAdventureById(activeAdventureId)?.items || [],
        inventory: character?.inventory || [],
      });
      const itemsToAdd = itemGrantPolicy.allowed;
      itemGrantPolicy.blocked.forEach(item => gmGrantsBlocked.push(`item "${item}"`));
      cleanedText = cleanedText.replace(addItemRegex, '').trim();

      const removeItemRegex = /\[remove_item:\s*([^\]]+)\]/gi;
      const itemsToRemove = [...cleanedText.matchAll(removeItemRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(removeItemRegex, '').trim();

      // 6. Currency adjustments
      const currencyRegex = /\[currency:\s*([+-]?\d+)\s*(cp|sp|gp)\]/gi;
      // The GM may charge the player (tolls, bribes) but never pay them.
      const currencyPolicy = filterGmCurrencyChanges([...cleanedText.matchAll(currencyRegex)].map(m => ({
        amount: parseInt(m[1], 10),
        unit: m[2].toLowerCase()
      })));
      // A bet the player offered and someone accepted. The engine takes the stake,
      // so the same sum charged as currency in this reply is dropped.
      const wagerRegex = /\[wager:\s*(\d+)\s*(gp|sp|cp|gold)?\s*(?:\|\s*([^\]]*))?\]/gi;
      const taggedWager = [...cleanedText.matchAll(wagerRegex)][0];
      cleanedText = cleanedText.replace(wagerRegex, '').trim();
      const wagerTag = taggedWager
        ? { amount: taggedWager[1], unit: (taggedWager[2] || 'gp').toLowerCase().replace('gold', 'gp'), on: taggedWager[3] }
        : untaggedStake(updatedHistory, currencyPolicy.allowed);
      const newWager = wagerTag && !isPatrolId(activeAdventureId) && !isArenaId(activeAdventureId)
        ? acceptedWager(character, activeAdventureId, wagerTag, { history: updatedHistory, inFight: !!activeEnemyRef.current || /\[combat_start/i.test(tidied.text) })
        : null;
      if (newWager) setCharacter(prev => placeWager(prev, activeAdventureId, newWager));
      const currencyMatches = currencyPolicy.allowed.filter(c => !isRepeatCharge(updatedHistory, c)
        && !(wagerTag && Math.abs(c.amount) === Number(wagerTag.amount)) && !isBetCharge(updatedHistory, c));
      const contest = newWager || wagerRef.current;
      if (contest && !contest.inFight) cleanedText = raiseContest(cleanedText);
      currencyPolicy.blocked.forEach(c => gmGrantsBlocked.push(`currency +${c.amount} ${c.unit}`));
      cleanedText = cleanedText.replace(currencyRegex, '').trim();

      // Coin found on an adventure (A8): the GM marks the find, the engine sets
      // the amount from the adventure's campaign position (data/payouts.js).
      const treasureRegex = /\[treasure_found(?::[^\]]*)?\]/gi;
      cleanedText = cleanedText.replace(treasureRegex, '').trim();

      const addGoldRegex = /\[add_gold:\s*(\d+)\]/gi;
      const blockedGold = [...cleanedText.matchAll(addGoldRegex)].reduce((acc, m) => acc + parseInt(m[1], 10), 0);
      if (blockedGold > 0) gmGrantsBlocked.push(`gold +${blockedGold}`);
      const goldToAdd = 0;
      cleanedText = cleanedText.replace(addGoldRegex, '').trim();

      const removeGoldRegex = /\[remove_gold:\s*(\d+)(?:\s*(?:gp|gold))?\]/gi;
      const goldToRemove = [...cleanedText.matchAll(removeGoldRegex)].reduce((acc, m) => acc + parseInt(m[1], 10), 0);
      cleanedText = cleanedText.replace(removeGoldRegex, '').trim();

      // 7. Fatigue
      const fatigueRegex = /\[fatigue:\s*(?:(player|enemy)\s+)?([+-]?\d+)(?:\s*(?:points?|fatigue))?\]/gi;
      const fatigueMatches = [...cleanedText.matchAll(fatigueRegex)];
      cleanedText = cleanedText.replace(fatigueRegex, '').trim();

      // 8. SP
      const spRegex = /\[sp:\s*(arcane|divine)\s*([+-]?\d+)\]/gi;
      const spMatches = [...cleanedText.matchAll(spRegex)];
      cleanedText = cleanedText.replace(spRegex, '').trim();

      // 9. Skill ups
      const skillUpRegex = /\[skill_up:\s*([^\]]+)\]/gi;
      const skillUpMatches = [...cleanedText.matchAll(skillUpRegex)].map(m => m[1].trim().toLowerCase());
      cleanedText = cleanedText.replace(skillUpRegex, '').trim();

      // 10. Axis Sliders
      const axisRegex = /\[axis:\s*(pragmatic|reckless)\s*([+-]?\d+)\]/gi;
      const axisMatches = [...cleanedText.matchAll(axisRegex)];
      cleanedText = cleanedText.replace(axisRegex, '').trim();

      // 11. Status
      const statusMatches = [...cleanedText.matchAll(STATUS_TAG_RE)];
      cleanedText = cleanedText.replace(STATUS_TAG_RE, '').trim();

      // 12. Elemental ability unlock/use
      const elementalUnlockRegex = /\[elemental_ability_unlock:\s*(air|earth|fire|water|aether)\]/gi;
      const elementalUnlockMatches = [...cleanedText.matchAll(elementalUnlockRegex)]
        .map(m => m[1].toLowerCase())
        .filter(element => {
          const ok = isElementalUnlockAllowed({ element, characterElement: character?.element, activeAdventureId });
          if (!ok) gmGrantsBlocked.push(`elemental ability "${element}"`);
          return ok;
        });
      cleanedText = cleanedText.replace(elementalUnlockRegex, '').trim();

      const elementalUsedRegex = /\[elemental_ability_used\]/gi;
      const elementalAbilityUsed = elementalUsedRegex.test(cleanedText);
      cleanedText = cleanedText.replace(elementalUsedRegex, '').trim();

      // The story's condition for hurting an incorporeal/immune foe is met.
      const weakenedRegex = /\[enemy_weakened\]/gi;
      if (weakenedRegex.test(cleanedText)) {
        setActiveEnemy(prev => (prev ? { ...prev, weakened: true } : prev));
      }
      cleanedText = cleanedText.replace(weakenedRegex, '').trim();

      // Conditions the GM puts on the foe ([status: enemy stunned 1]) now reach
      // the dice (utils/conditions.js); before, enemy-targeted tags were dropped.
      const enemyConditionTags = statusMatches
        .filter(m => (m[1] || '').toLowerCase() === 'enemy')
        .map(m => ({ id: normalizeCondition(m[2]), duration: parseInt(m[3], 10) || 1 }))
        .filter(c => c.id && !CONDITIONS[c.id].playerOnly);
      if (enemyConditionTags.length) {
        setActiveEnemy(prev => (prev ? {
          ...prev,
          conditions: enemyConditionTags.reduce((list, c) => addCondition(list, c.id, c.duration, { cap: MAX_GM_DURATION, fresh: true }), prev.conditions || []),
        } : prev));
      }

      // 13. Story events & choices
      const eventRegex = /\[event:\s*([^\]]+)\]/gi;
      const eventMatches = [...cleanedText.matchAll(eventRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(eventRegex, '').trim();

      const choiceRegex = /\[choice:\s*([^=]+)=([^\]]+)\]/gi;
      const choiceMatches = [...cleanedText.matchAll(choiceRegex)];
      cleanedText = cleanedText.replace(choiceRegex, '').trim();

      const rewardModel = getAdventureRewardModel(activeAdventureId);
      const knownOutcomeIds = new Set((rewardModel?.recommendedSpecialRewards || []).flatMap(r => r.requires || []));

      const objectiveRegex = /\[objective_complete:\s*([^\]]+)\]/gi;
      const objectiveClaims = [...cleanedText.matchAll(objectiveRegex)].map(m => m[1].trim().toLowerCase());
      const objectiveMatches = [...new Set(objectiveClaims.map(claim => objectiveIdFor(rewardModel, claim)).filter(Boolean))];
      cleanedText = cleanedText.replace(objectiveRegex, '').trim();

      const questStepRegex = /\[quest_step_complete:\s*([^\]]+)\]/gi;
      // The GM sometimes reports a main step as an objective (2026-12-25 playtest); count it as the step it is.
      const stepIds = new Set((getAdventureById(activeAdventureId)?.questSteps || []).map(step => step.id));
      const questStepMatches = [...new Set([
        ...[...cleanedText.matchAll(questStepRegex)].map(m => m[1].trim().toLowerCase()),
        ...objectiveClaims.filter(id => stepIds.has(id)),
      ])];
      cleanedText = cleanedText.replace(questStepRegex, '').trim();

      const sideQuestRegex = /\[side_quest_complete:\s*([^\]]+)\]/gi;
      const sideQuestMatches = [...cleanedText.matchAll(sideQuestRegex)].map(m => m[1].trim().toLowerCase());
      cleanedText = cleanedText.replace(sideQuestRegex, '').trim();

      const unlockRoomRegex = /\[unlock_room:\s*([^\]]+)\]/gi;
      const unlockRoomMatches = [...cleanedText.matchAll(unlockRoomRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(unlockRoomRegex, '').trim();

      const secretDangerRegex = /\[secret_danger_cleared:\s*([^\]]+)\]/gi;
      const secretDangerMatches = [...cleanedText.matchAll(secretDangerRegex)].map(m => m[1].trim());
      cleanedText = cleanedText.replace(secretDangerRegex, '').trim();
      if (secretDangerMatches.length > 0) {
        // Peaceful/non-lethal resolution of a Secret Room danger ends combat cleanly.
        setActiveEnemy(null);
        setCombatStance(null);
        setCounterOpportunities(null);
        setEnemyAttacksQueue([]);
      }

      const endingRegex = /\[ending_selected:\s*([^\]]+)\]/gi;
      const endingMatches = [...cleanedText.matchAll(endingRegex)]
        .map(m => m[1].trim().toLowerCase())
        .map(id => knownEnding(getAdventureById(activeAdventureId), id) || id)
        .filter(id => knownOutcomeIds.has(id) || knownEnding(getAdventureById(activeAdventureId), id));
      cleanedText = cleanedText.replace(endingRegex, '').trim();

      // Calculate HP damage mitigation details for feedback
      let combatNotice = '';
      let totalNetDamage = 0;
      let damageLeft = GM_LIMITS.damage;
      let newBleedingTier = null;

      bleedMatches.forEach(m => {
        const target = m[1] ? m[1].trim().toLowerCase() : 'player';
        if (target === 'player') {
          newBleedingTier = parseInt(m[2], 10);
        }
      });

      let totalHeal = 0;
      healMatches.forEach(m => {
        const target = m[1] ? m[1].trim().toLowerCase() : 'player';
        if (target === 'player') {
          totalHeal += parseInt(m[2], 10);
        }
      });

      damageMatches.forEach(m => {
        const target = m[1] ? m[1].trim().toLowerCase() : 'player';
        if (target === 'player') {
          const rawDamage = Math.min(damageLeft, parseInt(m[2], 10));
          damageLeft -= rawDamage;
          if (rawDamage <= 0) return;
          const dtype = m[3] ? m[3].trim() : '';

          const armorName = character.equipment?.body || character.equipment?.armor;
          const armorType = getArmorType(armorName);
          const armorMagic = getMagicBonus(armorName);
          const pieceSoak = getArmorPieces(character.equipment).soak || 0;
          let armorSoak = 0;
          let armorRollText = '';
          const rollDie = (s) => Math.floor(Math.random() * s) + 1;

          if (armorType === 'light') {
            const r = rollDie(3);
            armorSoak = r + armorMagic + pieceSoak;
            armorRollText = `1d3 (${r})${armorMagic ? ` + ${armorMagic}` : ''}${pieceSoak ? ` + ${pieceSoak} pieces` : ''} light armor`;
          } else if (armorType === 'medium') {
            const r = rollDie(4);
            armorSoak = r + armorMagic + pieceSoak;
            armorRollText = `1d4 (${r})${armorMagic ? ` + ${armorMagic}` : ''}${pieceSoak ? ` + ${pieceSoak} pieces` : ''} medium armor`;
          } else if (armorType === 'heavy') {
            const r = rollDie(6);
            armorSoak = r + armorMagic + pieceSoak;
            armorRollText = `1d6 (${r})${armorMagic ? ` + ${armorMagic}` : ''}${pieceSoak ? ` + ${pieceSoak} pieces` : ''} heavy armor`;
          } else if (pieceSoak > 0) {
            armorSoak = pieceSoak;
            armorRollText = `+${pieceSoak} armor pieces`;
          }

          let typeModifier = 0;
          if (dtype) {
            const dt = dtype.toLowerCase();
            if (armorType === 'light') {
              if (dt === 'piercing') typeModifier = -2;
            } else if (armorType === 'medium') {
              if (dt === 'blunt') typeModifier = -2;
              else if (dt === 'piercing') typeModifier = +2;
            } else if (armorType === 'heavy') {
              if (dt === 'blunt') typeModifier = -2;
              else if (dt === 'edged') typeModifier = +2;
            }
          }

          armorSoak = Math.max(0, armorSoak + typeModifier);
          const netDamage = Math.max(0, rawDamage - armorSoak);
          totalNetDamage += netDamage;

          combatNotice += `\n\n[Combat: Received ${rawDamage} ${dtype || ''} damage. Armor Soak: ${armorSoak} (${armorRollText || 'no armor'}${typeModifier ? ` type modifier: ${typeModifier}` : ''}). Net damage taken: ${netDamage} HP.]`;
        }
      });

      totalHeal = limitGm.heal(totalHeal);
      if (totalHeal > 0) {
        combatNotice += `\n\n[Combat: Healed for ${totalHeal} HP.]`;
      }

      // Bleeding is set explicitly by [bleed:] tag or margins, no passive trigger

      // Format tag updates feedback
      let tagsFeedback = '';
      if (questsToAdd.length > 0) tagsFeedback += `\n\n[Quest Added: ${questsToAdd.join(', ')}]`;
      if (questsToComplete.length > 0) tagsFeedback += `\n\n[Quest Completed: ${questsToComplete.join(', ')}]`;
      if (itemsToAdd.length > 0) tagsFeedback += `\n\n[Item Added: ${itemsToAdd.join(', ')}]`;
      if (itemsToRemove.length > 0) tagsFeedback += `\n\n[Item Removed: ${itemsToRemove.join(', ')}]`;
      if (goldToAdd > 0) tagsFeedback += `\n\n[Gold Gained: +${goldToAdd} GP]`;
      if (goldToRemove > 0) tagsFeedback += `\n\n[Gold Lost: -${goldToRemove} GP]`;
      if (currencyMatches.length > 0) {
        const text = currencyMatches.map(c => `${c.amount >= 0 ? '+' : ''}${c.amount} ${c.unit.toUpperCase()}`).join(', ');
        tagsFeedback += `\n\n[Currency Adjusted: ${text}]`;
      }
      if (newWager) tagsFeedback += `\n\n${placedNote(newWager)}`;
      // The GM may end a fight, but the rolls already made decide the bet.
      if (combatEndTriggered && !newWager) tagsFeedback += settleBet(wagerVerdict(wagerRef.current, { fightOver: true }));
      if (objectiveMatches.length > 0) {
        tagsFeedback += `\n\n[Objective Recorded: ${objectiveMatches.join(', ')}]`;
      }
      if (endingMatches.length > 0) {
        tagsFeedback += `\n\n[Ending Recorded: ${endingMatches.join(', ')}]`;
      }
      if (parsedEnemyAttacks.length > 0) {
        tagsFeedback += `\n\n[Combat: Enemy is attacking! Defense roll required. Attacks queued: ${parsedEnemyAttacks.length}]`;
      }
      if (elementalUnlockMatches.length > 0) {
        tagsFeedback += `\n\n[Elemental Ability Unlocked: ${elementalUnlockMatches[elementalUnlockMatches.length - 1].toUpperCase()}]`;
      }
      if (elementalAbilityUsed) {
        tagsFeedback += `\n\n[Elemental Ability Used: refreshes after an 8-hour rest with rations.]`;
      }

      // Reaching a confiscation depot returns the player's gear (plus, on the
      // first visit, other prisoners' belongings). Engine-decided; the GM is
      // told to narrate it, never to grant it. Applied in the character update
      // below so it cannot race other changes from this turn.
      let depotClaimNotice = '';
      let pendingDepotClaim = null;
      if (newLocation && isAtDepot(activeAdventureId, newLocation)) {
        const depotResult = claimDepot(character, activeAdventureId);
        const stashedGold = character.progression?.confiscatedGold;
        const hasStashedGold = !!(stashedGold && ((stashedGold.gp || stashedGold.gold || 0) > 0 || (stashedGold.sp || 0) > 0 || (stashedGold.cp || 0) > 0));
        if (depotResult.recovered.length > 0 || depotResult.found.length > 0 || hasStashedGold) {
          const goldSummary = hasStashedGold
            ? ` Purse returned (${stashedGold.gp ?? stashedGold.gold ?? 0} gp${stashedGold.sp ? ` ${stashedGold.sp} sp` : ''}${stashedGold.cp ? ` ${stashedGold.cp} cp` : ''}).`
            : '';
          depotClaimNotice = `\n\n[Supply Depot: ${depotResult.recovered.length ? `Recovered & re-equipped your gear: ${depotResult.recovered.join(', ')}.` : 'Your own gear is already recovered.'}${goldSummary}${depotResult.found.length ? ` Other prisoners' belongings are racked nearby on the floor (click Ground items to take only what you want): ${depotResult.found.join(', ')}.` : ''}]`;
          pendingDepotClaim = depotResult;
          // Place other prisoners' spare gear on the Supply Depot floor instead of force-overloading the player's pack
          if (depotResult.found.length > 0) {
            setDroppedItems(prevDrops => {
              const advDrops = prevDrops[activeAdventureId] || {};
              const existingRoom = advDrops[newLocation] || [];
              return {
                ...prevDrops,
                [activeAdventureId]: {
                  ...advDrops,
                  [newLocation]: [...existingRoom, ...depotResult.found],
                },
              };
            });
          }
        }
      }

      cleanedText += combatNotice + tagsFeedback + depotClaimNotice;

      if (newLocation) {
        // Fights deliberately follow the player between rooms (Hans,
        // 2026-10-21): a foe pursues unless the player escapes or hinders it,
        // and only then does the GM end the fight with [combat_end].
        setCurrentLocation(newLocation);
        // "I go into the hall and set my pack by the door": it lies in the hall.
        if (packDown?.dropped && downWords.moving) setCharacter(prev => movePackTo(prev, newLocation));
      }

      if (npcTrustMatches.length > 0 || npcFearMatches.length > 0 || npcFactMatches.length > 0) {
        setNpcMemory(prev => {
          const nextMemory = { ...prev };
          
          npcTrustMatches.forEach(({ npcId, amount }) => {
            const key = npcId.toLowerCase();
            if (!nextMemory[key]) nextMemory[key] = { trust: 50, fear: 10, greed: 50, mood: 'neutral', facts: [] };
            nextMemory[key].trust = Math.max(0, Math.min(100, (nextMemory[key].trust || 50) + amount));
          });

          npcFearMatches.forEach(({ npcId, amount }) => {
            const key = npcId.toLowerCase();
            if (!nextMemory[key]) nextMemory[key] = { trust: 50, fear: 10, greed: 50, mood: 'neutral', facts: [] };
            nextMemory[key].fear = Math.max(0, Math.min(100, (nextMemory[key].fear || 10) + amount));
          });

          npcFactMatches.forEach(({ npcId, fact }) => {
            const key = npcId.toLowerCase();
            if (!nextMemory[key]) nextMemory[key] = { trust: 50, fear: 10, greed: 50, mood: 'neutral', facts: [] };
            if (!nextMemory[key].facts) nextMemory[key].facts = [];
            if (!nextMemory[key].facts.includes(fact)) {
              nextMemory[key].facts = [...nextMemory[key].facts, fact];
            }
          });

          return nextMemory;
        });
      }

      if (regionFactMatches.length > 0) {
        setRegionMemory(prev => {
          const nextMemory = { ...prev };
          regionFactMatches.forEach(({ regionId, fact }) => {
            const key = regionId.toLowerCase().trim();
            if (!nextMemory[key]) nextMemory[key] = [];
            if (!nextMemory[key].includes(fact)) {
              nextMemory[key] = [...nextMemory[key], fact];
            }
          });
          return nextMemory;
        });
      }

      setCharacter(prev => {
        const updated = { ...prev };
        
        if (moralityChange !== 0) {
          updated.morality = Math.max(-100, Math.min(100, (prev.morality || 0) + moralityChange));
        }

        let pragmaticChange = 0;
        let recklessChange = 0;
        axisMatches.forEach(m => {
          const slider = m[1].toLowerCase();
          const val = parseInt(m[2], 10);
          if (slider === 'pragmatic') pragmaticChange += val;
          else if (slider === 'reckless') recklessChange += val;
        });

        if (pragmaticChange !== 0) {
          const currentP = updated.personality?.practicality || 0;
          updated.personality = {
            ...updated.personality,
            practicality: Math.max(-5, Math.min(5, currentP + pragmaticChange))
          };
        }
        if (recklessChange !== 0) {
          const currentA = updated.personality?.action || 0;
          updated.personality = {
            ...updated.personality,
            action: Math.max(-5, Math.min(5, currentA + recklessChange))
          };
        }

        if (activeAdventureId && (objectiveMatches.length > 0 || endingMatches.length > 0)) {
          const nextProgression = {
            ...DEFAULT_CHARACTER.progression,
            ...(updated.progression || {}),
            completedObjectives: {
              ...(updated.progression?.completedObjectives || {})
            },
            completedEndings: {
              ...(updated.progression?.completedEndings || {})
            }
          };

          if (objectiveMatches.length > 0) {
            const existing = new Set(nextProgression.completedObjectives[activeAdventureId] || []);
            objectiveMatches.forEach(id => existing.add(id));
            nextProgression.completedObjectives[activeAdventureId] = [...existing];
          }

          if (endingMatches.length > 0) {
            const existing = new Set(nextProgression.completedEndings[activeAdventureId] || []);
            endingMatches.forEach(id => existing.add(id));
            nextProgression.completedEndings[activeAdventureId] = [...existing];
          }

          updated.progression = nextProgression;
        }

        if (dayAdvanced) {
          const { hasRations, updatedInventory } = consumeRationFromInventory(prev.inventory);
          updated.inventory = updatedInventory;
          updated.daysWithoutFood = hasRations ? 0 : (prev.daysWithoutFood || 0) + 1;
          
          let hpGained = 0;
          if (hasRations) {
            const vigorScore = prev.attributes.vigor || 1;
            const rollDie = (s) => Math.floor(Math.random() * s) + 1;
            const vRoll = rollAttribute(vigorScore);
            const healingRank = prev.skills.healing || 0;
            let healRankRoll = 0;
            for (let i = 0; i < healingRank; i++) {
              healRankRoll += rollDie(2);
            }
            hpGained = vRoll + healRankRoll;
          }

          updated.stats = {
            ...prev.stats,
            day: (prev.stats.day || 1) + 1,
            hour: 8.0,
            fatigue: hasRations ? (prev.stats.maxFatigue || 15) : (prev.stats.fatigue || 0),
            arcaneSP: hasRations ? (prev.stats.maxArcaneSP || 0) : (prev.stats.arcaneSP || 0),
            divineSP: hasRations ? (prev.stats.maxDivineSP || 0) : (prev.stats.divineSP || 0),
            elementalAbilityUsed: hasRations ? false : (prev.stats.elementalAbilityUsed || false)
          };
          
          if (hasRations) {
            Object.assign(updated, applyRewardRestRecovery(updated));
            updated.stats.hp = Math.min(prev.stats.maxHp || 10, prev.stats.hp + hpGained);
          }
        }

        // Apply net damage
        let nextHp = updated.stats.hp;
        let nextTempHp = updated.stats.tempHp || 0;
        if (totalNetDamage > 0) {
          if (nextTempHp > 0) {
            if (nextTempHp >= totalNetDamage) {
              nextTempHp -= totalNetDamage;
            } else {
              const remainder = totalNetDamage - nextTempHp;
              nextTempHp = 0;
              nextHp = Math.max(-5, nextHp - remainder);
            }
          } else {
            nextHp = Math.max(-5, nextHp - totalNetDamage);
          }
        }
        if (totalHeal > 0) {
          const maxHp = updated.stats.maxHp || 10;
          nextHp = Math.min(maxHp, nextHp + totalHeal);
        }

        // Bleeding
        let currentBleed = updated.stats.bleedingTier || 0;
        if (newBleedingTier !== null) {
          currentBleed = Math.max(0, Math.min(4, newBleedingTier));
        }

        // Death countdown
        let nextDeathCountdown = updated.stats.deathCountdown;
        if (nextHp <= 0 && nextHp > -5) {
          if (nextDeathCountdown === null) nextDeathCountdown = 5;
        } else if (nextHp <= -5 || nextHp > 0) {
          nextDeathCountdown = null;
        }

        updated.stats = {
          ...updated.stats,
          hp: nextHp,
          tempHp: nextTempHp,
          bleedingTier: currentBleed,
          deathCountdown: nextDeathCountdown
        };

        // Currency Modification (cp, sp, gp)
        let cp = updated.currency?.cp || 0;
        let sp = updated.currency?.sp || 0;
        let gp = updated.currency?.gp || 0;

        currencyMatches.forEach(change => {
          if (change.unit === 'cp') cp += change.amount;
          else if (change.unit === 'sp') sp += change.amount;
          else if (change.unit === 'gp') gp += change.amount;
        });

        if (goldToAdd > 0) gp += goldToAdd;
        if (goldToRemove > 0) gp = Math.max(0, gp - goldToRemove);

        let totalCp = gp * 100 + sp * 10 + cp;
        if (totalCp < 0) totalCp = 0;

        gp = Math.floor(totalCp / 100);
        sp = Math.floor((totalCp % 100) / 10);
        cp = totalCp % 10;

        updated.currency = {
          ...updated.currency,
          gp,
          sp,
          cp,
          gold: gp
        };

        // Items Modification
        const parsedItemsToAdd = [];
        itemsToAdd.forEach(itemStr => {
          const qtyMatch = itemStr.match(/^(.*?)\s*[x*]\s*(\d+)$/i);
          if (qtyMatch) {
            const name = qtyMatch[1].trim();
            const count = parseInt(qtyMatch[2], 10);
            for (let i = 0; i < count; i++) {
              parsedItemsToAdd.push(name);
            }
          } else {
            parsedItemsToAdd.push(itemStr);
          }
        });

        // A counted stack "Rations (12)" is one entry, so leave room for its units.
        const parsedItemsToRemove = expandItemCounts(itemsToRemove, 100);

        // Only this adventure's authored items reach here (rewardPolicy).
        // Confiscated gear comes back solely through the depot claim below.
        let nextInventory = [...updated.inventory, ...parsedItemsToAdd];
        if (pendingDepotClaim) {
          // Apply exactly what was announced (same roll), moving the player's
          // gear out of confiscatedGear and auto-equipping into empty slots.
          // Other prisoners' belongings (found) are placed on the room floor above.
          const held = [...(updated.confiscatedGear || [])];
          const recoveredNow = [];
          pendingDepotClaim.recovered.forEach(item => {
            const idx = held.findIndex(c => c.toLowerCase() === item.toLowerCase());
            if (idx !== -1) {
              nextInventory.push(held[idx]);
              recoveredNow.push(held[idx]);
              held.splice(idx, 1);
            }
          });
          const nextEquip = { ...(updated.equipment || {}) };
          const preferTwoHanded = (updated.skills?.heavy_weapons || 0) >= (updated.skills?.light_weapons || 0);
          const sortedRecovered = [...recoveredNow].sort((a, b) => {
            const a2h = needsBothHands(a) ? 1 : 0;
            const b2h = needsBothHands(b) ? 1 : 0;
            return preferTwoHanded ? b2h - a2h : a2h - b2h;
          });
          sortedRecovered.forEach(item => {
            const details = getItemDetails(item);
            if (!details?.slot) return;
            if (details.slot === 'backpack' && !nextEquip.backpack) nextEquip.backpack = item;
            else if (details.slot === 'body' && !nextEquip.body) nextEquip.body = item;
            else if (details.slot === 'head' && !nextEquip.head) nextEquip.head = item;
            else if (details.slot === 'legs' && !nextEquip.legs) nextEquip.legs = item;
            else if (details.slot === 'feet' && !nextEquip.feet) nextEquip.feet = item;
            else if (details.slot === 'hands' && !nextEquip.hands) nextEquip.hands = item;
            else if (details.slot === 'neck' && !nextEquip.neck) nextEquip.neck = item;
            else if (details.slot === 'hand') {
              const isShield = /shield|buckler/i.test(item);
              if (isShield) {
                if (!nextEquip.hand_left && !needsBothHands(nextEquip.hand_right)) nextEquip.hand_left = item;
              } else if (!nextEquip.hand_right) {
                Object.assign(nextEquip, wearItem(nextEquip, 'hand_right', item));
              }
            }
          });
          updated.equipment = nextEquip;
          updated.confiscatedGear = held;
          // Restore confiscated gold purse if any was taken on entry
          const stashedGold = updated.progression?.confiscatedGold;
          if (stashedGold) {
            const curGp = updated.currency?.gp ?? updated.currency?.gold ?? 0;
            const curSp = updated.currency?.sp || 0;
            const curCp = updated.currency?.cp || 0;
            const totalCp = (curGp * 100 + curSp * 10 + curCp)
              + ((stashedGold.gp ?? stashedGold.gold ?? 0) * 100 + (stashedGold.sp || 0) * 10 + (stashedGold.cp || 0));
            const nextGp = Math.floor(totalCp / 100);
            updated.currency = {
              ...(updated.currency || {}),
              gp: nextGp,
              sp: Math.floor((totalCp % 100) / 10),
              cp: totalCp % 10,
              gold: nextGp,
            };
          }
          updated.progression = {
            ...(updated.progression || {}),
            confiscatedGold: null,
            depotClaimed: { ...(updated.progression?.depotClaimed || {}), [activeAdventureId]: true },
          };
        }
        parsedItemsToRemove.forEach(item => {
          const idx = nextInventory.findIndex(i => i.toLowerCase() === item.toLowerCase());
          if (idx !== -1) {
            const [lost] = nextInventory.splice(idx, 1);
            updated.equipment = clearLostEquipment(updated.equipment, nextInventory, lost);
            return;
          }
          // Handle counted stacks like "Rations (5)" when GM emits [remove_item: Rations] / "Ration" / "1 Ration"
          const normalizedTarget = item.replace(/^\d+\s+/, '').replace(/\s*\(\d+\)$/, '').trim().toLowerCase();
          const singularTarget = normalizedTarget.replace(/s$/, '');
          const stackIdx = nextInventory.findIndex(invItem => {
            const m = invItem.match(/^(.*?)\s*\((\d+)\)$/);
            if (!m) return false;
            const invBase = m[1].trim().toLowerCase();
            return invBase === normalizedTarget || invBase.replace(/s$/, '') === singularTarget;
          });
          if (stackIdx !== -1) {
            const m = nextInventory[stackIdx].match(/^(.*?)\s*\((\d+)\)$/);
            const nextCount = parseInt(m[2], 10) - 1;
            if (nextCount <= 0) {
              nextInventory.splice(stackIdx, 1);
            } else {
              nextInventory[stackIdx] = `${m[1].trim()} (${nextCount})`;
            }
          }
        });
        updated.inventory = nextInventory;
        // A loaned item given up: returned to its owner, or used as intended.
        Object.assign(updated, resolveLoanRemovals(updated, parsedItemsToRemove, [currentLocation, newLocation].filter(Boolean)));

        // Quests Modification
        let nextActiveQuests = [...(updated.active_quests || [])];
        let nextCompletedQuests = [...(updated.completed_quests || [])];

        questsToAdd.forEach(q => {
          if (!nextActiveQuests.includes(q)) {
            nextActiveQuests.push(q);
          }
        });

        questsToComplete.forEach(q => {
          const idx = nextActiveQuests.findIndex(aq => aq.toLowerCase() === q.toLowerCase());
          if (idx !== -1) {
            const actualName = nextActiveQuests[idx];
            nextActiveQuests.splice(idx, 1);
            if (!nextCompletedQuests.includes(actualName)) {
              nextCompletedQuests.push(actualName);
            }
          } else {
            if (!nextCompletedQuests.includes(q)) {
              nextCompletedQuests.push(q);
            }
          }
        });

        questsToRemove.forEach(q => {
          nextActiveQuests = nextActiveQuests.filter(aq => aq.toLowerCase() !== q.toLowerCase());
          nextCompletedQuests = nextCompletedQuests.filter(cq => cq.toLowerCase() !== q.toLowerCase());
        });

        updated.active_quests = nextActiveQuests;
        updated.completed_quests = nextCompletedQuests;

        // Companions Modification
        if (companionsToAdd.length > 0) {
          let nextCompanions = [...(updated.companions || [])];
          companionsToAdd.forEach(c => {
            if (!nextCompanions.some(have => (have?.id || have) === c)) {
              nextCompanions.push(c);
            }
          });
          updated.companions = nextCompanions;
        }

        // Rest tag execution
        let restTimeResult;
        let restDaysWithoutFood;
        let restInventory;

        if (restHours > 0) {
          const { hasRations, updatedInventory } = consumeRationFromInventory(updated.inventory);
          restInventory = updatedInventory;
          restTimeResult = advanceTime(updated.stats.day || 1, updated.stats.hour || 13.0, restHours);

          if (hasRations) {
            restDaysWithoutFood = 0;
            // Same rule as the Rest button (utils/restEngine.js): a quarter of
            // max HP plus Healing ranks, and none for the dying.
            if (nextHp > 0) nextHp = Math.min(updated.stats.maxHp || 10, nextHp + restHealAmount(updated));

            updated.stats = {
              ...updated.stats,
              day: restTimeResult.nextDay,
              hour: restTimeResult.nextHour,
              fatigue: updated.stats.maxFatigue || 15,
              arcaneSP: updated.stats.maxArcaneSP || 0,
              divineSP: updated.stats.maxDivineSP || 0,
              hp: nextHp,
              elementalAbilityUsed: false
            };
            Object.assign(updated, applyRewardRestRecovery(updated));
          } else {
            const daysCount = Math.floor(restHours / 24) || 1;
            restDaysWithoutFood = (updated.daysWithoutFood || 0) + daysCount;
            updated.stats = {
              ...updated.stats,
              day: restTimeResult.nextDay,
              hour: restTimeResult.nextHour,
              fatigue: hungryRestFatigue(updated.stats)
            };
          }
          updated.inventory = restInventory;
          updated.daysWithoutFood = restDaysWithoutFood;
        }

        // Fatigue modification
        let fatigueAmt = 0;
        fatigueMatches.forEach(m => {
          const target = m[1] ? m[1].trim().toLowerCase() : 'player';
          if (target === 'player') {
            fatigueAmt += parseFloat(m[2]);
          }
        });

        // SP modifications
        let arcaneSPAmt = 0;
        let divineSPAmt = 0;
        spMatches.forEach(m => {
          const pool = m[1].toLowerCase();
          const amt = parseInt(m[2], 10);
          if (pool === 'arcane') arcaneSPAmt += amt;
          else if (pool === 'divine') divineSPAmt += amt;
        });
        fatigueAmt = limitGm.fatigue(fatigueAmt);
        arcaneSPAmt = limitGm.spellPoints(arcaneSPAmt);
        divineSPAmt = limitGm.spellPoints(divineSPAmt);

        // Permanent skill growth is now awarded by the engine as spendable
        // skill points at milestones, not by freeform GM-generated tags.
        if (skillUpMatches.length > 0) {
          updated.storyEvents = [
            ...(updated.storyEvents || []),
            `Ignored unauthorized skill_up tag(s): ${skillUpMatches.join(', ')}`
          ];
        }
        if (gmGrantsBlocked.length > 0) {
          updated.storyEvents = [
            ...(updated.storyEvents || []),
            `Ignored GM reward grant(s): ${gmGrantsBlocked.join(', ')}`
          ];
        }

        // Status condition additions
        // Known conditions (utils/conditions.js) are stored under their id so the
        // dice engine applies them; anything else stays a narrative label. The GM
        // can hold a condition for at most MAX_GM_DURATION rounds per tag.
        const newStatuses = [];
        statusMatches.forEach(m => {
          const target = m[1] ? m[1].trim().toLowerCase() : 'player';
          if (target === 'player') {
            const id = normalizeCondition(m[2]);
            if (id && CONDITIONS[id].enemyOnly) return; // nets are thrown by the player, not at them
            newStatuses.push({
              name: id || m[2].trim(),
              duration: Math.min(MAX_GM_DURATION, Math.max(1, parseInt(m[3], 10) || 1))
            });
          }
        });

        if (newStatuses.length > 0) {
          const currentStatuses = updated.stats.statuses || [];
          const merged = currentStatuses.map(s => ({ ...s }));
          newStatuses.forEach(ns => {
            const idx = merged.findIndex(s => s.name.toLowerCase() === ns.name.toLowerCase());
            if (idx !== -1) {
              merged[idx].duration = ns.duration;
            } else {
              merged.push(ns);
            }
          });
          updated.stats.statuses = merged;
        }

        if (elementalUnlockMatches.length > 0) {
          updated.stats.elementalAbility = elementalUnlockMatches[elementalUnlockMatches.length - 1];
          updated.stats.elementalAbilityUsed = false;
        } else if (elementalAbilityUsed && updated.stats.elementalAbility) {
          updated.stats.elementalAbilityUsed = true;
        }

        const maxFatigue = updated.stats.maxFatigue || 15;
        const maxArcaneSP = updated.stats.maxArcaneSP || 0;
        const maxDivineSP = updated.stats.maxDivineSP || 0;

        updated.stats = {
          ...updated.stats,
          fatigue: restHours > 0 && updated.daysWithoutFood === 0 ? maxFatigue : Math.max(0, Math.min(maxFatigue, (updated.stats.fatigue || 0) + fatigueAmt)),
          arcaneSP: restHours > 0 && updated.daysWithoutFood === 0 ? maxArcaneSP : Math.max(0, Math.min(maxArcaneSP, (updated.stats.arcaneSP || 0) + arcaneSPAmt)),
          divineSP: restHours > 0 && updated.daysWithoutFood === 0 ? maxDivineSP : Math.max(0, Math.min(maxDivineSP, (updated.stats.divineSP || 0) + divineSPAmt))
        };

        const nextEvents = [...(updated.storyEvents || [])];
        eventMatches.forEach(evt => {
          if (!nextEvents.includes(evt)) nextEvents.push(evt);
        });

        const nextChoices = { ...(updated.choicesMade || {}) };
        choiceMatches.forEach(m => {
          nextChoices[m[1].trim()] = m[2].trim();
        });

        updated.storyEvents = nextEvents;
        updated.choicesMade = nextChoices;

        return updated;
      });

      // The GM says the patrol is over; the engine decides what that pays.
      const activePatrol = character.progression?.activePatrol;
      if (onPatrol && patrolEndClaim !== null && activePatrol) {
        const fought = activePatrol.fought || combatStartTriggered || parsedEnemyAttacks.length > 0 || !!activeEnemy;
        const outcome = normalizePatrolOutcome(patrolEndClaim, { fought });
        const loot = rollPatrolOutcomeLoot(activePatrol.encounterId, outcome, Math.random, character.stats.level);
        const pending = character.progression?.pendingGearRecovery;
        const recovered = outcome === 'victory' && pending?.patrolEncounterId === activePatrol.encounterId ? (pending.items || []) : [];
        const roadFind = outcome === 'escaped' ? null : roadKeepsake(character);
        setCharacter(prev => applyKeepsake(applyPatrolFinish(prev, { outcome, loot }).character, roadFind));
        cleanedText += `\n\n${describePatrolResult({ outcome, loot, recovered }, character.progression?.droppedPack)}${roadFind ? `\n\nYou also found a keepsake: ${roadFind.item}. Somebody would treasure it.` : ''}`;
        setActiveEnemy(null);
        setCombatStance(null);
        setCounterOpportunities(null);
        setEnemyAttacksQueue([]);
      }

      // The GM says the bout is over; the engine decides whether it was won.
      const activeArena = character.progression?.activeArena;
      if (onArena && arenaEndClaim !== null && activeArena) {
        const fought = activeArena.fought || combatStartTriggered || parsedEnemyAttacks.length > 0 || !!activeEnemy;
        const outcome = normalizeArenaOutcome(arenaEndClaim, { fought });
        const finished = finishArenaBout(character, { outcome });
        setCharacter(prev => finishArenaBout(prev, { outcome }));
        cleanedText += `\n\n${describeArenaResult(finished, finished.progression.lastArenaResult)}`;
        setActiveEnemy(null);
        setCombatStance(null);
        setCounterOpportunities(null);
        setEnemyAttacksQueue([]);
      }

      const clickedSuggestedAction = (dynamicSuggestions || []).some(
        (s) => String(s?.text || '').trim().toLowerCase() === String(actionText || '').trim().toLowerCase()
      );
      const isSimpleMove = /^move to\s+/i.test(String(actionText || '').trim());
      const effectiveRoleplayChange = (roleplayChange > 0 && (clickedSuggestedAction || isSimpleMove)) ? 0 : roleplayChange;

      if (effectiveRoleplayChange !== 0) {
        setNextRollModifier(effectiveRoleplayChange);
        setLastRoleplayEvent({
          amount: effectiveRoleplayChange,
          timestamp: Date.now(),
          id: `rp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
        });
        recordDiceRoll({
          type: 'roleplay_modifier',
          title: effectiveRoleplayChange > 0 ? 'Roleplay Commendation' : 'Roleplay Hesitation',
          subtitle: effectiveRoleplayChange > 0 ? `+${effectiveRoleplayChange} In-Character Bonus Granted` : `${effectiveRoleplayChange} Out-of-Character Penalty Applied`,
          amount: effectiveRoleplayChange,
          detailsText: effectiveRoleplayChange > 0
            ? 'The GM favored your vivid in-character portrayal! +1 bonus granted to your next roll.'
            : 'The GM noted out-of-character hesitation or meta-friction. -1 penalty applied to your next roll.'
        });
      }

      // Strip legacy [image: ...] tags cleanly without calling pollinations.ai;
      // curated room and story paintings (artMoments) handle all in-game art.
      const imageTagRegex = /\[image:\s*([^\]]+)\]/gi;
      if (imageTagRegex.test(cleanedText)) {
        cleanedText = cleanedText.replace(imageTagRegex, '').trim();
      }

      // Unlock trading with merchants in the current room once the player
      // actually visits or speaks with them (not immediately on room spawn).
      if (activeAdventureId) {
        const roomNow = newLocation || currentLocation || getAdventureById(activeAdventureId)?.settings?.[0] || '';
        const mentioned = detectMentionedMerchants(activeAdventureId, roomNow, `${actionText}\n${cleanedText}`);
        const narrationLower = String(cleanedText || '').toLowerCase();
        const roomCompanions = getCompanionsForAdventure(activeAdventureId).filter((c) => {
          if (!c.originRoom || c.originRoom.toLowerCase() !== roomNow.toLowerCase()) return false;
          // Only unlock the Recruit button once the GM's narration actually introduces/mentions the companion
          const tokens = String(c.name || '')
            .toLowerCase()
            .split(/[\s,'"-]+/)
            .filter(t => t.length >= 3 && !['the', 'ser', 'sir', 'lady', 'lord', 'brother', 'sister', 'goblin', 'scout', 'miner', 'hound', 'familiar'].includes(t));
          return narrationLower.includes(String(c.name || '').toLowerCase()) ||
            tokens.some(tok => new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(narrationLower));
        });
        if (mentioned.length > 0 || roomCompanions.length > 0) {
          setCharacter(prev => {
            let nextProg = prev.progression || DEFAULT_PROGRESSION;
            let changed = false;
            if (mentioned.length > 0) {
              const existing = nextProg.metMerchants?.[activeAdventureId] || [];
              const next = [...new Set([...existing, ...mentioned])];
              if (next.length !== existing.length) {
                nextProg = { ...nextProg, metMerchants: { ...(nextProg.metMerchants || {}), [activeAdventureId]: next } };
                changed = true;
              }
            }
            if (roomCompanions.length > 0) {
              const existingUnlocked = nextProg.unlockedCompanions?.[activeAdventureId] || [];
              const nextUnlocked = [...new Set([...existingUnlocked, ...roomCompanions.map((c) => c.id)])];
              if (nextUnlocked.length !== existingUnlocked.length) {
                nextProg = { ...nextProg, unlockedCompanions: { ...(nextProg.unlockedCompanions || {}), [activeAdventureId]: nextUnlocked } };
                changed = true;
              }
            }
            return changed ? { ...prev, progression: nextProg } : prev;
          });
        }
      }

      // Apply Main Quest Steps, Optional Side Quests, Room/Secret Unlocks, and Secret Danger Rewards (engine-validated)
      const roomsToUnlock = [...unlockRoomMatches, ...(newLocation ? [newLocation] : [])];
      if (activeAdventure && (questStepMatches.length > 0 || sideQuestMatches.length > 0 || roomsToUnlock.length > 0 || secretDangerMatches.length > 0)) {
        const newlyCompletedSideQuests = [];
        const newlyUnlockedRooms = [];
        const newlyDiscoveredSecrets = [];
        const newlyClearedSecretDangers = [];
        setCharacter(prev => {
          let nextChar = prev;
          for (const stepId of questStepMatches) {
            const res = applyQuestStepCompletion(nextChar, activeAdventure, stepId);
            if (res.newlyCompleted) nextChar = res.character;
          }
          for (const sqId of sideQuestMatches) {
            const res = applySideQuestCompletion(nextChar, activeAdventure, sqId);
            if (res.newlyCompleted) {
              nextChar = res.character;
              newlyCompletedSideQuests.push(res.sideQuest);
            }
          }
          for (const roomName of roomsToUnlock) {
            const res = unlockAdventureRoom(nextChar, activeAdventure, roomName);
            if (res.newlyUnlocked) {
              nextChar = res.character;
              if (unlockRoomMatches.some(r => r.toLowerCase() === roomName.toLowerCase())) {
                if (res.isSecret) newlyDiscoveredSecrets.push(res.room);
                else newlyUnlockedRooms.push(res.room);
              }
            }
          }
          for (const roomName of secretDangerMatches) {
            const res = applySecretDangerCleared(nextChar, activeAdventure, roomName);
            if (res.newlyCleared) {
              nextChar = res.character;
              newlyClearedSecretDangers.push(res);
            }
          }
          return nextChar;
        });
        if (newlyUnlockedRooms.length > 0) {
          cleanedText += `\n\n*Unlocked passage: ${newlyUnlockedRooms.join(', ')}.*`;
        }
        if (newlyDiscoveredSecrets.length > 0) {
          cleanedText += `\n\n*✦ Secret Chamber Discovered: ${newlyDiscoveredSecrets.join(', ')}!*`;
        }
        for (const sd of newlyClearedSecretDangers) {
          cleanedText += `\n\n*✦ Secret Danger Overcome (${sd.room}): +${sd.reputationAwarded} Reputation & +${sd.skillPointsAwarded} Bonus Skill Point!*`;
        }
        for (const sq of newlyCompletedSideQuests) {
          cleanedText += `\n\n*Side Quest Complete — ${sq.title}: ${sq.rewardText}*`;
        }
      }

      const completion = judgeCompletion(activeAdventure, character.progression, questStepMatches);
      const milestoneReached = milestoneClaimed && completion.accepted;
      if (milestoneClaimed && !milestoneReached) {
        cleanedText += `\n\n*This adventure is not finished yet: ${completion.count} of its ${completion.total} main steps are recorded. Play on, or if the story really is over, say so.*`;
        setCharacter(prev => ({
          ...prev,
          progression: { ...(prev.progression || {}), heldCompletions: { ...(prev.progression?.heldCompletions || {}), [activeAdventureId]: true } },
        }));
      }

      // Extract dynamic mystery-safe [suggest: ...] tags from the GM reply.
      const validSkillIds = new Set(SKILLS_LIST.map((s) => s.id));
      const extracted = extractSuggestedActions(cleanedText, validSkillIds);
      cleanedText = extracted.cleanedText;

      // Record per-turn debug telemetry (raw GM output + cleaned text + state)
      // for one-click Debug JSON export in PlayScreen.
      setDebugLog((prev) => [
        ...prev.slice(-59),
        {
          timestamp: new Date().toISOString(),
          adventureId: activeAdventureId,
          room: newLocation || currentLocation || getAdventureById(activeAdventureId)?.settings?.[0] || '',
          day: character.stats?.day ?? 1,
          hour: character.stats?.hour ?? 13,
          playerInput: actionText,
          rawGmResponse: response.text || '',
          cleanedResponse: cleanedText,
          suggestions: extracted.suggestions,
          checkDetails: rollDetails || null,
          activeEnemy: activeEnemy?.name || null,
          companions: (character.companions || []).map((c) => c?.id || c),
        },
      ]);

      const assistantMsg = {
        role: 'model',
        content: cleanedText,
        ...(tidied.attackTags.length ? { attackTags: tidied.attackTags } : {}),
        ...(!activeEnemy && /\[combat_start/i.test(tidied.text) ? { startsFight: true } : {}),
        ...(extracted.suggestions.length ? { suggestions: extracted.suggestions } : {}),
        imagePrompt: null,
        imageUrl: null,
        checkDetails: rollDetails
      };

      const acceptedUserMsg = deferActionCosts ? {
        ...userMsg,
        content: userMsg.content.replace('[Notice: Pending narration acceptance:', '[Notice: Time passed:').replace('Resulting time:', 'Current time:')
      } : userMsg;
      const nextHistory = [...history, acceptedUserMsg, assistantMsg];
      setHistory(prev => {
        const nextHistoryList = prev.map(message => message === userMsg ? acceptedUserMsg : message);
        if (nextHistoryList.length > 0 && nextHistoryList[nextHistoryList.length - 1].role === 'model') {
          nextHistoryList[nextHistoryList.length - 1] = assistantMsg;
        } else {
          nextHistoryList.push(assistantMsg);
        }
        return nextHistoryList;
      });

      if (engineTier === 'premium') {
        deductEnergy(activeGmId, response.totalTokens);

        if (sessionToken) {
          if (!supabaseUrl) {
            const email = storage.get('shattered_email') || 'adventurer@saga.com';
            const mockProfile = storage.get(`mock_supabase_profile_${email}`, null);
            if (mockProfile) {
              mockProfile.energy_balance = Math.max(0, (mockProfile.energy_balance || 0) - 1);
              storage.set(`mock_supabase_profile_${email}`, mockProfile);
              setUserProfile(mockProfile);
            }
          } else {
            await fetchUserProfile();
          }
        }
      } else if (engineTier === 'free' && sessionToken && isBackendConfigured && !sandbox) {
        // Chronicler turns also come off the account balance; keep the display current.
        fetchUserProfile();
      }

      // Check if adventure step is completed (milestone check in GM text)
      if (milestoneReached) {
        // Trigger the upgrade screen for completing an adventure step!
        setIsUpgradeScreenVisible(true);
        // A foe who was talked down is still listed until something ends the fight.
        setActiveEnemy(null);
        setCombatStance(null);
        setCounterOpportunities(null);
        setEnemyAttacksQueue([]);
      } else {
        generateJournalSummary(nextHistory, engineTier, apiKey, sandbox);
      }

    } catch (e) {
      setIsLoading(false);
      setApiError(e.message || "An unexpected error occurred.");
      if (!responseAccepted) {
        setLastActionParams({ retry: completePreparedAction });
        setHistory(prev => prev.filter(h => !h.isStreaming));
      }
    }
    });
    await completePreparedAction();
    } catch (unexpectedErr) {
      setIsLoading(false);
      setApiError(unexpectedErr?.message || "An unexpected error occurred.");
      console.error('[sendPlayerAction] unexpected error:', unexpectedErr);
    }
  };

  // Perform voluntary manual GM Swapping
  const swapGmVoluntarily = async (newGmId) => {
    const gmId = getGm(newGmId).id;
    setActiveGmId(gmId);
    // Remember it for the character, so later adventures start with this GM.
    setCharacter(prev => (prev ? { ...prev, preferredGm: gmId } : prev));
    setWarningMessage(null);
    setApiError(null);
  };

  // Explicitly recruit an unlocked companion from the Recruitment card.
  const recruitCompanion = (companionId) => {
    const comp = getCompanionById(companionId);
    if (!comp) return false;
    setCharacter((prev) => {
      const current = Array.isArray(prev.companions) ? prev.companions : [];
      if (current.some((c) => (c?.id || c) === comp.id)) return prev;
      const separated = Array.isArray(prev.progression?.separatedCompanions)
        ? prev.progression.separatedCompanions.filter((id) => id !== comp.id)
        : [];
      return {
        ...prev,
        companions: [...current, comp.id],
        progression: {
          ...(prev.progression || {}),
          separatedCompanions: separated,
        },
      };
    });
    setHistory((prev) => [
      ...prev,
      {
        role: 'model',
        content: `*${comp.name} joins your party as a companion! While traveling with you, ${comp.name.split(' ')[0]} assists your checks (+1 to all rolls and +1d2 on ${comp.skills.map((s) => s.replace(/_/g, ' ')).join(', ')}) and helps at camp.*`,
        checkDetails: null,
      },
    ]);
    return true;
  };

  // Legacy manual visualization retired (pollinations.ai removed in favor of
  // curated artwork in artManifest.json). Kept as a safe no-op for callers.
  const triggerManualVisualization = () => {};

  // Execute engine-authored rewards on adventure milestone completion.
  const executeMilestoneUpgrades = () => {
    // Save final journal summary for cross-adventure reactivity
    if (activeAdventureId) {
      setAdventureSummaries(prev => ({
        ...prev,
        [activeAdventureId]: journal?.storySoFar || "Quest completed successfully."
      }));
    }

    let awardedPartingNarratives = [];

    settleBet(wagerVerdict(wagerRef.current, { adventureOver: true }));
    setCharacter(prev => {
      const nextCompletedAdventures = [...(prev.completed_adventures || [])];
      const isFirstCompletion = !!activeAdventureId && !nextCompletedAdventures.includes(activeAdventureId);
      if (isFirstCompletion) {
        nextCompletedAdventures.push(activeAdventureId);
      }

      const rewardModel = getAdventureRewardModel(activeAdventureId);
      const guaranteedRewards = rewardModel?.guaranteedRewards || null;
      // One banked training session per adventure, every adventure (Hans,
      // 2026-10-21). Not per-adventure table values: Saltblood used to grant 2.
      const slotsAwarded = TRAININGS_PER_ADVENTURE;
      const skillPointsAwarded = guaranteedRewards?.skillPoints ?? 2;
      const baseCurrencyCp = guaranteedRewards?.baseCurrencyCp ?? 0;
      const nextLevel = (prev.stats.level || 1) + (isFirstCompletion ? 1 : 0);
      const hpAwarded = isFirstCompletion ? levelHpGain(nextLevel, prev.attributes?.vigor || 1) : 0;
      const currentBanked = prev.availableTrainings ?? prev.trainingSlots ?? 0;
      const nextTrainingSlots = currentBanked + (isFirstCompletion ? slotsAwarded : 0);

      const nextEvents = [...(prev.storyEvents || [])];
      const completionEvent = `Completed Quest: ${getAdventureById(activeAdventureId)?.name || activeAdventureId || 'Unknown'}`;
      if (isFirstCompletion && !nextEvents.includes(completionEvent)) {
        nextEvents.push(completionEvent);
      }
      if (!isFirstCompletion && activeAdventureId) {
        nextEvents.push(`Milestone replay ignored for already completed quest: ${activeAdventureId}`);
      }

      const nextProgression = {
        ...DEFAULT_CHARACTER.progression,
        ...(prev.progression || {}),
        boons: Array.isArray(prev.progression?.boons) ? prev.progression.boons : [],
        completedRewardClaims: Array.isArray(prev.progression?.completedRewardClaims) ? prev.progression.completedRewardClaims : [],
        pendingRewardChoices: Array.isArray(prev.progression?.pendingRewardChoices) ? prev.progression.pendingRewardChoices : [],
        completedObjectives: typeof prev.progression?.completedObjectives === 'object' && prev.progression.completedObjectives !== null ? prev.progression.completedObjectives : {},
        completedEndings: typeof prev.progression?.completedEndings === 'object' && prev.progression.completedEndings !== null ? prev.progression.completedEndings : {},
        levelHpBonus: (prev.progression?.levelHpBonus || 0) + hpAwarded
      };

      if (isFirstCompletion && activeAdventureId) {
        nextProgression.completedRewardClaims = [
          ...nextProgression.completedRewardClaims,
          `${activeAdventureId}:guaranteed`
        ];
      }

      let nextAttributes = { ...prev.attributes };
      let nextInventory = [...(prev.inventory || [])];

      // Fixed completion gifts, e.g. one Rite of Quiet Return for the abbey (A4).
      if (isFirstCompletion) {
        const gifts = getCompletionGifts(activeAdventureId);
        if (gifts.length > 0) {
          nextInventory = [...nextInventory, ...gifts];
          nextEvents.push(`Received for completing the adventure: ${gifts.join(', ')}.`);
        }
      }
      let nextStats = {
        ...prev.stats,
        level: nextLevel,
        maxHp: (prev.stats.maxHp || 10) + hpAwarded,
        hp: Math.min((prev.stats.maxHp || 10) + hpAwarded, (prev.stats.hp || 0) + hpAwarded)
      };

      const applyAttributeIncrease = (attributeId, cap) => {
        const current = nextAttributes[attributeId] || 1;
        if (current >= cap) return false;

        nextAttributes = {
          ...nextAttributes,
          [attributeId]: Math.min(cap, current + 1)
        };

        if (attributeId === 'vigor') {
          nextStats = {
            ...nextStats,
            maxHp: (nextStats.maxHp || 10) + 2,
            hp: (nextStats.hp || 0) + 2,
            maxFatigue: (nextStats.maxFatigue || 0) + 2.5,
            fatigue: (nextStats.fatigue || 0) + 2.5
          };
        }

        return true;
      };

      if (isFirstCompletion && activeAdventureId && rewardModel?.recommendedSpecialRewards?.length > 0) {
        const achievedIds = new Set([
          ...(nextProgression.completedObjectives[activeAdventureId] || []),
          ...(nextProgression.completedEndings[activeAdventureId] || [])
        ]);

        rewardModel.recommendedSpecialRewards.forEach(specialReward => {
          const claimId = `${activeAdventureId}:${specialReward.id}`;
          const isEarned = (specialReward.requires || []).some(id => achievedIds.has(id));
          const alreadyClaimed = nextProgression.completedRewardClaims.includes(claimId);
          if (!isEarned || alreadyClaimed) return;

          const itemOptions = specialReward.itemIds || [];
          const attributeOptions = specialReward.attributeOptions || [];

          if (specialReward.type === 'elemental_ability') {
            nextStats = {
              ...nextStats,
              elementalAbility: prev.element || 'air',
              elementalAbilityUsed: false
            };
            nextProgression.completedRewardClaims.push(claimId);
            nextProgression.boons = [...nextProgression.boons, specialReward.id];
          } else if (attributeOptions.length === 1) {
            const attributeId = attributeOptions[0];
            const cap = specialReward.cap || 5;
            applyAttributeIncrease(attributeId, cap);
            nextProgression.completedRewardClaims.push(claimId);
            nextProgression.boons = [...nextProgression.boons, specialReward.id];
          } else if (itemOptions.length === 1) {
            if (!nextInventory.some(item => item.toLowerCase() === itemOptions[0].toLowerCase())) {
              nextInventory.push(itemOptions[0]);
            }
            nextProgression.completedRewardClaims.push(claimId);
            nextProgression.boons = [...nextProgression.boons, specialReward.id];
          } else {
            nextProgression.pendingRewardChoices.push({
              adventureId: activeAdventureId,
              rewardId: specialReward.id,
              name: specialReward.name,
              type: specialReward.type,
              itemOptions,
              attributeOptions,
              cap: specialReward.cap || 5
            });
          }
        });
      }

      // The items the reached ending promises by name.
      if (isFirstCompletion) {
        const endingItems = endingItemsOwed(getAdventureById(activeAdventureId), nextProgression.completedEndings[activeAdventureId], nextInventory);
        if (endingItems.length > 0) {
          nextInventory = [...nextInventory, ...endingItems];
          nextEvents.push(`Received for how the adventure ended: ${endingItems.join(', ')}.`);
        }
      }

      // Parting boons for local adventure allies (Model A)
      let nextLocalEconomy = { ...(prev.localEconomy || {}) };
      let nextRelationships = { ...(nextLocalEconomy.relationships || {}) };
      const nextCompanionBoons = { ...(nextProgression.companionBoons || {}) };

      const currentCompanions = Array.isArray(prev.companions) ? prev.companions : [];
      if (currentCompanions.length > 0) {
        currentCompanions.forEach(compId => {
          const comp = getCompanionById(compId);
          const boon = comp?.partingBoon;
          if (boon) {
            if (boon.rewardItem && !nextInventory.some(item => (typeof item === 'string' ? item : item.name).toLowerCase() === boon.rewardItem.toLowerCase())) {
              nextInventory.push(boon.rewardItem);
            }
            if (boon.partingNarrative) {
              awardedPartingNarratives.push(`### Parting Gift: ${boon.partingTitle || comp.name}\n${boon.partingNarrative}`);
            }
            if (boon.animalBonus) {
              nextCompanionBoons.animalBonus = Math.max(nextCompanionBoons.animalBonus || 0, boon.animalBonus);
              nextEvents.push(`Gained permanent boon from ${comp.name}: +${boon.animalBonus} to Animal Rapport, Tracking, and Survival.`);
            }
            if (boon.localNpcSocialBonus) {
              nextCompanionBoons.localNpcSocialBonus = Math.max(nextCompanionBoons.localNpcSocialBonus || 0, boon.localNpcSocialBonus);
              nextEvents.push(`Gained permanent boon from ${comp.name}: +${boon.localNpcSocialBonus} to social checks with local NPCs.`);
            }
            if (boon.reputation) {
              const amount = boon.reputation.amount || 10;
              nextEvents.push(`Earned +${amount} local reputation with ${boon.reputation.faction} from ${comp.name}'s parting favor.`);
              if (Array.isArray(boon.reputation.merchants)) {
                boon.reputation.merchants.forEach(mName => {
                  // A favor improves STANDING; underworld merchants (e.g. Old
                  // Salk, in Kaelen's boon) count negative reputation as good.
                  const delta = getTrainerConfig(mName)?.evil ? -amount : amount;
                  nextRelationships[mName] = Math.max(-100, Math.min(100, (nextRelationships[mName] || 0) + delta));
                });
              }
            }
          }
        });
        nextLocalEconomy = { ...nextLocalEconomy, relationships: nextRelationships };
        nextProgression.companionBoons = nextCompanionBoons;
      }

      // Check if Earth shard was newly awakened and grants Granite Bastion Max HP
      const prevKeystoneMods = getKeystoneStatModifiers(prev);
      const postCharForKeystones = { ...prev, completed_adventures: nextCompletedAdventures, inventory: nextInventory };
      const nextKeystoneMods = getKeystoneStatModifiers(postCharForKeystones);
      const keystoneHpDelta = (nextKeystoneMods.maxHpBonus || 0) - (prevKeystoneMods.maxHpBonus || 0);
      if (keystoneHpDelta > 0) {
        nextStats = {
          ...nextStats,
          maxHp: (nextStats.maxHp || 10) + keystoneHpDelta,
          hp: Math.min((nextStats.maxHp || 10) + keystoneHpDelta, (nextStats.hp || 0) + keystoneHpDelta)
        };
        nextEvents.push(`Awakened Granite Bastion keystone resonance (+${keystoneHpDelta} Max HP).`);
      }

      // Confiscated gear is not handed back on completion. Gear never recovered
      // at the depot stays in its hold, for the quartermaster to release for a
      // fee (A9, utils/depotEngine.js).
      const settled = settleConfiscatedOnCompletion(prev, undefined, { adventureId: activeAdventureId, day: prev.stats?.day ?? 1 });
      const nextConfiscatedGear = settled.character.confiscatedGear || [];
      if (settled.lost.length > 0) {
        nextEvents.push(`Left behind in the supply depot and lost for good: ${settled.lost.join(', ')}.`);
      }
      if (settled.held.length > 0) {
        nextProgression.depotHold = settled.character.progression.depotHold;
        nextEvents.push(`Left behind in the supply depot; the quartermaster holds it for a fee: ${settled.held.join(', ')}.`);
      }

      // Synchronize Quest Log: mark all main quest steps complete and move completed adventure out of active_quests
      const finishedAdv = getAdventureById(activeAdventureId);
      const finishedAdvName = finishedAdv?.name || activeAdventureId;
      if (activeAdventureId && Array.isArray(finishedAdv?.questSteps) && finishedAdv.questSteps.length > 0) {
        nextProgression.completedQuestSteps = {
          ...(nextProgression.completedQuestSteps || {}),
          [activeAdventureId]: finishedAdv.questSteps.map(s => s.id),
        };
      }
      const completedNameSet = new Set(
        nextCompletedAdventures.flatMap(id => {
          const a = getAdventureById(id);
          return [id, a?.name].filter(Boolean).map(s => String(s).toLowerCase());
        })
      );
      let nextActiveQuests = [...(prev.active_quests || [])].filter(
        q => q && !completedNameSet.has(String(q).toLowerCase()) && q !== 'Explore the High Fantasy Realm' && q !== 'Embark on the High Fantasy Adventure'
      );
      let nextCompletedQuests = [...(prev.completed_quests || [])];
      if (finishedAdvName && !nextCompletedQuests.includes(finishedAdvName)) {
        nextCompletedQuests.push(finishedAdvName);
      }

      // Leaving with a loaned item still in the pack means keeping it.
      const completedChar = settleLoansOnLeave({
        ...prev,
        attributes: nextAttributes,
        inventory: nextInventory,
        confiscatedGear: nextConfiscatedGear,
        active_quests: nextActiveQuests,
        completed_quests: nextCompletedQuests,
        completed_adventures: nextCompletedAdventures,
        skillPoints: (prev.skillPoints || 0) + (isFirstCompletion ? skillPointsAwarded : 0),
        // Companions part ways here; remember who they were (data/peoples.js:
        // e.g. the goblin clans know Skritt traveled with you).
        progression: currentCompanions.length > 0
          ? { ...nextProgression, partedCompanions: [...new Set([...(nextProgression.partedCompanions || []), ...currentCompanions.map(c => c?.id || c)])] }
          : nextProgression,
        availableTrainings: nextTrainingSlots,
        trainingSlots: nextTrainingSlots,
        storyEvents: nextEvents,
        currency: isFirstCompletion ? addCopperToCurrency(prev.currency, baseCurrencyCp) : prev.currency,
        stats: nextStats,
        localEconomy: nextLocalEconomy,
        companions: []
      }, activeAdventureId);
      return rejoinPackAnimal(completedChar).character;
    });

    if (awardedPartingNarratives.length > 0) {
      setHistory(prev => [
        ...prev,
        {
          role: 'model',
          content: awardedPartingNarratives.join('\n\n'),
          checkDetails: null
        }
      ]);
    }

    // Reset tally & close screen
    setSkillTally({});
    setIsUpgradeScreenVisible(false);

    // The adventure is over: leave it. Previously activeAdventureId stayed set,
    // so "Play" re-entered the finished adventure with its stale suggested
    // actions. The pre-adventure backup is discarded too — it exists to undo a
    // forfeited run, and restoring it now would erase the rewards just paid.
    setActiveAdventureId(null);
    setCurrentLocation('');
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    storage.remove(`slot_${activeSlotIndex}_pre_adventure_character`);
  };

  const updateCharacterPortrait = (url, seed = null) => {
    setCharacter(prev => ({
      ...prev,
      portraitUrl: url,
      ...(seed !== null ? { portraitSeed: seed } : {})
    }));
  };

  /**
   * "Save & Exit" — SUSPEND the adventure and return to the menu.
   *
   * This previously cleared activeAdventureId, history, journal, location and
   * skillTally, which made it identical to quitting: on return the player could
   * pick a brand new adventure and everything they'd played was gone. It now
   * deliberately preserves the full session. Each of these values is already
   * persisted per slot by the storage effects above, so leaving them intact is
   * what allows the boot logic to drop the player straight back into `play`,
   * exactly where they left off.
   *
   * Ground items are intentionally left on the ground rather than swept into the
   * stronghold chest — the player is coming back to this room, and collecting
   * them here would both change the world state and risk duplicating items.
   */
  const exitAdventureSavingProgress = () => {
    // Only transient UI state is cleared; adventure state is kept.
    setWarningMessage(null);
    setApiError(null);
  };

  const quitActiveAdventure = () => {
    // Walking off a patrol is fleeing it, not forfeiting an adventure.
    if (isPatrolId(activeAdventureId)) {
      leavePatrol();
      return;
    }
    // Walking out of the arena is yielding the bout.
    if (isArenaId(activeAdventureId)) {
      leaveArena();
      return;
    }
    // Clear dropped items state for this slot
    if (activeAdventureId) {
      setDroppedItems(prev => {
        const next = { ...prev };
        delete next[activeAdventureId];
        return next;
      });
    }

    const preAdvChar = storage.get(`slot_${activeSlotIndex}_pre_adventure_character`);
    const preserveCurrentChar = character?.is_free_roaming || isUndead(character) || Boolean(character?.progression?.pendingGearRecovery);
    if (preAdvChar && !preserveCurrentChar) {
      setCharacter(preAdvChar);
    }
    if (preAdvChar) {
      storage.remove(`slot_${activeSlotIndex}_pre_adventure_character`);
    }
    setActiveAdventureId(null);
    setCurrentLocation('');
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setHistory([]);
    setJournal({ storySoFar: '', recentTurns: [] });
    setHandoffState(null);
    setSkillTally({});
    setWarningMessage(null);
    setApiError(null);
    setCharacter(prev => ({
      // A finished place is safe: a pack set down there leaves with the hero.
      ...(prev.is_free_roaming ? gatherPackFrom(prev, activeAdventureId).character : prev),
      is_free_roaming: false,
      companions: [],
      stats: {
        ...(prev.stats || {}),
        bleeding: null,
        bleedingTier: 0,
        statuses: (prev.stats?.statuses || []).filter(s => !/bleed/i.test(s?.name || '')),
      },
    }));
  };

  /**
   * Set out on a Road Patrol: a short GM-run scene on the play screen. Unlike
   * an adventure start nothing is refilled or backed up, and gear is only put
   * on where the hero wears nothing (armFromPack); the
   * fatigue cost is paid now and the rest when it ends (utils/patrolEngine.js).
   */
  const startPatrol = (encounterId, regionId = null) => {
    if (activeAdventureId || !canBeginPatrol(character)) return false;
    const patrolId = patrolIdFor(encounterId, character.stats?.level || 1);
    const adventure = getAdventureById(patrolId);
    if (!adventure) return false;
    const hunted = character.progression?.pendingGearRecovery?.patrolEncounterId === encounterId;

    // Draw once in the event, not in an updater React may replay.
    const choices = selectPatrolChoices(encounterId);
    setCharacter(prev => armFromPack(beginPatrol(prev, encounterId, choices, regionId)));
    setActiveAdventureId(patrolId);
    setActiveGmId(chosenGmId);
    setCurrentLocation(adventure.settings[0]);
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setHistory([{
      role: 'model',
      content: `${adventure.startingPrompt}${hunted ? `\n\n*You know that silhouette. ${adventure.npcs[0].name} is the one who left you for dead on this road, and your gear is still with them.*` : ''}\n\n*What do you do?*`,
      imagePrompt: null,
      imageUrl: null,
      checkDetails: null,
    }]);
    setJournal({ storySoFar: 'A patrol on the roads between adventures.', recentTurns: [] });
    setHandoffState(null);
    setSkillTally({});
    setWarningMessage(null);
    setApiError(null);
    return true;
  };

  /**
   * Leave a patrol for the map. If it never ended (the player walked away),
   * that is an escape: no spoils, and if a fight was on they run you down.
   */
  const leavePatrol = () => {
    if (!isPatrolId(activeAdventureId)) return;
    if (character.progression?.activePatrol) {
      const pursuitDamage = activeEnemy
        ? Math.max(1, Math.round((character.stats?.maxHp || 10) * FLEE_PURSUIT_FRACTION))
        : 0;
      setCharacter(prev => {
        const finished = applyPatrolFinish(prev, { outcome: 'escaped', loot: null, pursuitDamage }).character;
        const afterPack = forfeitDroppedPack(finished).character;
        return rejoinPackAnimal(afterPack).character;
      });
    } else {
      setCharacter(prev => {
        const afterPack = prev.progression?.droppedPack?.adventureId === activeAdventureId
          ? forfeitDroppedPack(prev).character
          : prev;
        return rejoinPackAnimal(afterPack).character;
      });
    }
    setDroppedItems(prev => {
      const next = { ...prev };
      delete next[activeAdventureId];
      return next;
    });
    setActiveAdventureId(null);
    setCurrentLocation('');
    setHistory([]);
    setJournal({ storySoFar: '', recentTurns: [] });
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setSkillTally({});
    setApiError(null);
  };

  /**
   * Enter an arena bout (A16): pays the fee and fatigue, then plays on the
   * play screen like a patrol. Nothing is refilled (utils/arenaEngine.js).
   */
  const startArenaBout = (bracketId) => {
    if (activeAdventureId || !canEnterArena(character, bracketId)) return false;
    const arenaId = arenaIdFor(bracketId);
    const adventure = getAdventureById(arenaId);
    if (!adventure) return false;

    setCharacter(prev => armFromPack(beginArenaBout(prev, bracketId)));
    setActiveAdventureId(arenaId);
    setActiveGmId(chosenGmId);
    setCurrentLocation(adventure.settings[0]);
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setHistory([{
      role: 'model',
      content: `${adventure.startingPrompt}\n\n*What do you do?*`,
      imagePrompt: null,
      imageUrl: null,
      checkDetails: null,
    }]);
    setJournal({ storySoFar: 'A bout in the Iron Colosseum arena.', recentTurns: [] });
    setHandoffState(null);
    setSkillTally({});
    setWarningMessage(null);
    setApiError(null);
    return true;
  };

  /** Leave the arena for the map. A bout still running is yielded: a loss. */
  const leaveArena = () => {
    if (!isArenaId(activeAdventureId)) return;
    if (character.progression?.activeArena) {
      setCharacter(prev => finishArenaBout(prev, { outcome: 'defeat' }));
    }
    setActiveAdventureId(null);
    setCurrentLocation('');
    setHistory([]);
    setJournal({ storySoFar: '', recentTurns: [] });
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setSkillTally({});
    setApiError(null);
  };

  /**
   * Pay the depot quartermaster for gear held since an adventure (A9). Clears
   * a hold that has been sold off. Returns the result for the caller to report.
   */
  const reclaimDepotGear = () => {
    if (activeAdventureId) return null;
    const result = reclaimDepotHold(character);
    if (result.character !== character) setCharacter(result.character);
    return result;
  };

  // Arena bouts are to yield: dropping to 0 HP loses the bout instead of
  // dying. Watches HP itself so every damage path is covered.
  useEffect(() => {
    if (!isArenaId(activeAdventureId) || !character.progression?.activeArena) return;
    if ((character.stats?.hp ?? 1) > 0) return;
    const finished = finishArenaBout(character, { outcome: 'defeat' });
    setCharacter(finished);
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setApiError(null);
    setHistory(prev => [...prev, {
      role: 'model',
      content: `*You go down hard on the sand. The arena master's staff slams between you and your opponent: the bout is over.*\n\n${describeArenaResult(finished, finished.progression.lastArenaResult)}`,
      checkDetails: null,
    }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.stats?.hp, activeAdventureId]);

  const startAdventure = (adventureId, gmId, startingPrompt, isFreeRoam = false) => {
    setActiveAdventureId(adventureId);
    // The player's own GM choice wins over the adventure's legacy suggestedGm.
    setActiveGmId(character?.preferredGm ? chosenGmId : getGm(gmId).id);
    storage.set(`slot_${activeSlotIndex}_pre_adventure_character`, character);
    
    const adventure = ADVENTURES_LIST.find(a => a.id === adventureId);
    const rewardModel = getAdventureRewardModel(adventureId);
    const startLocation = adventure?.settings?.[0] || '';
    setCurrentLocation(startLocation);
    // Clear any leftover combat state or patrol toast from a prior patrol or forfeited adventure.
    setActiveEnemy(null);
    setCombatStance(null);
    setCounterOpportunities(null);
    setEnemyAttacksQueue([]);
    setLastRoleplayEvent(null);
    if (!isFreeRoam) {
      setDiceRollLog([]);
      storage.remove(`slot_${activeSlotIndex}_dice_roll_log`);
      hydratedDiceSlotsRef.current.clear();
    }

    setCharacter(prev => {
      const { day: startDay, hour: startHour } = getAdventureStartClock(prev.stats, adventure);
      const vigor = prev.attributes?.vigor || 1;
      const drawingRank = prev.skills?.arcane_drawing || 0;
      const communionRank = prev.skills?.divine_communion || 0;
      const keystoneMods = getKeystoneStatModifiers(prev);

      const expectedMaxFatigue = 12.5 + 2.5 * vigor + (keystoneMods.maxFatigueBonus || 0);
      const expectedMaxArcane = drawingRank * 3 + (keystoneMods.maxArcaneSpBonus || 0);
      const expectedMaxDivine = communionRank * 3 + (keystoneMods.maxDivineSpBonus || 0);

      const emptyEquipment = {
        head: null, neck: null, body: null, legs: null, feet: null, hands: null,
        hand_right: null, hand_left: null, ring_left: null, ring_right: null,
        backpack: null, hip_left: null, hip_right: null,
        hip_left_sheathed: null, hip_right_sheathed: null
      };

      // Synchronize Quest Log with active adventure name (strip completed quests and skip re-adding in free-roam)
      const adventureName = adventure?.name || adventureId;
      const completedKeys = new Set();
      (prev.completed_adventures || []).forEach(cId => {
        if (!cId) return;
        completedKeys.add(String(cId).trim().toLowerCase());
        const advObj = getAdventureById(cId);
        if (advObj?.name) completedKeys.add(advObj.name.trim().toLowerCase());
      });
      const prevActiveQuests = (prev.active_quests || []).filter(q => {
        if (!q || q === 'Explore the High Fantasy Realm' || q === 'Embark on the High Fantasy Adventure') return false;
        return !completedKeys.has(String(q).trim().toLowerCase());
      });
      const nextActiveQuests = isFreeRoam || prevActiveQuests.includes(adventureName)
        ? prevActiveQuests
        : [...prevActiveQuests, adventureName];

      // Captivity adventures (e.g. Saltblood Mines) strip the player of all gear on
      // start. It is held in `confiscatedGear` and recovered ONLY by reaching the
      // depot (utils/depotEngine.js). Free-roam returns are not captivity, so
      // they never strip again — previously revisiting Saltblood took everything.
      if (shouldConfiscateOnEntry(adventure, isFreeRoam)) {
        // Equipped items already live in `prev.inventory`. Count occurrences so we
        // never duplicate equipped items while still preserving genuine multiples (e.g. 2 Daggers).
        const invList = [...(prev.inventory || [])];
        const invCounts = new Map();
        invList.forEach(item => invCounts.set(item, (invCounts.get(item) || 0) + 1));
        const equipCounts = new Map();
        Object.values(prev.equipment || {}).filter(Boolean).forEach(item => {
          equipCounts.set(item, (equipCounts.get(item) || 0) + 1);
        });
        const stashed = [...invList];
        for (const [eqItem, eqCount] of equipCounts.entries()) {
          const alreadyInInv = invCounts.get(eqItem) || 0;
          for (let extra = alreadyInInv; extra < eqCount; extra++) {
            stashed.push(eqItem);
          }
        }
        const prevGp = prev.currency?.gp ?? prev.currency?.gold ?? 0;
        const prevSp = prev.currency?.sp || 0;
        const prevCp = prev.currency?.cp || 0;
        const hasPurse = prevGp > 0 || prevSp > 0 || prevCp > 0;
        return {
          ...prev,
          inventory: [],
          equipment: emptyEquipment,
          currency: {
            ...(prev.currency || {}),
            gp: 0,
            sp: 0,
            cp: 0,
            gold: 0,
          },
          confiscatedGear: [...(prev.confiscatedGear || []), ...stashed],
          progression: {
            ...(prev.progression || {}),
            confiscatedGold: hasPurse
              ? { gp: prevGp, sp: prevSp, cp: prevCp, gold: prevGp }
              : (prev.progression?.confiscatedGold || null),
          },
          active_quests: nextActiveQuests,
          is_free_roaming: isFreeRoam,
          companions: [],
          stats: {
            ...prev.stats,
            day: startDay,
            hour: startHour,
            fatigue: expectedMaxFatigue,
            maxFatigue: expectedMaxFatigue,
            arcaneSP: expectedMaxArcane,
            maxArcaneSP: expectedMaxArcane,
            divineSP: expectedMaxDivine,
            maxDivineSP: expectedMaxDivine
          }
        };
      }

      const nextProgression = {
        ...DEFAULT_CHARACTER.progression,
        ...(prev.progression || {}),
        completedRewardClaims: Array.isArray(prev.progression?.completedRewardClaims) ? prev.progression.completedRewardClaims : [],
        boons: Array.isArray(prev.progression?.boons) ? prev.progression.boons : []
      };
      const openingItems = [];
      const openingBoons = [];
      if (!isFreeRoam) {
        (rewardModel?.openingRewards || []).forEach(openingReward => {
          const claimId = `${adventureId}:${openingReward.id}`;
          if (nextProgression.completedRewardClaims.includes(claimId)) return;

          (openingReward.itemIds || []).forEach(itemName => openingItems.push(itemName));
          openingBoons.push(openingReward.id);
          nextProgression.completedRewardClaims = [
            ...nextProgression.completedRewardClaims,
            claimId
          ];
        });
      }

      const nextInventory = [...(prev.inventory || [])];
      openingItems.forEach(itemName => {
        if (!nextInventory.some(item => item.toLowerCase() === itemName.toLowerCase())) {
          nextInventory.push(itemName);
        }
      });
      if (openingBoons.length > 0) {
        nextProgression.boons = [...nextProgression.boons, ...openingBoons];
      }

      const nextEquipment = questGear(prev.equipment, nextInventory, emptyEquipment);

      return {
        ...prev,
        inventory: nextInventory,
        equipment: nextEquipment,
        progression: nextProgression,
        active_quests: nextActiveQuests,
        storyEvents: openingBoons.length > 0
          ? [...(prev.storyEvents || []), `Opening Reward Claimed: ${openingItems.join(', ')}`]
          : prev.storyEvents,
        is_free_roaming: isFreeRoam,
        companions: [],
        stats: {
          ...prev.stats,
          day: startDay,
          hour: startHour,
          fatigue: expectedMaxFatigue,
          maxFatigue: expectedMaxFatigue,
          arcaneSP: expectedMaxArcane,
          maxArcaneSP: expectedMaxArcane,
          divineSP: expectedMaxDivine,
          maxDivineSP: expectedMaxDivine
        }
      };
    });

    const startMsg = {
      role: 'model',
      content: startingPrompt,
      imagePrompt: null,
      imageUrl: null,
      checkDetails: null
    };
    setHistory([startMsg]);
    setJournal({ storySoFar: 'The saga begins.', recentTurns: [] });
    setHandoffState(null);
    setSkillTally({});
    setWarningMessage(null);
    setApiError(null);
  };

  const retryLastAction = async () => {
    if (isLoading || !lastActionParams?.retry) return;
    const snapshot = lastActionParams.snapshot;
    if (!snapshot || snapshot.character !== character || snapshot.activeAdventureId !== activeAdventureId
      || snapshot.activeSlotIndex !== activeSlotIndex) return;
    await lastActionParams.retry();
  };

  const resetGame = () => {
    const keysToWipe = [
      'character', 'active_gm_id', 'gm_energies', 'history',
      'journal', 'handoff_state', 'skill_tally', 'active_adventure_id',
      'safety_state', 'next_roll_modifier', 'pre_adventure_character', 'last_check',
      'active_enemy', 'counter_opportunities', 'combat_stance',
      'npc_memory', 'region_memory', 'adventure_summaries', 'dice_roll_log'
    ];
    keysToWipe.forEach(k => {
      storage.remove(`slot_${activeSlotIndex}_${k}`);
    });

    setCharacter(DEFAULT_CHARACTER);
    setActiveGmId(null);
    setHistory([]);
    setJournal({ storySoFar: '', recentTurns: [] });
    setSkillTally({});
    setWarningMessage(null);
    setIsUpgradeScreenVisible(false);
    setApiError(null);
    setActiveAdventureId(null);
    setSafetyState(DEFAULT_SAFETY_STATE);
    setNextRollModifier(0);
    setDiceRollLog([]);
    setLastRoleplayEvent(null);
    setLastActionParams(null);
    setActiveEnemy(null);
    setCounterOpportunities(null);
    setCombatStance(null);
    setNpcMemory({});
    setRegionMemory({});
    setAdventureSummaries({});
  };

  const eatRation = () => {
    setCharacter(prev => {
      const { hasRations, updatedInventory } = consumeRationFromInventory(prev.inventory);
      if (hasRations) {
        const currentFatigue = prev.stats.fatigue !== undefined ? prev.stats.fatigue : prev.stats.maxFatigue;
        const nextFatigue = Math.min(prev.stats.maxFatigue || 15, currentFatigue + 4);
        return {
          ...prev,
          inventory: updatedInventory,
          daysWithoutFood: 0,
          stats: {
            ...prev.stats,
            fatigue: nextFatigue
          }
        };
      }
      return prev;
    });
  };

  const restCharacter = (companionDutyId = null) => {
    if (isLoading || activeEnemy || enemyAttacksQueue.length || character.stats.hp <= 0) return;
    const rested = resolveRest(character);
    let nextChar = rested.character;
    let dutyMessage = '';
    if (companionDutyId) {
      const dutyResult = applyCompanionCampfireDuty(nextChar, companionDutyId);
      nextChar = dutyResult.character;
      dutyMessage = dutyResult.message;
    }
    setLastActionParams(null);
    setCharacter(nextChar);
    const fullMessage = dutyMessage ? `${rested.message}\n\n${dutyMessage}` : rested.message;
    setHistory(prev => [...prev, { role: 'model', content: fullMessage, checkDetails: null }]);
  };

  const convertSP = (direction) => {
    setCharacter(prev => {
      const stats = { ...prev.stats };
      if (direction === 'arcane_to_divine') {
        if ((stats.arcaneSP || 0) >= 3) {
          stats.arcaneSP = (stats.arcaneSP || 0) - 3;
          stats.divineSP = Math.min(stats.maxDivineSP || 0, (stats.divineSP || 0) + 1);
        }
      } else if (direction === 'divine_to_arcane') {
        if ((stats.divineSP || 0) >= 3) {
          stats.divineSP = (stats.divineSP || 0) - 3;
          stats.arcaneSP = Math.min(stats.maxArcaneSP || 0, (stats.arcaneSP || 0) + 1);
        }
      }
      return { ...prev, stats };
    });
  };

  const equipItem = (itemName, slotName) => {
    setCharacter(prev => {
      if (!prev.inventory.includes(itemName)) return prev;

      const details = getItemDetails(itemName);
      if (!details.slot) return prev;

      // Validate matching slot
      let isValidSlot = false;
      if (details.slot === 'head' && slotName === 'head') isValidSlot = true;
      else if (details.slot === 'neck' && slotName === 'neck') isValidSlot = true;
      else if (details.slot === 'body' && slotName === 'body') isValidSlot = true;
      else if (details.slot === 'legs' && slotName === 'legs') isValidSlot = true;
      else if (details.slot === 'feet' && slotName === 'feet') isValidSlot = true;
      else if (details.slot === 'hands' && slotName === 'hands') isValidSlot = true; // gloves
      else if (details.slot === 'backpack' && slotName === 'backpack') isValidSlot = true;
      else if (details.slot === 'hand' && (slotName === 'hand_right' || slotName === 'hand_left')) isValidSlot = true;
      else if (details.slot === 'ring' && (slotName === 'ring_left' || slotName === 'ring_right')) isValidSlot = true;
      else if (details.slot === 'hip' && (slotName === 'hip_left' || slotName === 'hip_right')) isValidSlot = true;
      else if (slotName === 'hip_left_sheathed') {
        isValidSlot = prev.equipment?.hip_left === 'Weapon Sheath' &&
                      details.slot === 'hand' &&
                      (details.subslot === 'small' || details.subslot === 'medium');
      } else if (slotName === 'hip_right_sheathed') {
        isValidSlot = prev.equipment?.hip_right === 'Weapon Sheath' &&
                      details.slot === 'hand' &&
                      (details.subslot === 'small' || details.subslot === 'medium');
      }

      if (!isValidSlot) return prev;

      const nextEquipment = { ...prev.equipment };

      // Ensure we don't exceed the number of copies of the item we actually have in inventory
      const countInInventory = prev.inventory.filter(i => i === itemName).length;
      const countEquippedInOtherSlots = Object.entries(nextEquipment)
        .filter(([s, name]) => s !== slotName && name === itemName)
        .length;

      if (countEquippedInOtherSlots >= countInInventory) {
        // Find one slot containing this item and clear it
        const slotToClear = Object.entries(nextEquipment)
          .find(([s, name]) => s !== slotName && name === itemName)?.[0];
        if (slotToClear) {
          nextEquipment[slotToClear] = null;
        }
      }

      return {
        ...prev,
        equipment: wearItem(nextEquipment, slotName, itemName)
      };
    });
  };

  const unequipItem = (slotName) => {
    setCharacter(prev => {
      const nextEquipment = { ...prev.equipment };
      nextEquipment[slotName] = null;

      // Cascade sheathing rule
      if (slotName === 'hip_left') {
        nextEquipment.hip_left_sheathed = null;
      }
      if (slotName === 'hip_right') {
        nextEquipment.hip_right_sheathed = null;
      }

      return {
        ...prev,
        equipment: nextEquipment
      };
    });
  };

  const dropItem = (itemName) => {
    setCharacter(prev => {
      const idx = prev.inventory.indexOf(itemName);
      if (idx === -1) return prev;

      const nextInventory = [...prev.inventory];
      nextInventory.splice(idx, 1);

      const nextEquipment = { ...prev.equipment };
      const countInInventory = nextInventory.filter(i => i === itemName).length;
      const countEquipped = Object.values(nextEquipment).filter(name => name === itemName).length;

      if (countEquipped > countInInventory) {
        // Unequip one copy of the item
        const slotToClear = Object.entries(nextEquipment).find(([, name]) => name === itemName)?.[0];
        if (slotToClear) {
          nextEquipment[slotToClear] = null;
          if (slotToClear === 'hip_left') nextEquipment.hip_left_sheathed = null;
          if (slotToClear === 'hip_right') nextEquipment.hip_right_sheathed = null;
        }
      }

      // Add to dropped items for the current active room/location
      if (activeAdventureId) {
        const activeAdventure = getAdventureById(activeAdventureId);
        const loc = currentLocation || activeAdventure?.settings?.[0] || 'Unknown';
        setDroppedItems(prevDrops => {
          const advDrops = prevDrops[activeAdventureId] || {};
          const roomDrops = advDrops[loc] || [];
          return {
            ...prevDrops,
            [activeAdventureId]: {
              ...advDrops,
              [loc]: [...roomDrops, itemName]
            }
          };
        });
      }

      return {
        ...prev,
        inventory: nextInventory,
        equipment: nextEquipment
      };
    });
  };

  const pickUpItem = (itemName) => {
    if (!activeAdventureId) return;
    const activeAdventure = getAdventureById(activeAdventureId);
    const loc = currentLocation || activeAdventure?.settings?.[0] || 'Unknown';

    setDroppedItems(prevDrops => {
      const advDrops = prevDrops[activeAdventureId] || {};
      const roomDrops = advDrops[loc] || [];
      const itemIdx = roomDrops.indexOf(itemName);
      if (itemIdx === -1) return prevDrops;

      const nextRoomDrops = [...roomDrops];
      nextRoomDrops.splice(itemIdx, 1);

      setCharacter(prev => {
        return {
          ...prev,
          inventory: [...prev.inventory, itemName]
        };
      });

      return {
        ...prevDrops,
        [activeAdventureId]: {
          ...advDrops,
          [loc]: nextRoomDrops
        }
      };
    });
  };

  // Tactical Drop Pack: sets down backpack + all unequipped carried items to
  // immediately shed encumbrance. Free (0 turns) when prepared; costs 1 turn
  // when surprised mid-fight so the attacker can react.
  const dropPack = ({ surprised = false, apiKey = '', sandboxMode = false } = {}) => {
    if (!activeAdventureId) return false;
    const activeAdventure = getAdventureById(activeAdventureId);
    const loc = currentLocation || activeAdventure?.settings?.[0] || 'Unknown';
    const { character: nextChar, dropped } = dropCharacterPack(character, {
      adventureId: activeAdventureId,
      location: loc,
    });
    if (!dropped) return false;
    setCharacter(nextChar);
    const totalCount = (dropped.backpack ? 1 : 0) + dropped.items.length;
    setHistory(prev => [
      ...prev,
      {
        role: 'model',
        content: `[Pack Dropped: You set down ${dropped.backpack || 'your carried supplies'} (${totalCount} item${totalCount === 1 ? '' : 's'}) in ${loc}. You are now unburdened—remember to pick it up before leaving or fleeing!]`,
        checkDetails: null,
      },
    ]);
    if (surprised) {
      sendPlayerAction(
        'You quickly shrug off your heavy pack onto the ground to fight unburdened.',
        apiKey,
        sandboxMode,
        null,
        'novice',
        0
      );
    }
    return true;
  };

  const pickUpPack = () => {
    if (!activeAdventureId) return false;
    const activeAdventure = getAdventureById(activeAdventureId);
    const loc = currentLocation || activeAdventure?.settings?.[0] || 'Unknown';
    const { character: nextChar, recovered } = pickUpCharacterPack(character, {
      adventureId: activeAdventureId,
      location: loc,
    });
    if (!recovered) return false;
    setCharacter(nextChar);
    const totalCount = (recovered.backpack ? 1 : 0) + recovered.items.length;
    setHistory(prev => [
      ...prev,
      {
        role: 'model',
        content: `[Pack Recovered: You sling ${recovered.backpack || 'your supplies'} (${totalCount} item${totalCount === 1 ? '' : 's'}) back onto your shoulders.]`,
        checkDetails: null,
      },
    ]);
    return true;
  };

  // Pack Animal bolts to safety whenever combat starts
  useEffect(() => {
    if (!activeEnemy) return;
    if (character?.progression?.packAnimal?.status !== 'following') return;
    const { fled, animal, character: nextChar } = fleePackAnimalOnCombat(character);
    if (!fled) return;
    setCharacter(nextChar);
    const bagCount = animal.saddlebags?.length || 0;
    setHistory(prev => [
      ...prev,
      {
        role: 'model',
        content: `[Pack Animal: ${animal.icon || '🫏'} Your ${animal.name} bolts from the clash to safety${bagCount ? ` with ${bagCount} item${bagCount === 1 ? '' : 's'} in its saddlebags` : ''}! It will rejoin you at the end of the adventure or back in town.]`,
        checkDetails: null,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEnemy]);

  const loadSaddlebagItem = (itemName) => {
    const res = loadToSaddlebag(character, itemName);
    if (!res.ok) return false;
    setCharacter(res.character);
    return true;
  };

  const unloadSaddlebagItem = (bagIndex) => {
    const res = unloadFromSaddlebag(character, bagIndex);
    if (!res.ok) return false;
    setCharacter(res.character);
    return true;
  };

  const toggleEquip = (itemName) => {
    const details = getItemDetails(itemName);
    const slot = details.slot;
    if (!slot) return;

    setCharacter(prev => {
      const nextEquipment = { ...prev.equipment };
      // Find if this item is currently equipped in ANY slot
      const equippedSlot = Object.entries(nextEquipment).find(([, name]) => name === itemName)?.[0];
      
      if (equippedSlot) {
        // Unequip it
        nextEquipment[equippedSlot] = null;
        if (equippedSlot === 'hip_left') nextEquipment.hip_left_sheathed = null;
        if (equippedSlot === 'hip_right') nextEquipment.hip_right_sheathed = null;
      } else {
        // Try to auto-equip it to a valid slot
        let slotName;
        if (slot === 'hand') {
          if (needsBothHands(itemName)) {
            slotName = 'hand_right';
          } else if (needsBothHands(nextEquipment.hand_right) || needsBothHands(nextEquipment.hand_left)) {
            // Neither hand is free: a shield goes to the shield arm, a weapon to the main hand.
            slotName = /shield|buckler/i.test(itemName) ? 'hand_left' : 'hand_right';
          } else {
            slotName = !nextEquipment.hand_right ? 'hand_right' : (!nextEquipment.hand_left ? 'hand_left' : 'hand_right');
          }
        } else if (slot === 'ring') {
          slotName = !nextEquipment.ring_left ? 'ring_left' : (!nextEquipment.ring_right ? 'ring_right' : 'ring_left');
        } else if (slot === 'hip') {
          slotName = !nextEquipment.hip_left ? 'hip_left' : (!nextEquipment.hip_right ? 'hip_right' : 'hip_left');
        } else {
          slotName = slot;
        }

        if (slotName) {
          Object.assign(nextEquipment, wearItem(nextEquipment, slotName, itemName));
        }
      }

      return {
        ...prev,
        equipment: nextEquipment
      };
    });
  };

  // Combat invariant: if activeEnemy is dead (<= 0 HP) or missing, never leave
  // a 0-HP combat banner or orphaned incoming-attack defense lock on screen.
  useEffect(() => {
    if (activeEnemy && typeof activeEnemy.hp === 'number' && activeEnemy.hp <= 0) {
      setActiveEnemy(null);
      setCombatStance(null);
      setCounterOpportunities(null);
      setEnemyAttacksQueue([]);
    } else if (!activeEnemy && (enemyAttacksQueue.length > 0 || counterOpportunities)) {
      setEnemyAttacksQueue([]);
      setCounterOpportunities(null);
    }
  }, [activeEnemy, enemyAttacksQueue.length, counterOpportunities]);

  const resolveEnemyAttack = (defenseSkillId, attackIndex) => {
    const enemyAttack = enemyAttacksQueue[attackIndex];
    if (!enemyAttack) return;
    if (!activeEnemy || (typeof activeEnemy.hp === 'number' && activeEnemy.hp <= 0)) {
      setEnemyAttacksQueue([]);
      setCounterOpportunities(null);
      return;
    }

    // How the GM writes the foe's name tells whether it is a person (withArticle).
    const lastGmText = history.filter(m => m.role === 'model' && !/^\*You brace yourself/.test(m.content)).slice(-6).map(m => m.content).join('\n');

    // Caught in the Gladiator Net (utils/conditions.js): the foe can only
    // struggle free, so its attack never comes.
    if (cannotAttack(activeEnemy?.conditions)) {
      setEnemyAttacksQueue(enemyAttacksQueue.filter((_, idx) => idx !== attackIndex));
      setHistory(prev => [...prev, {
        role: 'model',
        content: `*${activeEnemy.name} thrashes against the net instead of striking.*\n\n[Condition: ${activeEnemy.name} is entangled and cannot attack; ${enemyAttack.name} does not happen.]`,
        checkDetails: null,
      }]);
      return;
    }

    if (activeEnemy?.statuses?.poisoned) {
      const poisonMissed = Math.random() < 0.25;
      const nextQueue = enemyAttacksQueue.filter((_, idx) => idx !== attackIndex);
      setEnemyAttacksQueue(nextQueue);
      setActiveEnemy(prev => ({ ...prev, statuses: { ...(prev?.statuses || {}), poisoned: false } }));

      if (poisonMissed) {
        const newLogMsg = {
          role: 'model',
          content: `*The poison in ${activeEnemy.name}'s veins takes hold. The attack falters before it lands.*\n\n[Reward Item Effect: Poison from Glass Thorn Dagger caused ${enemyAttack.name} to miss. The poison has been consumed.]`,
          checkDetails: null
        };
        setHistory(prev => [...prev, newLogMsg]);
        return;
      }
    }

    // The UI and engine must agree whether a held item permits block/parry.
    const { weaponName, shieldName } = getEquippedDefenseGear(character.equipment);

    if (defenseSkillId === 'blocking' && !weaponName && !shieldName) {
      setApiError("You cannot block without a weapon or shield equipped! Please choose Acrobatics to dodge.");
      return;
    }

    // Resist (Ward): mental and magical attacks the GM marks "vs Will" are met
    // with Willpower + Empathy plus spiritual training, not a dodge or a block.
    const isWard = defenseSkillId === 'ward';
    const skill = isWard
      ? { id: 'ward', primary: 'willpower', secondary: 'empathy' }
      : SKILLS_LIST.find(s => s.id === defenseSkillId);
    if (!skill) return;

    const primaryScore = character.attributes[skill.primary] || 1;
    const secondaryScore = character.attributes[skill.secondary] || 1;
    const skillRanks = isWard
      ? Math.max(character.skills.divine_communion || 0, character.skills.arcane_drawing || 0)
      : (character.skills[defenseSkillId] || 0);

    const primaryRoll = rollAttributePrimary(primaryScore);
    const secondaryRoll = rollAttributeSecondary(secondaryScore);
    const skillRoll = rollSkillRanks(skillRanks);

    // Defense penalty
    const defenseCount = character.stats.defenseCount || 0;
    const defensePenalty = defenseCount * -2;

    // Modifiers
    const attackDamageType = (enemyAttack.damageType || '').toLowerCase();
    let shieldMagicBonus = (defenseSkillId === 'blocking') ? getMagicBonus(shieldName) : 0;
    if (defenseSkillId === 'blocking' && shieldName?.toLowerCase().includes('flame-ward shield +2') && !/(fire|heat|flame|elemental)/.test(attackDamageType)) {
      shieldMagicBonus = 1;
    }

    const armorName = character.equipment?.body;
    const armorType = getArmorType(armorName);
    // Helmets, leggings, boots and gloves (data/gearStats.js getArmorPieces).
    const armorPieces = getArmorPieces(character.equipment);
    let armorCheckPenalty = 0;
    if (defenseSkillId === 'acrobatics') {
      if (armorType === 'medium') armorCheckPenalty = -1;
      else if (armorType === 'heavy') armorCheckPenalty = -2;
      armorCheckPenalty += armorPieces.dodgePenalty;
    }
    // A heavy load slows a dodge or a block the same way it slows a skill check.
    const loadPenalty = isWard ? 0 : (calculateWeightAndVolume(character).rollModifier || 0);

    const starvationPenalty = character.daysWithoutFood || 0;
    const localFatigue = character.stats.fatigue !== undefined ? character.stats.fatigue : character.stats.maxFatigue;
    const isExhausted = localFatigue < 0;
    const exhaustionPenalty = isExhausted ? Math.floor(Math.abs(localFatigue) * 2) : 0;

    let stanceBonus = 0;
    if (combatStance === 'block') {
      stanceBonus = (defenseSkillId === 'blocking') ? 4 : 2;
    } else if (combatStance === 'arcane_block') {
      stanceBonus = (defenseSkillId === 'blocking') ? 6 : 4;
    } else if (combatStance === 'divine_block') {
      stanceBonus = (defenseSkillId === 'blocking') ? 6 : 4;
    }

    const keystoneMods = getKeystoneStatModifiers(character);
    const keystoneDodgeBonus = (defenseSkillId === 'dodge' || defenseSkillId === 'acrobatics') ? (keystoneMods.dodgeBonus || 0) : 0;
    // Fighting-style matchup: the attacker's style comes from the weapon the GM
    // named for this attack, else the enemy's gear (data/gearStats.js).
    const attackerStyleFromWeapon = enemyAttack.weapon ? inferFightingStyle(enemyAttack.weapon) : 'none';
    const attackerStyle = attackerStyleFromWeapon !== 'none' ? attackerStyleFromWeapon : (activeEnemy?.style || 'none');
    const matchup = isWard
      ? { rollBonus: 0, shieldFactor: 1, canParry: false, notes: [] }
      : getMatchupModifiers(
        attackerStyle,
        getPlayerFightingStyle(character.equipment, 'melee'),
        defenseSkillId === 'blocking' ? 'block' : 'dodge',
        defenseSkillId === 'blocking' && !!shieldName
      );
    // A shield makes a block more likely to succeed (data/gearStats.js).
    const shieldRollBonus = (defenseSkillId === 'blocking')
      ? Math.floor(getShieldRollBonus(shieldName) * matchup.shieldFactor) + armorPieces.blockPenalty
      : 0;
    // Spear reach: the first defense each round is easier, the foe has to close.
    const reachBonus = !isWard && defenseCount === 0 ? (getWeaponType(weaponName)?.reach || 0) : 0;
    if (reachBonus) matchup.notes.push(`Reach: +${reachBonus} on the first defense this round`);
    // Conditions (utils/conditions.js): the player's own slow the defence (Resist
    // uses its own column); the attacker's slow its attack.
    const playerConds = character.stats.statuses || [];
    const playerCondField = isWard ? 'resist' : 'defence';
    const playerCondMod = conditionMods(playerConds)[playerCondField];
    if (playerCondMod) matchup.notes.push(`You are ${conditionText(playerConds, playerCondField)}`);
    const enemyCondAttack = conditionMods(activeEnemy?.conditions).attack;
    if (enemyCondAttack) matchup.notes.push(`${activeEnemy.name} is ${conditionText(activeEnemy.conditions, 'attack')} to attack`);
    const totalDefModifier = defensePenalty - starvationPenalty - exhaustionPenalty + shieldMagicBonus + shieldRollBonus + matchup.rollBonus + armorCheckPenalty + stanceBonus + keystoneDodgeBonus + loadPenalty + reachBonus + playerCondMod;

    // Bend Luck (utils/luck.js): roll the defence dice again, keep the better.
    const defenceLuck = isLuckArmed(character)
      ? bendRoll(primaryRoll + secondaryRoll + skillRoll, () => rollAttributePrimary(primaryScore) + rollAttributeSecondary(secondaryScore) + rollSkillRanks(skillRanks), bendLuckBonus(luckRank(character)))
      : null;
    if (defenceLuck) matchup.notes.push(defenceLuck.note);
    const playerRollTotal = primaryRoll + secondaryRoll + skillRoll + (defenceLuck?.gain || 0) + totalDefModifier;
    const attackModifier = (activeEnemy?.attackModifier ?? activeEnemy?.scaling?.attackModifier ?? 0) + enemyCondAttack;
    const enemyRollTotal = rollDiceExpression(enemyAttack.diceExpr) + attackModifier;

    const margin = playerRollTotal - enemyRollTotal;
    const defenseSuccess = margin >= 0;

    // Calculate raw damage
    let rawDamage = 0;
    let rawDamageRoll = 0;
    let marginBonus = 0;
    if (!defenseSuccess) {
      const enemyMargin = enemyRollTotal - playerRollTotal;
      marginBonus = Math.floor(enemyMargin / 3);
      rawDamageRoll = rollDiceExpression(enemyAttack.damageExpr);
      rawDamage = rawDamageRoll + marginBonus;
    }

    // Armor soak
    const armorMagic = getMagicBonus(armorName);
    let armorSoakBase = 0;
    let armorRollStr = 'no armor';

    if (armorName) {
      if (armorType === 'light') {
        const r = rollDie(3);
        armorSoakBase = r + armorMagic;
        armorRollStr = `1d3 (${r})${armorMagic ? ` + ${armorMagic}` : ''} light armor`;
      } else if (armorType === 'medium') {
        const r = rollDie(4);
        armorSoakBase = r + armorMagic;
        armorRollStr = `1d4 (${r})${armorMagic ? ` + ${armorMagic}` : ''} medium armor`;
      } else if (armorType === 'heavy') {
        const r = rollDie(6);
        armorSoakBase = r + armorMagic;
        armorRollStr = `1d6 (${r})${armorMagic ? ` + ${armorMagic}` : ''} heavy armor`;
      }
    }

    if (keystoneMods.crushingSoakBonus > 0 && (attackDamageType === 'blunt' || attackDamageType === 'crushing')) {
      armorSoakBase += keystoneMods.crushingSoakBonus;
      armorRollStr += ` + ${keystoneMods.crushingSoakBonus} granite bastion`;
    }

    let typeModifier = 0;
    const dt = attackDamageType;
    if (dt && armorName) {
      if (armorType === 'light') {
        if (dt === 'piercing') typeModifier = -2;
      } else if (armorType === 'medium') {
        if (dt === 'blunt') typeModifier = -2;
        else if (dt === 'piercing') typeModifier = +2;
      } else if (armorType === 'heavy') {
        if (dt === 'blunt') typeModifier = -2;
        else if (dt === 'edged') typeModifier = +2;
      }
    }
    if (armorPieces.soak > 0) {
      armorSoakBase += armorPieces.soak;
      armorRollStr = `${armorName ? armorRollStr : '0'} + ${armorPieces.soak} helm/legs/feet/hands`;
    }
    // Stone Mantle and other soak conditions stack with armor against blows.
    const condSoakDice = conditionMods(playerConds).soak;
    if (condSoakDice.length && !isWard) {
      const r = condSoakDice.reduce((sum, expr) => sum + rollDiceExpression(expr), 0);
      armorSoakBase += r;
      armorRollStr = `${armorName || armorPieces.soak > 0 ? armorRollStr : '0'} + ${condSoakDice.join('+')} (${r}) stone mantle`;
    }
    // Name the damage-type adjustment, or the listed parts would not add up to the total.
    if (typeModifier) armorRollStr += ` ${typeModifier > 0 ? '+' : '-'} ${Math.abs(typeModifier)} ${dt} vs ${armorType} armor`;
    // Armor does nothing against a curse or a terror: a failed Resist takes it all.
    const finalArmorSoak = isWard ? 0 : Math.max(0, armorSoakBase + typeModifier);
    if (isWard) armorRollStr = 'armor does not stop mental or magical harm';

    // Shield soak
    let shieldSoak = 0;
    let shieldRollStr = '';
    if (defenseSuccess && defenseSkillId === 'blocking' && shieldName) {
      const shieldSoakDie = Math.max(2, Math.floor(getShieldSoakDie(shieldName) * matchup.shieldFactor));
      const r = rollDie(shieldSoakDie);
      const shieldSoakMagic = shieldName?.toLowerCase().includes('flame-ward shield +2') ? 2 : shieldMagicBonus;
      shieldSoak = r + shieldSoakMagic;
      shieldRollStr = `1d${shieldSoakDie} (${r})${shieldSoakMagic ? ` + ${shieldSoakMagic}` : ''} shield`;
    } else if (defenseSuccess && defenseSkillId === 'blocking' && weaponName && matchup.canParry && getParryDie(weaponName)) {
      // Parry with the weapon: less than a shield, more with a two-handed haft.
      const parryDie = getParryDie(weaponName);
      const r = rollDie(parryDie);
      shieldSoak = r;
      shieldRollStr = `1d${parryDie} (${r}) parry`;
    }

    let netDamage = 0;
    if (!defenseSuccess) {
      // A hit that gets through always hurts a little: armor alone cannot make
      // you untouchable (balance playtest, src/sim). Your blows on enemies
      // already worked this way.
      netDamage = Math.max(1, rawDamage - finalArmorSoak);
    } else if (defenseSkillId === 'blocking') {
      rawDamageRoll = rollDiceExpression(enemyAttack.damageExpr);
      rawDamage = rawDamageRoll;
      netDamage = Math.max(0, rawDamage - finalArmorSoak - shieldSoak);
    }

    const activeRewardEffects = character.progression?.activeItemEffects || [];
    const rootedResistance = activeRewardEffects.find(effect => effect.id === 'rooted_resistance');
    const frostfireWard = activeRewardEffects.find(effect => effect.id === 'frostfire_stance');
    const coldWard = activeRewardEffects.find(effect => effect.id === 'cold_ward');
    let rootedReduction = 0;
    if (rootedResistance && netDamage > 0 && ['blunt', 'edged', 'piercing', ''].includes(dt)) {
      rootedReduction = Math.min(netDamage, 5);
      netDamage = Math.max(0, netDamage - rootedReduction);
    }
    let frostfireReduction = 0;
    if (frostfireWard && netDamage > 0 && /(fire|heat|flame|cold|frost|ice|elemental)/.test(dt)) {
      frostfireReduction = Math.min(netDamage, frostfireWard.reduction || 3);
      netDamage = Math.max(0, netDamage - frostfireReduction);
    }
    if (coldWard && netDamage > 0 && /(cold|frost|ice|freeze)/.test(dt)) {
      netDamage = Math.floor(netDamage / 2);
    }
    // Spider-Silk Bundle downtime armor upgrade: +1 soak vs piercing damage
    const silkPiercingSoak = character.progression?.armorUpgrades?.piercingSoak || 0;
    if (silkPiercingSoak > 0 && netDamage > 0 && dt === 'piercing') {
      netDamage = Math.max(0, netDamage - silkPiercingSoak);
    }
    // A Fire-Resistant Cloak or base Flame-ward Shield takes 2 off any fire damage.
    let cloakReduction = 0;
    const hasFireCloak = [...(character.inventory || []), ...Object.values(character.equipment || {})].some(i => typeof i === 'string' && /fire-resistant cloak/i.test(i));
    const hasBaseFlameShield = shieldName?.toLowerCase().includes('flame-ward shield') && !shieldName?.toLowerCase().includes('+2');
    if ((hasFireCloak || hasBaseFlameShield) && netDamage > 0 && /(fire|heat|flame|burn)/.test(dt)) {
      cloakReduction = Math.min(netDamage, 2);
      netDamage -= cloakReduction;
    }
    let flameWardPrevented = false;
    if (shieldName?.toLowerCase().includes('flame-ward shield +2') && characterHasAffinity(character, 'fire') && netDamage > 0 && /(fire|heat|flame)/.test(dt) && getCooldownReady(character, shieldName, 'fire_ward_prevention')) {
      flameWardPrevented = true;
      netDamage = 0;
      setCharacter(prev => setItemCooldownOnCharacter(prev, shieldName, 'fire_ward_prevention', '8_hours', 8));
    }

    // Bleeding logic
    let setBleedTier = null;

    if (!defenseSuccess) {
      const failMargin = enemyRollTotal - playerRollTotal;
      if (dt === 'edged') {
        if (failMargin >= 8) {
          setBleedTier = 2;
        } else if (failMargin >= 5) {
          setBleedTier = 1;
        }
      } else if (dt === 'piercing') {
        if (failMargin >= 8) {
          setBleedTier = 1;
        }
      }
    }

    // Time and fatigue cost
    const timeDelta = 0.0028; // 10 seconds
    const timeResult = advanceTime(character.stats.day || 1, character.stats.hour || 13.0, timeDelta);

    let finalInventory = [...character.inventory];
    let finalDaysWithoutFood = character.daysWithoutFood || 0;
    if (timeResult.advancedMidnight) {
      const { hasRations, updatedInventory } = consumeRationFromInventory(finalInventory);
      finalInventory = updatedInventory;
      finalDaysWithoutFood = hasRations ? 0 : (character.daysWithoutFood || 0) + 1;
    }

    // A "2 Fatigue" attack (a sorrow toll, a chill) tires the player instead of
    // wounding them, as the attack card promises.
    const tires = drainsFatigue(enemyAttack.damageExpr);
    const fatigueLoss = tires ? netDamage : 0;
    const hpLoss = tires ? 0 : netDamage;

    setCharacter(prev => {
      const updated = { ...prev };
      updated.inventory = finalInventory;
      updated.daysWithoutFood = finalDaysWithoutFood;

      // Update HP & Temp HP
      let nextHp = prev.stats.hp;
      let nextTempHp = prev.stats.tempHp || 0;
      if (hpLoss > 0) {
        if (nextTempHp > 0) {
          if (nextTempHp >= hpLoss) {
            nextTempHp -= hpLoss;
          } else {
            const remainder = hpLoss - nextTempHp;
            nextTempHp = 0;
            nextHp = Math.max(-5, nextHp - remainder);
          }
        } else {
          nextHp = Math.max(-5, nextHp - hpLoss);
        }
      }

      // Update Bleeding
      let currentBleed = prev.stats.bleedingTier || 0;
      if (setBleedTier !== null) {
        currentBleed = Math.max(currentBleed, setBleedTier);
      }

      // Death countdown
      let nextDeathCountdown = prev.stats.deathCountdown;
      if (nextHp <= 0 && nextHp > -5) {
        if (nextDeathCountdown === null) nextDeathCountdown = 5;
      } else if (nextHp <= -5 || nextHp > 0) {
        nextDeathCountdown = null;
      }

      // Fatigue change
      const maxFatigue = prev.stats.maxFatigue || 15;
      const nextFatigue = Math.min(maxFatigue, (prev.stats.fatigue || 0) - 0.1 - fatigueLoss);

      updated.stats = {
        ...prev.stats,
        hp: nextHp,
        tempHp: nextTempHp,
        bleedingTier: currentBleed,
        deathCountdown: nextDeathCountdown,
        defenseCount: defenseCount + 1,
        fatigue: nextFatigue,
        day: timeResult.nextDay,
        hour: timeResult.nextHour
      };
      if (defenceLuck) updated.progression = spendArmedLuck(prev.progression);

      return updated;
    });

    // Add to history
    const defSkillName = defenseSkillId === 'acrobatics' ? 'Dodge (Acrobatics)' : isWard ? 'Resist (Willpower)' : 'Block (Blocking)';
    const rollText = `[Defense Check: ${defSkillName} vs ${enemyAttack.name}. Player Roll: ${playerRollTotal} (Base ${primaryRoll} + ${secondaryRoll} + Skill ${skillRoll}${defenceLuck?.gain ? ` + Luck ${defenceLuck.gain}` : ''} + Modifiers ${totalDefModifier}), Enemy Roll: ${enemyRollTotal} (Base Roll${attackModifier ? ` + Scaling ${attackModifier}` : ''}). ${defenseSuccess ? 'Success' : 'Failure'} (${margin >= 0 ? '+' : ''}${margin} margin)]`;

    let combatResultText;
    if (defenseSuccess) {
      if (defenseSkillId === 'acrobatics') {
        combatResultText = `Successfully dodged! Negated all incoming damage.`;
      } else if (isWard) {
        combatResultText = `Resisted! ${withArticle(enemyAttack.name, 'The', lastGmText)}'s ${enemyAttack.damageType || 'spell'} finds no hold on your will. No damage taken.`;
      } else {
        combatResultText = `Successfully blocked! Raw Damage: ${rawDamage}, Shield Soak: ${shieldSoak} (${shieldRollStr || '0'}), Armor Soak: ${finalArmorSoak} (${armorRollStr || '0'}). Net damage taken: ${netDamage} ${tires ? 'Fatigue' : 'HP'}.`;
      }
    } else {
      combatResultText = `Failed to defend! Raw Damage: ${rawDamage} (Weapon roll ${rawDamageRoll} + Margin ${marginBonus}), Armor Soak: ${finalArmorSoak} (${armorRollStr || '0'}). Net damage taken: ${netDamage} ${tires ? 'Fatigue' : 'HP'}.`;
    }
    if (matchup.notes.length) combatResultText += ` Matchup: ${matchup.notes.join('; ')}.`;
    if (defenseSuccess && foeFumbled(playerRollTotal, enemyRollTotal)) combatResultText += ' The foe fumbled and left itself wide open: a counter-attack is yours.';

    if (setBleedTier !== null) {
      combatResultText += ` Bleeding Tier was set to ${setBleedTier} due to high-margin ${enemyAttack.damageType || 'edged'} hit!`;
    }
    if (rootedReduction > 0) {
      combatResultText += ` Dawnbound rooted resistance reduced the physical damage by ${rootedReduction} HP and was consumed.`;
    }
    if (frostfireReduction > 0) {
      combatResultText += ` Frostfire Heart ward reduced elemental damage by ${frostfireReduction} HP.`;
    }
    if (cloakReduction > 0) {
      combatResultText += ` Your Fire-Resistant Cloak turned ${cloakReduction} fire damage.`;
    }
    if (flameWardPrevented) {
      combatResultText += ` Flame-ward Shield +2 ignored this fire damage instance and is on an 8-hour cooldown.`;
    }

    const displayTime = formatTime(timeResult.nextDay, timeResult.nextHour);
    const newLogMsg = {
      role: 'model',
      content: `*You brace yourself as ${withArticle(enemyAttack.name, 'the', lastGmText)} attacks!* \n\n${rollText}\n\n${combatResultText}\n\n[Notice: 10 seconds passed. Current time: ${displayTime}. Fatigue: ${(localFatigue - 0.1 - fatigueLoss).toFixed(1)}/${character.stats.maxFatigue?.toFixed(1)}]`,
      checkDetails: null
    };

    recordDiceRoll({
      type: 'combat_defense',
      title: defSkillName,
      subtitle: `vs ${enemyAttack.name}`,
      attacker: activeEnemy?.name || 'Enemy',
      attackName: enemyAttack.name,
      defenseSkillId,
      playerRoll: playerRollTotal,
      enemyRoll: enemyRollTotal,
      success: defenseSuccess,
      margin,
      rawDamage,
      armorSoak: finalArmorSoak,
      shieldSoak,
      netDamage,
      detailsText: `${rollText} - ${combatResultText}`
    });

    setHistory(prev => [...prev, newLogMsg]);

    setCombatStance(null);

    // Roll 7% counter-attack opportunities if defense succeeded
    if (defenseSuccess) {
      const activeCounters = [];
      const rightEquipped = character.equipment?.hand_right;
      const leftEquipped = character.equipment?.hand_left;
      const hasRanged = (rightEquipped && rightEquipped.toLowerCase().includes('bow')) ||
                         (leftEquipped && leftEquipped.toLowerCase().includes('bow'));
      const counterBow = [rightEquipped, leftEquipped].find(i => i && /\b(bow|crossbow)\b/i.test(i));
      const hasAmmo = countAmmo(character.inventory, ammoKindForWeapon(counterBow)) > 0;
      
      // A foe whose attack you beat by 8+ has fumbled and left itself open:
      // a counter-attack is certain (utils/criticals.js), with your bow if
      // that is what you hold, else in melee.
      const opened = foeFumbled(playerRollTotal, enemyRollTotal);
      if (opened && hasRanged && hasAmmo) activeCounters.push('ranged');
      else if (opened || Math.random() < 0.07) activeCounters.push('melee');
      if (!opened && hasRanged && hasAmmo && Math.random() < 0.07) activeCounters.push('ranged');
      
      const arcaneSp = character.stats?.arcaneSP || 0;
      const hasArcane = (character.skills?.arcane_shaping || 0) > 0 || (character.skills?.arcane_drawing || 0) > 0;
      if (arcaneSp > 0 && hasArcane && Math.random() < 0.07) activeCounters.push('arcane');
      
      const divineSp = character.stats?.divineSP || 0;
      const hasDivine = (character.skills?.divine_manifestation || 0) > 0 || (character.skills?.divine_communion || 0) > 0;
      if (divineSp > 0 && hasDivine && Math.random() < 0.07) activeCounters.push('divine');

      if (activeCounters.length > 0) {
        setCounterOpportunities(activeCounters);
      }
    }

    // Remove attack from queue
    const nextQueue = enemyAttacksQueue.filter((_, idx) => idx !== attackIndex);
    setEnemyAttacksQueue(nextQueue);
  };

  /** A4: perform the Rite of Quiet Return from the pack. Cures undeath; the lost attribute stays lost. */
  const performRite = () => {
    if (performQuietReturn(character) === character) return false;
    setCharacter(prev => performQuietReturn(prev));
    setHistory(prev => [...prev, {
      role: 'model',
      content: `[${UNDEATH_CURE_ITEM} performed: you are no longer risen. The living will treat you as one of their own again. The attribute you gave up does not return.]`,
      checkDetails: null,
    }]);
    return true;
  };

  // Trading with the merchants in the current room (utils/adventureTrade.js).
  // The engine sets every price; the GM is told afterwards via the story log.
  const merchantHere = (merchantName) => (
    activeAdventureId ? merchantsAtLocation(activeAdventureId, currentLocation).find(m => m.name === merchantName) : null
  );

  const tradeWithMerchant = (action, merchantName, itemName) => {
    const merchant = merchantHere(merchantName);
    if (!merchant) return false;
    const equipped = Object.values(character.equipment || {}).filter(Boolean);
    const next = action === 'buy'
      ? buyFromMerchant(character, activeAdventureId, merchant, itemName)
      : sellToMerchant(character, activeAdventureId, merchant, itemName, equipped);
    if (next === character) return false;
    setCharacter(prev => (action === 'buy'
      ? buyFromMerchant(prev, activeAdventureId, merchant, itemName)
      : sellToMerchant(prev, activeAdventureId, merchant, itemName, Object.values(prev.equipment || {}).filter(Boolean))));
    return true;
  };

  /** One Negotiation roll per merchant per in-game day; improves prices up to 25%. */
  // Reverse a trade from this visit at its own price (an undo earned by reputation).
  const undoTradeWithMerchant = (merchantName, trade) => {
    const merchant = merchantHere(merchantName);
    if (!merchant || undoTrade(character, activeAdventureId, merchant, trade) === character) return false;
    setCharacter(prev => undoTrade(prev, activeAdventureId, merchant, trade));
    return true;
  };

  const haggleWithMerchant = (merchantName) => {
    const merchant = merchantHere(merchantName);
    if (!merchant || haggleToday(character, activeAdventureId, merchant) !== null) return null;
    const skill = SKILLS_LIST.find(s => s.id === 'negotiation');
    if (!skill) return null;
    const roll = executeOpposedCheck({
      skillName: skill.name,
      primaryAttr: skill.primary.charAt(0).toUpperCase() + skill.primary.slice(1),
      primaryScore: character.attributes?.[skill.primary] || 1,
      secondaryAttr: skill.secondary.charAt(0).toUpperCase() + skill.secondary.slice(1),
      secondaryScore: character.attributes?.[skill.secondary] || 1,
      skillRanks: character.skills?.negotiation || 0,
      difficulty: 'professional',
      roleplayModifier: 0,
      resistanceModifier: 0,
      potencyModifier: 0,
    });
    setCharacter(prev => recordHaggle(prev, activeAdventureId, merchant, roll));
    return { ...roll, adjustment: roll.success ? Math.min(merchant.negotiationMaxAdjustment ?? 0.25, Math.max(0, roll.margin) * 0.05) : 0 };
  };

  /**
   * After a fight, search for spent arrows and bolts (utils/ammoRecovery.js):
   * a Perception check, then each one comes back with a chance that depends on
   * whether it struck. A failed search halves the chances; thrown weapons
   * always come back. Rolled here, with no call to the GM.
   */
  const searchForSpentAmmo = () => {
    const spent = character.stats?.spentAmmo || {};
    if (activeEnemy || isLoading || !spentTotal(spent)) return null;
    const skill = SKILLS_LIST.find(s => s.id === 'perception');
    const onlyThrown = Object.values(spent).every(s => s.kind === 'thrown');
    const check = onlyThrown ? null : executeOpposedCheck({
      skillName: skill.name,
      primaryAttr: skill.primary.charAt(0).toUpperCase() + skill.primary.slice(1),
      primaryScore: character.attributes?.[skill.primary] || 1,
      secondaryAttr: skill.secondary.charAt(0).toUpperCase() + skill.secondary.slice(1),
      secondaryScore: character.attributes?.[skill.secondary] || 1,
      skillRanks: character.skills?.perception || 0,
      difficulty: RECOVERY_SEARCH_DIFFICULTY,
      roleplayModifier: 0,
      resistanceModifier: 0,
      potencyModifier: 0,
    });
    const result = rollRecovery(spent, onlyThrown || check.success);
    setCharacter(prev => {
      const inventory = returnRecovered(prev.inventory || [], spent, result.recovered);
      return { ...prev, inventory, stats: { ...prev.stats, spentAmmo: {} } };
    });
    const foundStr = Object.entries(result.recovered).map(([name, n]) => `${n} ${name}`).join(', ') || 'nothing usable';
    const lostStr = Object.entries(result.lost).map(([name, n]) => `${n} ${name}`).join(', ');
    const flavour = onlyThrown
      ? 'You pull your thrown weapons from the ground and the fallen.'
      : result.found === result.total ? 'You gather up everything you threw and shot.'
      : result.found === 0 ? 'Snapped shafts and bent heads; nothing worth keeping.' : 'Some shafts are whole; the rest are snapped or lost in the undergrowth.';
    setHistory(prev => [...prev, {
      role: 'model',
      content: `*You comb the ground for your spent ammunition. ${flavour}*\n\n${check ? `${check.text}\n\n` : ''}[Ammunition Recovery: recovered ${result.found} of ${result.total} (${foundStr}).${lostStr ? ` Lost: ${lostStr}.` : ''}${check && !check.success ? ' A careless search: half the usual chance for each.' : ''}]`,
      imagePrompt: null,
      imageUrl: null,
      checkDetails: null,
    }]);
    return result;
  };

  /** Tide Mend outside a fight (in combat it is a maneuver). Once between rests. */
  const castTideMend = (apiKey, sandbox) => {
    if (activeEnemy || isLoading) return;
    if ((character.stats?.elementalAbility || '').toLowerCase() !== 'water' || character.stats?.elementalAbilityUsed) return;
    return sendPlayerAction('I draw cooling water through my body with Tide Mend.', apiKey, sandbox, null, 'moderate', 0, null, 'free', 'tide_mend');
  };

  /**
   * Bend Luck (utils/luck.js): arm it for the next roll, or press again to
   * cancel and get the use back. Free; the roll that follows spends it.
   */
  const toggleBendLuck = () => {
    if (isLoading) return;
    setCharacter(prev => {
      if (isLuckArmed(prev)) return { ...prev, progression: cancelBendLuck(prev.progression) };
      const armed = armBendLuck(prev);
      return armed ? { ...prev, progression: armed } : prev;
    });
  };

  /** Pick up rocks to throw, up to MAX_ROCKS, outside a fight. Free. */
  const pickUpRocks = () => {
    if (activeEnemy || isLoading) return 0;
    const { added } = gatherRocks(character.inventory);
    if (!added) return 0;
    setCharacter(prev => ({ ...prev, inventory: gatherRocks(prev.inventory).inventory }));
    setHistory(prev => [...prev, { role: 'model', content: `*You pick up ${added} fist-sized rock${added === 1 ? '' : 's'} and stow them for throwing.*`, imagePrompt: null, imageUrl: null, checkDetails: null }]);
    return added;
  };

  /** Tell the story (and so the GM) what changed hands. */
  const recordTradeInStory = (summary) => {
    if (!summary) return;
    setHistory(prev => [...prev, { role: 'model', content: `*${summary}*`, imagePrompt: null, imageUrl: null, checkDetails: null }]);
  };

  /** Hand a loaned item back to the merchant who owns it (Trade screen). */
  const returnLoanToOwner = (itemName) => {
    const loan = getLoan(itemName);
    if (!loan || returnLoan(character, itemName) === character) return false;
    setCharacter(prev => returnLoan(prev, itemName));
    recordTradeInStory(`You hand ${itemName} back to ${loan.ownerShort}.`);
    return true;
  };

  /** A7: put the Starfall Bowstring on a bow, permanently (utils/bowstring.js). */
  const installBowstring = (bowName) => {
    if (installStarfallBowstring(character, bowName) === character) return false;
    setCharacter(prev => installStarfallBowstring(prev, bowName));
    setHistory(prev => [...prev, {
      role: 'model',
      content: `[${STARFALL_BOWSTRING} installed: your ${bowName} is now ${strungBowName(bowName)}. It cannot be removed.]`,
      checkDetails: null,
    }]);
    return true;
  };

  const useInventoryItem = (itemName, apiKey, sandbox) => {
    if (enemyAttacksQueue.length > 0) {
      setApiError("You cannot use items while defending against an attack!");
      return;
    }

    const nameLower = itemName.toLowerCase();
    const rewardItem = getRewardItemByName(itemName);

    if (rewardItem) {
      const equippedNames = Object.values(character.equipment || {}).filter(Boolean);
      const ownsItem = (character.inventory || []).includes(itemName) || equippedNames.includes(itemName);
      if (!ownsItem) {
        setApiError(`You do not have ${itemName}.`);
        return;
      }

      const requireAffinity = (affinity) => {
        if (!characterHasAffinity(character, affinity)) {
          setApiError(`${itemName}'s active power requires ${affinity} affinity.`);
          return false;
        }
        return true;
      };

      const requireReady = (effectId = 'primary') => {
        if (!getCooldownReady(character, itemName, effectId)) {
          setApiError(`${itemName}'s active power is not ready yet. Rest or wait for its cooldown.`);
          return false;
        }
        return true;
      };

      const addEngineLog = (content) => {
        setHistory(prev => [...prev, { role: 'model', content, checkDetails: null }]);
      };

      if (nameLower.includes('blessed bell clapper')) {
        if (!requireReady('restore_divine_sp')) return;
        // The clapper does one of two things, not both: it stabilizes the dying,
        // or it restores Divine SP. Resolve which from the character's state so
        // the choice needs no extra prompt.
        const isDying = (character.stats?.hp ?? 1) <= 0;
        updateCharacterStats(prev => {
          const stats = { ...prev.stats };
          if (isDying) {
            // Stabilizing must also end the death spiral. Leaving deathCountdown
            // or bleeding set would let the countdown finish off a character the
            // clapper just saved.
            stats.hp = Math.max(1, prev.stats?.hp || 0);
            stats.deathCountdown = null;
            stats.bleedingTier = 0;
          } else {
            stats.divineSP = prev.stats?.maxDivineSP || 0;
          }
          return setItemCooldownOnCharacter({ ...prev, stats }, itemName, 'restore_divine_sp', 'rest');
        });
        const isAetherUndeadRepel = characterHasAffinity(character, 'aether');
        if (isAetherUndeadRepel && activeEnemy && /\b(undead|skeleton|zombie|wraith|ghost|spectr\w*|specter|ghoul|lich|spirit|shade|phantom)\b/i.test([activeEnemy.name, activeEnemy.role, activeEnemy.desc].filter(Boolean).join(' '))) {
          setActiveEnemy(prev => (prev ? { ...prev, conditions: addCondition(prev.conditions, 'stunned', 1, { fresh: true }) } : prev));
        }
        const affinityText = isAetherUndeadRepel ? ' Aether affinity also repels undead for one round (Stunned).' : '';
        const outcomeText = isDying
          ? 'Stabilized at 1 HP; bleeding and the death countdown were ended.'
          : 'Divine SP restored to full.';
        addEngineLog(`[Reward Item Used: ${itemName}. ${outcomeText}${affinityText} Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('amulet of tide-taming')) {
        if (!requireReady('underwater_breathing')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'underwater_breathing',
            source: itemName,
            appliesToAllies: characterHasAffinity(prev, 'water'),
            expires: 'scene'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'underwater_breathing', 'rest');
        });
        const targetText = characterHasAffinity(character, 'water') ? 'the party' : 'the player';
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: ${targetText} can breathe underwater for the current scene. Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('pearl memory scale')) {
        const outcome = executePearlMemoryReroll(character, lastCheck, itemName, executeOpposedCheck);
        if (!outcome.ok) {
          setApiError(outcome.error);
          return;
        }
        updateCharacterStats(() => outcome.nextCharacter);
        setLastCheck(outcome.nextLastCheck);
        if (outcome.rerollResult.success) {
          setSceneFailStreak({ room: currentLocation || '', count: 0 });
        }
        recordDiceRoll({
          type: 'skill_check',
          title: `${outcome.meta.skillName} Reroll (Pearl Memory Scale +2)`,
          subtitle: `vs ${outcome.meta.difficulty.charAt(0).toUpperCase() + outcome.meta.difficulty.slice(1)} Challenge`,
          skillId: outcome.meta.skillId,
          difficulty: outcome.meta.difficulty,
          primaryAttr: outcome.meta.primaryAttr,
          primaryScore: outcome.meta.primaryScore,
          primaryRoll: outcome.rerollResult.primaryRoll,
          secondaryAttr: outcome.meta.secondaryAttr,
          secondaryScore: outcome.meta.secondaryScore,
          secondaryRoll: outcome.rerollResult.secondaryRoll,
          skillRanks: outcome.meta.skillRanks,
          skillRoll: outcome.rerollResult.skillRoll,
          roleplayModifier: outcome.meta.roleplayModifier,
          playerTotal: outcome.rerollResult.playerTotal,
          resistanceBase: outcome.rerollResult.resistanceBase,
          resistanceTotal: outcome.rerollResult.resistanceTotal,
          margin: outcome.rerollResult.margin,
          success: outcome.rerollResult.success,
          text: outcome.rerollResult.text,
        });
        addEngineLog(outcome.logText);
        return;
      }

      if (nameLower.includes('+1 dagger (voss crest)')) {
        if (!requireAffinity('fire') || !requireReady('kindle_flame')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'normal_flame',
            source: itemName,
            expires: 'scene'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'kindle_flame', 'rest');
        });
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: a normal flame is kindled in the current scene. Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('+1 shield (voss crest)')) {
        if (!requireAffinity('aether') || !requireReady('aether_reveal')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'aether_reveal',
            source: itemName,
            bonus: 2,
            expires: 'next_reveal_check'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'aether_reveal', 'rest');
        });
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: +2 to the next Perception, Insight, Lore, or Divine Communion check to reveal alignment, curse, undead taint, or possession. Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes("saint orra's veil +3")) {
        if (!requireAffinity('aether') || !requireReady('orra_true_sight')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'aether_reveal',
            source: itemName,
            bonus: 3,
            expires: 'next_reveal_check'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'orra_true_sight', 'rest');
        });
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: +3 to the next Perception, Insight, Lore, or Divine Communion check against illusion, possession, or a false double. Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('dawnbound sickle +3')) {
        if (!requireAffinity('earth') || !requireReady('rooted_resistance')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'rooted_resistance',
            source: itemName,
            reduction: 5,
            expires: 'next_physical_hit'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'rooted_resistance', 'rest');
        });
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: the next physical damage taken is reduced by 5 HP, and forced movement is resisted for the scene. Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('frostfire heart')) {
        if (!requireReady('frostfire_stance')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'frostfire_stance',
            source: itemName,
            stance: characterHasAffinity(prev, 'water') ? 'frost_ward' : 'elemental_ward',
            reduction: 3,
            expires: 'scene'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'frostfire_stance', 'rest');
        });
        const stanceText = characterHasAffinity(character, 'water') ? 'Water affinity grants party cold ward for the scene.' : 'Elemental ward active for the scene.';
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: ${stanceText} Cooldown: once per rest.]`);
        return;
      }

      if (nameLower.includes('masterwork tool kit +2') && characterHasAffinity(character, 'air')) {
        if (!requireReady('quick_repair')) return;
        updateCharacterStats(prev => {
          const withEffect = addActiveItemEffectToCharacter(prev, {
            id: 'quick_repair',
            source: itemName,
            expires: 'next_crafting_check'
          });
          return setItemCooldownOnCharacter(withEffect, itemName, 'quick_repair', 'rest');
        });
        addEngineLog(`[Reward Item Used: ${itemName}. Engine effect active: the next field repair can complete in half the normal time. Cooldown: once per rest.]`);
        return;
      }

      setApiError(`${itemName} has passive engine bonuses but no direct activation.`);
      return;
    }

    // Shop items with their own use (utils/itemUses.js), resolved here with no
    // call to the GM.
    const engineNote = (content) => setHistory(prev => [...prev, { role: 'model', content, checkDetails: null }]);
    if (isThrowOnly(itemName)) {
      setApiError(`${itemName} is thrown, not used: in a fight, choose it in the Throw panel.`);
      return;
    }
    const coating = getCoating(itemName);
    if (coating) {
      const blade = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && !isShieldName(i) && !/\bbow\b|crossbow/i.test(i));
      if (!blade) {
        setApiError(`Hold a melee weapon to coat it with ${itemName}.`);
        return;
      }
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeInventoryItem(prev.inventory || [], itemName.replace(/\s*\(\d+\)\s*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, bladeCoating: { id: coating.id, label: coating.label, die: coating.die, damageType: coating.damageType, hits: coating.hits } } };
      });
      engineNote(`*You work the ${coating.label.toLowerCase()} into the edge of your ${blade}.*\n\n[Item Used: ${itemName}. Your next ${coating.hits} melee hits each deal +${coating.die} ${coating.damageType} damage that armor does not stop.]`);
      return;
    }
    const scroll = getScroll(itemName);
    if (scroll) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeInventoryItem(prev.inventory || [], itemName.replace(/\s*\(\d+\)\s*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, progression: { ...(prev.progression || {}), studyBonus: { skills: scroll.skills, bonus: scroll.bonus, source: itemName } } };
      });
      engineNote(`*You pore over the ${itemName}.*\n\n[Item Used: ${itemName}. +${scroll.bonus} to your next Lore, Languages or Arcane check.]`);
      return;
    }
    if (nameLower.includes('everwarm elixir')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeInventoryItem(prev.inventory || [], 'Everwarm Elixir');
        if (!consumed) return prev;
        return addActiveItemEffectToCharacter({ ...prev, inventory: nextInventory }, { id: 'cold_ward', source: itemName, expires: 'scene' });
      });
      engineNote(`*You drink the ${itemName}. Warmth spreads through your limbs, shielding you from freezing cold and bitter winds for this scene.*`);
      return;
    }
    if (nameLower.includes('water-breathing elixir')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeInventoryItem(prev.inventory || [], 'Water-Breathing Elixir');
        if (!consumed) return prev;
        return addActiveItemEffectToCharacter({ ...prev, inventory: nextInventory }, { id: 'underwater_breathing', source: itemName, expires: 'scene' });
      });
      engineNote(`*You drink the ${itemName}. A cool tide settles in your chest—you can breathe underwater safely for this scene.*`);
      return;
    }

    // 12 Adventure Consumables (direct mechanical use)
    const consumeExact = (prev) => consumeInventoryItem(prev.inventory || [], itemName.replace(/\s*\(\d+\)\s*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (nameLower.includes('cinder antler shard')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, fatigue: Math.min(prev.stats.maxFatigue || 15, (prev.stats.fatigue || 0) + 2) } };
      });
      engineNote(`*You crush the ${itemName} near warmth. Embers restore +2 Fatigue.*`);
      return;
    }
    if (nameLower.includes('flare pouch')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, fatigue: Math.min(prev.stats.maxFatigue || 15, (prev.stats.fatigue || 0) + 2) } };
      });
      setNextRollModifier(m => (m || 0) + 1);
      engineNote(`*You inhale a pinch of ${itemName}. Sharp Redvein fire surges through your veins (+2 Fatigue & +1 to your next check; beware the crash afterward).*`);
      return;
    }
    if (nameLower.includes('fire core') || nameLower.includes('focal static core')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        const maxA = prev.stats.maxArcaneSP || 3;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, arcaneSP: Math.min(maxA, (prev.stats.arcaneSP || 0) + 3) } };
      });
      engineNote(`*You ground the ${itemName} carefully, drawing +3 Arcane SP into your reserve.*`);
      return;
    }
    if (nameLower.includes('stabilized chrono-core')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, hp: Math.min(prev.stats.maxHp || 10, (prev.stats.hp || 0) + 5) } };
      });
      engineNote(`*Time snaps backward a heartbeat as the ${itemName} goes inert—your wounds knit (+5 HP).*`);
      return;
    }
    if (nameLower.includes('twin embers pouch')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return addActiveItemEffectToCharacter(
          { ...prev, inventory: nextInventory, stats: { ...prev.stats, fatigue: Math.min(prev.stats.maxFatigue || 15, (prev.stats.fatigue || 0) + 2) } },
          { id: 'cold_ward', source: itemName, expires: 'scene' }
        );
      });
      engineNote(`*You spark the ${itemName}. Steady warmth cancels cold pressure for this scene and restores +2 Fatigue.*`);
      return;
    }
    if (nameLower.includes("hedda's smoke bombs") || nameLower.includes("mara's smoke bombs")) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, progression: { ...(prev.progression || {}), studyBonus: { skills: ['survival', 'animal_rapport', 'stealth'], bonus: 1, source: itemName } } };
      });
      engineNote(`*You crack one of ${itemName}. Bitter bee-smoker ash grants +1 to your next Survival, Animal Rapport, or Stealth check against spiders and swarms.*`);
      return;
    }
    if (nameLower.includes('binding prayer scroll')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, progression: { ...(prev.progression || {}), studyBonus: { skills: ['divine_manifestation', 'divine_communion'], bonus: 2, source: itemName } } };
      });
      engineNote(`*You unroll the ${itemName}, preparing its sacred words (+2 to your next Divine Manifestation or Divine Communion check).*`);
      return;
    }
    if (nameLower.includes('glass secret fruit')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, progression: { ...(prev.progression || {}), studyBonus: { skills: ['insight', 'negotiation', 'deception'], bonus: 1, source: itemName } } };
      });
      engineNote(`*You shatter the ${itemName}, revealing a whispered truth (+1 to your next Insight, Negotiation, or Deception check).*`);
      return;
    }
    if (nameLower.includes('drowned coin')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        const maxD = prev.stats.maxDivineSP || 1;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, divineSP: Math.min(maxD, (prev.stats.divineSP || 0) + 1) } };
      });
      engineNote(`*You offer the ${itemName} in honor of the drowned dead (+1 Divine SP).*`);
      return;
    }
    if (nameLower.includes('governor gear')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, progression: { ...(prev.progression || {}), studyBonus: { skills: ['crafting', 'smithing', 'lockpicking'], bonus: 2, source: itemName } } };
      });
      engineNote(`*You ready the ${itemName} to jam or reprogram a clockwork mechanism (+2 to your next Crafting, Smithing, or Lockpicking check).*`);
      return;
    }
    if (nameLower.includes('root-heart seed')) {
      setCharacter(prev => {
        const { consumed, nextInventory } = consumeExact(prev);
        if (!consumed) return prev;
        return { ...prev, inventory: nextInventory, stats: { ...prev.stats, fatigue: Math.min(prev.stats.maxFatigue || 15, (prev.stats.fatigue || 0) + 4) } };
      });
      engineNote(`*You chew the sweet ${itemName}. Deep vitality surges back (+4 Fatigue).*`);
      return;
    }

    let isBandage = nameLower.includes('bandage');
    let isHealerKit = /healer's\s+(?:\w+\s+)?(kit|satchel)/i.test(itemName);
    let isHerb = nameLower.includes('herb') || nameLower.includes('poultice');
    let isPotion = nameLower.includes('potion') || nameLower.includes('elixir') || nameLower.includes('flask') || nameLower.includes('vial') || nameLower.includes('brew') || nameLower.includes('draught');

    if (!isBandage && !isHealerKit && !isHerb && !isPotion) {
      setApiError("This item cannot be used directly.");
      return;
    }

    let actionMsg = `I use my ${itemName}.`;
    if (isPotion) {
      actionMsg = `I drink my ${itemName}.`;
    }
    sendPlayerAction(actionMsg, apiKey, sandbox, null, 'moderate', 0, itemName);
  };

  // Saved by the character effect, in the same step that queues the cloud
  // upload; storing it here first left a gap where closing the tab kept the
  // change on this device without ever marking it for upload.
  const updateCharacterStats = (updater) => setCharacter(updater);

  /**
   * Death: offer the way back. A divine-intervention item, if carried, is spent
   * here instead and skips the penalties entirely — that is what it is sold for.
   */
  // `death` overrides who killed the player and where. Adventure deaths use the
  // active enemy and adventure; patrol deaths pass their own foe and region.
  const beginResurrection = (death = {}) => {
    const carried = [
      ...Object.values(character.equipment || {}).filter(Boolean),
      ...(character.inventory || []),
    ];
    const divine = carried.map(getDivineInterventionItem).find(Boolean);

    if (divine) {
      updateCharacterStats(prev => {
        const nextInv = [...(prev.inventory || [])];
        const idx = nextInv.findIndex(i => i.toLowerCase().includes(divine.name.toLowerCase()));
        // A worn item is also listed on the body; left there it could save the
        // hero again and again.
        const spent = idx !== -1 ? nextInv.splice(idx, 1)[0]
          : Object.values(prev.equipment || {}).find(i => i && i.toLowerCase().includes(divine.name.toLowerCase()));
        const isWhole = divine.mode === 'restart_adventure';
        return {
          ...prev,
          inventory: nextInv,
          equipment: spent ? clearLostEquipment(prev.equipment, nextInv, spent) : prev.equipment,
          stats: {
            ...prev.stats,
            hp: isWhole ? (prev.stats?.maxHp || 10) : (divine.reviveHp || 1),
            ...(isWhole ? {
              fatigue: prev.stats?.maxFatigue ?? prev.stats?.fatigue ?? 20,
              arcaneSP: prev.stats?.maxArcaneSP ?? prev.stats?.arcaneSP ?? 0,
              divineSP: prev.stats?.maxDivineSP ?? prev.stats?.divineSP ?? 0,
              statuses: [],
            } : {}),
            bleedingTier: 0,
            deathCountdown: null,
            defenseCount: 0,
          },
        };
      });
      setHistory(prev => [...prev, {
        role: 'model',
        content: `[Divine Intervention: ${divine.name} was consumed. ${divine.description} No resurrection penalties applied.]`,
        checkDetails: null,
      }]);
      if (divine.mode === 'restart_adventure' && activeAdventureId) {
        setCurrentLocation(null);
      }
      setActiveEnemy(null);
      setApiError(null);
      return;
    }

    // Dying on a patrol: there is no adventure to return to, and the gear is
    // won back on that road (utils/patrolEngine.js).
    const patrolEncounterId = patrolEncounterIdOf(activeAdventureId);
    const patrol = death.patrol || (patrolEncounterId
      ? { encounterId: patrolEncounterId, regionId: getAdventureById(activeAdventureId)?.region || null }
      : null);

    setPendingResurrection({
      choices: rollResurrectionAttributeChoices(character),
      sites: getAvailableResurrectionSites(character.completed_adventures || []),
      killerName: death.killerName ?? (patrol ? PATROL_FOES[patrol.encounterId]?.name : activeEnemy?.name) ?? '',
      adventureId: patrol ? null : death.adventureId !== undefined ? death.adventureId : (activeAdventureId || null),
      patrol,
    });
  };

  /**
   * Try to close an open gear hunt.
   *
   * Engine-authoritative on purpose: the GM narrates finding the gear, it does
   * not decide whether the gear is there. Called on combat end (with the fallen
   * enemy's name) and from the recovery effect below (with the current room).
   */
  const tryRecoverGear = ({ defeatedEnemyName = '', currentLocation: atLocation = null } = {}) => {
    const pending = character?.progression?.pendingGearRecovery;
    if (!pending) return false;
    if (!canRecoverGearHere(character, {
      defeatedEnemyName,
      currentLocation: atLocation,
      currentAdventureId: activeAdventureId,
      currentHours: getGameHourStamp(character.stats?.day, character.stats?.hour),
    })) return false;

    const items = pending.items || [];
    updateCharacterStats(prev => recoverGear(prev));
    setHistory(prev => [...prev, {
      role: 'model',
      content: `[Gear Recovered: ${items.length} item${items.length === 1 ? '' : 's'} returned to your pack${
        defeatedEnemyName ? ` from ${defeatedEnemyName}` : ` at ${pending.location}`
      }. ${items.join(', ')}]`,
      checkDetails: null,
    }]);
    return true;
  };

  /**
   * The trail lives on its own clock: it moves, and eventually it dies. Watches
   * the character rather than any single action, so time passing during rests,
   * travel or downtime counts the same as time passing in a fight.
   */
  useEffect(() => {
    const pending = character?.progression?.pendingGearRecovery;
    if (!pending) return;

    const nowHours = getGameHourStamp(character.stats?.day, character.stats?.hour);
    // The destination is rolled ONCE here and then applied verbatim, so the
    // functional update cannot draw a second, different location.
    const action = resolveGearTrailTick(character, {
      currentHours: nowHours, currentLocation, currentAdventureId: activeAdventureId,
    });
    if (action.type === 'none') return;

    updateCharacterStats(prev => applyGearTrailTick(prev, action));

    const text = {
      cold: `[Trail Cold: too much time has passed. Your lost gear is gone for good — ${(action.items || []).join(', ')}.]`,
      recover: `[Gear Recovered: ${(action.items || []).length} item${(action.items || []).length === 1 ? '' : 's'} returned to your pack at ${action.from}. ${(action.items || []).join(', ')}]`,
      move: `[Trail Moved: your gear is no longer where you left it. Word places it near ${action.to}.]`,
    }[action.type];

    if (text) setHistory(prev => [...prev, { role: 'model', content: text, checkDetails: null }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character, currentLocation, activeAdventureId]);

  /** Player has chosen what to lose and where to return. Apply it all. */
  const completeResurrection = (attributeId, site) => {
    if (!pendingResurrection) return;
    const diedAtHours = getGameHourStamp(character.stats?.day, character.stats?.hour);
    const separatedIds = (Array.isArray(character.companions) ? character.companions : [])
      .map((c) => (typeof c === 'string' ? c : c?.id))
      .filter(Boolean);

    const patrol = pendingResurrection.patrol;
    updateCharacterStats(prev => {
      const risen = applyResurrection(prev, {
        attributeId,
        site,
        adventureId: pendingResurrection.adventureId,
        killerName: pendingResurrection.killerName,
        diedAtHours,
      });
      if (!patrol) return risen;
      // Patrol roads have no authored map, so the generic recovery is null;
      // record a road-based one so the gear can be won back on that road.
      const lostGear = collectCarriedGear(prev);
      return {
        ...risen,
        progression: {
          ...risen.progression,
          activePatrol: null,
          pendingGearRecovery: {
            ...patrolGearRecovery({ encounterId: patrol.encounterId, regionId: patrol.regionId, diedAtHours }),
            items: lostGear,
          },
        },
      };
    });

    const recovery = patrol
      ? patrolGearRecovery({ encounterId: patrol.encounterId, regionId: patrol.regionId, diedAtHours })
      : pendingResurrection.adventureId
        ? resolveGearRecovery(pendingResurrection.adventureId, pendingResurrection.killerName)
        : null;
    const gearText = recovery
      ? recovery.carries
        ? ` Your gear was taken by ${recovery.killer}, last seen near ${recovery.location}. Find them before the trail goes cold.`
        : ` Your gear lies where you fell, near ${recovery.location}. Recover it before it is scattered.`
      : '';
    const separatedDetails = separatedIds
      .map((id) => {
        const comp = getCompanionById(id);
        if (!comp) return null;
        return comp.originRoom
          ? `${comp.name} (return to ${comp.originRoom})`
          : comp.name;
      })
      .filter(Boolean);
    const companionText = separatedDetails.length > 0
      ? ` Separated from your party: ${separatedDetails.join('; ')}. Return to their location to re-recruit them.`
      : '';

    setHistory(prev => [...prev, {
      role: 'model',
      content: `[Resurrection: you return at ${site.name}, risen and no longer wholly living. Permanent -1 ${attributeId}. The living react poorly to the risen.${gearText}${companionText}]`,
      checkDetails: null,
    }]);

    setPendingResurrection(null);
    // Change the room and its adventure together: retaining the death room can
    // instantly recover stripped gear and gives the narrator the wrong setting.
    setActiveAdventureId(site.adventureId);
    setCurrentLocation(site.location);
    setActiveEnemy(null);
    // Attacks and counters from the fatal encounter cannot follow to sanctuary.
    setEnemyAttacksQueue([]);
    setCounterOpportunities(null);
    setCombatStance(null);
    setApiError(null);
  };

  const returnToInterruptedAdventure = () => {
    const adventureId = character.progression?.interruptedAdventureId;
    const adventure = ADVENTURES_LIST.find(entry => entry.id === adventureId);
    if (!adventure || isLoading || activeEnemy || enemyAttacksQueue.length || character.stats.hp <= 0) return;
    // Re-enter at the entrance, not the death site. Do not replay confiscation,
    // restore resources, reset objectives, or teleport directly to lost gear.
    setActiveAdventureId(adventureId);
    setCurrentLocation(adventure.settings[0]);
    updateCharacterStats(prev => ({
      ...prev,
      progression: { ...prev.progression, interruptedAdventureId: null },
    }));
    setHistory(prev => [...prev, {
      role: 'model',
      content: `[Return: you arrive at ${adventure.settings[0]} in ${adventure.name}. Your previous objectives and the campaign clock are unchanged.]`,
      checkDetails: null,
    }]);
  };

  const unlockRegion = (regionId) => {
    updateCharacterStats((prev) => {
      const nextRegions = [...(prev.unlocked_regions || ['region1'])];
      if (!nextRegions.includes(regionId)) {
        nextRegions.push(regionId);
      }
      return {
        ...prev,
        unlocked_regions: nextRegions
      };
    });
  };

  const consumeItem = (itemName) => {
    updateCharacterStats((prev) => {
      const idx = prev.inventory.indexOf(itemName);
      if (idx === -1) return prev;
      const nextInventory = [...prev.inventory];
      nextInventory.splice(idx, 1);
      return {
        ...prev,
        inventory: nextInventory
      };
    });
  };

  const triggerPriceRecovery = () => {
    updateCharacterStats((prev) => {
      return applyPriceRecovery(prev);
    });
  };

  const buyItemFromMerchant = (merchantName, itemName, priceCp, count = 1) => {
    updateCharacterStats((prev) => {
      const totalCost = priceCp * count;
      let cp = prev.currency?.cp || 0;
      let sp = prev.currency?.sp || 0;
      let gp = prev.currency?.gp || 0;
      let totalCp = gp * 100 + sp * 10 + cp;
      if (totalCp < totalCost) return prev;
      totalCp -= totalCost;
      gp = Math.floor(totalCp / 100);
      sp = Math.floor((totalCp % 100) / 10);
      cp = totalCp % 10;
      const nextInventory = [...(prev.inventory || [])];
      for (let i = 0; i < count; i++) {
        nextInventory.push(itemName);
      }
      const relChange = Math.floor(totalCost / 100);
      const rels = { ...(prev.localEconomy?.relationships || {}) };
      const oldScore = rels[merchantName] || 0;
      rels[merchantName] = Math.max(-100, Math.min(100, oldScore + relChange));

      // Decrement merchant stock count if it exists in local economy
      const nextStock = { ...(prev.localEconomy?.merchantStock || {}) };
      if (nextStock[merchantName]) {
        nextStock[merchantName] = nextStock[merchantName].map(s => {
          if (s.item === itemName) {
            return { ...s, stock: Math.max(0, s.stock - count) };
          }
          return s;
        });
      }

      return {
        ...prev,
        inventory: nextInventory,
        currency: { ...prev.currency, gp, sp, cp, gold: gp },
        localEconomy: {
          ...(prev.localEconomy || {}),
          relationships: rels,
          merchantStock: nextStock
        }
      };
    });
  };

  const sellItemToMerchant = (merchantName, regionId, itemName, sellPriceCp) => {
    updateCharacterStats((prev) => {
      const itemIdx = prev.inventory.indexOf(itemName);
      if (itemIdx === -1) return prev;
      const nextInventory = prev.inventory.filter((_, idx) => idx !== itemIdx);
      let cp = prev.currency?.cp || 0;
      let sp = prev.currency?.sp || 0;
      let gp = prev.currency?.gp || 0;
      let totalCp = gp * 100 + sp * 10 + cp + sellPriceCp;
      gp = Math.floor(totalCp / 100);
      sp = Math.floor((totalCp % 100) / 10);
      cp = totalCp % 10;
      const relChange = Math.floor(sellPriceCp / 100);
      const rels = { ...(prev.localEconomy?.relationships || {}) };
      const oldScore = rels[merchantName] || 0;
      rels[merchantName] = Math.max(-100, Math.min(100, oldScore + relChange));
      const nextDecay = { ...(prev.localEconomy?.decay || {}) };
      const mercDecay = { ...(nextDecay[merchantName] || {}) };
      mercDecay[itemName] = (mercDecay[itemName] || 0) + 1;
      nextDecay[merchantName] = mercDecay;
      const nextRegionDecay = { ...(prev.localEconomy?.regionDecay || {}) };
      const regDecay = { ...(nextRegionDecay[regionId] || {}) };
      regDecay[itemName] = (regDecay[itemName] || 0) + 1;
      nextRegionDecay[regionId] = regDecay;
      return {
        ...prev,
        inventory: nextInventory,
        equipment: clearLostEquipment(prev.equipment, nextInventory, itemName),
        currency: { ...prev.currency, gp, sp, cp, gold: gp },
        localEconomy: { ...(prev.localEconomy || {}), decay: nextDecay, regionDecay: nextRegionDecay, relationships: rels }
      };
    });
  };

  const adjustMerchantRelationship = (merchantName, amount, isUnderworld = false) => {
    updateCharacterStats((prev) => {
      const rels = { ...(prev.localEconomy?.relationships || {}) };
      const oldScore = rels[merchantName] || 0;
      const effectiveOld = isUnderworld ? -oldScore : oldScore;
      const effectiveDelta = isUnderworld ? -amount : amount;
      if (effectiveDelta > 0 && effectiveOld <= -30) {
        return prev;
      }
      rels[merchantName] = Math.max(-100, Math.min(100, oldScore + amount));
      return {
        ...prev,
        localEconomy: { ...(prev.localEconomy || {}), relationships: rels }
      };
    });
  };

  const buyTavernService = (merchantName, serviceType, priceCp, healHp = 0, fatigueReduce = 0, advanceHours = 0) => {
    updateCharacterStats((prev) => {
      let cp = prev.currency?.cp || 0;
      let sp = prev.currency?.sp || 0;
      let gp = prev.currency?.gp || 0;
      let totalCp = gp * 100 + sp * 10 + cp;
      if (totalCp < priceCp) return prev;
      totalCp -= priceCp;
      gp = Math.floor(totalCp / 100);
      sp = Math.floor((totalCp % 100) / 10);
      cp = totalCp % 10;
      const stats = { ...prev.stats };
      if (serviceType === 'inn') {
        stats.hp = stats.maxHp || 10;
        stats.fatigue = stats.maxFatigue || 15;
        stats.arcaneSP = stats.maxArcaneSP || 0;
        stats.divineSP = stats.maxDivineSP || 0;
        stats.bleedingTier = 0;
        stats.statuses = [];
        stats.elementalAbilityUsed = false;
      } else {
        if (healHp > 0) {
          stats.hp = Math.min(stats.maxHp || 10, (stats.hp || 10) + healHp);
        }
        if (fatigueReduce > 0) {
          stats.fatigue = Math.min(stats.maxFatigue || 15, (stats.fatigue || 0) + fatigueReduce);
        }
      }
      
      let updated = {
        ...prev,
        stats,
        currency: { ...prev.currency, gp, sp, cp, gold: gp }
      };

      if (advanceHours > 0) {
        const timeResult = advanceTime(updated.stats.day || 1, updated.stats.hour || 13.0, advanceHours);
        updated.stats.day = timeResult.nextDay;
        updated.stats.hour = timeResult.nextHour;
      }

      const relChange = Math.floor(priceCp / 100);
      const rels = { ...(prev.localEconomy?.relationships || {}) };
      const oldScore = rels[merchantName] || 0;
      rels[merchantName] = Math.max(-100, Math.min(100, oldScore + relChange));
      updated.localEconomy = { ...(prev.localEconomy || {}), relationships: rels };

      if (advanceHours > 0) {
        updated = applyPriceRecovery(updated);
      }
      if (serviceType === 'inn') {
        updated.daysWithoutFood = 0;
        updated = applyRewardRestRecovery(updated);
      }

      return updated;
    });
  };

  const initializeMerchantStock = (merchantName, relation = 0) => {
    updateCharacterStats((prev) => {
      const currentStock = prev.localEconomy?.merchantStock || {};
      if (currentStock[merchantName]) return prev;

      let foundMerchant = null;
      for (const key in ADVENTURE_ECONOMY_METADATA) {
        const mList = ADVENTURE_ECONOMY_METADATA[key]?.merchants || [];
        const match = mList.find(m => m.name === merchantName);
        if (match) {
          foundMerchant = match;
          break;
        }
      }

      if (!foundMerchant) {
        // Taverns are configured separately from adventure merchants but share
        // the same generated stock cache once the player opens a keeper's shop.
        for (const key in TAVERNS) {
          const t = TAVERNS[key];
          if (t.keeper === merchantName) {
            foundMerchant = { name: merchantName, isTavern: true };
            break;
          }
        }
      }

      if (!foundMerchant) return prev;

      const generated = generateMerchantStock(foundMerchant, relation);
      const nextStock = { ...currentStock, [merchantName]: generated };

      return {
        ...prev,
        localEconomy: {
          ...(prev.localEconomy || {}),
          merchantStock: nextStock
        }
      };
    });
  };

  const trainSkillWithMerchant = (merchantName, skillId) => {
    updateCharacterStats((prev) => {
      const currentRank = prev.skills?.[skillId] || 0;
      // Cap at Rank 3 (Journeyman)
      if (currentRank >= 3) return prev;
      
      const availableTrainings = prev.availableTrainings ?? prev.trainingSlots ?? 0;
      if (availableTrainings <= 0) return prev;

      const trainerConfig = getTrainerConfig(merchantName);
      if (!trainerConfig || !trainerConfig.skills.includes(skillId)) return prev;

      const currentRelation = prev.localEconomy?.relationships?.[merchantName] || 0;
      if (trainerConfig.evil) {
        if (currentRelation > trainerConfig.reqReputation) return prev;
      } else {
        if (currentRelation < trainerConfig.reqReputation) return prev;
      }

      // Base costs: Rank 1 = 1,000 CP (10 GP), Rank 2 = 2,500 CP (25 GP), Rank 3 = 5,000 CP (50 GP)
      const targetRank = currentRank + 1;
      let baseCostCp = 500;
      if (targetRank === 2) baseCostCp = 2000;
      else if (targetRank === 3) baseCostCp = 4500;

      // Reputation discount: 5% (>= 11 or <= -11 if evil), 15% (>= 50 or <= -50 if evil), 25% (>= 80 or <= -80 if evil)
      const absRel = Math.abs(currentRelation);
      let discountFactor = 0;
      if (absRel >= 80) discountFactor = 0.25;
      else if (absRel >= 50) discountFactor = 0.15;
      else if (absRel >= 11) discountFactor = 0.05;

      const costCp = Math.max(1, Math.round(baseCostCp * (1 - discountFactor)));

      let cp = prev.currency?.cp || 0;
      let sp = prev.currency?.sp || 0;
      let gp = prev.currency?.gp || 0;
      let totalCp = gp * 100 + sp * 10 + cp;
      if (totalCp < costCp) return prev;

      totalCp -= costCp;
      gp = Math.floor(totalCp / 100);
      sp = Math.floor((totalCp % 100) / 10);
      cp = totalCp % 10;

      const stats = { ...prev.stats };
      stats.hp = stats.maxHp || 10;
      stats.fatigue = stats.maxFatigue || 15;
      // Days of study are days of rest: wounds close and spell points return.
      stats.bleedingTier = 0;
      stats.arcaneSP = stats.maxArcaneSP ?? stats.arcaneSP ?? 0;
      stats.divineSP = stats.maxDivineSP ?? stats.divineSP ?? 0;
      stats.elementalAbilityUsed = false;

      // Active study time = targetRank^2 days, Equal downtime = targetRank^2 days -> Total = 2 * targetRank^2 days
      const totalHours = 2 * (targetRank * targetRank) * 24;
      const timeResult = advanceTime(stats.day || 1, stats.hour || 13.0, totalHours);
      stats.day = timeResult.nextDay;
      stats.hour = timeResult.nextHour;

      const nextSkills = { ...(prev.skills || {}) };
      nextSkills[skillId] = targetRank;

      const trainKeystoneMods = getKeystoneStatModifiers(prev);
      if (skillId === 'arcane_drawing') {
        stats.maxArcaneSP = nextSkills.arcane_drawing * 3 + (trainKeystoneMods.maxArcaneSpBonus || 0);
        stats.arcaneSP = stats.maxArcaneSP;
      }
      if (skillId === 'divine_communion') {
        stats.maxDivineSP = nextSkills.divine_communion * 3 + (trainKeystoneMods.maxDivineSpBonus || 0);
        stats.divineSP = stats.maxDivineSP;
      }

      // No reputation gain: training is a commercial service.
      const skillName = SKILLS_LIST.find(s => s.id === skillId)?.name || skillId.replace(/_/g, ' ');
      const storyEvent = `Completed ${targetRank * targetRank} days of ${skillName} training under ${merchantName} (Rank ${targetRank}), followed by ${targetRank * targetRank} days of downtime integration.`;
      const nextStoryEvents = [...(prev.storyEvents || [])];
      nextStoryEvents.push(storyEvent);

      let updated = {
        ...prev,
        skills: nextSkills,
        availableTrainings: availableTrainings - 1,
        trainingSlots: availableTrainings - 1,
        stats,
        storyEvents: nextStoryEvents,
        currency: { ...prev.currency, gp, sp, cp, gold: gp }
      };

      updated = applyPriceRecovery(updated);
      return updated;
    });
  };

  /**
   * Have a smith forge plate armor from 4 Steel Plates or Iron Ingots
   * (utils/forging.js), or do it yourself at their forge with Smithing 3 and
   * smithing tools (no fee). Takes 2 days. Returns an error message or null.
   */
  const forgePlateArmorAt = (merchantName, { self = false } = {}) => {
    const blocker = forgeBlocker(character, { self });
    if (blocker) return blocker;
    updateCharacterStats((prev) => {
      const forged = forgePlateArmor(prev, { self });
      if (forged === prev) return prev;
      const stats = { ...forged.stats };
      const timeResult = advanceTime(stats.day || 1, stats.hour || 13.0, PLATE_RECIPE.days * 24);
      stats.day = timeResult.nextDay;
      stats.hour = timeResult.nextHour;
      const storyEvent = self
        ? `Spent ${PLATE_RECIPE.days} days at ${merchantName}'s forge hammering out a suit of plate armor.`
        : `${merchantName} forged a suit of plate armor from the metal you brought, over ${PLATE_RECIPE.days} days.`;
      return { ...forged, stats, storyEvents: [...(prev.storyEvents || []), storyEvent] };
    });
    return null;
  };

  const spendSkillPoints = (skillId) => {
    const currentRank = character.skills?.[skillId] || 0;
    const cost = skillRankCost(currentRank);
    const available = character.skillPoints || 0;

    if (currentRank >= SKILL_RANK_CAP) {
      return { ok: false, reason: 'max_rank' };
    }

    if (available < cost) {
      return { ok: false, reason: 'not_enough_points', cost, available };
    }

    setCharacter(prev => {
      const latestRank = prev.skills?.[skillId] || 0;
      const latestCost = skillRankCost(latestRank);
      const latestAvailable = prev.skillPoints || 0;

      if (latestRank >= SKILL_RANK_CAP || latestAvailable < latestCost) {
        return prev;
      }

      const nextSkills = {
        ...prev.skills,
        [skillId]: latestRank + 1
      };

      const spendKeystoneMods = getKeystoneStatModifiers(prev);
      const oldMaxArcane = prev.stats.maxArcaneSP || 0;
      const oldMaxDivine = prev.stats.maxDivineSP || 0;
      const newMaxArcane = (nextSkills.arcane_drawing || 0) * 3 + (spendKeystoneMods.maxArcaneSpBonus || 0);
      const newMaxDivine = (nextSkills.divine_communion || 0) * 3 + (spendKeystoneMods.maxDivineSpBonus || 0);

      return {
        ...prev,
        skills: nextSkills,
        skillPoints: latestAvailable - latestCost,
        stats: {
          ...prev.stats,
          maxArcaneSP: newMaxArcane,
          arcaneSP: (prev.stats.arcaneSP || 0) + (newMaxArcane - oldMaxArcane),
          maxDivineSP: newMaxDivine,
          divineSP: (prev.stats.divineSP || 0) + (newMaxDivine - oldMaxDivine)
        }
      };
    });

    return { ok: true, cost, newRank: currentRank + 1 };
  };

  const claimPendingRewardChoice = (rewardId, choiceType, choiceValue) => {
    const pendingChoices = character.progression?.pendingRewardChoices || [];
    const pending = pendingChoices.find(choice => choice.rewardId === rewardId);
    if (!pending) {
      return { ok: false, reason: 'not_found' };
    }

    const claimId = `${pending.adventureId}:${pending.rewardId}`;
    if ((character.progression?.completedRewardClaims || []).includes(claimId)) {
      return { ok: false, reason: 'already_claimed' };
    }

    if (choiceType === 'attribute') {
      if (!(pending.attributeOptions || []).includes(choiceValue)) {
        return { ok: false, reason: 'invalid_attribute' };
      }
      const current = character.attributes?.[choiceValue] || 1;
      const cap = pending.cap || 5;
      if (current >= cap) {
        return { ok: false, reason: 'attribute_at_cap' };
      }
    } else if (choiceType === 'item') {
      if (!(pending.itemOptions || []).includes(choiceValue)) {
        return { ok: false, reason: 'invalid_item' };
      }
    } else {
      return { ok: false, reason: 'invalid_choice_type' };
    }

    setCharacter(prev => {
      const latestPendingChoices = prev.progression?.pendingRewardChoices || [];
      const latestPending = latestPendingChoices.find(choice => choice.rewardId === rewardId);
      if (!latestPending) {
        return prev;
      }

      const latestClaimId = `${latestPending.adventureId}:${latestPending.rewardId}`;
      if ((prev.progression?.completedRewardClaims || []).includes(latestClaimId)) {
        return prev;
      }

      let nextAttributes = { ...prev.attributes };
      let nextInventory = [...(prev.inventory || [])];
      let nextStats = { ...prev.stats };

      if (choiceType === 'attribute') {
        if (!(latestPending.attributeOptions || []).includes(choiceValue)) {
          return prev;
        }
        const current = nextAttributes[choiceValue] || 1;
        const cap = latestPending.cap || 5;
        if (current >= cap) {
          return prev;
        }
        nextAttributes[choiceValue] = Math.min(cap, current + 1);
        if (choiceValue === 'vigor') {
          nextStats = {
            ...nextStats,
            maxHp: (nextStats.maxHp || 10) + 2,
            hp: (nextStats.hp || 0) + 2,
            maxFatigue: (nextStats.maxFatigue || 0) + 2.5,
            fatigue: (nextStats.fatigue || 0) + 2.5
          };
        }
      } else if (choiceType === 'item') {
        if (!(latestPending.itemOptions || []).includes(choiceValue)) {
          return prev;
        }
        if (!nextInventory.some(item => item.toLowerCase() === choiceValue.toLowerCase())) {
          nextInventory.push(choiceValue);
        }
      } else {
        return prev;
      }

      return {
        ...prev,
        attributes: nextAttributes,
        inventory: nextInventory,
        stats: nextStats,
        progression: {
          ...DEFAULT_CHARACTER.progression,
          ...(prev.progression || {}),
          pendingRewardChoices: latestPendingChoices.filter(choice => choice.rewardId !== rewardId),
          completedRewardClaims: [
            ...(prev.progression?.completedRewardClaims || []),
            latestClaimId
          ],
          boons: [
            ...(prev.progression?.boons || []),
            latestPending.rewardId
          ]
        }
      };
    });

    return { ok: true, rewardId, choiceType, choiceValue };
  };

  const getMoralityCombatModifiers = (enemy, playerMorality) => {
    let hitBonus = 0;
    let dmgBonus = 0;
    if (!enemy) return { hitBonus, dmgBonus };

    const name = (enemy.name || '').toLowerCase();
    const role = (enemy.role || '').toLowerCase();
    const desc = (enemy.desc || '').toLowerCase();
    const specs = (enemy.special || '').toLowerCase();

    // Check if target is evil/monstrous
    const isEvil = name.includes('demon') || name.includes('cultist') || name.includes('wraith') ||
                   name.includes('shadow') || name.includes('horror') || name.includes('undead') ||
                   name.includes('skeleton') || name.includes('zombie') || name.includes('bandit') ||
                   name.includes('thug') || name.includes('slave') || name.includes('fiend') ||
                   name.includes('monster') || name.includes('malachar') || name.includes('ghoul') ||
                   role.includes('demon') || role.includes('wraith') || role.includes('shadow') ||
                   role.includes('cultist') || role.includes('bandit') || role.includes('warlock') ||
                   desc.includes('demon') || desc.includes('cult') || desc.includes('evil') ||
                   desc.includes('hostile') || desc.includes('monster') || desc.includes('corrupted') ||
                   specs.includes('monstrous') || specs.includes('demon');

    // Check if target is good/innocent/holy
    const isGood = !isEvil && (
      name.includes('priest') || name.includes('healer') || name.includes('monk') ||
      name.includes('paladin') || name.includes('villager') || name.includes('cleric') ||
      name.includes('aldric') || name.includes('knight') ||
      role.includes('priest') || role.includes('cleric') || role.includes('guard') ||
      role.includes('knight') || role.includes('keeper') || role.includes('healer') ||
      desc.includes('holy') || desc.includes('innocent') || desc.includes('guardian') ||
      desc.includes('ghostly knight') || desc.includes('protect')
    );

    if (playerMorality >= 15 && isEvil) {
      if (playerMorality >= 45) {
        hitBonus = 3;
        dmgBonus = 3;
      } else if (playerMorality >= 30) {
        hitBonus = 2;
        dmgBonus = 2;
      } else {
        hitBonus = 1;
        dmgBonus = 1;
      }
    } else if (playerMorality <= -15 && isGood) {
      const absM = Math.abs(playerMorality);
      if (absM >= 45) {
        hitBonus = 3;
        dmgBonus = 3;
      } else if (absM >= 30) {
        hitBonus = 2;
        dmgBonus = 2;
      } else {
        hitBonus = 1;
        dmgBonus = 1;
      }
    }

    return { hitBonus, dmgBonus };
  };

  // `itemName` picks what the Throw maneuver throws (default: the first spare).
  const executeCombatManeuver = async (maneuverType, apiKey, sandbox, itemName = null) => {
    if (!activeEnemy || isLoading) return;
    if (maneuverType === 'ranged') {
      const bow = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && /\b(bow|crossbow)\b/i.test(i));
      const kind = ammoKindForWeapon(bow);
      const reloading = /crossbow/i.test(bow || '') && character.stats?.weaponUnloaded;
      if (!reloading && countAmmo(character.inventory, kind) === 0) {
        setApiError(kind === 'bolt' ? 'Your crossbow needs crossbow bolts.' : 'Your bow needs arrows.');
        return;
      }
    }
    if (maneuverType === 'throw' && !listThrowables(character.inventory, character.equipment).length) {
      setApiError('You have nothing spare to throw. Carry throwing knives, axes, javelins or a spare dagger in your pack.');
      return;
    }
    // Start of the round (utils/conditions.js): a burning foe takes its damage
    // and the foe's conditions lose a round, before the player's action rolls.
    const tick = tickEnemyConditions(activeEnemy);
    if (tick.changed) setActiveEnemy(prev => (prev ? { ...prev, hp: tick.enemy.hp, conditions: tick.enemy.conditions } : prev));
    const tickNotice = tick.notes.length
      ? `[Conditions: ${tick.notes.join('; ')}.${tick.damage ? ` Enemy HP is now ${tick.enemy.hp}/${activeEnemy.maxHp}.` : ''}] `
      : '';
    if (tick.damage > 0 && tick.enemy.hp <= 0) {
      await sendPlayerAction(`${tickNotice}[combat_end] The flames finish ${activeEnemy.name} before I can strike.`, apiKey, sandbox);
      return;
    }
    await runCombatManeuver(maneuverType, apiKey, sandbox, tick.enemy, tickNotice, itemName);
  };

  // `activeEnemy` here is the foe after this round's condition tick.
  const runCombatManeuver = async (maneuverType, apiKey, sandbox, activeEnemy, tickNotice = '', throwItemName = null) => {
    const rollDie = (s) => Math.floor(Math.random() * s) + 1;
    let actionDesc = "";
    let systemNotice = "";
    let consumesArrow = 0; // arrows or bolts used this action (a short bow fires two)
    const shotHits = []; // per shot: did it strike (a hit or a shield), for recovery later
    let ammoKind = 'arrow';
    let thrownItem = null; // { name, hit } the weapon thrown this action
    let fumbled = false; // an attack this action missed by 8+ (utils/criticals.js)
    let stoneMantle = 0; // rounds of Stone Mantle the Earth power grants this action
    let elementalPower = null; // 'tide_mend': resolved inside sendPlayerAction
    // Bend Luck (utils/luck.js): an armed bend goes on this action's first
    // attack roll: the dice are rolled again with its bonus, the better kept.
    let luckUsed = false;
    let luckNote = '';
    const rollPair = (a, b, ranks) => {
      let total = rollAttribute(a || 1) + rollAttribute(b || 1);
      for (let i = 0; i < (ranks || 0); i++) total += rollDie(2);
      return total;
    };
    const bendAttack = (firstDice, a, b, ranks) => {
      if (luckUsed || !isLuckArmed(character)) return 0;
      luckUsed = true;
      const bent = bendRoll(firstDice, () => rollPair(a, b, ranks), bendLuckBonus(luckRank(character)));
      luckNote = ` [${bent.note}; the attack roll above includes it.]`;
      return bent.gain;
    };
    const bladeCoating = character.stats?.bladeCoating || null; // venom / ember oil
    let coatingLeft = bladeCoating?.hits || 0;
    let consumesArcaneSp = false;
    let consumesDivineSp = false;

    // Retrieve enemy defenses info (a stunned, blinded or prone foe defends worse)
    const enemyDodgeVal = activeEnemy.defenses?.dodge || activeEnemy.defenses?.block || "10";
    const enemyCondDefence = conditionMods(activeEnemy.conditions).defence;
    const defenseModifier = (activeEnemy.defenseModifier ?? activeEnemy.scaling?.defenseModifier ?? 0) + enemyCondDefence;
    const enemyDefenseRoll = rollDiceExpression(enemyDodgeVal) + defenseModifier;
    const enemyCondNote = enemyCondDefence ? ` ${activeEnemy.name} is ${conditionText(activeEnemy.conditions, 'defence')} to defend.` : '';

    // Calculate morality bonuses & keystone combat perks
    const { hitBonus, dmgBonus } = getMoralityCombatModifiers(activeEnemy, character.morality || 0);
    const keystoneMods = getKeystoneStatModifiers(character);
    const keystoneAtkDmg = keystoneMods.attackDamageBonus || 0;
    const keystoneSpellPwr = keystoneMods.spellPowerBonus || 0;

    if (maneuverType === 'melee') {
      // The main hand is whichever hand holds a weapon (not a shield); none means
      // unarmed. Two one-handed weapons strike twice, both at a penalty
      // (data/gearStats.js DUAL_WIELD, scaled by each weapon's weight).
      const dual = getDualWield(character.equipment);
      const mainItem = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && !isShieldName(i)) || null;
      const strikes = dual
        ? [{ item: dual.main, pen: getDualWieldPenalty(dual.main, 'main'), label: 'main hand' }, { item: dual.off, pen: getDualWieldPenalty(dual.off, 'off'), label: 'off hand' }]
        : [{ item: mainItem, pen: { hit: 0, damage: 0 }, label: null }];

      let enemyHp = activeEnemy.hp;
      let anyHit = false;
      const nextEnemyStatuses = { ...(activeEnemy.statuses || {}) };
      const notices = [];
      const names = [];
      // Hunger, exhaustion and a heavy load (utils/combatModifiers.js).
      const atkPen = getAttackPenalty(character);
      const atkPenStr = atkPen.text ? `, Penalties: ${atkPen.text}` : '';

      strikes.forEach((strike, idx) => {
        if (enemyHp <= 0) return; // the first blow already finished it
        const weaponProps = getRewardWeaponProfile(strike.item, character, activeEnemy, activeAdventureId);
        names.push(weaponProps.name);
        // Incorporeal / mundane-immune foes (utils/enemyDefense.js).
        const immunity = mundaneDamageFactor(activeEnemy, { magical: weaponProps.attackBonus > 0 });
        const applyImmunity = (dmg) => (immunity.factor === 1 ? dmg : Math.floor(dmg * immunity.factor));
        const immunityStr = immunity.note ? ` ${immunity.note}.` : '';
        const attr1Roll = rollAttribute(character.attributes.coordination || 1);
        const attr2Roll = rollAttribute(character.attributes.power || 1);
        let skillRoll = 0;
        const skillRanks = character.skills[weaponProps.skill] || 0;
        for (let i = 0; i < skillRanks; i++) skillRoll += rollDie(2);

        // The enemy dodges, or blocks if it carries a shield; style matchups apply.
        // Weapon traits (data/gearStats.js): flail ignores shields, crushing vs armor.
        const wType = weaponProps.type;
        const traitMods = traitDamageMods(wType, activeEnemy.armorSoak);
        const enemyDef = rollEnemyDefense(activeEnemy, getPlayerFightingStyle(character.equipment, 'melee'), rollDiceExpression, { ignoreShield: !!wType?.ignoresShield });
        const defenseRoll = enemyDef.roll;
        const traitNote = [weaponProps.traitHit ? `${wType.label} ${weaponProps.traitHit > 0 ? '+' : ''}${weaponProps.traitHit} to hit` : '', traitMods.damage ? `crushing +${traitMods.damage} vs armor` : ''].filter(Boolean).join('; ');
        const matchupStr = (enemyDef.notes.length ? ` Matchup: ${enemyDef.notes.join('; ')}.` : '') + (traitNote ? ` Weapon: ${traitNote}.` : '');
        const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.coordination, character.attributes.power, skillRanks);
        const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + hitBonus + weaponProps.attackBonus + weaponProps.traitHit + strike.pen.hit + atkPen.total + (idx === 0 ? (nextRollModifier || 0) : 0);
        const dualStr = strike.label ? ` (${strike.label}, dual wield ${strike.pen.hit} to hit, ${strike.pen.damage} damage)` : '';
        const rollStr = `Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Power: ${attr2Roll}, Skill: ${skillRoll}${atkPenStr}`;

        // Beat the defence by 8+: +3 damage; miss by 8+: Off Balance (utils/criticals.js).
        const crit = critBonus(totalRoll, defenseRoll);
        const critStr = crit ? CRIT_NOTE : '';
        if (isFumble(totalRoll, defenseRoll)) fumbled = true;
        const fumbleStr = isFumble(totalRoll, defenseRoll) ? FUMBLE_NOTE : '';

        if (totalRoll >= defenseRoll) {
          const rawDmg = Math.max(0, rollDiceExpression(weaponProps.dice) + dmgBonus + weaponProps.damageBonus + keystoneAtkDmg + strike.pen.damage + traitMods.damage);
          const soak = Math.max(0, rollDiceExpression(activeEnemy.armorSoak || "1d3") - traitMods.pierce);
          // A coated blade (venom, ember oil; utils/itemUses.js) adds its die past armor.
          const coat = coatingLeft > 0 ? coatingDamage(bladeCoating, activeEnemy) : { damage: 0, note: '' };
          if (coatingLeft > 0) coatingLeft -= 1;
          const netDmg = applyImmunity(Math.max(1, rawDmg - soak) + crit) + coat.damage;
          if (netDmg > 0) anyHit = true;
          enemyHp = Math.max(0, enemyHp - netDmg);
          const effectTexts = [];
          weaponProps.effects.forEach(effect => {
            if (effect.type === 'cooldown') {
              setCharacter(prev => setItemCooldownOnCharacter(prev, effect.itemName, effect.effectId, effect.reset, 8));
              effectTexts.push(effect.text);
            } else if (effect.type === 'poison') {
              const poisoned = Math.random() < effect.chance;
              effectTexts.push(`${effect.text}: ${poisoned ? 'poison applied' : 'no poison'}`);
              if (poisoned) nextEnemyStatuses.poisoned = true;
            } else if (effect.type === 'passive') {
              effectTexts.push(effect.text);
            }
          });
          const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}${weaponProps.attackBonus ? `, Weapon Bonus: +${weaponProps.attackBonus}` : ''}${weaponProps.damageBonus ? `, Reward Damage Bonus: +${weaponProps.damageBonus}` : ''}${effectTexts.length ? `, Reward Effects: ${effectTexts.join('; ')}` : ''}`;
          notices.push(`[Combat Action: Melee Strike${dualStr} using ${weaponProps.name} vs ${activeEnemy.name}. ${rollStr}${bonusesStr}) vs Defense Roll: ${defenseRoll}. Hit! Raw Damage: ${rawDmg} (includes +${dmgBonus} morality bonus${keystoneAtkDmg > 0 ? ` +${keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critStr}${coat.note ? ` ${coat.note}.` : ''} Net Damage: ${netDmg}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}.${matchupStr}${immunityStr}]`);
        } else if (enemyDef.defence === 'block') {
          // A shield block still lets part of the blow through (same rule as the player's).
          const rawDmg = Math.max(0, rollDiceExpression(weaponProps.dice) + dmgBonus + weaponProps.damageBonus + keystoneAtkDmg + strike.pen.damage + traitMods.damage);
          const soak = Math.max(0, rollDiceExpression(activeEnemy.armorSoak || "1d3") - traitMods.pierce);
          const shieldBlock = rollDie(enemyDef.blockDie);
          const netDmg = applyImmunity(Math.max(0, rawDmg - soak - shieldBlock));
          if (netDmg > 0) anyHit = true;
          enemyHp = Math.max(0, enemyHp - netDmg);
          notices.push(`[Combat Action: Melee Strike${dualStr} using ${weaponProps.name} vs ${activeEnemy.name}. ${rollStr}) vs Block Roll: ${defenseRoll}. Blocked by shield! Raw Damage: ${rawDmg}, Soak: ${soak}, Shield: 1d${enemyDef.blockDie} (${shieldBlock}). Net Damage: ${netDmg}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}.${fumbleStr}${matchupStr}${immunityStr}]`);
        } else {
          const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : ''}${weaponProps.attackBonus ? `, Weapon Bonus: +${weaponProps.attackBonus}` : ''}`;
          notices.push(`[Combat Action: Melee Strike${dualStr} using ${weaponProps.name} vs ${activeEnemy.name}. ${rollStr}${bonusesStr}) vs Defense Roll: ${defenseRoll}. Miss! no damage dealt.${fumbleStr}${matchupStr}]`);
        }
      });
      setNextRollModifier(0);

      const weaponLabel = names.filter(Boolean).length ? names.filter(Boolean).join(' and ') : 'bare hands';
      actionDesc = `I strike ${activeEnemy.name} with ${/'s\b/i.test(weaponLabel) ? '' : 'my '}${weaponLabel}!`;
      systemNotice = notices.join(' ') + (enemyHp === 0 ? ' [combat_end]' : '');
      // Count down the coating; it is gone after its last hit.
      if (bladeCoating && coatingLeft !== bladeCoating.hits) {
        setCharacter(prev => ({ ...prev, stats: { ...prev.stats, bladeCoating: coatingLeft > 0 ? { ...bladeCoating, hits: coatingLeft } : null } }));
        if (coatingLeft === 0) systemNotice += ` [Notice: the ${bladeCoating.label.toLowerCase()} on your blade is spent.]`;
      }
      if (anyHit) setActiveEnemy(prev => ({ ...prev, hp: enemyHp, statuses: nextEnemyStatuses }));
    } else if (maneuverType === 'ranged') {
      const rightItem = character.equipment?.hand_right;
      const leftItem = character.equipment?.hand_left;
      const isCrossbow = (rightItem && rightItem.toLowerCase().includes('crossbow')) || (leftItem && leftItem.toLowerCase().includes('crossbow'));
      const equippedRanged = [rightItem, leftItem].find(item => item && /\b(bow|crossbow|sling)\b/i.test(item));
      const isSling = !!equippedRanged && /\bsling\b/i.test(equippedRanged);
      const bowName = equippedRanged || (isCrossbow ? "Crossbow" : "Hunting Bow");
      const bowProfile = getRewardWeaponProfile(bowName, character, activeEnemy, activeAdventureId);
      const bowDice = isCrossbow && !equippedRanged ? "1d8" : bowProfile.dice;

      // Bow traits (data/gearStats.js): a short bow looses two quick shots at a
      // penalty; a crossbow hits hard and pierces armor but must reload after
      // every shot, which takes the next ranged action; a sling hurls stones.
      const bowType = bowProfile.type || getWeaponType(bowName);
      const atkPen = getAttackPenalty(character);
      const immunity = mundaneDamageFactor(activeEnemy, { magical: bowProfile.attackBonus > 0 });
      const applyImmunity = (dmg) => (immunity.factor === 1 ? dmg : Math.floor(dmg * immunity.factor));
      setNextRollModifier(0);

      if (bowType?.reload && character.stats?.weaponUnloaded) {
        actionDesc = `I work the windlass and reload my ${bowName}.`;
        systemNotice = `[Combat Action: Reload. The ${bowName} is cranked and loaded; no shot this action. It can fire on the next ranged attack.]`;
        setCharacter(prev => ({ ...prev, stats: { ...prev.stats, weaponUnloaded: false } }));
      } else {
        // A crossbow shoots bolts, a bow arrows, a sling stones (no arrow cost).
        ammoKind = isSling ? null : ammoKindForWeapon(bowName);
        const shots = isSling ? 1 : Math.min(bowType?.quick ? bowType.quick.strikes : 1, Math.max(1, countAmmo(character.inventory, ammoKind)));
        const shotPen = bowType?.quick ? bowType.quick.hit : 0;
        const traitHit = bowProfile.traitHit || 0;
        const traitMods = traitDamageMods(bowType, activeEnemy.armorSoak);
        const notices = [];
        let enemyHp = activeEnemy.hp;
        let anyRangedHit = false;
        const effectTexts = [];
        bowProfile.effects.forEach(effect => {
          if (effect.type === 'passive') {
            effectTexts.push(effect.text);
          }
        });

        for (let shot = 0; shot < shots && enemyHp > 0; shot++) {
          const attr1Roll = rollAttribute(character.attributes.coordination || 1);
          const attr2Roll = rollAttribute(character.attributes.coordination || 1);
          let skillRoll = 0;
          for (let i = 0; i < (character.skills.marksmanship || 0); i++) skillRoll += rollDie(2);
          const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.coordination, character.attributes.coordination, character.skills.marksmanship);
          const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + hitBonus + bowProfile.attackBonus + traitHit + atkPen.total + shotPen + (shot === 0 ? (nextRollModifier || 0) : 0);
          // Arrows/stones: a shield blocks them, nothing else parries them (data/gearStats.js).
          const enemyDef = rollEnemyDefense(activeEnemy, 'ranged');
          const rangedDefenseRoll = enemyDef.roll;
          const shotLabel = shots > 1 ? ` (quick shot ${shot + 1} of ${shots}, ${shotPen} to hit)` : '';
          const notes = [
            enemyDef.notes.length ? `Matchup: ${enemyDef.notes.join('; ')}.` : '',
            atkPen.text ? `Penalties: ${atkPen.text}.` : '',
            traitHit ? `Weapon trait: ${traitHit > 0 ? '+' : ''}${traitHit} to hit.` : '',
            traitMods.pierce ? `Bolt pierces ${traitMods.pierce} armor.` : '',
            immunity.note ? `${immunity.note}.` : '',
          ].filter(Boolean).join(' ');
          const rollStr = `Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Coord: ${attr2Roll}, Marksmanship: ${skillRoll}${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : ''}${bowProfile.attackBonus ? `, Weapon Bonus: +${bowProfile.attackBonus}` : ''}${traitHit ? `, Steady: ${traitHit > 0 ? '+' : ''}${traitHit}` : ''}${effectTexts.length ? `, Reward Effects: ${effectTexts.join('; ')}` : ''})`;
          const rawDmg = rollDiceExpression(bowDice) + dmgBonus + bowProfile.damageBonus + keystoneAtkDmg + traitMods.damage;
          const soak = Math.max(0, rollDiceExpression(activeEnemy.armorSoak || "1d3") - traitMods.pierce);
          // A shaft that strikes flesh or a shield is easier to find afterwards.
          if (!isSling) shotHits.push(totalRoll >= rangedDefenseRoll || enemyDef.defence === 'block');
          const crit = critBonus(totalRoll, rangedDefenseRoll);
          const fumbleStr = isFumble(totalRoll, rangedDefenseRoll) ? FUMBLE_NOTE : '';
          if (fumbleStr) fumbled = true;
          if (totalRoll >= rangedDefenseRoll) {
            anyRangedHit = true;
            const netDmg = applyImmunity(Math.max(1, rawDmg - soak) + crit);
            enemyHp = Math.max(0, enemyHp - netDmg);
            notices.push(`[Combat Action: Ranged Shot${shotLabel} using ${bowName} vs ${activeEnemy.name}. ${rollStr} vs Defense Roll: ${rangedDefenseRoll}. Hit! Raw Damage: ${rawDmg}, Soak: ${soak}.${crit ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}. ${notes}]`);
          } else if (enemyDef.defence === 'block') {
            const shieldBlock = rollDie(enemyDef.blockDie);
            const netDmg = applyImmunity(Math.max(0, rawDmg - soak - shieldBlock));
            enemyHp = Math.max(0, enemyHp - netDmg);
            notices.push(`[Combat Action: Ranged Shot${shotLabel} using ${bowName} vs ${activeEnemy.name}. ${rollStr} vs Block Roll: ${rangedDefenseRoll}. Caught on the shield! Raw Damage: ${rawDmg}, Soak: ${soak}, Shield: 1d${enemyDef.blockDie} (${shieldBlock}). Net Damage: ${netDmg}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}.${fumbleStr} ${notes}]`);
          } else {
            notices.push(`[Combat Action: Ranged Shot${shotLabel} using ${bowName} vs ${activeEnemy.name}. ${rollStr} vs Defense Roll: ${rangedDefenseRoll}. Miss! no damage dealt.${fumbleStr} ${notes}]`);
          }
          if (!isSling) consumesArrow += 1;
        }

        if (anyRangedHit) {
          bowProfile.effects.forEach(effect => {
            if (effect.type === 'cooldown') {
              setCharacter(prev => setItemCooldownOnCharacter(prev, effect.itemName, effect.effectId, effect.reset, 8));
            }
          });
        }

        actionDesc = shots > 1
          ? `I loose a quick pair of arrows at ${activeEnemy.name} with my ${bowName}!`
          : `I shoot a projectile at ${activeEnemy.name} with my ${bowName}!`;
        systemNotice = notices.join(' ') + (bowType?.reload ? ' [Notice: the crossbow is now unloaded; the next ranged action reloads it.]' : '') + (enemyHp === 0 ? ' [combat_end]' : '');
        if (enemyHp !== activeEnemy.hp) setActiveEnemy(prev => ({ ...prev, hp: enemyHp }));
        if (bowType?.reload) setCharacter(prev => ({ ...prev, stats: { ...prev.stats, weaponUnloaded: true } }));
      }
    } else if (maneuverType === 'arcane_attack') {
      const attr1Roll = rollAttribute(character.attributes.attunement || 1);
      const attr2Roll = rollAttribute(character.attributes.intellect || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills.arcane_shaping || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.attunement, character.attributes.intellect, skillRanks);
      const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + hitBonus + getAttackPenalty(character).total + (nextRollModifier || 0);
      const isHit = totalRoll >= enemyDefenseRoll;
      setNextRollModifier(0);

      actionDesc = `I project raw magical energy at ${activeEnemy.name}!`;
      consumesArcaneSp = true;
      if (isFumble(totalRoll, enemyDefenseRoll)) fumbled = true;

      if (isHit) {
        const rawDmg = rollDiceExpression("2d6") + dmgBonus + keystoneAtkDmg + keystoneSpellPwr;
        const soak = rollDiceExpression(activeEnemy.armorSoak || "1d3");
        const netDmg = Math.max(1, rawDmg - soak) + critBonus(totalRoll, enemyDefenseRoll);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneSpellPwr > 0 ? `, Void Weave: +${keystoneSpellPwr}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}`;
        systemNotice = `[Combat Action: Arcane Spell Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Attunement: ${attr1Roll}, Intellect: ${attr2Roll}, Arcane Shaping: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Radiant Arcane Damage: ${rawDmg} (includes +${dmgBonus} morality bonus${(keystoneSpellPwr + keystoneAtkDmg) > 0 ? ` +${keystoneSpellPwr + keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp }));
      } else {
        const bonusesStr = hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : '';
        systemNotice = `[Combat Action: Arcane Spell Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Attunement: ${attr1Roll}, Intellect: ${attr2Roll}, Arcane Shaping: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    } else if (maneuverType === 'divine_attack') {
      const attr1Roll = rollAttribute(character.attributes.empathy || 1);
      const attr2Roll = rollAttribute(character.attributes.willpower || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills.divine_manifestation || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.empathy, character.attributes.willpower, skillRanks);
      const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + hitBonus + getAttackPenalty(character).total + (nextRollModifier || 0);
      const isHit = totalRoll >= enemyDefenseRoll;
      setNextRollModifier(0);

      actionDesc = `I channel holy light to smite ${activeEnemy.name}!`;
      consumesDivineSp = true;
      if (isFumble(totalRoll, enemyDefenseRoll)) fumbled = true;

      if (isHit) {
        const rawDmg = rollDiceExpression("2d6") + dmgBonus + keystoneAtkDmg + keystoneSpellPwr;
        const soak = rollDiceExpression(activeEnemy.armorSoak || "1d3");
        const netDmg = Math.max(1, rawDmg - soak) + critBonus(totalRoll, enemyDefenseRoll);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneSpellPwr > 0 ? `, Void Weave: +${keystoneSpellPwr}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}`;
        systemNotice = `[Combat Action: Divine Smiting Spell vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Empathy: ${attr1Roll}, Willpower: ${attr2Roll}, Divine Manifestation: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Holy radiant damage: ${rawDmg} (includes +${dmgBonus} morality bonus${(keystoneSpellPwr + keystoneAtkDmg) > 0 ? ` +${keystoneSpellPwr + keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp }));
      } else {
        systemNotice = `[Combat Action: Divine Smiting Spell vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Empathy: ${attr1Roll}, Willpower: ${attr2Roll}, Divine Manifestation: ${skillRoll}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    } else if (maneuverType === 'throw') {
      // Throw from the pack (utils/ammoRecovery.js listThrowables; outcomes in
      // utils/throwing.js): Coordination + Power + Thrown Weapons. Weapons,
      // darts, rocks and the net are picked up after the fight; flasks and
      // smoke bombs are used up. Nothing but holy water touches the incorporeal.
      const spares = listThrowables(character.inventory, character.equipment);
      const choice = (throwItemName && spares.find(t => t.name === throwItemName)) || spares[0];
      if (!choice) return;
      const p = choice.profile;
      const atkPen = getAttackPenalty(character);
      const magic = getMagicBonus(choice.name);
      const throws = Math.min(p.quick || 1, choice.count);
      const notices = [];
      const hits = [];
      let enemyHp = activeEnemy.hp;
      let entangleRounds = 0;
      let weakens = false;
      let smokeChokesPlayer = false;

      if (p.effect === 'smoke') {
        // Acrid smoke on the foe. It chokes you too only when you are in the
        // melee with it: at range (your bow, or an archer foe) you stay clear.
        const playerAtRange = [character.equipment?.hand_right, character.equipment?.hand_left].some(i => i && /\b(bow|crossbow)\b/i.test(i));
        smokeChokesPlayer = !playerAtRange && activeEnemy.style !== 'ranged';
        const foeNote = isIncorporeal(activeEnemy) ? ` ${activeEnemy.name} does not breathe: the smoke has no effect on it.` : ` ${activeEnemy.name} is Choking (-3 to hit) for ${SMOKE_ROUNDS} rounds.`;
        const youNote = smokeChokesPlayer ? ` You are in the melee and in the cloud too: you are Choking (-3 to hit) for ${SMOKE_ROUNDS} rounds.` : ' You are at range, clear of the cloud.';
        notices.push(`[Combat Action: Smoke bomb thrown at ${activeEnemy.name}. Acrid smoke billows out.${foeNote}${youNote}]`);
        hits.push(false);
      } else {
        for (let i = 0; i < throws && enemyHp > 0; i++) {
          const attr1Roll = rollAttribute(character.attributes.coordination || 1);
          const attr2Roll = rollAttribute(character.attributes.power || 1);
          let skillRoll = 0;
          for (let s = 0; s < (character.skills.thrown_weapons || 0); s++) skillRoll += rollDie(2);
          const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.coordination, character.attributes.power, character.skills.thrown_weapons);
          const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + hitBonus + (p.hit || 0) + magic + atkPen.total + (i === 0 ? (nextRollModifier || 0) : 0);
          // A net cannot be caught on a shield: the foe can only dodge it.
          const enemyDef = p.unblockable
            ? { roll: enemyDefenseRoll, defence: 'dodge', blockDie: 0, notes: [] }
            : rollEnemyDefense(activeEnemy, 'ranged');
          const hit = totalRoll >= enemyDef.roll;
          const blocked = !hit && enemyDef.defence === 'block';
          const r = resolveThrow({ profile: p, enemy: { ...activeEnemy, hp: enemyHp }, hit, blocked, blockDie: enemyDef.blockDie, bonusDamage: dmgBonus + magic + keystoneAtkDmg, critical: critBonus(totalRoll, enemyDef.roll), rollDie });
          if (isFumble(totalRoll, enemyDef.roll)) fumbled = true;
          hits.push(hit || blocked);
          enemyHp = Math.max(0, enemyHp - r.damage);
          if (r.entangleRounds) entangleRounds = Math.max(entangleRounds, r.entangleRounds);
          if (r.weakens) weakens = true;
          const label = throws > 1 ? ` (throw ${i + 1} of ${throws})` : '';
          const rollStr = `Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Power: ${attr2Roll}, Thrown Weapons: ${skillRoll}${p.hit ? `, ${p.label} ${p.hit > 0 ? '+' : ''}${p.hit}` : ''}${magic ? `, Weapon Bonus: +${magic}` : ''}${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : ''}${atkPen.text ? `, Penalties: ${atkPen.text}` : ''})`;
          const result = r.outcome === 'no_effect' ? 'No effect!'
            : r.outcome === 'miss' ? 'Miss!'
              : p.effect === 'entangle' ? 'Hit!'
                : r.outcome === 'blocked' ? `Blocked! Raw Damage: ${r.raw}, Soak: ${r.soak}. Net Damage: ${r.damage}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}.`
                  : `Hit! Raw Damage: ${p.dice} (${r.raw}), Soak: ${r.soak}. Net Damage: ${r.damage}. Enemy HP is now ${enemyHp}/${activeEnemy.maxHp}.`;
          notices.push(`[Combat Action: Throw ${choice.name}${label} vs ${activeEnemy.name}. ${rollStr} vs ${enemyDef.defence === 'block' ? 'Block' : 'Dodge'} Roll: ${enemyDef.roll}. ${result}${r.critical ? CRIT_NOTE : ''}${isFumble(totalRoll, enemyDef.roll) ? FUMBLE_NOTE : ''}${r.note ? ` ${r.note}.` : ''}${enemyDef.notes.length ? ` Matchup: ${enemyDef.notes.join('; ')}.` : ''}]`);
        }
      }

      systemNotice = notices.join(' ')
        + (p.consumed ? ` [Notice: the ${choice.name} is used up.]` : ` [Notice: ${throws > 1 ? `${throws} ${choice.name}` : `the ${choice.name}`} can be picked up after the fight.]`)
        + (entangleRounds ? ` [Notice: ${activeEnemy.name} is entangled for ${entangleRounds} round${entangleRounds === 1 ? '' : 's'}: it can only struggle free; emit no [enemy_attack] for it until then.]` : '')
        + (enemyHp === 0 ? ' [combat_end]' : '');
      setActiveEnemy(prev => {
        if (!prev) return prev;
        let conditions = prev.conditions || [];
        if (entangleRounds) conditions = addCondition(conditions, 'entangled', entangleRounds, { fresh: true });
        if (p.effect === 'smoke' && !isIncorporeal(activeEnemy)) conditions = addCondition(conditions, 'choking', SMOKE_ROUNDS, { fresh: true });
        return { ...prev, hp: enemyHp, conditions, ...(weakens ? { weakened: true } : {}) };
      });
      actionDesc = p.effect === 'smoke' ? `I hurl a smoke bomb at ${activeEnemy.name}!`
        : p.effect === 'entangle' ? `I cast my net over ${activeEnemy.name}!`
          : `I hurl my ${choice.name} at ${activeEnemy.name}!`;
      thrownItem = { name: choice.name, count: p.effect === 'smoke' ? 1 : hits.length, hits, consumed: Boolean(p.consumed), smokeChokesPlayer };
    } else if (maneuverType === 'block') {
      setCombatStance('block');
      actionDesc = `I brace myself and raise my defenses to block incoming strikes!`;
      systemNotice = `[Combat Action: Player takes Block Stance. Next defense rolls get +4 bonus (+2 if dodging).]`;
    } else if (maneuverType === 'arcane_block') {
      consumesArcaneSp = true;
      setCombatStance('arcane_block');
      actionDesc = `I cast an Arcane Barrier to shield myself from attacks!`;
      systemNotice = `[Combat Action: Player takes Arcane Shield Stance. Spend 1 Arcane SP. Next defense rolls get +6 barrier bonus (+4 if dodging).]`;
    } else if (maneuverType === 'divine_block') {
      consumesDivineSp = true;
      setCombatStance('divine_block');
      actionDesc = `I conjure a Divine Aegis to shield myself from attacks!`;
      systemNotice = `[Combat Action: Player takes Divine Aegis Stance. Spend 1 Divine SP. Next defense rolls get +6 holy barrier bonus (+4 if dodging).]`;
    } else if (maneuverType === 'cinderbreath') {
      // The Fire elemental power, resolved by the engine (utils/conditions.js).
      // A cone of flame cannot be dodged: it always hits. A foe with a shield
      // may block it, Attunement + Power + Arcane Shaping against its block;
      // a winning block takes the brunt on the shield and the foe does not
      // catch fire. Otherwise the full fire dice land and the foe Burns.
      if ((character.stats?.elementalAbility || '').toLowerCase() !== 'fire' || character.stats?.elementalAbilityUsed) return;
      const atkPen = getAttackPenalty(character);
      const attr1Roll = rollAttribute(character.attributes.attunement || 1);
      const attr2Roll = rollAttribute(character.attributes.power || 1);
      let skillRoll = 0;
      for (let i = 0; i < (character.skills.arcane_shaping || 0); i++) skillRoll += rollDie(2);
      const luckGain = bendAttack(attr1Roll + attr2Roll + skillRoll, character.attributes.attunement, character.attributes.power, character.skills.arcane_shaping);
      const totalRoll = attr1Roll + attr2Roll + skillRoll + luckGain + atkPen.total + (nextRollModifier || 0);
      setNextRollModifier(0);
      const enemyDef = rollEnemyDefense(activeEnemy, 'none');
      const canBlock = enemyDef.defence === 'block';
      const blocked = canBlock && enemyDef.roll > totalRoll;
      const shieldBlock = blocked ? rollDie(enemyDef.blockDie) : 0;
      const fire = resolveCinderbreath({ level: character.stats?.level || 1, enemy: activeEnemy, blocked, shieldBlock });
      const nextHp = Math.max(0, activeEnemy.hp - fire.net);
      setActiveEnemy(prev => (prev ? {
        ...prev,
        hp: nextHp,
        conditions: fire.burns ? addCondition(prev.conditions, 'burning', CINDERBREATH_BURN_ROUNDS, { fresh: true }) : (prev.conditions || []),
      } : prev));
      setCharacter(prev => ({ ...prev, stats: { ...prev.stats, elementalAbilityUsed: true } }));

      const affinityStr = fire.affinity === 'immune'
        ? ` ${activeEnemy.name} is a creature of fire: the flames do it no harm.`
        : fire.affinity === 'vulnerable' ? ` ${activeEnemy.name} is a creature of ice: fire deals half again as much.` : '';
      const penStr = atkPen.text ? `, Penalties: ${atkPen.text}` : '';
      actionDesc = `I unleash Cinderbreath, a roaring cone of flame, at ${activeEnemy.name}!`;
      const contestStr = canBlock
        ? `Casting Roll: ${totalRoll} (Attunement: ${attr1Roll}, Power: ${attr2Roll}, Arcane Shaping: ${skillRoll}${penStr}) vs Shield Block: ${enemyDef.roll}. ${blocked ? `Caught on the shield! Shield: 1d${enemyDef.blockDie} (${shieldBlock}); the flames do not take hold.` : 'The flames roar past the shield. Hit!'}`
        : 'A cone of flame cannot be dodged and the foe has no shield. Hit!';
      systemNotice = `[Combat Action: Cinderbreath (Fire elemental power, once between rests) vs ${activeEnemy.name}. ${contestStr} Fire Damage: ${fire.dice} (${fire.raw}), armor soak halved to ${fire.soak}.${affinityStr} Net Damage: ${fire.net}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.${fire.burns ? ` ${activeEnemy.name} is set alight: Burning for ${CINDERBREATH_BURN_ROUNDS} rounds, 1d4 each round that armor does not stop.` : ''}${canBlock && enemyDef.notes.length ? ` Block notes: ${enemyDef.notes.join('; ')}.` : ''} The engine has resolved the power and marked it spent; narrate the flames, do not roll damage or output [elemental_ability_used].]${nextHp === 0 ? ' [combat_end]' : ''}`;
    } else if (maneuverType === 'stone_mantle') {
      // The Earth power: no roll, it simply takes hold. The mantle is added
      // after sendPlayerAction ticks this turn's conditions, so it covers the
      // foe's reply and the rounds after it.
      if ((character.stats?.elementalAbility || '').toLowerCase() !== 'earth' || character.stats?.elementalAbilityUsed) return;
      const rounds = stoneMantleRounds(character.stats?.level || 1);
      stoneMantle = rounds;
      actionDesc = 'I call on Stone Mantle, and my skin hardens into living stone!';
      systemNotice = `[Combat Action: Stone Mantle (Earth elemental power, once between rests). For ${rounds} rounds the player has +1d6 soak against physical blows, stacking with armor (not against curses or terror). The engine has applied it and marked the power spent; narrate it, do not output status or elemental_ability_used tags. ${activeEnemy.name} acts as normal.]`;
      recordDiceRoll({ type: 'combat_stance', title: 'Stone Mantle', subtitle: `+1d6 soak for ${rounds} rounds`, maneuverType, detailsText: systemNotice });
    } else if (maneuverType === 'tide_mend') {
      // The Water power: resolved in sendPlayerAction with the healing items.
      if ((character.stats?.elementalAbility || '').toLowerCase() !== 'water' || character.stats?.elementalAbilityUsed) return;
      elementalPower = 'tide_mend';
      actionDesc = 'I draw cooling water through my body with Tide Mend!';
      systemNotice = `[Combat Action: Tide Mend (Water elemental power), the player's action this round; see the Power Used line for the healing. ${activeEnemy.name} acts as normal.]`;
    } else if (maneuverType === 'gale_flash') {
      // The Air power: blinding wind burst that blinds the foe for 2 rounds.
      if ((character.stats?.elementalAbility || '').toLowerCase() !== 'air' || character.stats?.elementalAbilityUsed) return;
      setActiveEnemy(prev => (prev ? { ...prev, conditions: addCondition(prev.conditions, 'blinded', 2, { fresh: true }) } : prev));
      setCharacter(prev => ({ ...prev, stats: { ...prev.stats, elementalAbilityUsed: true } }));
      actionDesc = `I unleash Gale Flash, blasting ${activeEnemy.name} with blinding wind and dust!`;
      systemNotice = `[Combat Action: Gale Flash (Air elemental power, once between rests). ${activeEnemy.name} is Blinded (-3 to hit, -2 to defend) for 2 rounds. The engine has resolved the power and marked it spent; narrate the sudden flash of wind and do not output elemental_ability_used tags.]`;
      recordDiceRoll({ type: 'combat_stance', title: 'Gale Flash', subtitle: `Blinded ${activeEnemy.name} for 2 rounds`, maneuverType, detailsText: systemNotice });
    } else if (maneuverType === 'threadstep') {
      // The Aether power: blink-step out of restraints/prone and gain +3 on next check/defense.
      if ((character.stats?.elementalAbility || '').toLowerCase() !== 'aether' || character.stats?.elementalAbilityUsed) return;
      setCharacter(prev => ({
        ...prev,
        stats: {
          ...prev.stats,
          elementalAbilityUsed: true,
          statuses: (prev.stats?.statuses || []).filter(s => !/entangled|restrained|prone|off_balance/i.test(s?.name || s?.id || '')),
        },
      }));
      setNextRollModifier(m => (m || 0) + 3);
      actionDesc = `I invoke Threadstep, folding space in a violet flicker to slip clear of ${activeEnemy.name}'s reach!`;
      systemNotice = `[Combat Action: Threadstep (Aether elemental power, once between rests). The player blinks clear of restraints/prone and gains +3 to their next roll. The engine has resolved the power and marked it spent; narrate the planar blink and do not output elemental_ability_used tags.]`;
      recordDiceRoll({ type: 'combat_stance', title: 'Threadstep', subtitle: 'Cleared restraints & +3 next roll', maneuverType, detailsText: systemNotice });
    }

    // Spells take the same hunger, exhaustion and condition penalties as weapons.
    if (['arcane_attack', 'divine_attack'].includes(maneuverType)) {
      const spellPen = getAttackPenalty(character).text;
      if (spellPen || enemyCondNote) systemNotice += ` [Spell roll notes:${spellPen ? ` penalties ${spellPen}.` : ''}${enemyCondNote}]`;
    }

    if (['melee', 'ranged', 'throw', 'arcane_attack', 'divine_attack', 'cinderbreath'].includes(maneuverType)) {
      const isHit = systemNotice.includes('. Hit!');
      recordDiceRoll({
        type: 'combat_attack',
        title: maneuverType === 'melee' ? 'Melee Strike' :
               maneuverType === 'ranged' ? 'Ranged Shot' :
               maneuverType === 'throw' ? 'Throw' :
               maneuverType === 'cinderbreath' ? 'Cinderbreath' :
               maneuverType === 'arcane_attack' ? 'Arcane Spell Strike' : 'Divine Smiting Spell',
        subtitle: `vs ${activeEnemy.name}`,
        target: activeEnemy.name,
        maneuverType,
        hit: isHit,
        enemyRemainingHp: activeEnemy.hp,
        enemyMaxHp: activeEnemy.maxHp,
        detailsText: systemNotice
      });
    } else if (['block', 'arcane_block', 'divine_block'].includes(maneuverType)) {
      recordDiceRoll({
        type: 'combat_stance',
        title: `Combat Stance: ${maneuverType.replace('_', ' ').toUpperCase()}`,
        subtitle: actionDesc,
        maneuverType,
        detailsText: systemNotice
      });
    }

    if (fumbled && ['arcane_attack', 'divine_attack'].includes(maneuverType)) systemNotice += ` [${FUMBLE_NOTE.trim()}]`;

    // Trigger AI GM prompt payload. sendPlayerAction books the turn (time,
    // fatigue, inventory) synchronously, before its first await, and in combat
    // it writes the inventory and SP it read at the start of the turn. So the
    // maneuver's own costs are applied after that call, or they would be
    // overwritten: arrows were never used up and spells cost no SP.
    const finalPayload = `${tickNotice}${systemNotice}${luckNote} ${actionDesc}`;
    const sending = sendPlayerAction(finalPayload, apiKey, sandbox, null, 'moderate', 0, null, 'free', elementalPower, strikeLeftFoeAlive(systemNotice));

    // The bend is spent on this action's roll (utils/luck.js).
    if (luckUsed) setCharacter(prev => ({ ...prev, progression: spendArmedLuck(prev.progression) }));

    // Stone Mantle takes hold after this turn's tick (utils/conditions.js).
    if (stoneMantle) {
      setCharacter(prev => ({
        ...prev,
        stats: {
          ...prev.stats,
          elementalAbilityUsed: true,
          statuses: addCondition(prev.stats?.statuses || [], 'stone_mantle', stoneMantle).map(s => ({ ...s, name: s.name || s.id })),
        },
      }));
    }

    // What was thrown leaves the pack. Weapons, darts, rocks and the net are
    // picked up after the fight; flasks and smoke bombs are used up. Smoke in a
    // melee chokes the thrower too.
    if (thrownItem) {
      setCharacter(prev => {
        let inventory = prev.inventory;
        let spentAmmo = prev.stats?.spentAmmo;
        for (let n = 0; n < thrownItem.count; n++) {
          const spare = listThrowables(inventory, prev.equipment).find(t => t.name === thrownItem.name);
          if (!spare) break;
          inventory = takeItemAt(inventory, spare.index);
          if (!thrownItem.consumed) spentAmmo = recordSpent(spentAmmo, thrownItem.name, 'thrown', thrownItem.hits[n] ?? false);
        }
        const statuses = thrownItem.smokeChokesPlayer
          ? addCondition(prev.stats?.statuses || [], 'choking', SMOKE_ROUNDS).map(s => ({ ...s, name: s.name || s.id }))
          : prev.stats?.statuses;
        return { ...prev, inventory, stats: { ...prev.stats, spentAmmo, statuses } };
      });
    }

    // A fumble leaves you Off Balance until your next action (utils/criticals.js).
    // Added after sendPlayerAction ticks this turn's conditions, so it lasts
    // through the foe's reply.
    if (fumbled) {
      setCharacter(prev => ({
        ...prev,
        stats: { ...prev.stats, statuses: addCondition(prev.stats?.statuses || [], 'off_balance', 1).map(s => ({ ...s, name: s.name || s.id })) },
      }));
    }

    if (consumesArrow || consumesArcaneSp || consumesDivineSp) {
      setCharacter(prev => {
        let nextInv = [...prev.inventory];
        const nextStats = { ...prev.stats };
        let spent = nextStats.spentAmmo || {};

        // A crossbow uses bolts and a bow arrows; each shot is remembered as a
        // hit or a miss for the search after the fight (utils/ammoRecovery.js).
        for (let n = 0; n < consumesArrow; n++) {
          const taken = takeOneAmmo(nextInv, ammoKind);
          nextInv = taken.inventory;
          if (taken.name) spent = recordSpent(spent, taken.name, ammoKind, shotHits[n] ?? false);
        }
        nextStats.spentAmmo = spent;
        if (consumesArcaneSp) {
          nextStats.arcaneSP = Math.max(0, (nextStats.arcaneSP || 0) - 1);
        }
        if (consumesDivineSp) {
          nextStats.divineSP = Math.max(0, (nextStats.divineSP || 0) - 1);
        }

        return {
          ...prev,
          inventory: nextInv,
          stats: nextStats
        };
      });
    }

    await sending;
  };

  const executeCounterAttack = async (counterType, apiKey, sandbox) => {
    if (!activeEnemy || isLoading) return;

    const rollDie = (s) => Math.floor(Math.random() * s) + 1;
    let actionDesc = "";
    let systemNotice = "";
    
    // Clear the opportunity state immediately
    setCounterOpportunities(null);

    // Retrieve enemy defenses info (conditions such as stunned lower it)
    const enemyDodgeVal = activeEnemy.defenses?.dodge || activeEnemy.defenses?.block || "10";
    const defenseModifier = (activeEnemy.defenseModifier ?? activeEnemy.scaling?.defenseModifier ?? 0) + conditionMods(activeEnemy.conditions).defence;
    const enemyDefenseRoll = rollDiceExpression(enemyDodgeVal) + defenseModifier;

    // Calculate morality bonuses & keystone combat perks
    const { hitBonus, dmgBonus } = getMoralityCombatModifiers(activeEnemy, character.morality || 0);
    const keystoneMods = getKeystoneStatModifiers(character);
    const keystoneAtkDmg = keystoneMods.attackDamageBonus || 0;
    const keystoneSpellPwr = keystoneMods.spellPowerBonus || 0;

    if (counterType === 'melee') {
      // Counter with the weapon hand, not a shield (same rule as a melee strike).
      const rightItem = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && !isShieldName(i)) || null;
      const weaponProps = getRewardWeaponProfile(rightItem, character, activeEnemy, activeAdventureId);
      
      const attr1Roll = rollAttribute(character.attributes.coordination || 1);
      const attr2Roll = rollAttribute(character.attributes.power || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills[weaponProps.skill] || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const atkPen = getAttackPenalty(character);
      const totalRoll = attr1Roll + attr2Roll + skillRoll + hitBonus + weaponProps.attackBonus + weaponProps.traitHit + atkPen.total;
      const isHit = totalRoll >= enemyDefenseRoll;
      const immunity = mundaneDamageFactor(activeEnemy, { magical: weaponProps.attackBonus > 0 });
      const counterTrait = traitDamageMods(weaponProps.type, activeEnemy.armorSoak);

      actionDesc = `*Reacting instantly, I launch a Melee Counter-Strike at ${activeEnemy.name} with ${/'s\b/i.test(weaponProps.name) ? '' : 'my '}${weaponProps.name}!*`;

      if (isHit) {
        const rawDmg = rollDiceExpression(weaponProps.dice) + dmgBonus + weaponProps.damageBonus + keystoneAtkDmg + counterTrait.damage;
        const soak = rollDiceExpression(activeEnemy.armorSoak || "1d3");
        const counterCrit = critBonus(totalRoll, enemyDefenseRoll);
        const netDmg = immunity.factor === 1 ? Math.max(1, rawDmg - soak) + counterCrit : Math.floor((Math.max(1, rawDmg - soak) + counterCrit) * immunity.factor);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);
        const effectTexts = [];
        const nextEnemyStatuses = { ...(activeEnemy.statuses || {}) };

        weaponProps.effects.forEach(effect => {
          if (effect.type === 'cooldown') {
            setCharacter(prev => setItemCooldownOnCharacter(prev, effect.itemName, effect.effectId, effect.reset, 8));
            effectTexts.push(effect.text);
          } else if (effect.type === 'poison') {
            const poisoned = Math.random() < effect.chance;
            effectTexts.push(`${effect.text}: ${poisoned ? 'poison applied' : 'no poison'}`);
            if (poisoned) nextEnemyStatuses.poisoned = true;
          } else if (effect.type === 'passive') {
            effectTexts.push(effect.text);
          }
        });

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}${weaponProps.attackBonus ? `, Weapon Bonus: +${weaponProps.attackBonus}` : ''}${weaponProps.damageBonus ? `, Reward Damage Bonus: +${weaponProps.damageBonus}` : ''}${effectTexts.length ? `, Reward Effects: ${effectTexts.join('; ')}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Melee Strike using ${weaponProps.name} vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Power: ${attr2Roll}, Skill: ${skillRoll}${bonusesStr}${atkPen.text ? `, Penalties: ${atkPen.text}` : ''}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Raw Damage: ${rawDmg} (includes +${dmgBonus} morality bonus${keystoneAtkDmg > 0 ? ` +${keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.${immunity.note ? ` ${immunity.note}.` : ''}]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp, statuses: nextEnemyStatuses }));
      } else {
        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : ''}${weaponProps.attackBonus ? `, Weapon Bonus: +${weaponProps.attackBonus}` : ''}${atkPen.text ? `, Penalties: ${atkPen.text}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Melee Strike using ${weaponProps.name} vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Power: ${attr2Roll}, Skill: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    } else if (counterType === 'ranged') {
      const rightItem = character.equipment?.hand_right;
      const leftItem = character.equipment?.hand_left;
      const isCrossbow = (rightItem && rightItem.toLowerCase().includes('crossbow')) || (leftItem && leftItem.toLowerCase().includes('crossbow'));
      const equippedRanged = [rightItem, leftItem].find(item => item && /\b(bow|crossbow|sling)\b/i.test(item));
      const isSling = !!equippedRanged && /\bsling\b/i.test(equippedRanged);
      const bowName = equippedRanged || (isCrossbow ? "Crossbow" : "Hunting Bow");
      const bowProfile = getRewardWeaponProfile(bowName, character, activeEnemy, activeAdventureId);
      const bowType = bowProfile.type || getWeaponType(bowName);
      const bowDice = isCrossbow && !equippedRanged ? "1d8" : bowProfile.dice;
      const traitHit = bowProfile.traitHit || 0;
      const traitMods = traitDamageMods(bowType, activeEnemy.armorSoak);

      const attr1Roll = rollAttribute(character.attributes.coordination || 1);
      const attr2Roll = rollAttribute(character.attributes.coordination || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills.marksmanship || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const atkPen = getAttackPenalty(character);
      const totalRoll = attr1Roll + attr2Roll + skillRoll + hitBonus + bowProfile.attackBonus + traitHit + atkPen.total;
      const isHit = totalRoll >= enemyDefenseRoll;
      const immunity = mundaneDamageFactor(activeEnemy, { magical: bowProfile.attackBonus > 0 });

      actionDesc = `*Seizing the opening, I launch a Ranged Counter-Strike at ${activeEnemy.name} with my ${bowName}!*`;

      if (isHit) {
        const rawDmg = rollDiceExpression(bowDice) + dmgBonus + bowProfile.damageBonus + keystoneAtkDmg + traitMods.damage;
        const soak = Math.max(0, rollDiceExpression(activeEnemy.armorSoak || "1d3") - traitMods.pierce);
        const counterCrit = critBonus(totalRoll, enemyDefenseRoll);
        const netDmg = immunity.factor === 1 ? Math.max(1, rawDmg - soak) + counterCrit : Math.floor((Math.max(1, rawDmg - soak) + counterCrit) * immunity.factor);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);
        const effectTexts = [];
        if (isSling) effectTexts.push('Sling stone (no arrows spent)');

        bowProfile.effects.forEach(effect => {
          if (effect.type === 'cooldown') {
            setCharacter(prev => setItemCooldownOnCharacter(prev, effect.itemName, effect.effectId, effect.reset, 8));
            effectTexts.push(effect.text);
          } else if (effect.type === 'passive') {
            effectTexts.push(effect.text);
          }
        });

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}${bowProfile.attackBonus ? `, Weapon Bonus: +${bowProfile.attackBonus}` : ''}${bowProfile.damageBonus ? `, Reward Damage Bonus: +${bowProfile.damageBonus}` : ''}${effectTexts.length ? `, Reward Effects: ${effectTexts.join('; ')}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Ranged Shot using ${bowName} vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Coord: ${attr2Roll}, Marksmanship: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Raw Damage: ${rawDmg} (includes +${dmgBonus} morality bonus${keystoneAtkDmg > 0 ? ` +${keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp }));
      } else {
        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : ''}${bowProfile.attackBonus ? `, Weapon Bonus: +${bowProfile.attackBonus}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Ranged Shot using ${bowName} vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Coord: ${attr1Roll}, Coord: ${attr2Roll}, Marksmanship: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    } else if (counterType === 'arcane') {
      const attr1Roll = rollAttribute(character.attributes.attunement || 1);
      const attr2Roll = rollAttribute(character.attributes.intellect || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills.arcane_shaping || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const totalRoll = attr1Roll + attr2Roll + skillRoll + hitBonus + getAttackPenalty(character).total;
      const isHit = totalRoll >= enemyDefenseRoll;

      actionDesc = `*In a flash of light, I unleash an Arcane Counter-Strike at ${activeEnemy.name}!*`;

      if (isHit) {
        const rawDmg = rollDiceExpression("2d6") + dmgBonus + keystoneAtkDmg + keystoneSpellPwr;
        const soak = rollDiceExpression(activeEnemy.armorSoak || "1d3");
        const netDmg = Math.max(1, rawDmg - soak) + critBonus(totalRoll, enemyDefenseRoll);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneSpellPwr > 0 ? `, Void Weave: +${keystoneSpellPwr}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Arcane Counter-Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Attunement: ${attr1Roll}, Intellect: ${attr2Roll}, Arcane Shaping: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Radiant Arcane Damage: ${rawDmg} (includes +${dmgBonus} morality bonus${(keystoneSpellPwr + keystoneAtkDmg) > 0 ? ` +${keystoneSpellPwr + keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp }));
      } else {
        const bonusesStr = hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : '';
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Arcane Counter-Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Attunement: ${attr1Roll}, Intellect: ${attr2Roll}, Arcane Shaping: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    } else if (counterType === 'divine') {
      const attr1Roll = rollAttribute(character.attributes.empathy || 1);
      const attr2Roll = rollAttribute(character.attributes.willpower || 1);
      
      let skillRoll = 0;
      const skillRanks = character.skills.divine_manifestation || 0;
      for (let i = 0; i < skillRanks; i++) {
        skillRoll += rollDie(2);
      }

      const totalRoll = attr1Roll + attr2Roll + skillRoll + hitBonus + getAttackPenalty(character).total;
      const isHit = totalRoll >= enemyDefenseRoll;

      actionDesc = `*With holy wrath, I strike back with a Divine Counter-Strike at ${activeEnemy.name}!*`;

      if (isHit) {
        const rawDmg = rollDiceExpression("2d6") + dmgBonus + keystoneAtkDmg + keystoneSpellPwr;
        const soak = rollDiceExpression(activeEnemy.armorSoak || "1d3");
        const netDmg = Math.max(1, rawDmg - soak) + critBonus(totalRoll, enemyDefenseRoll);
        const nextHp = Math.max(0, activeEnemy.hp - netDmg);

        const bonusesStr = `${hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}, Morality Dmg Bonus: +${dmgBonus}` : ''}${keystoneSpellPwr > 0 ? `, Void Weave: +${keystoneSpellPwr}` : ''}${keystoneAtkDmg > 0 ? `, Cinder Might: +${keystoneAtkDmg}` : ''}`;
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Divine Counter-Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Empathy: ${attr1Roll}, Willpower: ${attr2Roll}, Divine Manifestation: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Hit! Holy radiant damage: ${rawDmg} (includes +${dmgBonus} morality bonus${(keystoneSpellPwr + keystoneAtkDmg) > 0 ? ` +${keystoneSpellPwr + keystoneAtkDmg} keystone` : ''}), Soak: ${soak}.${critBonus(totalRoll, enemyDefenseRoll) ? CRIT_NOTE : ''} Net Damage: ${netDmg}. Enemy HP is now ${nextHp}/${activeEnemy.maxHp}.]`;

        if (nextHp === 0) {
          systemNotice += " [combat_end]";
        }

        setActiveEnemy(prev => ({ ...prev, hp: nextHp }));
      } else {
        const bonusesStr = hitBonus > 0 ? `, Morality Hit Bonus: +${hitBonus}` : '';
        systemNotice = `[Combat Action: Opportunity Counter-Attack! Divine Counter-Strike vs ${activeEnemy.name}. Attack Roll: ${totalRoll} (Empathy: ${attr1Roll}, Willpower: ${attr2Roll}, Divine Manifestation: ${skillRoll}${bonusesStr}) vs Defense Roll: ${enemyDefenseRoll}. Miss! no damage dealt.]`;
      }
    }

    const isHit = systemNotice.includes('. Hit!');
    recordDiceRoll({
      type: 'combat_attack',
      title: `Opportunity Counter (${counterType.charAt(0).toUpperCase() + counterType.slice(1)})`,
      subtitle: `vs ${activeEnemy.name}`,
      target: activeEnemy.name,
      maneuverType: `counter_${counterType}`,
      hit: isHit,
      enemyRemainingHp: activeEnemy.hp,
      enemyMaxHp: activeEnemy.maxHp,
      detailsText: systemNotice
    });

    // Trigger AI GM prompt payload. A ranged counter looses a real arrow or
    // bolt: taken after sendPlayerAction books the turn (see runCombatManeuver)
    // and remembered for the search after the fight.
    const finalPayload = `${systemNotice} ${actionDesc}`;
    const sending = sendPlayerAction(finalPayload, apiKey, sandbox, null, 'moderate', 0, null, 'free', null, strikeLeftFoeAlive(systemNotice));
    // A spell counter costs 1 SP like any combat spell (it used to be free).
    if (counterType === 'arcane' || counterType === 'divine') {
      const pool = counterType === 'arcane' ? 'arcaneSP' : 'divineSP';
      setCharacter(prev => ({ ...prev, stats: { ...prev.stats, [pool]: Math.max(0, (prev.stats?.[pool] || 0) - 1) } }));
    }
    if (counterType === 'ranged') {
      const bow = [character.equipment?.hand_right, character.equipment?.hand_left].find(i => i && /\b(bow|crossbow)\b/i.test(i));
      const kind = ammoKindForWeapon(bow);
      setCharacter(prev => {
        const taken = takeOneAmmo(prev.inventory, kind);
        if (!taken.name) return prev;
        return { ...prev, inventory: taken.inventory, stats: { ...prev.stats, spentAmmo: recordSpent(prev.stats?.spentAmmo, taken.name, kind, isHit) } };
      });
    }
    await sending;
  };

  return {
    character,
    activeSlotIndex,
    handoffState,
    pendingResurrection,
    beginResurrection,
    startPatrol,
    leavePatrol,
    startArenaBout,
    leaveArena,
    reclaimDepotGear,
    completeResurrection,
    returnToInterruptedAdventure,
    initializeMerchantStock,
    trainSkillWithMerchant,
    spendSkillPoints,
    claimPendingRewardChoice,
    triggerPriceRecovery,
    buyItemFromMerchant,
    sellItemToMerchant,
    adjustMerchantRelationship,
    buyTavernService,
    updateCharacterStats,
    activeGmId,
    activeGm,
    gmEnergies,
    history,
    journal,
    skillTally,
    lastCheck,
    isLoading,
    apiError,
    warningMessage,
    isUpgradeScreenVisible,
    activeAdventureId,
    safetyState,
    nextRollModifier,
    createCharacter,
    sendPlayerAction,
    eatRation,
    restCharacter,
    convertSP,
    swapGmVoluntarily,
    triggerManualVisualization,
    executeMilestoneUpgrades,
    isGmDepleted,
    isGmLocked,
    getResetCountdown,
    closeUpgradeScreen: () => setIsUpgradeScreenVisible(false),
    resetGame,
    updateCharacterPortrait,
    quitActiveAdventure,
    exitAdventureSavingProgress,
    retryLastAction,
    canRetryLastAction: !!lastActionParams?.snapshot && !isLoading,
    setActiveAdventureId,
    startAdventure,
    userProfile,
    profileStatus,
    fetchUserProfile,
    toggleEquip,
    equipItem,
    unequipItem,
    dropItem,
    pickUpItem,
    dropPack,
    pickUpPack,
    loadSaddlebagItem,
    unloadSaddlebagItem,
    currentLocation,
    droppedItems,
    npcMemory,
    regionMemory,
    adventureSummaries,
    calculateWeightAndVolume,
    enemyAttacksQueue,
    resolveEnemyAttack,
    useInventoryItem,
    installBowstring,
    tradeWithMerchant,
    undoTradeWithMerchant,
    haggleWithMerchant,
    recordTradeInStory,
    returnLoanToOwner,
    performRite,
    activeEnemy,
    setActiveEnemy,
    counterOpportunities,
    setCounterOpportunities,
    combatStance,
    setCombatStance,
    executeCombatManeuver,
    searchForSpentAmmo,
    pickUpRocks,
    castTideMend,
    toggleBendLuck,
    forgePlateArmorAt,
    executeCounterAttack,
    unlockRegion,
    consumeItem,
    diceRollLog,
    lastRoleplayEvent,
    clearDiceRollLog,
    recordDiceRoll,
    dynamicSuggestions,
    debugLog,
    recruitCompanion
  };
}
