import { useEffect, useState } from 'react';
import { ADVENTURES_LIST } from '../data/adventures';
import { GMS } from '../data/gms';
import { getItemDetails } from '../utils/items';
import { sellBaseCp } from '../utils/resale';
import { MAX_WITHDRAW_PACK, adoptItems, depositToStash, sellFromStash, stashOf, withdrawFromStash } from '../utils/stash';
import { coinValue } from '../data/economy';
import { WORLD_REGIONS, MAP_NODES, MAP_IMAGES, REGION_TRANSIT_CHALLENGES } from '../data/cartography';
import AccountStatusPills from '../components/AccountStatusPills';
import KeystoneFontTracker from '../components/KeystoneFontTracker';
import PendingStoryRewards from '../components/PendingStoryRewards';
import { getRandomTravelEncounter, TRAVEL_ENCOUNTERS } from '../data/travelEncounters';
import { getDepotHold, DEPOT_HOLD_DAYS } from '../utils/depotEngine';
import { keptLoans, lateReturnTerms, returnLoan, getLoan } from '../utils/discoveries';
import { formatCoin as formatCopper } from '../data/payouts';
import { refillText } from '../utils/repeatAllowance';
import { ARENA_BRACKETS, isArenaUnlocked, isBracketOpen, arenaBlockReason, getArenaAllowance, getArenaRecord } from '../utils/arenaEngine';
import { pendingPatrolEncounterFor, canBeginPatrol, getPatrolAllowance, PATROL_FATIGUE, PATROL_HOURS } from '../utils/patrolEngine';
import { getMapReadiness } from '../utils/mapReadiness';
import { ADVENTURE_PROGRESSION_METADATA } from '../data/adventureProgression';
import { attributeDice, crossingChance, whoSells } from '../utils/transit';
import { getAdventurePowerBand } from '../data/difficultyScaling';
import { isTier4Unlocked, getKeystoneCount } from '../data/keystoneShards';
import { sanitizePlayerObjective } from '../utils/playerInput';

const isRegionStoryUnlocked = (regionId, completedAdventures = []) => {
  if (regionId === 'region1') return true;
  if (regionId === 'region2') {
    return completedAdventures.includes('saltblood_mines');
  }
  if (regionId === 'region3') {
    return completedAdventures.includes('ashveil_keep');
  }
  if (regionId === 'region4') {
    return completedAdventures.includes('sunken_spire') || completedAdventures.includes('clockwork_conservatory');
  }
  return false;
};

const isRegionUnlocked = (regionId, completedAdventures = [], character = {}) => {
  const storyUnlocked = isRegionStoryUnlocked(regionId, completedAdventures);
  if (!storyUnlocked) return false;
  return (character.unlocked_regions || ['region1']).includes(regionId) || regionId === 'region1';
};

// Helper to determine if a node is unlocked based on completed adventures
const getUnlockStatus = (advId, completedAdventures = [], character = {}) => {
  // First check if the region itself is unlocked
  const regionId = MAP_NODES[advId]?.region;
  if (regionId && regionId !== 'region1') {
    const regionUnlocked = isRegionUnlocked(regionId, completedAdventures, character);
    if (!regionUnlocked) {
      const regionName = WORLD_REGIONS.find(r => r.id === regionId)?.name || regionId;
      return { 
        unlocked: false, 
        requirements: [`Transit Crossing to ${regionName}`] 
      };
    }
  }

  const meta = ADVENTURE_PROGRESSION_METADATA[advId];
  if (!meta) {
    return { unlocked: true, requirements: [] };
  }

  // Check Keystone Font restoration for Tier 4 adventures
  if (meta.tier === 4 && !isTier4Unlocked(character, false)) {
    const keystoneCount = getKeystoneCount(character);
    return {
      unlocked: false,
      requirements: [`Restore at least 3 Keystone Shards at the Fivefold Font (Current: ${keystoneCount}/3)`]
    };
  }

  const prerequisites = meta.prerequisites || [];
  if (prerequisites.length === 0) {
    return { unlocked: true, requirements: [] };
  }

  const missingPrereqs = [];
  prerequisites.forEach(prereq => {
    if (Array.isArray(prereq)) {
      // OR group: at least one must be completed
      const metOne = prereq.some(p => completedAdventures.includes(p));
      if (!metOne) {
        const names = prereq.map(p => ADVENTURES_LIST.find(a => a.id === p)?.name || p);
        missingPrereqs.push(names.join(' or '));
      }
    } else {
      // AND requirement
      if (!completedAdventures.includes(prereq)) {
        const name = ADVENTURES_LIST.find(a => a.id === prereq)?.name || prereq;
        missingPrereqs.push(name);
      }
    }
  });

  if (missingPrereqs.length > 0) {
    return { unlocked: false, requirements: missingPrereqs };
  }

  return { unlocked: true, requirements: [] };
};

export default function AdventureSelection({
  onMusicChange,
  character,
  userProfile,
  profileStatus,
  onSelectAdventure,
  onBack,
  gems = 0,
  layoutMode = 'desktop',
  strongholdChest = [],
  onUpdateStrongholdChest,
  onUpdateCharacterStats,
  sandboxMode = false,
  onOpenDowntimeMarket,
  unlockRegion,
  consumeItem,
  onExportSaveFile,
  onOpenAccount,
  onStartPatrol,
  onStartArena,
  onReclaimDepot,
  claimPendingRewardChoice
}) {
  const isDesktopLayout = layoutMode === 'desktop';
  const completedAdventures = character?.completed_adventures || [];
  
  const { hp: currentHp, minTravelHp, fatigue, canTravel: isHealthSufficientForTravel } = getMapReadiness(character);
  const canPatrol = canBeginPatrol(character);
  const patrolAllowance = getPatrolAllowance(character);
  const fatiguePenalty = Math.floor(Math.max(0, -fatigue) * 2);
  const patrolPenalty = Math.floor(Math.max(0, PATROL_FATIGUE - fatigue) * 2);
  const patrolUnavailableReason = patrolAllowance.remaining === 0
    ? `Maximum patrols completed. ${refillText(patrolAllowance)}`
    : !canPatrol ? 'Rest in town to recover HP and fatigue before patrolling.' : '';

  // A16: the Iron Colosseum arena, open after that adventure.
  const arenaUnlocked = isArenaUnlocked(character);
  const arenaAllowance = getArenaAllowance(character);
  const arenaRecord = getArenaRecord(character);
  const [isArenaOpen, setIsArenaOpen] = useState(false);

  // A9: gear left in the Saltblood depot, released by its quartermaster for a fee.
  const depotHold = getDepotHold(character);
  const handleDepot = () => {
    if (!depotHold || !onReclaimDepot) return;
    if (depotHold.expired) {
      window.alert(`The quartermaster held your gear for ${DEPOT_HOLD_DAYS} days, then sold it off:\n\n${depotHold.items.join(', ')}`);
      onReclaimDepot();
      return;
    }
    const ok = window.confirm(
      `The Saltblood depot quartermaster holds your confiscated gear:\n\n${depotHold.items.join(', ')}\n\n`
      + `His fee today: ${formatCopper(depotHold.feeCp)} (2 gp, plus 1 gp for each day held, never more than half the gear is worth). `
      + `He sells it off in ${depotHold.daysLeft} day${depotHold.daysLeft === 1 ? '' : 's'}.\n\nPay and take it back?`
    );
    if (!ok) return;
    const result = onReclaimDepot();
    if (result && result.recovered.length === 0 && !result.expired) {
      window.alert(`You cannot pay the ${formatCopper(depotHold.feeCp)} fee yet.`);
    }
  };

  const [viewMode, setViewMode] = useState('map'); // 'map' or 'list'
  const [mapLevel, setMapLevel] = useState('world'); // 'world' or 'region1'
  // Open on the region of the latest finished quest, not always Region 1.
  const [selectedRegionId, setSelectedRegionId] = useState(() =>
    MAP_NODES[(character?.completed_adventures || []).at(-1)]?.region || 'region1');
  const [selectedNodeId, setSelectedNodeId] = useState('ashveil_keep');

  const [activeTransitChallengeId, setActiveTransitChallengeId] = useState(null); // 'region2' | 'region3' | 'region4'
  const [transitRollResult, setTransitRollResult] = useState(null);
  const [transitMessage, setTransitMessage] = useState('');
  useEffect(() => {
    onMusicChange?.(isArenaOpen ? 'arena' : activeTransitChallengeId ? 'crossing' : mapLevel);
  }, [onMusicChange, mapLevel, isArenaOpen, activeTransitChallengeId]);

  const handleStartRoadPatrol = () => {
    if (!canPatrol) return;
    const targetRegion = mapLevel === 'world' ? selectedRegionId : mapLevel;
    // If a foe on this region's roads took your gear, the patrol finds them.
    const huntedId = pendingPatrolEncounterFor(character, targetRegion);
    const encounter = (huntedId && TRAVEL_ENCOUNTERS.find(e => e.id === huntedId)) || getRandomTravelEncounter(targetRegion, character?.stats?.level || 1, character);
    // Played out on the play screen with the GM, like an adventure encounter.
    if (encounter) onStartPatrol?.(encounter.id, targetRegion);
  };

  const rollDie = (s) => Math.floor(Math.random() * s) + 1;
  const rollAttribute = (score) => attributeDice(score).reduce((sum, sides) => sum + rollDie(sides), 0);

  const handleTransitItemBypass = (challenge) => {
    const itemName = challenge.item;
    if (!character.inventory.includes(itemName)) return;
    
    if (consumeItem) {
      consumeItem(itemName);
    }
    if (unlockRegion) {
      unlockRegion(activeTransitChallengeId);
    }
    setTransitRollResult({ success: true, bypass: true });
    setTransitMessage(`You present the ${itemName}. ${challenge.successDesc}`);
  };

  const handleTransitSkillCheck = (challenge) => {
    const attr1 = challenge.attributes[0];
    const attr2 = challenge.attributes[1];
    const val1 = character.attributes[attr1] || 1;
    const val2 = character.attributes[attr2] || 1;
    const roll1 = rollAttribute(val1);
    const roll2 = rollAttribute(val2);
    const totalRoll = roll1 + roll2;
    const isSuccess = totalRoll >= challenge.difficulty;

    if (isSuccess) {
      if (unlockRegion) {
        unlockRegion(activeTransitChallengeId);
      }
      setTransitRollResult({ success: true, totalRoll, roll1, roll2, attr1, attr2 });
      setTransitMessage(`[Success! Roll: ${totalRoll} (${attr1}: ${roll1}, ${attr2}: ${roll2}) vs Diff ${challenge.difficulty}]. ${challenge.successDesc}`);
    } else {
      if (onUpdateCharacterStats) {
        onUpdateCharacterStats(prev => {
          const nextHp = Math.max(1, prev.stats.hp - challenge.failDamage);
          return {
            ...prev,
            stats: {
              ...prev.stats,
              hp: nextHp
            }
          };
        });
      }
      setTransitRollResult({ success: false, totalRoll, roll1, roll2, attr1, attr2 });
      setTransitMessage(`[Failure! Roll: ${totalRoll} (${attr1}: ${roll1}, ${attr2}: ${roll2}) vs Diff ${challenge.difficulty}]. ${challenge.failDesc}`);
    }
  };

  const selectRegion = (regionId) => {
    setSelectedRegionId(regionId);
    setActiveTransitChallengeId(null);
    setTransitRollResult(null);
    setTransitMessage('');
  };

  const enterRegionMap = (regionId) => {
    setMapLevel(regionId);
    const regionAdvs = ADVENTURES_LIST.filter(a => MAP_NODES[a.id]?.region === regionId);
    if (regionAdvs.length > 0 && MAP_NODES[selectedNodeId]?.region !== regionId) {
      const firstUnlocked = regionAdvs.find(a => !completedAdventures.includes(a.id) && getUnlockStatus(a.id, completedAdventures, character).unlocked);
      setSelectedNodeId((firstUnlocked || regionAdvs[0]).id);
    }
  };

  const selectedRegion = WORLD_REGIONS.find(r => r.id === selectedRegionId);
  const regionAdventures = mapLevel !== 'world'
    ? ADVENTURES_LIST.filter(a => MAP_NODES[a.id]?.region === mapLevel)
    : ADVENTURES_LIST;
  const selectedAdventure = (mapLevel !== 'world' && MAP_NODES[selectedNodeId]?.region !== mapLevel)
    ? (regionAdventures[0] || null)
    : (ADVENTURES_LIST.find(a => a.id === selectedNodeId) || regionAdventures[0] || null);

  const [isChestOpen, setIsChestOpen] = useState(false);

  const formatCoin = (coins) => {
    const parts = [];
    if (coins.gp > 0) parts.push(`${coins.gp}g`);
    if (coins.sp > 0) parts.push(`${coins.sp}s`);
    if (coins.cp > 0 || parts.length === 0) parts.push(`${coins.cp}c`);
    return parts.join(' ');
  };

  const stash = stashOf(character);

  const handleDepositToChest = (itemName) => onUpdateCharacterStats?.(prev => depositToStash(prev, itemName));

  const handleWithdrawFromChest = (index) => {
    if (character.inventory.length >= MAX_WITHDRAW_PACK) {
      alert("Your character backpack is full (Max 20 items). Deposit or sell other items first!");
      return;
    }
    onUpdateCharacterStats?.(prev => withdrawFromStash(prev, index, stash[index]));
  };

  const handleSellFromChest = (index, sellPriceCp, displayPrice) => {
    if (!window.confirm(`Are you sure you want to sell your ${stash[index]} for ${displayPrice}?`)) return;
    onUpdateCharacterStats?.(prev => sellFromStash(prev, index, stash[index], sellPriceCp));
  };

  // Items left in the old chest, which every hero in this browser shared.
  const handleAdoptOldChest = () => {
    if (!onUpdateCharacterStats || !onUpdateStrongholdChest) return;
    onUpdateCharacterStats(prev => adoptItems(prev, strongholdChest));
    onUpdateStrongholdChest([]);
  };

  const handleEmbarkWithWarning = (adventureId, isReplay) => {
    if (!isReplay && character?.stats) {
      const hp = character.stats.hp ?? 0;
      const maxHp = character.stats.maxHp ?? hp;
      const bleedTier = character.stats.bleedingTier || character.stats.bleedTier || character.stats.bleeding || 0;
      const warnings = [];
      if (bleedTier > 0) warnings.push(`active Bleeding (Tier ${bleedTier})`);
      if (maxHp > 0 && hp < Math.ceil(maxHp * 0.8)) warnings.push(`low HP (${hp}/${maxHp})`);
      if (warnings.length > 0 && typeof window !== 'undefined' && typeof window.confirm === 'function') {
        const proceed = window.confirm(
          `Warning: You have ${warnings.join(' and ')}. Consider visiting Market → Tavern to rest or bandage up first.\n\nEmbark anyway?`
        );
        if (!proceed) return;
      }
    }
    onSelectAdventure(adventureId, isReplay);
  };

  const unlockState = selectedAdventure 
    ? (sandboxMode ? { unlocked: true, requirements: [] } : getUnlockStatus(selectedAdventure.id, completedAdventures, character)) 
    : { unlocked: false, requirements: [] };
  const isCompleted = completedAdventures.includes(selectedNodeId);
  const powerBand = selectedAdventure ? getAdventurePowerBand(character, selectedAdventure) : null;
  const isDangerouslyUnderpowered = powerBand === 'dangerously_underpowered';
  const isUnderpowered = powerBand === 'underpowered';

  return (
    <div className="flex-1 flex flex-col justify-between p-6 max-w-6xl mx-auto w-full overflow-y-auto custom-scrollbar">
      
      {/* Top Header */}
      <div className="campaign-header border-b border-amber-500/20 pb-4 mb-4">
        <div className="campaign-header-heading flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-slate-400 hover:text-amber-400 cursor-pointer transition-colors"
            >
              ← Back
            </button>
          )}
          <button
            onClick={onOpenAccount}
            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-slate-400 hover:text-amber-400 cursor-pointer transition-colors"
          >
            Account
          </button>
          <div>
            <h1 className="font-extrabold text-amber-405 text-2xl font-serif">
              {mapLevel === 'world' ? 'CONTINENT MAP' : (WORLD_REGIONS.find(r => r.id === mapLevel)?.name || 'REGION MAP').toUpperCase()}
            </h1>
            <p className="text-slate-400 uppercase tracking-widest font-semibold text-5xs">
              {mapLevel === 'world' ? 'Select a region of the continent to explore' : 'Plot your course and select a destination'}
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="campaign-view-toggle flex bg-slate-950 p-0.5 rounded border border-slate-850">
          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1 rounded text-5xs uppercase tracking-wider font-extrabold transition-all cursor-pointer ${
              viewMode === 'map' ? 'bg-amber-955 text-amber-300 shadow-sm border border-amber-500/30' : 'text-slate-450 hover:text-slate-300'
            }`}
          >
            🗺️ Map View
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1 rounded text-5xs uppercase tracking-wider font-extrabold transition-all cursor-pointer ${
              viewMode === 'list' ? 'bg-amber-955 text-amber-300 shadow-sm border border-amber-500/30' : 'text-slate-450 hover:text-slate-300'
            }`}
          >
            📜 List View
          </button>
        </div>

        <div className="campaign-account-status">
          {profileStatus === 'checking' && !userProfile
            ? <span role="status" className="text-sm text-slate-300">Checking balances...</span>
            : <AccountStatusPills gems={userProfile?.gems ?? gems} userProfile={userProfile} onOpenAccount={onOpenAccount} compact />}
        </div>
        
        {/* Character Summary Badge & Stash Button */}
        {character && <div className="campaign-travel-status text-xs text-amber-200" role="status" aria-label="Travel status">
          <span>Fatigue: <strong>{fatigue.toFixed(1)} / {character.stats.maxFatigue ?? 15}</strong></span>
          <span>Check penalty: <strong>{fatiguePenalty ? `-${fatiguePenalty}` : '0'}</strong></span>
          <span>Patrols remaining: <strong>{patrolAllowance.remaining} / {patrolAllowance.limit}</strong></span>
          <span>Patrol cost: <strong>{PATROL_FATIGUE} fatigue, {PATROL_HOURS}h minimum</strong></span>
          <span>Penalty after patrol: <strong>{patrolPenalty ? `-${patrolPenalty}` : '0'}</strong></span>
        </div>}
        {character && (
          <div className="campaign-header-actions flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-3 bg-slate-900/60 border border-slate-850 rounded-lg p-2">
              {character.portraitUrl && (
                <div className="w-10 h-10 rounded border border-amber-500/20 overflow-hidden bg-slate-950">
                  <img src={character.portraitUrl} alt={character.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="text-right">
                <div className="text-xs font-bold text-amber-100 leading-tight">{character.name}</div>
                <div className="text-5xs text-slate-450 uppercase tracking-wider mt-0.5">
                  Lvl {character.stats.level} • {character.element.toUpperCase()}-KIN
                </div>
              </div>
            </div>
            
            {(character.availableTrainings ?? character.trainingSlots ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => onOpenDowntimeMarket('train')}
                className="px-2.5 py-2 rounded bg-amber-955/50 border border-amber-500/60 hover:bg-amber-900/50 text-[10px] font-extrabold text-amber-300 flex items-center gap-1.5 shadow-sm cursor-pointer transition-all animate-pulse"
                title="Click to open Skill Training and spend your Banked Training Session"
              >
                <span>🎓</span>
                <span>Trainings: {character.availableTrainings ?? character.trainingSlots}</span>
              </button>
            )}

            {(character.skillPoints || 0) > 0 && (
              <div className="px-2.5 py-2 rounded bg-emerald-955/40 border border-emerald-800/40 text-[10px] font-extrabold text-emerald-300 flex items-center gap-1.5 shadow-sm" title="Available Skill Points">
                <span>Skill Pts: {character.skillPoints} (spend on your hero sheet in an adventure)</span>
              </div>
            )}

            {character.companions && character.companions.length > 0 && (
              <div className="px-2.5 py-2 rounded bg-indigo-955/40 border border-indigo-800/40 text-[10px] font-extrabold text-indigo-300 flex items-center gap-1.5 shadow-sm" title={`Allies: ${character.companions.join(', ')}`}>
                <span>🤝</span>
                <span>Allies ({character.companions.length})</span>
              </div>
            )}

            <div className="px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800 text-[11px] font-bold flex items-center gap-2 shadow-sm">
              <span className={(character.stats?.hp ?? 0) < Math.ceil((character.stats?.maxHp || 1) * 0.6) ? 'text-rose-400' : 'text-emerald-400'}>
                ❤️ {character.stats?.hp ?? 0}/{character.stats?.maxHp ?? 0}
              </span>
              {((character.stats?.bleedingTier || character.stats?.bleedTier || character.stats?.bleeding || 0) > 0) && (
                <span className="px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/50 text-rose-300 text-[10px] font-extrabold uppercase animate-pulse">
                  🩸 Bleeding T{character.stats.bleedingTier || character.stats.bleedTier || character.stats.bleeding}
                </span>
              )}
              <span className="text-amber-300 font-mono">
                🪙 {character.currency?.gp ?? character.currency?.gold ?? 0}g {character.currency?.sp || 0}s {character.currency?.cp || 0}c
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsChestOpen(true)}
              className="px-3 py-2 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-slate-350 hover:text-amber-400 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
              title="Open Stronghold Stash Chest"
            >
              <span>📦</span>
              <span>Stash ({stash.length + strongholdChest.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDowntimeMarket('buy')}
              className="px-3 py-2 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-slate-355 hover:text-amber-400 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
              title="Visit Town: Market, Skill Training, Tavern, Housing & Stables"
            >
              <span>🏘️</span>
              <span>Visit Town</span>
            </button>

            <div className="campaign-patrol-control">
            <button
              type="button"
              onClick={handleStartRoadPatrol}
              disabled={!canPatrol}
              className="px-3 py-2 rounded bg-gradient-to-r from-red-950/80 to-slate-900 border border-red-500/40 hover:border-red-400 text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
              aria-describedby={patrolUnavailableReason ? 'patrol-unavailable-reason' : undefined}
              title={canPatrol ? 'Patrol the highway; allowance resets after completing an adventure' : patrolUnavailableReason}
              style={!canPatrol ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
            >
              <span>⚔️</span>
              <span>Road Patrol</span>
            </button>
            {patrolUnavailableReason && <p id="patrol-unavailable-reason" className="campaign-patrol-reason">{patrolUnavailableReason}</p>}
            </div>

            {depotHold && (
              <button
                type="button"
                onClick={handleDepot}
                className="px-3 py-2 rounded bg-gradient-to-r from-stone-900 to-slate-900 border border-stone-500/40 hover:border-stone-300 text-xs font-bold text-stone-300 hover:text-stone-100 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                title={depotHold.expired ? 'Your held gear was sold off' : `Reclaim your gear for ${formatCopper(depotHold.feeCp)}`}
              >
                <span>📦</span>
                <span>{depotHold.expired ? 'Depot: Sold Off' : `Depot (${formatCopper(depotHold.feeCp)})`}</span>
              </button>
            )}

            {arenaUnlocked && (
              <button
                type="button"
                onClick={() => setIsArenaOpen(true)}
                className="px-3 py-2 rounded bg-gradient-to-r from-amber-950/80 to-slate-900 border border-amber-500/40 hover:border-amber-400 text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                title="Fight for purses in the Iron Colosseum arena"
              >
                <span>🏟️</span>
                <span>Arena</span>
              </button>
            )}

            {onExportSaveFile && (
              <button
                type="button"
                onClick={onExportSaveFile}
                className="px-3 py-2 rounded bg-slate-905 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-slate-355 hover:text-amber-400 cursor-pointer transition-all flex items-center gap-1.5 shadow-sm bg-gradient-to-b from-slate-900 to-slate-950"
                title="Download JSON Game Save File"
              >
                <span>💾</span>
                <span>Save File</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Campaign Screen */}
      <div className="flex-1 flex flex-col justify-start">
        
        <PendingStoryRewards character={character} onClaim={claimPendingRewardChoice} className="mb-5" />

        {/* Fivefold Font Keystone Shard Tracker */}
        <div className="mb-5">
          <KeystoneFontTracker
            character={character}
            sandboxMode={sandboxMode}
            onSelectAdventure={onSelectAdventure}
          />
        </div>

        {viewMode === 'map' ? (
          /* MAP VIEW WITH SPLIT SIDEBAR */
          <div className={`flex-1 grid gap-5 ${isDesktopLayout ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
            
            {/* The Visual Cartography Map Box */}
            <div className={`relative bg-slate-955/40 border border-slate-850 rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between ${isDesktopLayout ? 'lg:col-span-7 xl:col-span-8 h-[420px] lg:h-[520px]' : 'h-[380px]'}`}>
              
              {/* Map Background Aesthetics (Grid, Parchment Image) */}
              <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none z-0"></div>
              
              {/* The key drops the old map at once: a slow load used to leave the
                  continent showing under another region's pins. */}
              <img 
                key={mapLevel}
                src={MAP_IMAGES[mapLevel] || MAP_IMAGES.world} 
                alt="Saga Campaign Map" 
                className="absolute inset-0 w-full h-full object-cover opacity-[0.92] select-none pointer-events-none filter sepia-[10%] brightness-[92%] contrast-[105%] z-0"
              />
              {/* SVG overlay (used for potential canvas effects/filters) */}
              <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none z-10">
                <defs>
                  <filter id="glow-gold" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>
              </svg>

              {/* Zoom Out Button */}
              {mapLevel !== 'world' && (
                <button
                  onClick={() => setMapLevel('world')}
                  className="absolute top-4 left-4 z-20 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-[10px] font-bold text-slate-400 hover:text-amber-400 cursor-pointer transition-colors shadow-lg flex items-center gap-1.5"
                  title="Return to Continent Map"
                >
                  🗺️ Zoom Out
                </button>
              )}

              {/* World Region Interactive Nodes */}
              {mapLevel === 'world' && WORLD_REGIONS.map((reg) => {
                const isSelected = selectedRegionId === reg.id;
                const storyUnlocked = isRegionStoryUnlocked(reg.id, completedAdventures);
                const travelUnlocked = isRegionUnlocked(reg.id, completedAdventures, character);
                
                let markerStyle = "bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed opacity-50";
                let icon = "🔒";

                if (storyUnlocked) {
                  if (travelUnlocked) {
                    markerStyle = "bg-slate-950 border-amber-500 text-amber-305 hover:scale-110 shadow-[0_0_15px_rgba(245,158,11,0.25)]";
                    icon = "👁️";
                  } else {
                    markerStyle = "bg-slate-950 border-orange-500 text-orange-400 hover:scale-110 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse";
                    icon = "⚠️";
                  }
                }

                if (isSelected) {
                  markerStyle += " ring-2 ring-amber-400 scale-115 z-10 border-amber-300";
                }

                return (
                  <div
                    key={reg.id}
                    style={{ left: `${reg.x}%`, top: `${reg.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer"
                    onClick={() => {
                      selectRegion(reg.id);
                    }}
                    onDoubleClick={() => {
                      if (storyUnlocked && travelUnlocked) {
                        setMapLevel(reg.id);
                      }
                    }}
                  >

                    {/* Region Core Orb */}
                    <div className={`w-10 h-10 rounded-full border-[2px] flex items-center justify-center font-bold text-sm transition-all duration-300 ${markerStyle}`}>
                      {icon}
                    </div>

                    {/* Region Label */}
                    <div className="absolute pointer-events-none select-none text-center transition-all bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800 text-[10px] font-bold text-slate-355 mt-1 whitespace-nowrap group-hover:text-amber-305 group-hover:bg-slate-950 top-12">
                      {reg.name}
                      {!storyUnlocked && <span className="text-red-400 ml-1">🔒</span>}
                      {storyUnlocked && !travelUnlocked && <span className="text-orange-400 ml-1">⚠️</span>}
                    </div>
                  </div>
                );
              })}

              {/* Map Interactive Nodes */}
              {mapLevel !== 'world' && ADVENTURES_LIST.map((adv) => {
                const coords = MAP_NODES[adv.id];
                if (!coords || coords.region !== mapLevel) return null;

                const { unlocked } = getUnlockStatus(adv.id, completedAdventures, character);
                const isNodeCompleted = completedAdventures.includes(adv.id);
                const isSelected = selectedNodeId === adv.id;

                let markerStyle = "bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed";

                if (isNodeCompleted) {
                  markerStyle = "bg-emerald-950 border-emerald-500 text-emerald-400 hover:scale-115";
                } else if (unlocked) {
                  markerStyle = "bg-slate-950 border-amber-500 text-amber-305 hover:scale-115 shadow-[0_0_15px_rgba(245,158,11,0.25)]";
                }

                if (isSelected) {
                  markerStyle += " ring-2 ring-amber-400 scale-120 z-10 border-amber-300";
                }

                return (
                  <div
                    key={adv.id}
                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer"
                    onClick={() => setSelectedNodeId(adv.id)}
                  >
                    {/* Node Core Orb */}
                    <div className={`w-8 h-8 rounded-full border-[2px] flex items-center justify-center font-bold text-2xs transition-all duration-300 ${markerStyle}`}>
                      {isNodeCompleted ? (
                        <span>✓</span>
                      ) : !unlocked ? (
                        <span className="text-4xs">🔒</span>
                      ) : (
                        <span className="text-4xs">✦</span>
                      )}
                    </div>

                    {/* Node Label */}
                    <div
                      style={
                        coords.labelOffset === 'top'
                          ? { bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)' }
                          : coords.labelOffset === 'right'
                          ? { left: 'calc(100% + 8px)', top: '50%', transform: 'translateY(-50%)' }
                          : { top: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)' }
                      }
                      className="absolute pointer-events-none select-none text-center transition-all bg-slate-950/85 px-2 py-0.5 rounded border border-slate-800 text-[10px] font-bold text-slate-300 whitespace-nowrap group-hover:text-amber-305 group-hover:bg-slate-950 z-20"
                    >
                      {adv.name}
                      {isNodeCompleted && <span className="text-emerald-400 ml-1">✓</span>}
                    </div>
                  </div>
                );
              })}

              {/* Decorative map boundary label */}
              <div className="absolute bottom-3 right-3 text-5xs uppercase tracking-widest text-slate-500 font-serif">
                {mapLevel === 'world' ? '"Shattered Saga" Continent Map' : `"Shattered Saga" ${WORLD_REGIONS.find(r => r.id === mapLevel)?.name || 'Region Map'}`}
              </div>
            </div>

            {/* Split Sidebar Detail Panel */}
            <div className={`min-w-0 overflow-x-hidden flex flex-col justify-between bg-slate-900/35 border border-slate-850 rounded-xl p-5 shadow-lg ${isDesktopLayout ? 'lg:col-span-5 xl:col-span-4 lg:h-[520px]' : ''}`}>
              {mapLevel === 'world' ? (
                selectedRegion ? (
                  activeTransitChallengeId ? (() => {
                    const challenge = REGION_TRANSIT_CHALLENGES[activeTransitChallengeId];
                    if (!challenge) return null;
                    const hasItem = character.inventory.includes(challenge.item);
                    const chance = crossingChance(challenge.attributes.map((a) => character.attributes[a] || 1), challenge.difficulty);
                    // Only people in towns this hero has finished: naming others would send players somewhere closed.
                    const sellers = whoSells(challenge.item).filter((s) => character.completed_adventures?.includes(s.adventureId));

                    return (
                      <div className="flex-1 flex flex-col justify-between overflow-y-auto custom-scrollbar">
                        <div>
                          {/* Header */}
                          <div className="h-28 rounded-lg overflow-hidden border border-red-500/20 bg-red-955/20 mb-4 flex flex-col items-center justify-center text-slate-350 font-serif text-3xs p-3 text-center relative">
                            <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                            <span className="text-red-400 text-lg mb-1 animate-pulse">⚠️ DANGEROUS TRANSIT</span>
                            <span className="font-extrabold uppercase text-amber-205">{challenge.name}</span>
                          </div>

                          <h3 className="text-lg font-extrabold text-amber-205 font-serif mb-2">
                            Crossing Hazard
                          </h3>

                          <p className="text-3xs text-slate-300 leading-relaxed mb-4">
                            {challenge.peril}
                          </p>

                          {/* Current HP Status Indicator */}
                          <div className="flex justify-between items-center bg-slate-950/60 border border-slate-850 p-2.5 rounded-lg mb-4 text-3xs">
                            <span className="text-slate-400 font-bold">❤️ Your Health:</span>
                            <span className="font-mono font-extrabold text-red-400">
                              {character.stats.hp} / {character.stats.maxHp || 10} HP
                            </span>
                          </div>

                          {transitRollResult ? (
                            <div className={`p-3 rounded border text-3xs mb-4 leading-normal ${
                              transitRollResult.success 
                                ? 'bg-emerald-955/20 border-emerald-500/20 text-emerald-300' 
                                : 'bg-red-955/20 border-red-500/20 text-red-300'
                            }`}>
                              <div className="font-extrabold mb-1">
                                {transitRollResult.success ? '✦ SUCCESS' : '✕ FAILURE'}
                              </div>
                              <p>{transitMessage}</p>
                            </div>
                          ) : (
                            <div className="space-y-3 mt-4">
                              {!isHealthSufficientForTravel && (
                                <div className="p-3 bg-red-955/20 border border-red-500/25 text-red-300 rounded-lg text-3xs leading-relaxed">
                                  <span className="font-extrabold block mb-1">⚠️ WOUNDED / EXHAUSTED</span>
                                  You are too weak to travel between regions. You must have at least <strong className="text-red-200">{minTravelHp} HP</strong> (current: {currentHp} HP). Stay at Dermot's Hearthstone Inn (or other taverns) or use healing herbs/poultices to recover.
                                </div>
                              )}

                              {/* Option A: Item Bypass */}
                              <button
                                onClick={() => handleTransitItemBypass(challenge)}
                                disabled={!isHealthSufficientForTravel || !hasItem}
                                className={`w-full py-2 px-3 border rounded text-3xs font-bold flex flex-col items-center transition-all ${
                                  isHealthSufficientForTravel && hasItem 
                                    ? 'border-emerald-600 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/40 cursor-pointer' 
                                    : 'border-slate-850 bg-slate-950 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <span className="uppercase tracking-widest font-extrabold">Use {challenge.item}</span>
                                <span className="text-4xs font-normal text-slate-400">
                                  {hasItem
                                    ? '(Safe crossing. Consumes 1 item from inventory)'
                                    : sellers.length
                                      ? `Sold by ${sellers.slice(0, 2).map((s) => `${s.merchant} (${s.place})`).join(' or ')}. See Visit Town.`
                                      : '(Requires item in inventory. Nobody you know sells it yet)'}
                                </span>
                              </button>

                              {/* Option B: Skill Roll Check */}
                              <button
                                onClick={() => handleTransitSkillCheck(challenge)}
                                disabled={!isHealthSufficientForTravel}
                                className={`w-full py-2 px-3 border rounded text-3xs font-bold flex flex-col items-center transition-all ${
                                  isHealthSufficientForTravel
                                    ? 'border-amber-600 bg-amber-955/20 hover:bg-amber-900/30 text-amber-200 cursor-pointer'
                                    : 'border-slate-850 bg-slate-950 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <span className="uppercase tracking-widest font-extrabold">
                                  Attempt Attribute Check
                                </span>
                                <span className="text-4xs font-normal text-amber-400/85">
                                  Roll: {challenge.attributes.map(a => a.charAt(0).toUpperCase() + a.slice(1)).join(' + ')} (Diff {challenge.difficulty}). {chance}% chance. Failing costs {challenge.failDamage} HP.
                                </span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-4 pt-4 border-t border-slate-800/80 flex gap-2">
                          {transitRollResult?.success ? (
                            <button
                              onClick={() => {
                                enterRegionMap(activeTransitChallengeId);
                                setActiveTransitChallengeId(null);
                                setTransitRollResult(null);
                                setTransitMessage('');
                              }}
                              className="flex-1 py-2 px-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 rounded text-3xs font-extrabold uppercase tracking-wider cursor-pointer shadow-lg transition-all text-center"
                            >
                              Enter Region Map
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setActiveTransitChallengeId(null);
                                setTransitRollResult(null);
                                setTransitMessage('');
                              }}
                              className="flex-1 py-2 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 rounded text-3xs font-extrabold uppercase tracking-widest cursor-pointer transition-all text-center"
                            >
                              {transitRollResult?.success === false ? 'Return to Map' : 'Go Back'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })() : (() => {
                    const storyUnlocked = isRegionStoryUnlocked(selectedRegion.id, completedAdventures);
                    const travelUnlocked = isRegionUnlocked(selectedRegion.id, completedAdventures, character);

                    return (
                      <div className="flex-1 min-w-0 flex flex-col justify-between overflow-y-auto overflow-x-hidden custom-scrollbar pr-0.5">
                        <div className="min-w-0">
                          {/* Banner Image */}
                          <div className="h-28 rounded-lg overflow-hidden border border-slate-800 bg-slate-950/60 mb-4 px-3 flex items-center justify-center text-center text-slate-500 font-serif text-3xs select-none relative">
                            <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                            <span className="text-amber-500/70 text-base mr-1.5 shrink-0">🗺️</span>
                            <span className="uppercase tracking-wider font-bold">Region Cartography</span>
                          </div>

                          {/* Header */}
                          <div className="flex justify-between items-start gap-2 mb-2 min-w-0">
                            <h3 className="text-xl font-extrabold text-amber-205 font-serif leading-tight min-w-0 break-words">
                              {selectedRegion.name}
                            </h3>
                            <span className={`px-1.5 py-0.5 text-5xs uppercase tracking-wider rounded font-bold bg-slate-950 border border-slate-800 shrink-0 whitespace-nowrap ${
                              travelUnlocked ? 'text-emerald-455 border-emerald-500/30' : !storyUnlocked ? 'text-red-400 border-red-500/30' : 'text-orange-400 border-orange-500/30'
                            }`}>
                              {travelUnlocked ? 'Active' : !storyUnlocked ? 'Locked' : 'Blocked'}
                            </span>
                          </div>

                          {/* Status Badge */}
                          <div className="mb-3">
                            {travelUnlocked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-955/60 text-emerald-400 border border-emerald-500/20 text-4xs uppercase tracking-wider font-extrabold rounded whitespace-nowrap">
                                ✦ Exploration Active
                              </span>
                            ) : !storyUnlocked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-955/60 text-red-400 border border-red-500/20 text-4xs uppercase tracking-wider font-extrabold rounded whitespace-nowrap">
                                🔒 Story Sealed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-955/60 text-orange-400 border border-orange-500/20 text-4xs uppercase tracking-wider font-extrabold rounded animate-pulse">
                                ⚠️ Hazard Crossing Required
                              </span>
                            )}
                          </div>

                          <p className="text-3xs text-slate-355 leading-relaxed mb-4">
                            {selectedRegion.desc}
                          </p>
                        </div>

                        {/* Actions Block */}
                        <div className="mt-4 pt-4 border-t border-slate-800/80">
                          {!isHealthSufficientForTravel && storyUnlocked && !travelUnlocked ? (
                            <>
                              <div className="p-3 bg-red-955/20 border border-red-500/25 text-red-300 rounded-lg text-3xs mb-3 leading-relaxed">
                                <span className="font-extrabold block mb-1">⚠️ WOUNDED / EXHAUSTED</span>
                                You are too weak to travel between regions. You need positive fatigue and at least <strong className="text-red-200">{minTravelHp} HP</strong> (current: {currentHp} HP). Enter an unlocked region to visit a tavern, or use healing herbs/poultices to recover.
                              </div>
                              <button
                                disabled
                                className="w-full py-2 px-3 bg-slate-950 border border-slate-850 text-slate-500 rounded text-3xs font-extrabold uppercase tracking-wider cursor-not-allowed"
                              >
                                Rest Required
                              </button>
                            </>
                          ) : storyUnlocked && travelUnlocked ? (
                            <div className="space-y-2">
                              <button
                                onClick={() => enterRegionMap(selectedRegion.id)}
                                className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 rounded text-3xs font-extrabold uppercase tracking-wider cursor-pointer shadow-lg hover:shadow-amber-500/10 transition-all text-center"
                              >
                                Enter Region Map
                              </button>
                              <button
                                onClick={handleStartRoadPatrol}
                                disabled={!canPatrol}
                                aria-describedby={patrolUnavailableReason ? 'region-patrol-unavailable-reason' : undefined}
                                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-850 border border-amber-500/30 hover:border-amber-500/60 text-amber-300 rounded text-3xs font-bold uppercase tracking-wider cursor-pointer transition-all text-center flex items-center justify-center gap-1.5"
                                title="Engage in road travel encounters within this region"
                                style={!canPatrol ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                              >
                                <span>⚔️</span>
                                <span>Patrol Region Roads</span>
                              </button>
                              {patrolUnavailableReason && <p id="region-patrol-unavailable-reason" className="campaign-patrol-reason">{patrolUnavailableReason}</p>}
                            </div>
                          ) : storyUnlocked && !travelUnlocked ? (
                            <button
                              onClick={() => {
                                setActiveTransitChallengeId(selectedRegion.id);
                                setTransitRollResult(null);
                                setTransitMessage('');
                              }}
                              className="w-full py-2.5 bg-gradient-to-r from-orange-600 to-orange-550 hover:from-orange-500 hover:to-orange-450 text-slate-955 rounded text-3xs font-extrabold uppercase tracking-widest cursor-pointer shadow-lg hover:shadow-orange-500/10 transition-all text-center"
                            >
                              Embark Transit Passage
                            </button>
                          ) : (
                            <button
                              disabled
                              className="w-full py-2 bg-slate-950 border border-slate-850 text-slate-500 rounded text-3xs font-extrabold uppercase tracking-widest cursor-not-allowed"
                            >
                              Region Locked
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex-1 flex flex-col justify-center items-center text-slate-500 text-3xs italic">
                    Select a region on the map to view details.
                  </div>
                )
              ) : selectedAdventure ? (
                <div className="flex-1 min-w-0 flex flex-col justify-between overflow-y-auto overflow-x-hidden custom-scrollbar pr-0.5">
                  <div className="min-w-0">
                    {/* Banner Image */}
                    {selectedAdventure.artwork && (
                      <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-950 mb-4">
                        <img src={selectedAdventure.artwork} alt={selectedAdventure.name} className="w-full h-auto block" />
                      </div>
                    )}

                    {/* Header */}
                    <div className="flex justify-between items-start gap-2 mb-2 min-w-0">
                      <h3 className="text-xl font-extrabold text-amber-205 font-serif leading-tight min-w-0 break-words">
                        {selectedAdventure.name}
                      </h3>
                      <span className={`px-1.5 py-0.5 text-5xs uppercase tracking-wider rounded font-bold bg-slate-950 border border-slate-800 shrink-0 whitespace-nowrap ${
                        selectedAdventure.element === 'fire' ? 'text-red-400' :
                        selectedAdventure.element === 'water' ? 'text-blue-400' :
                        selectedAdventure.element === 'air' ? 'text-indigo-400' : 'text-amber-505'
                      }`}>
                        {selectedAdventure.element}
                      </span>
                    </div>

                    {selectedAdventure.progression && (
                      <div className="flex flex-wrap gap-1.5 mb-3 text-5xs uppercase tracking-wider font-bold">
                        <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300">
                          Tier {selectedAdventure.progression.tier}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                          Level {selectedAdventure.rewardModel?.recommendedLevelRange?.join('-')}
                        </span>
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="mb-3 space-y-2">
                      {isCompleted ? (
                        <span className="px-2 py-0.5 bg-emerald-955/60 text-emerald-400 border border-emerald-500/20 text-4xs uppercase tracking-wider font-extrabold rounded">
                          ✓ Completed Campaign
                        </span>
                      ) : !unlockState.unlocked ? (
                        <div className="px-2 py-1 bg-red-955/40 text-red-300 border border-red-500/20 text-4xs rounded font-medium text-left">
                          🔒 <strong>Locked</strong>. Requires completion of: <strong className="text-red-200">{unlockState.requirements.join(', ')}</strong>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-955/60 text-amber-305 border border-amber-500/20 text-4xs uppercase tracking-wider font-extrabold rounded">
                          ✦ Available Quest
                        </span>
                      )}

                      {unlockState.unlocked && !isCompleted && isUnderpowered && (
                        <div className="px-2 py-1 bg-amber-950/40 text-amber-305 border border-amber-500/20 text-4xs rounded font-medium text-left">
                          ⚠️ **Warning**: You are under-leveled for this quest. It will be challenging.
                        </div>
                      )}

                      {unlockState.unlocked && !isCompleted && isDangerouslyUnderpowered && (
                        <div className="px-2 py-1 bg-red-955/40 text-red-350 border border-red-500/20 text-4xs rounded font-medium text-left animate-pulse">
                          ⚠️ **Danger**: This quest is above your current recommended power. You can attempt it, but enemies and hazards may be severe!
                        </div>
                      )}
                    </div>

                    {unlockState.unlocked && (
                      <button
                        type="button"
                        onClick={() => handleEmbarkWithWarning(selectedAdventure.id, isCompleted)}
                        className="quest-quick-launch"
                      >
                        {isCompleted ? 'Visit Area / Rest' : 'Embark on Quest'} <span aria-hidden="true">→</span>
                      </button>
                    )}

                    <p className="text-3xs text-slate-355 leading-relaxed mb-4">
                      {selectedAdventure.backstory || selectedAdventure.desc}
                    </p>

                    {/* Kept loans can be taken back from the map (Hans, 2026-11-13). */}
                    {onUpdateCharacterStats && keptLoans(character, selectedAdventure.id).map((item) => {
                      const loan = getLoan(item);
                      const terms = lateReturnTerms(character, item);
                      return (
                        <div key={item} className="mb-4 p-3 rounded border border-red-800/50 bg-red-950/30 text-left space-y-2">
                          <p className="text-4xs text-red-200 leading-snug">
                            <strong>{loan.ownerShort}</strong> wants {item} back: <em>{loan.grumble}</em>
                          </p>
                          <p className="text-5xs text-slate-400">
                            {terms.fraction === 1
                              ? `Return it now and ${loan.ownerShort} lets it go: your standing with them is restored.`
                              : `Kept ${terms.days} days. Returning it now restores ${Math.round(terms.fraction * 100)}% of the standing you lost.`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateCharacterStats((prev) => returnLoan(prev, item));
                              window.alert(terms.text);
                            }}
                            className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-4xs font-black uppercase cursor-pointer"
                          >
                            Return to {loan.ownerShort}
                          </button>
                        </div>
                      );
                    })}

                    {/* Objectives & Loot Details */}
                    {unlockState.unlocked && (
                      <div className="space-y-3 pt-3 border-t border-slate-900/60 text-left">
                        <div>
                          <span className="text-4xs uppercase tracking-widest text-amber-500/80 font-bold block mb-1">Objectives</span>
                          <ul className="text-4xs text-slate-400 space-y-0.5 list-disc list-inside">
                            {selectedAdventure.objectives
                              .map(sanitizePlayerObjective)
                              .filter(Boolean)
                              .slice(0, 3)
                              .map((o, idx) => (
                                <li key={idx} className="leading-snug text-slate-350">{o}</li>
                              ))}
                          </ul>
                        </div>

                        <div>
                          <span className="text-4xs uppercase tracking-widest text-amber-500/80 font-bold block mb-1">Loot & Rewards</span>
                          {isCompleted ? (
                            <div className="flex flex-wrap gap-1">
                              {selectedAdventure.items.slice(0, 4).map((it, idx) => (
                                <span key={idx} className="px-1.5 py-0.5 bg-slate-955 border border-slate-800 text-slate-300 rounded text-5xs">
                                  {it}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-5xs text-slate-500 italic block">
                              🔒 Unlocked upon first quest completion.
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Block */}
                  <div className="mt-4 pt-4 border-t border-slate-800/80">
                    {!unlockState.unlocked ? (
                      <button
                        disabled
                        className="w-full py-2 bg-slate-950 border border-slate-850 text-slate-500 rounded text-3xs font-extrabold uppercase tracking-widest cursor-not-allowed"
                      >
                        Location Locked
                      </button>
                    ) : isCompleted ? (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => onSelectAdventure(selectedAdventure.id, true)}
                          className="py-2.5 bg-emerald-955/60 border border-emerald-500/30 hover:border-emerald-500/60 text-emerald-300 hover:text-emerald-200 rounded text-3xs font-bold uppercase tracking-wider cursor-pointer text-center transition-all"
                        >
                          🏰 Visit Area / Rest
                        </button>
                        <button
                          onClick={() => {
                            const isSandbox = sandboxMode;
                            const hasHourglass = character?.inventory?.some(item => item.toLowerCase().includes("chronicle hourglass"));
                            if (!isSandbox && !hasHourglass) {
                              alert("You need a Chronicle Hourglass in your inventory to replay a completed quest. You can purchase one from any Lore Keeper in the Downtime Market.");
                              return;
                            }
                            if (window.confirm("Are you sure you want to replay the campaign? This will reset your story log for this area." + (isSandbox ? "" : " This will consume 1 Chronicle Hourglass from your inventory."))) {
                              if (!isSandbox) {
                                if (onUpdateCharacterStats) {
                                  onUpdateCharacterStats(prev => {
                                    const updatedInv = [...(prev.inventory || [])];
                                    const idx = updatedInv.findIndex(item => item.toLowerCase().includes("chronicle hourglass"));
                                    if (idx !== -1) {
                                      updatedInv.splice(idx, 1);
                                    }
                                    return { ...prev, inventory: updatedInv };
                                  });
                                }
                              }
                              handleEmbarkWithWarning(selectedAdventure.id, false);
                            }
                          }}
                          className="py-2.5 bg-slate-955 border border-slate-850 hover:border-amber-500/40 text-slate-355 hover:text-amber-400 rounded text-3xs font-bold uppercase tracking-wider cursor-pointer text-center transition-all"
                        >
                          🔁 Replay Quest
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleEmbarkWithWarning(selectedAdventure.id, false)}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 rounded text-3xs font-extrabold uppercase tracking-widest cursor-pointer shadow-lg hover:shadow-amber-500/10 transition-all text-center"
                      >
                        Embark on Quest
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-center items-center text-slate-500 text-3xs italic">
                  Select a node on the map to view quest details.
                </div>
              )}
            </div>

          </div>
        ) : (
          /* CLASSIC GRID LIST VIEW */
          <div className={`grid gap-6 w-full ${isDesktopLayout ? 'grid-cols-3' : 'grid-cols-1'}`}>
            {ADVENTURES_LIST.filter((adv) => {
              const targetRegion = mapLevel === 'world' ? selectedRegionId : mapLevel;
              return !targetRegion || MAP_NODES[adv.id]?.region === targetRegion;
            }).map((adv) => {
              const gm = GMS.find(g => g.id === adv.suggestedGm) || GMS[0];
              const { unlocked, requirements } = getUnlockStatus(adv.id, completedAdventures, character);
              const isLocCompleted = completedAdventures.includes(adv.id);

              let elementColorClass = 'text-amber-505';
              let borderHoverClass = 'hover:border-amber-550 shadow-amber-500/10';
              if (adv.element === 'fire') {
                elementColorClass = 'text-red-400';
                borderHoverClass = 'hover:border-red-500 hover:shadow-red-500/10';
              } else if (adv.element === 'water') {
                elementColorClass = 'text-blue-400';
                borderHoverClass = 'hover:border-blue-500 hover:shadow-blue-500/10';
              } else if (adv.element === 'air') {
                elementColorClass = 'text-indigo-400';
                borderHoverClass = 'hover:border-indigo-500 hover:shadow-indigo-500/10';
              }

              return (
                <div
                  key={adv.id}
                  onClick={() => {
                    if (unlocked) {
                      const advRegion = MAP_NODES[adv.id]?.region;
                      if (advRegion) {
                        setSelectedRegionId(advRegion);
                        setMapLevel(advRegion);
                      }
                      setSelectedNodeId(adv.id);
                      setViewMode('map'); // Switch to map view to display actions
                    }
                  }}
                  className={`flex flex-col justify-between rounded-lg overflow-hidden border bg-slate-900/35 transition-all duration-300 shadow-lg ${
                    !unlocked ? 'border-slate-950 opacity-45 cursor-not-allowed' : `border-slate-800 hover:scale-103 cursor-pointer ${borderHoverClass}`
                  }`}
                >
                  {/* Artwork Banner */}
                  <div className="relative bg-slate-950 w-full overflow-hidden flex items-center justify-center border-b border-slate-800/65">
                    {adv.artwork ? (
                      <img
                        src={adv.artwork}
                        alt={adv.name}
                        className="w-full h-auto block"
                      />
                    ) : (
                      <div className="text-slate-600 font-bold uppercase tracking-widest text-4xs">No Imagery</div>
                    )}
                    <span className={`absolute top-2.5 right-2.5 px-1.5 py-0.5 text-5xs uppercase tracking-wider rounded font-bold bg-slate-950/80 border border-slate-700 ${elementColorClass}`}>
                      {adv.element}
                    </span>
                    {!unlocked ? (
                      <span className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-red-400 text-3xs font-extrabold uppercase tracking-widest gap-1">
                        🔒 Locked
                      </span>
                    ) : isLocCompleted ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-5xs uppercase tracking-wider rounded font-extrabold bg-emerald-950/85 border border-emerald-500/30 text-emerald-400">
                        ✓ Completed
                      </span>
                    ) : null}
                  </div>

                  {/* Details */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-extrabold text-amber-205 leading-tight mb-1">
                        {adv.name}
                      </h3>
                      <p className="text-4xs text-slate-400 leading-normal mb-3">
                        {adv.desc}
                      </p>
                      
                      {!unlocked && requirements.length > 0 && (
                        <div className="bg-red-955/20 border border-red-500/10 p-2 rounded text-5xs text-red-300">
                          Requires: {requirements.join(', ')}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-800/80 pt-3 mt-2 flex items-center justify-between">
                      <div>
                        <span className="text-5xs text-slate-500 uppercase tracking-widest block">Chronicler</span>
                        <span className="text-2xs font-bold text-amber-100">{gm ? gm.name : 'Unknown GM'}</span>
                      </div>
                      {gm && (
                        <div className="w-6 h-6 rounded-full overflow-hidden border border-slate-800 bg-slate-950">
                          <img src={gm.avatar} alt={gm.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Stronghold Chest Modal */}
      {isChestOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-4xl bg-slate-950 border border-amber-900/35 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] font-sans">
            
            {/* Modal Header */}
            <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold font-serif text-amber-400 tracking-wider flex items-center gap-2">
                  <span>🏰 Stronghold Chest (Stash)</span>
                </h3>
                <p className="text-3xs text-slate-400 uppercase tracking-widest mt-0.5">
                  Transfer gear between your character and home vault. Sell surplus items for 50% gold value.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsChestOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold p-1 bg-slate-800 rounded cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/90">
              
              {/* Left Column: Character Inventory */}
              <div className="flex flex-col border border-slate-850 rounded-lg bg-slate-950 p-4">
                <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-350 flex items-center gap-1.5">
                    <span>👤 Active Inventory</span>
                  </h4>
                  <div className="text-3xs text-slate-450 font-bold flex gap-3">
                    <span>💰 {formatCoin(character?.currency || { gp: 0, sp: 0, cp: 0 })}</span>
                    <span>🎒 Carrying {character?.inventory?.length || 0} items (you can withdraw up to 20)</span>
                  </div>
                </div>
                
                {(!character || !character.inventory || character.inventory.length === 0) ? (
                  <div className="flex-1 flex items-center justify-center text-3xs text-slate-500 italic py-12">
                    Your backpack is empty.
                  </div>
                ) : (
                  <ul className="space-y-1.5 max-h-[40vh] overflow-y-auto pr-1">
                    {character.inventory.map((item, idx) => {
                      const details = getItemDetails(item);
                      const basePrice = formatCoin(details.value);
                      const sellPriceCp = Math.floor(sellBaseCp(item) * 0.5) || 1;
                      const sellPrice = formatCoin(coinValue(sellPriceCp));
                      return (
                        <li key={idx} className="flex justify-between items-center p-2 rounded bg-slate-900/60 border border-slate-850 text-2xs">
                          <div>
                            <span className="font-semibold text-slate-250 capitalize">{item}</span>
                            <span className="text-[10px] text-slate-450 block">Value: {basePrice} (Sell: {sellPrice})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDepositToChest(item)}
                            className="px-2.5 py-1 rounded bg-amber-950 border border-amber-800/40 text-amber-400 hover:bg-amber-600/25 hover:border-amber-500/40 transition-colors text-3xs font-extrabold uppercase cursor-pointer"
                          >
                            Deposit 📥
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              
              {/* Right Column: Stronghold Chest */}
              <div className="flex flex-col border border-slate-850 rounded-lg bg-slate-950 p-4">
                <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-350 flex items-center gap-1.5">
                    <span>📦 Stashed Items ({stash.length})</span>
                  </h4>
                </div>
                
                {strongholdChest.length > 0 && (
                  <div className="mb-3 p-2.5 rounded border border-amber-800/50 bg-amber-950/30 text-3xs text-slate-300">
                    <p>
                      <strong>Older items in this browser ({strongholdChest.length}):</strong> {strongholdChest.join(', ')}. They are not saved to your
                      account yet, and any hero played here can take them.
                    </p>
                    <button
                      type="button"
                      onClick={handleAdoptOldChest}
                      className="mt-2 px-2.5 py-1 rounded bg-amber-950 border border-amber-800/40 text-amber-400 hover:bg-amber-600/25 font-extrabold uppercase cursor-pointer"
                    >
                      Move to {character?.name || 'this hero'}'s stash
                    </button>
                  </div>
                )}

                {stash.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-3xs text-slate-500 italic py-12">
                    {character?.name || 'This hero'}'s stash is empty.
                  </div>
                ) : (
                  <ul className="space-y-1.5 max-h-[40vh] overflow-y-auto pr-1">
                    {stash.map((item, idx) => {
                      const details = getItemDetails(item);
                      const basePrice = formatCoin(details.value);
                      const sellPriceCp = Math.floor(sellBaseCp(item) * 0.5) || 1;
                      const sellPrice = formatCoin(coinValue(sellPriceCp));
                      return (
                        <li key={idx} className="flex justify-between items-center p-2 rounded bg-slate-900/60 border border-slate-850 text-2xs">
                          <div>
                            <span className="font-semibold text-slate-250 capitalize">{item}</span>
                            <span className="text-[10px] text-slate-450 block">Value: {basePrice} (Sell: {sellPrice})</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleWithdrawFromChest(idx)}
                              className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-800/40 text-emerald-400 hover:bg-emerald-600/25 hover:border-emerald-500/40 transition-colors text-3xs font-extrabold uppercase cursor-pointer"
                            >
                              Withdraw 📤
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSellFromChest(idx, sellPriceCp, sellPrice)}
                              className="px-2 py-1 rounded bg-red-955/30 border border-red-500/30 text-red-400 hover:bg-red-600/25 hover:border-red-500/40 transition-colors text-3xs font-extrabold uppercase cursor-pointer animate-pulse"
                            >
                              Sell 🪙
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              
            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-900 border-t border-slate-800 px-6 py-4 flex justify-between items-center">
              <span className="text-3xs text-slate-500">
                Note: Equipping or unequipping items must be done during active play.
              </span>
              <button
                type="button"
                onClick={() => setIsChestOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 text-3xs font-extrabold uppercase tracking-wider rounded transition-colors cursor-pointer"
              >
                Close Vault
              </button>
            </div>
            
          </div>
        </div>
      )}


      {isArenaOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="arena-title">
          <div className="w-full max-w-lg bg-slate-950 border border-amber-900/40 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 border-b border-amber-900/40 px-5 py-4">
              <h3 id="arena-title" className="text-lg font-bold font-serif text-amber-400 tracking-wider">🏟️ The Iron Colosseum Arena</h3>
              <p className="text-3xs text-slate-400 mt-1">
                Bouts are to yield, not to the death. Entry fees are never refunded; the purse is paid only on a win. Each win opens the next bracket.
              </p>
              <p className="text-3xs text-slate-400 mt-1">
                {arenaAllowance.weekly ? 'Bouts left' : 'Bouts left before your next adventure'}: <strong className="text-slate-200">{arenaAllowance.remaining} / {arenaAllowance.limit}</strong>{arenaAllowance.weekly && ` (${refillText(arenaAllowance)})`} · Record: <strong className="text-slate-200">{arenaRecord.wins}W {arenaRecord.losses}L</strong>
              </p>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto">
              {ARENA_BRACKETS.map(bracket => {
                const reason = arenaBlockReason(character, bracket.id);
                const open = isBracketOpen(character, bracket.id);
                return (
                  <div key={bracket.id} className={`p-3 rounded border ${open ? 'border-slate-700 bg-slate-900' : 'border-slate-900 bg-slate-950 opacity-60'}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-slate-100 text-xs">{bracket.name}</span>
                      <span className="text-3xs font-mono text-amber-400">Fee {bracket.feeGp} gp · Purse {bracket.purseGp} gp</span>
                    </div>
                    <p className="text-3xs text-slate-400 mt-1">vs {bracket.opponent.name}: {bracket.opponent.desc}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-4xs text-slate-500">{reason}</span>
                      <button
                        type="button"
                        disabled={!!reason}
                        onClick={() => {
                          setIsArenaOpen(false);
                          onStartArena?.(bracket.id);
                        }}
                        className="px-3 py-1.5 rounded font-black text-4xs uppercase tracking-widest bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                      >
                        Enter ({bracket.feeGp} gp)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-slate-800 px-5 py-3 flex justify-end">
              <button type="button" onClick={() => setIsArenaOpen(false)} className="px-4 py-1.5 rounded border border-slate-700 text-slate-300 text-3xs uppercase font-bold cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer info */}
      <div className="mt-6 flex justify-center text-4xs text-slate-550 border-t border-slate-900 pt-3 text-center">
        <p>
          Complete quests to unlock further locations on the map. You can return to completed locations to rest, recover fatigue, and manage strongholds.
        </p>
      </div>

    </div>
  );
}
