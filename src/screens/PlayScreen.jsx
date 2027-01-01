import { useState, useEffect, useRef, useMemo } from 'react';
import AdSlot from '../components/AdSlot';
import { needsBothHands } from '../utils/questGear';
import PendingStoryRewards from '../components/PendingStoryRewards';
import TradeModal from '../components/TradeModal';
import GmPickerModal from '../components/GmPicker';
import { describeGear, getDualWield, getDualWieldPenalty, FIGHTING_STYLES, getWeaponType } from '../data/gearStats';
import { metMerchantsAtLocation } from '../utils/adventureTrade';
import { vendorPortraits } from '../utils/artMoments';
import { isMentalAttack } from '../utils/enemyDefense';
import CombatStatsPanel from '../components/CombatStatsPanel';
import ConditionChips from '../components/ConditionChips';
import { cinderbreathDice, stoneMantleRounds, tideMendDice } from '../utils/conditions';
import { luckRank, isLuckArmed, bendLuckLeft, bendLuckBonus, bendLuckUses } from '../utils/luck';
import { ammoKindForWeapon, countAmmo, spentTotal, listThrowables } from '../utils/ammoRecovery';
import { LOAN_STATUS_LABEL } from '../utils/discoveries';
import { ADSENSE_SLOTS, displayAdsEnabled, rewardedAdsEnabled } from '../utils/ads';
import { SKILLS_LIST, ATTRIBUTE_LIST } from '../data/gms';
import { printCharacterSheet, printAdventureLog, ELEMENTAL_ABILITIES } from '../utils/print';
import { signCharacter } from '../utils/secureHash';
import { ADVENTURES_LIST } from '../data/adventures';
import { getAdventureById } from '../data/adventureLookup';
import { getDifficultyScaling, applyChoiceDifficultyScaling } from '../data/difficultyScaling';
import { PRESET_METADATA } from '../data/portraits';
import { storyScrollTop, firstUnread } from '../utils/storyScroll';
import { calculateWeightAndVolume, getItemDetails, getItemSlot, getEquippedDefenseGear } from '../utils/items';
import AccountStatusPills from '../components/AccountStatusPills';
import ResurrectionModal from '../components/ResurrectionModal';
import SlowNotice from '../components/SlowNotice';
import { requestedCheck, isTypedSearch, shortName, speaksForCheck, stripCheckRequests, typedSpellSkill } from '../utils/gmChecks';
import { formatCoin } from '../data/payouts';
import { stripEngineTags, stripJournalTags, sanitizePlayerObjective, sanitizePlayerNpcDesc } from '../utils/playerInput';
import { getToken, isBackendConfigured } from '../utils/authApi';
import { skillRankCost } from '../data/progressionRewards';
import { getCompanionById, getCompanionsForAdventure } from '../data/companions';
import { getQuestStepProgress, isRoomLocked, getRoomLockReason, isSecretRoom, isSecretRoomHidden } from '../utils/adventureDepth';
import { getActiveKeystoneResonances } from '../data/keystoneShards';
import CampfireModal from '../components/CampfireModal';
import { getPatrolChoices } from '../utils/patrolEngine';
import { splitNarrationHighlights } from '../utils/narrationHighlights';
import { getPlayRecovery, playErrorText } from '../utils/playRecovery';
import { canTakeBowstring, isStarfallBowstring, strungBowName } from '../utils/bowstring';
import { isThrowOnly } from '../utils/itemUses';
import { UNDEATH_CURE_ITEM } from '../data/resurrection';
import { isUndead } from '../utils/resurrectionEngine';



const DIFFICULTY_LABELS = {
  novice: 'Novice',
  professional: 'Professional',
  veteran: 'Veteran',
  legendary: 'Legendary'
};

function formatTime(day, hourFloat) {
  const totalMinutes = Math.round(hourFloat * 60);
  const hour24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minStr = minutes < 10 ? `0${minutes}` : minutes;
  return `Day ${day}, ${hour12}:${minStr} ${ampm}`;
}

function renderMessageContent(content, destinations = null) {
  if (!content || typeof content !== 'string') return <span>{content}</span>;

  // Music cues ([tension], [hazard], [stealth_start]) and internal engine directives
  // stay in stored history for the AI/audio/dice engine, but are not shown raw to the reader.
  content = stripCheckRequests(content)
    .replace(/[ \t]*\[\s*(?:tension|hazard|stealth_start|combat_end)\s*\]/gi, '')
    .replace(/[ \t]*\[\s*(?:Coin Found|Persistence|Notice|Bleeding Tick|Bleeding check|Combat|Healing Applied|status|Item Added|Item Removed|Item Used|Power Used|Status Expired|Spell roll notes|Condition|Tidal Surge & Mend|Reward Item Effect|Ammunition Recovery|Objective Recorded|Ending Recorded|Elemental Ability Used|Suggestions?)\s*:[^\]]*\]/gi, '')
    .replace(/[ \t]*\[[^\]]+\bassist\s*:[^\]]*\]/gi, '')
    .replace(/\s+('s\b)/g, '$1');
  const trimmed = content.trim();
  const renderText = (text) => splitNarrationHighlights(text, destinations || []).map((part, index) => {
    if (part.kind === 'text') return part.text;
    if (part.kind === 'italic') return <em key={index} className="narration-italic">{part.text}</em>;
    return <strong key={index} className={`narration-${part.kind}`}>{part.text}</strong>;
  });
  if (trimmed.startsWith('[OOC:') && trimmed.endsWith(']')) {
    const oocBody = trimmed.replace(/^\[OOC:\s*/i, '').replace(/\]$/, '').trim();
    return (
      <div className="p-2.5 rounded-lg border border-violet-500/35 bg-violet-955/25 text-violet-200 text-xs shadow-sm">
        <span className="text-4xs font-mono uppercase font-black tracking-widest text-violet-400 block mb-1">
          💡 Out-of-Character (OOC)
        </span>
        <span className="italic leading-relaxed">{oocBody}</span>
      </div>
    );
  }

  const tagRegex = /\[(Check|Defense Check|Combat Action):\s*([^\]]+)\]/gi;
  const parts = [];
  let lastIdx = 0;
  let match;

  while ((match = tagRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      parts.push({
        type: 'text',
        content: content.substring(lastIdx, match.index)
      });
    }
    parts.push({
      type: 'tactical_card',
      category: match[1],
      details: match[2]
    });
    lastIdx = tagRegex.lastIndex;
  }

  if (lastIdx < content.length) {
    parts.push({
      type: 'text',
      content: content.substring(lastIdx)
    });
  }

  if (parts.length === 0) {
    return <span className="whitespace-pre-wrap">{renderText(content)}</span>;
  }

  return (
    <div className="space-y-2">
      {parts.map((p, pIdx) => {
        if (p.type === 'text') {
          return p.content.trim() ? (
            <p key={pIdx} className="whitespace-pre-wrap">{renderText(p.content.trim())}</p>
          ) : null;
        }

        const isSuccess = /Success|Hit!/i.test(p.details);
        const isFailure = /Failure|Miss!/i.test(p.details);

        return (
          <div
            key={pIdx}
            className={`my-2 p-2.5 rounded-lg border text-2xs font-mono shadow-sm ${
              isSuccess
                ? 'bg-emerald-955/25 border-emerald-500/35 text-emerald-200'
                : isFailure
                ? 'bg-rose-955/25 border-rose-500/35 text-rose-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-serif font-black uppercase text-3xs tracking-wider flex items-center gap-1.5 text-amber-350">
                <span>🎲</span>
                <span>{p.category.toUpperCase()}</span>
              </span>
              <span className={`px-1.5 py-0.2 rounded text-4xs font-bold uppercase tracking-wider ${
                isSuccess ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                isFailure ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                'bg-slate-800 text-slate-300'
              }`}>
                {isSuccess ? 'SUCCESS' : isFailure ? 'FAILURE / MISS' : 'ACTION'}
              </span>
            </div>
            <div className="leading-relaxed opacity-95 break-words">
              {p.details}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function PlayScreen({
  onCampChange,
  character,
  activeGm,
  userProfile,
  gmEnergies,
  history,
  journal,
  skillTally,
  isLoading,
  apiError,
  warningMessage,
  isUpgradeScreenVisible,
  onSendAction,
  onResetGame,
  onOpenSettings,
  executeMilestoneUpgrades,
  pendingResurrection,
  beginResurrection,
  completeResurrection,
  returnToInterruptedAdventure,
  spendSkillPoints,
  claimPendingRewardChoice,
  settings,
  onRetryLastAction,
  canRetryLastAction,
  onQuitAdventure,
  onExitAdventure,
  onLeavePatrol,
  onLeaveArena,
  activeAdventureId,
  onUpdatePortrait,
  gems,
  onEatRation,
  onRest,
  onOpenMusic,
  onConvertSP,
  onToggleEquip,
  onEquipItem,
  onUnequipItem,
  onDropItem,
  onPickUpItem,
  onDropPack,
  onPickUpPack,
  onLoadSaddlebag,
  onUnloadSaddlebag,
  currentLocation,
  droppedItems,
  layoutMode = 'desktop',
  enemyAttacksQueue = [],
  onResolveEnemyAttack,
  onUseInventoryItem,
  onInstallBowstring,
  onTrade,
  onUndoTrade,
  onHaggle,
  onTradeLog,
  onReturnLoan,
  onPerformRite,
  activeEnemy,
  counterOpportunities,
  combatStance,
  onExecuteCombatManeuver,
  onSearchForSpentAmmo,
  onPickUpRocks,
  onCastTideMend,
  onToggleBendLuck,
  onExecuteCounterAttack,
  onExportSaveFile,
  onOpenAccount,
  nextRollModifier = 0,
  diceRollLog = [],
  lastRoleplayEvent = null,
  clearDiceRollLog,
  onSwapGm,
  dynamicSuggestions = [],
  debugLog = [],
  onRecruitCompanion
}) {
  const isDesktopLayout = layoutMode === 'desktop';
  const recoveryAction = getPlayRecovery(apiError || '');
  const isSubscriber = ['supporter', 'adventurer', 'legend'].includes(userProfile?.subscription_tier || 'free');
  const showAdSidebar = settings?.engineTier === 'free' && !isSubscriber;

  const [inputText, setInputText] = useState('');
  const [inputMode, setInputMode] = useState('act'); // 'act' | 'say' | 'ooc'
  const [isDiceLogOpen, setIsDiceLogOpen] = useState(false);
  const [diceLogFilter, setDiceLogFilter] = useState('all'); // 'all' | 'skills' | 'combat' | 'roleplay'
  const [activeRoleplayToast, setActiveRoleplayToast] = useState(null);
  const [skillFocus, setSkillFocus] = useState(''); // Empty string means no specific check
  const [difficulty, setDifficulty] = useState('professional');
  const [spSpend, setSpSpend] = useState(0);
  const [showRollOptions, setShowRollOptions] = useState(false);
  const [isSaveMenuOpen, setIsSaveMenuOpen] = useState(false);
  const [isEquipmentOpen, setIsEquipmentOpen] = useState(false);
  const [isCampfireOpen, setIsCampfireOpen] = useState(false);
  useEffect(() => {
    onCampChange?.(isCampfireOpen);
    return () => onCampChange?.(false);
  }, [onCampChange, isCampfireOpen]);
  const [isGmPickerOpen, setIsGmPickerOpen] = useState(false);

  useEffect(() => {
    if (lastRoleplayEvent && lastRoleplayEvent.amount !== 0) {
      setActiveRoleplayToast(lastRoleplayEvent);
      const timer = setTimeout(() => {
        setActiveRoleplayToast(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [lastRoleplayEvent]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName;
      const isInputActive = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      
      if ((e.key === 'l' || e.key === 'L') && !isInputActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsEquipmentOpen(false);
        setIsDiceLogOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        if (isDiceLogOpen) setIsDiceLogOpen(false);
        if (isEquipmentOpen) setIsEquipmentOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDiceLogOpen, isEquipmentOpen]);

  useEffect(() => {
    if (skillFocus === 'arcane_shaping' || skillFocus === 'divine_manifestation') {
      const rank = character.skills[skillFocus] || 0;
      setSpSpend(Math.min(1, rank));
    } else {
      setSpSpend(0);
    }
  }, [skillFocus, character.skills]);
  
  const isWideDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1280 : isDesktopLayout;
  const [isJournalOpen, setIsJournalOpen] = useState(isWideDesktop);
  const [isStatsOpen, setIsStatsOpen] = useState(isWideDesktop);
  const [activeItemMenu, setActiveItemMenu] = useState(null);
  const [openItemInfo, setOpenItemInfo] = useState(null);
  const [usedRoomChoices, setUsedRoomChoices] = useState({});
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [isAreaMapOpen, setIsAreaMapOpen] = useState(false);
  const [isSaddlebagOpen, setIsSaddlebagOpen] = useState(false);
  const [visitedRooms, setVisitedRooms] = useState({});
  const [recruitModalComp, setRecruitModalComp] = useState(null);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [isStorageOpen, setIsStorageOpen] = useState(false);
  const [isStrongholdsOpen, setIsStrongholdsOpen] = useState(false);
  const [isRelationshipsOpen, setIsRelationshipsOpen] = useState(false);
  const [isScarsOpen, setIsScarsOpen] = useState(false);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(40);
  const transcriptLower = useMemo(
    () => history.map((m) => String(m.content || '')).join('\n').toLowerCase(),
    [history]
  );
  const hiddenHistoryCount = Math.max(0, history.length - visibleHistoryCount);
  const visibleHistory = hiddenHistoryCount > 0 ? history.slice(-visibleHistoryCount) : history;
  const [isQuestLogOpen, setIsQuestLogOpen] = useState(false);
  const [isChronicleOpen, setIsChronicleOpen] = useState(true);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const chatEndRef = useRef(null);
  const narrativePanelRef = useRef(null);
  const inputRef = useRef(null);
  const statsDetailsRef = useRef(null);
  const focusedAdventureRef = useRef(null);
  const maneuversRef = useRef(null);
  const maneuverTarget = enemyAttacksQueue.length ? null : activeEnemy?.name;
  useEffect(() => {
    // Reveal the header when control returns from defense, not on every HP change.
    const panel = maneuversRef.current;
    const dock = panel?.closest('form');
    if (!isDesktopLayout || !dock || !maneuverTarget) return;
    dock.scrollTop += panel.getBoundingClientRect().top - dock.getBoundingClientRect().top - 8;
  }, [maneuverTarget, isDesktopLayout]);

  // Focus once when ready, never steal focus after each GM turn.
  useEffect(() => {
    if (!activeAdventureId || isLoading || isUpgradeScreenVisible || pendingResurrection ||
        focusedAdventureRef.current === activeAdventureId || !inputRef.current) return;
    focusedAdventureRef.current = activeAdventureId;
    setInputMode('act');
    // On a phone this would open the keyboard over the opening of the story.
    if (!isDesktopLayout) return;
    inputRef.current.focus({ preventScroll: true });
    inputRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeAdventureId, isLoading, isUpgradeScreenVisible, pendingResurrection, isDesktopLayout]);

  // States for Level Up Portrait Refinement
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const levelUpFileRef = useRef(null);
  const [galleryGenderFilter, setGalleryGenderFilter] = useState('All');
  const [galleryAgeFilter, setGalleryAgeFilter] = useState('All');
  const [skillSpendMessage, setSkillSpendMessage] = useState('');

  // Sync filters when opening gallery
  useEffect(() => {
    if (isGalleryOpen) {
      setGalleryGenderFilter(character.gender);
      setGalleryAgeFilter(character.age);
    }
  }, [isGalleryOpen, character.gender, character.age]);

  const handleSelectPreset = (index) => {
    const url = `/portraits/portrait_${index}.jpg`;
    onUpdatePortrait(url, index);
    setIsGalleryOpen(false);
  };

  const handleUploadLevelUpPortrait = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      onUpdatePortrait(event.target.result, 9999);
    };
    reader.readAsDataURL(file);
  };

  // On load, slot switch and new turns, show the newest text (storyScroll.js).
  const seenRef = useRef({ story: null, count: null, unread: null });
  const errorRef = useRef(null);
  useEffect(() => {
    const seen = seenRef.current;
    const story = `${activeAdventureId}|${character?.name}`;
    if (seen.story !== story || history.length < seen.count) Object.assign(seen, { story, count: null });
    if (seen.count !== history.length) {
      seen.unread = firstUnread(history, seen.count);
      seen.count = history.length;
    }
    const frame = requestAnimationFrame(() => {
      const panel = narrativePanelRef.current;
      if (!panel) return;
      const reply = seen.unread === null ? null : panel.querySelector(`[data-turn="${seen.unread}"]`);
      panel.scrollTop = storyScrollTop({
        panelHeight: panel.clientHeight,
        contentHeight: panel.scrollHeight,
        replyTop: reply && reply.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop,
      });
      // On a phone the whole page scrolls too: put the story at its top.
      if (!isDesktopLayout && history.length > 0) panel.scrollIntoView({ block: 'start' });
      // A turn that failed: show why, or it looks as if nothing happened.
      errorRef.current?.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [history, isLoading, apiError, isDesktopLayout, activeAdventureId, character?.name]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Strip engine control tags before anything else: the player's text goes to
    // the model verbatim, and an echoed [add_gold: …] would be honored.
    const sanitizedInput = stripEngineTags(inputText);
    if (!sanitizedInput || isLoading) return;

    // Route clear free-text combat spell intents (e.g. "divine smite", "arcane bolt")
    // directly to the combat maneuver engine so they roll dice and deal damage instead of burning a turn.
    if (activeEnemy && !skillFocus && inputMode !== 'ooc' && onExecuteCombatManeuver) {
      const apiKey = settings.sandboxMode ? '' : settings.keys[activeGm.id];
      if (/\b(divine\s*smite|holy\s*smite|divine\s*attack|divine\s*strike|smite)\b/i.test(sanitizedInput)) {
        if ((character.stats?.divineSP || 0) > 0 && (character.skills?.divine_manifestation || 0) > 0) {
          onExecuteCombatManeuver('divine_attack', apiKey, settings.sandboxMode);
          setInputText('');
          return;
        }
      } else if (/\b(arcane\s*attack|arcane\s*bolt|arcane\s*strike|fireball|aether\s*bolt)\b/i.test(sanitizedInput)) {
        if ((character.stats?.arcaneSP || 0) > 0 && (character.skills?.arcane_shaping || 0) > 0) {
          onExecuteCombatManeuver('arcane_attack', apiKey, settings.sandboxMode);
          setInputText('');
          return;
        }
      }
    }

    // Pre-combat spell / healing prayer auto-focus so free-text prayers and smites roll & spend SP cleanly
    let effectiveSkill = skillFocus || null;
    let effectiveDifficulty = difficulty;
    let effectiveSp = spSpend;
    // The player tapped the roll the GM asked for: use the GM's difficulty, not the menu's.
    if (gmCheck && skillFocus === gmCheck.skillId) effectiveDifficulty = gmCheck.difficulty;
    if (!effectiveSkill && inputMode !== 'ooc') {
      if (/\b(heal|healing\s*prayer|cure\s*bleed|lay\s*on\s*hands|mend\s*wound|close\s*(?:my|the)?\s*(?:bleeding\s*)?wound)\b/i.test(sanitizedInput)) {
        if ((character.stats?.divineSP || 0) > 0 && (character.skills?.divine_manifestation || 0) > 0) {
          effectiveSkill = 'divine_manifestation';
          effectiveDifficulty = 'novice';
          effectiveSp = 1;
        } else if ((character.skills?.healing || 0) > 0) {
          effectiveSkill = 'healing';
          effectiveDifficulty = 'novice';
        }
      } else if (!activeEnemy && /\b(divine\s*smite|holy\s*smite|divine\s*attack|smite)\b/i.test(sanitizedInput)) {
        if ((character.stats?.divineSP || 0) > 0 && (character.skills?.divine_manifestation || 0) > 0) {
          effectiveSkill = 'divine_manifestation';
          effectiveDifficulty = 'novice';
          effectiveSp = 1;
        }
      } else {
        // Any other typed spell still goes through the engine: it rolls, and a
        // cast costs 1 SP when the player has the training and the points.
        const spell = typedSpellSkill(sanitizedInput);
        if (spell) {
          effectiveSkill = spell;
          // The cast answers the roll the GM asked for: keep the GM's difficulty.
          if (gmCheck?.skillId === spell && !checkDeclined) effectiveDifficulty = gmCheck.difficulty;
          const pool = { divine_manifestation: 'divineSP', arcane_shaping: 'arcaneSP' }[spell];
          effectiveSp = pool && (character.stats?.[pool] || 0) > 0 && (character.skills?.[spell] || 0) > 0 ? 1 : 0;
        } else if (gmCheck && !checkDeclined && (!activeEnemy || speaksForCheck(sanitizedInput, gmCheck))) {
          effectiveSkill = gmCheck.skillId;
          effectiveDifficulty = gmCheck.difficulty;
        } else if (inputMode === 'act' && !activeEnemy && isTypedSearch(sanitizedInput)) {
          effectiveSkill = 'perception';
        }
      }
    }

    let formattedText = sanitizedInput;
    if (inputMode === 'say') {
      if (!formattedText.startsWith('"') && !formattedText.startsWith('“')) {
        formattedText = `"${formattedText}"`;
      }
    } else if (inputMode === 'ooc') {
      if (!formattedText.toLowerCase().startsWith('[ooc:')) {
        formattedText = `[OOC: ${formattedText.replace(/^\[OOC:\s*/i, '').replace(/\]$/, '')}]`;
      }
    }

    // Call state sender passing the text, key, sandbox, and the skill focus + difficulty
    onSendAction(
      formattedText,
      effectiveSkill,
      effectiveDifficulty,
      effectiveSp
    );
    
    setInputText('');
    setSkillFocus(''); // Reset focus
  };

  const handlePrintCharacter = () => {
    printCharacterSheet(character);
  };

  const handleDownloadBackup = () => {
    const signedChar = signCharacter(character);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(signedChar, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${character.name.replace(/\s+/g, '_')}_backup.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Legacy manual visualization (pollinations.ai) retired in favor of curated artwork.

  // A7: the Starfall Bowstring goes on one bow for good, so confirm the choice.
  const handleInstallBowstring = () => {
    const bows = (character.inventory || []).filter(canTakeBowstring);
    if (bows.length === 0) {
      window.alert('You need a bow to install the Starfall Bowstring on.');
      return;
    }
    let bow = bows[0];
    if (bows.length > 1) {
      const pick = window.prompt(
        `Install the Starfall Bowstring on which bow? It cannot be removed.\n\n${bows.map((b, i) => `${i + 1}. ${b} → ${strungBowName(b)}`).join('\n')}\n\nEnter a number:`
      );
      bow = bows[Number(pick) - 1];
      if (!bow) return;
    } else if (!window.confirm(`Install the Starfall Bowstring on ${bow}? It becomes ${strungBowName(bow)}. This cannot be undone.`)) {
      return;
    }
    onInstallBowstring?.(bow);
  };

  const isRiteItem = (item) => String(item).toLowerCase() === UNDEATH_CURE_ITEM.toLowerCase();
  const canPerformRite = !!character.progression?.undead;
  const handlePerformRite = () => {
    if (window.confirm(`Perform the ${UNDEATH_CURE_ITEM}? You stop being risen and the social penalty ends. The attribute you lost does not come back.`)) {
      onPerformRite?.();
    }
  };

  const handleQuitAdventure = () => {
    if (character.is_free_roaming) {
      onQuitAdventure();
      return;
    }
    if (isArena) {
      if (window.confirm(
        character.progression?.activeArena
          ? "Yield the bout?\n\nIt counts as a loss and the entry fee is not refunded."
          : 'Leave the arena?'
      )) onLeaveArena();
      return;
    }
    if (isPatrol) {
      const droppedPack = character.progression?.droppedPack;
      const packWarning = droppedPack
        ? `\n\n⚠️ Your dropped pack (${(droppedPack.backpack ? 1 : 0) + (droppedPack.items?.length || 0)} items) will be left behind and lost to the attacker!`
        : '';
      const flee = window.confirm(
        activeEnemy
          ? `Flee the patrol?\n\nYou get no spoils, and they run you down as you go: you lose a quarter of your max HP (it cannot kill you).${packWarning}`
          : `Leave the patrol?\n\nYou get no spoils. The time and fatigue are already spent.${packWarning}`
      );
      if (flee) onLeavePatrol();
      return;
    }
    const confirmQuit = window.confirm(
      "Are you sure you want to forfeit your active adventure?\n\nQuitting will wipe current campaign progress, forfeit one random inventory item, and lose half of your gold."
    );
    if (confirmQuit) {
      onQuitAdventure();
    }
  };

  const handleExitAdventure = () => {
    const confirmExit = window.confirm(
      "Are you sure you want to exit to the main menu?\n\nYour character's current items, gold, level, time, and active stats will be saved exactly as they are."
    );
    if (confirmExit) {
      onExitAdventure();
    }
  };

  // Determine most used skill from tally
  let mostUsedSkillId = null;
  let maxUses = 0;
  Object.keys(skillTally).forEach((skillId) => {
    if (skillTally[skillId] > maxUses) {
      maxUses = skillTally[skillId];
      mostUsedSkillId = skillId;
    }
  });
  const mostUsedSkillName = SKILLS_LIST.find((s) => s.id === mostUsedSkillId)?.name || 'None';
  const activeKeystones = getActiveKeystoneResonances(character);

  const signedIn = isBackendConfigured ? !!getToken() : !!userProfile;
  const energyBalance = userProfile ? userProfile.energy_balance : null;
  // Two bars: standard turns and premium turns. One balance pays for both; a
  // premium turn uses PREMIUM_TURN_COST of it. Adventurer/Legend also get a
  // monthly fair-use allowance of standard turns before the balance is used.
  const PREMIUM_TURN_COST = userProfile?.premium_turn_cost || 8;
  const tier = userProfile?.subscription_tier || 'free';
  const fairUse = userProfile?.fair_use || null;
  const turnBars = !signedIn && !userProfile
    ? [{
        label: 'Guest turns',
        value: `${gmEnergies[activeGm.id]}%`,
        fraction: (gmEnergies[activeGm.id] || 0) / 100,
        color: activeGm.theme.barColor,
        critical: gmEnergies[activeGm.id] <= 20,
        note: 'Sign in to keep your turns and saves.',
      }]
    : energyBalance === null
      ? [{ label: 'Standard', value: 'Loading…', fraction: 0, color: 'bg-sky-500' }]
      : [
          fairUse
            ? {
                label: 'Chronicler (this month)',
                value: `${fairUse.remaining} / ${fairUse.limit}`,
                fraction: fairUse.limit ? fairUse.remaining / fairUse.limit : 0,
                color: 'bg-sky-500',
                critical: fairUse.remaining === 0 && energyBalance <= 10,
                note: fairUse.remaining === 0 ? `Allowance used: Chronicler actions now come from your balance (${energyBalance}).` : null,
              }
            : {
                label: 'Chronicler actions',
                value: `${energyBalance}`,
                fraction: Math.min(1, energyBalance / 100),
                color: 'bg-sky-500',
                critical: !activeGm.premium && energyBalance <= 10,
              },
          {
            label: 'Loremaster actions',
            value: `${Math.floor(energyBalance / PREMIUM_TURN_COST)}`,
            fraction: Math.min(1, Math.floor(energyBalance / PREMIUM_TURN_COST) / (tier === 'legend' ? 650 : 200)),
            color: 'bg-emerald-500',
            critical: activeGm.premium && energyBalance < PREMIUM_TURN_COST,
            note: `Each Loremaster action uses ${PREMIUM_TURN_COST} turns from your balance of ${energyBalance}.`,
          },
        ];
  const activeAdventure = getAdventureById(activeAdventureId);
  const narrationDestinations = [...(activeAdventure?.settings || []), ...(activeAdventure?.narrativeDestinations || [])]
    .sort((a, b) => b.length - a.length);
  const isPatrol = !!activeAdventure?.isPatrol;
  // The GM ended the patrol and the engine paid out: only the way home is left.
  const patrolOver = isPatrol && !character.progression?.activePatrol && character.stats.hp > -5;
  const patrolResult = character.progression?.lastPatrolResult;
  const patrolPaid = patrolResult?.loot?.coinCp > 0 || patrolResult?.loot?.items?.length > 0 || patrolResult?.recovered?.length > 0;
  const isArena = !!activeAdventure?.isArena;
  const arenaOver = isArena && !character.progression?.activeArena;
  // A replay pays nothing (executeMilestoneUpgrades), so it must promise nothing.
  const isReplayedQuest = (character?.completed_adventures || []).includes(activeAdventureId);
  const milestoneRewards = activeAdventure?.rewardModel?.guaranteedRewards || {
    skillPoints: 2,
    trainingSlots: 1,
    baseCurrencyCp: 0
  };
  const activeRoom = currentLocation || activeAdventure?.settings?.[0] || null;
  const roomChoiceScope = `${activeAdventureId || ''}:${activeRoom || ''}`;
  const dismissedChoiceIds = usedRoomChoices[roomChoiceScope] || [];
  const hasSkritt = (character.companions || []).some((c) => (c?.id || c) === 'skritt_goblin');
  const rawChoices = !isPatrol && dynamicSuggestions.length > 0
    ? dynamicSuggestions
    : (isPatrol ? getPatrolChoices(character) : (activeAdventure?.settingChoices?.[activeRoom] || []));
  const activeRoomChoices = activeRoom
    ? rawChoices
      .filter((choice) => {
        const key = choice.id || choice.text;
        if (dismissedChoiceIds.includes(key)) return false;
        if (hasSkritt && (choice.id === 'gh_parley' || choice.id === 'gh_stealth')) return false;
        // Hide stale "recover confiscated gear" choices once the depot has already been claimed
        const depotAlreadyClaimed = !!character.progression?.depotClaimed?.[activeAdventureId]
          || (activeAdventure?.stripEquipment && !(character.confiscatedGear || []).length);
        if (depotAlreadyClaimed && /confiscated gear|locked rack|recover.*gear/i.test(choice.text || '')) {
          return false;
        }
        // Validate weapon-skill suggestions against currently equipped weapons
        if (choice.skill === 'heavy_weapons' || choice.skill === 'light_weapons' || choice.skill === 'marksmanship') {
          const rightW = getWeaponType(character.equipment?.hand_right);
          const leftW = getWeaponType(character.equipment?.hand_left);
          const equipped = [rightW, leftW].filter(Boolean);
          if (choice.skill === 'heavy_weapons' && !equipped.some((w) => w.hands === 2 && !w.ranged)) return false;
          if (choice.skill === 'light_weapons' && !equipped.some((w) => w.hands === 1 && !w.ranged)) return false;
          if (choice.skill === 'marksmanship' && !equipped.some((w) => w.ranged)) return false;
        }
        return true;
      })
      .map(choice => {
        const scaling = activeAdventure ? getDifficultyScaling(character, activeAdventure) : null;
        const scaledDifficulty = applyChoiceDifficultyScaling(choice.difficulty, scaling);
        return {
          ...choice,
          difficulty: scaledDifficulty
        };
      })
    : [];
  // Do not duplicate patrol artwork in the action dock — patrols already render their painting in the story feed.
  const activeRoomImage = (!isPatrol && activeRoom) ? activeAdventure?.settingImages?.[activeRoom] : null;
  // Merchants in this room unlock for trade once the player visits or speaks with them.
  const merchantsHere = activeAdventureId ? metMerchantsAtLocation(character, activeAdventureId, activeRoom) : [];
  const metMerchantNames = new Set(merchantsHere.map((m) => m.name.toLowerCase()));
  // Vendors' portraits stay visible for as long as the player is in their room (once met).
  const vendorsHere = activeAdventureId
    ? vendorPortraits(activeAdventureId, activeRoom).filter((v) => metMerchantNames.has(v.name.toLowerCase()))
    : [];
  const [isTradeOpen, setIsTradeOpen] = useState(false);
  const getSkillLabel = (skillId) => (
    SKILLS_LIST.find((skill) => skill.id === skillId)?.name || skillId.replace(/_/g, ' ')
  );

  // A roll the GM asked for in its latest reply, offered as a button above the text box.
  // Setting down or picking up the pack adds an engine line; the GM's question still stands.
  const lastMessage = history.findLast((m) => !/^\[Pack (?:Dropped|Recovered)/.test(m.content || ''));
  const gmCheck = lastMessage?.role === 'model' ? requestedCheck(lastMessage.content, SKILLS_LIST) : null;
  // The next typed action rolls it, unless the player taps to do something else instead.
  const [declinedCheck, setDeclinedCheck] = useState(null);
  const checkDeclined = declinedCheck === lastMessage;

  const handleSuggestedChoice = (choice) => {
    if (!choice || isLoading) return;
    const key = choice.id || choice.text;
    const toDismiss = [key, ...(choice.excludes || [])];
    setUsedRoomChoices((prev) => ({
      ...prev,
      [roomChoiceScope]: [...new Set([...(prev[roomChoiceScope] || []), ...toDismiss])],
    }));

    const rank = character.skills?.[choice.skill] || 0;
    const suggestedSpSpend = ['arcane_shaping', 'divine_manifestation'].includes(choice.skill)
      ? Math.min(1, rank)
      : 0;

    onSendAction(stripEngineTags(choice.text), choice.skill || null, choice.difficulty || 'professional', suggestedSpSpend);
    setInputText('');
    setSkillFocus('');
    setDifficulty('professional');
    setSpSpend(0);
  };

  // Track visited rooms for the compact dungeon mini-map & reset modal gate on new adventures
  useEffect(() => {
    if (!activeAdventureId || !activeRoom) return;
    setVisitedRooms((prev) => {
      const existing = prev[activeAdventureId] || [];
      if (existing.includes(activeRoom)) return prev;
      return { ...prev, [activeAdventureId]: [...existing, activeRoom] };
    });
  }, [activeAdventureId, activeRoom]);

  useEffect(() => {
    if (!isUpgradeScreenVisible) setShowMilestoneModal(false);
  }, [isUpgradeScreenVisible]);

  return (
    <div className={`flex-1 min-h-0 flex h-full bg-slate-950 relative ${isDesktopLayout ? 'flex-row overflow-hidden' : 'flex-col overflow-y-auto'}`}>
      
      {/* ----------------- LEFT SIDEBAR (GM & V4 Stats) ----------------- */}
      <div className={`
        inset-y-0 left-0 z-35 border-r border-slate-900 flex flex-col justify-between transition-all duration-300
        ${isDesktopLayout
          ? (isStatsOpen ? 'relative w-68 lg:w-76 p-4 bg-slate-900/40 translate-x-0' : 'hidden')
          : `absolute w-76 p-4 bg-slate-900/95 ${isStatsOpen ? 'translate-x-0' : '-translate-x-full'}`
        }
      `}>
        <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-1 pb-4">
          
          {/* GM Status Card */}
          <div className="rounded border border-amber-500/20 bg-slate-950/60 p-4">
            <h3 className="text-2xs uppercase tracking-widest text-slate-500 font-bold mb-3">Active Game Master</h3>
            <button
              type="button"
              onClick={() => onSwapGm && setIsGmPickerOpen(true)}
              title="Change your Game Master"
              className="w-full flex items-center gap-3 text-left rounded -m-1 p-1 hover:bg-slate-900/70 cursor-pointer transition-colors group"
            >
              <div className={`w-12 h-12 shrink-0 rounded-full overflow-hidden border ${activeGm.theme.avatarBorder} bg-slate-900`}>
                <img
                  src={activeGm.avatar}
                  alt={activeGm.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h4 className={`text-md font-bold ${activeGm.theme.accentText}`}>{activeGm.name}</h4>
                <p className="text-3xs text-slate-400">
                  {settings?.engineTier === 'byok'
                    ? 'Your own API key'
                    : `${activeGm.turnCost} ${activeGm.turnCost === 1 ? 'turn' : 'turns'} per action`}
                  <span className="text-slate-500 group-hover:text-amber-400"> · Change</span>
                </p>
              </div>
            </button>

            {/* Turns remaining: standard and premium (Worker turns.ts rules) */}
            <div className="mt-4 pt-3 border-t border-slate-900/60 space-y-2.5">
              <span className="text-3xs uppercase tracking-widest text-slate-500 font-bold block">Turns remaining</span>
              {turnBars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between items-center text-3xs font-semibold mb-1">
                    <span className="text-slate-450">{bar.label}</span>
                    <span className={bar.critical ? 'text-rose-400 font-bold animate-pulse' : bar.locked ? 'text-slate-600' : 'text-slate-350'}>
                      {bar.value}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-900">
                    <div
                      className={`h-full transition-all duration-350 rounded-full ${bar.color} ${bar.critical ? 'energy-pulse-active' : ''}`}
                      style={{ width: `${Math.max(0, Math.min(100, bar.fraction * 100))}%` }}
                    />
                  </div>
                  {bar.note && <p className="text-5xs text-slate-600 mt-0.5">{bar.note}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Character Identity & Attributes */}
          <div className="rounded border border-slate-800 bg-slate-950/45 p-4 space-y-4">
            <div>
              {character.portraitUrl ? (
                <div className="w-full mb-3">
                  <div className="w-full aspect-square rounded border border-amber-500/20 overflow-hidden bg-slate-950">
                    <img
                      src={character.portraitUrl}
                      alt={character.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full aspect-square rounded border border-dashed border-slate-800 flex flex-col items-center justify-center mb-3 bg-slate-950/50 p-4">
                  <div className="w-8 h-8 rounded-full border border-dashed border-slate-800/40 flex items-center justify-center mb-1 text-slate-650 text-xs font-serif">
                    ?
                  </div>
                  <span className="text-5xs text-slate-550 uppercase tracking-wider font-semibold">No Portrait</span>
                </div>
              )}
              <div className="flex justify-between items-center mb-1 gap-2">
                <h4 className="text-sm font-bold text-slate-200 truncate" title={character.name}>{character.name}</h4>
                <span className="px-2 py-0.5 text-3xs font-bold bg-slate-850 rounded border border-slate-700 text-slate-350 whitespace-nowrap">
                  Lvl {character.stats.level}
                </span>
              </div>
              <p className="text-3xs text-slate-450 uppercase font-semibold tracking-wider leading-snug break-words" title={`${character.gender} • ${character.age} • ${character.element.toUpperCase()}-KIN`}>
                {character.gender} • {character.age} • {character.element.toUpperCase()}-KIN
              </p>
              {character.stats.day !== undefined && character.stats.hour !== undefined && (
                <div className="mt-2 py-1 px-2 rounded bg-slate-900 border border-slate-800 text-3xs font-extrabold tracking-wide text-amber-400 flex items-center gap-1.5 justify-center shadow-sm">
                  <span>📅 {formatTime(character.stats.day, character.stats.hour)}</span>
                </div>
              )}
              {isUndead(character) && (
                <div
                  className="mt-2 p-1.5 rounded border border-purple-500/40 bg-purple-950/30 text-4xs text-purple-300 font-extrabold uppercase flex justify-between items-center shadow-sm"
                  title="Risen undead: -1 to Deception, Leadership, Negotiation, and Performance (Intimidation unaffected). Curable via Rite of Living Return."
                >
                  <span>💀 Risen</span>
                  <span>-1 Social</span>
                </div>
              )}
              {character.progression?.pendingGearRecovery?.location && (
                <div
                  className="mt-1.5 p-1.5 rounded border border-amber-500/35 bg-amber-950/25 text-4xs text-amber-300 font-bold flex items-center justify-between gap-1 shadow-sm"
                  title={`Lost gear trail: ${character.progression.pendingGearRecovery.location}`}
                >
                  <span className="truncate">🎒 Gear: {character.progression.pendingGearRecovery.location}</span>
                </div>
              )}
              {character.daysWithoutFood > 0 && (
                <div className="mt-2 p-1.5 rounded border border-rose-500/35 bg-rose-950/25 text-4xs text-rose-400 font-extrabold uppercase flex justify-between items-center animate-pulse shadow-sm shadow-rose-950/20">
                  <span>⚠️ Starving (Day {character.daysWithoutFood})</span>
                  <span>-{character.daysWithoutFood} to rolls</span>
                </div>
              )}
              {character.stats.fatigue !== undefined && character.stats.fatigue < 0 && (
                <div className="mt-2 p-1.5 rounded border border-yellow-500/35 bg-yellow-950/25 text-4xs text-yellow-400 font-extrabold uppercase flex flex-col gap-0.5 justify-between shadow-sm shadow-yellow-950/20">
                  <div className="flex justify-between items-center">
                    <span>⚠️ Exhausted (Fatigue: {character.stats.fatigue.toFixed(1)})</span>
                    <span>-{Math.floor(Math.abs(character.stats.fatigue) * 2)} to rolls</span>
                  </div>
                  <p className="text-[10px] text-yellow-550/90 font-normal lowercase normal-case italic mt-0.5 leading-none">
                    (Advise: setting up camp and resting for 8 hours is highly recommended)
                  </p>
                </div>
              )}
              <div className="text-4xs text-slate-500 mt-1 capitalize whitespace-nowrap truncate" title={`Virtue: ${character.virtue} | Vice: ${character.vice}`}>
                Virtue: <strong className="text-emerald-450">{character.virtue}</strong> | Vice: <strong className="text-rose-450">{character.vice}</strong>
              </div>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setIsCampfireOpen(true)}
                  disabled={isLoading || Boolean(activeEnemy) || patrolOver || arenaOver || (character.stats?.hp ?? 0) <= 0}
                  title={activeEnemy ? 'Cannot rest during combat' : (patrolOver || arenaOver) ? 'Return to the map to rest' : (character.stats?.hp ?? 0) <= 0 ? 'Stabilize or heal before resting' : 'Rest for 8 hours'}
                  className="w-full py-1.5 px-3 rounded text-3xs uppercase tracking-wider font-bold border border-emerald-500/20 text-emerald-400 bg-emerald-950/15 hover:bg-emerald-950/30 hover:border-emerald-500/50 cursor-pointer text-center block transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Rest (8 Hours)
                </button>
                <button
                  type="button"
                  onClick={handlePrintCharacter}
                  className="w-full py-1.5 px-3 rounded text-3xs uppercase tracking-wider font-bold border border-amber-550/20 text-amber-400 bg-amber-950/15 hover:bg-amber-950/30 hover:border-amber-500/50 cursor-pointer text-center block transition-all"
                >
                  Print Signed Sheet
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="w-full py-1.5 px-3 rounded text-3xs uppercase tracking-wider font-bold border border-amber-550/20 text-amber-400 bg-amber-950/15 hover:bg-amber-950/30 hover:border-amber-500/50 cursor-pointer text-center block transition-all"
                >
                  Download Backup File
                </button>
              </div>
            </div>

            {/* HP Bar */}
            <div>
              <div className="flex justify-between items-center text-3xs mb-1 font-semibold">
                <span className="text-slate-400">Health Points</span>
                <span className="text-rose-400">
                  {character.stats.hp} / {character.stats.maxHp}
                  {(character.stats?.tempHp || 0) > 0 && (
                    <span className="text-amber-400 font-bold ml-1.5">(+{character.stats.tempHp} Barrier)</span>
                  )}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-900 overflow-hidden flex">
                <div
                  className="h-full bg-rose-500 rounded-l-full"
                  style={{ width: `${Math.min(100, (character.stats.hp / character.stats.maxHp) * 100)}%` }}
                />
                {(character.stats?.tempHp || 0) > 0 && (
                  <div
                    className="h-full bg-amber-400 animate-pulse"
                    style={{ width: `${Math.min(100 - (character.stats.hp / character.stats.maxHp) * 100, (character.stats.tempHp / character.stats.maxHp) * 100)}%` }}
                    title={`Barrier: ${character.stats.tempHp} temp HP`}
                  />
                )}
              </div>
              <ConditionChips list={character.stats?.statuses} className="mt-1.5" />
            </div>

            {character.stats.bleedingTier > 0 && (
              <div className="mt-2 p-1.5 rounded border border-rose-500/40 bg-rose-950/20 text-4xs text-rose-450 font-extrabold uppercase flex justify-between items-center animate-pulse shadow-sm shadow-rose-950/30">
                <span>🩸 Bleeding (Tier {character.stats.bleedingTier})</span>
                <span>-{character.stats.bleedingTier} HP / action</span>
              </div>
            )}
            {character.stats.deathCountdown !== null && (
              <div className="mt-2 p-1.5 rounded border border-red-650 bg-red-950/30 text-4xs text-red-400 font-extrabold uppercase flex flex-col gap-0.5 justify-between animate-pulse shadow-sm shadow-red-950/40">
                <span className="text-center font-serif text-red-500">💀 DYING COUNTDOWN 💀</span>
                <div className="flex justify-between items-center text-red-405">
                  <span>Turns to Death:</span>
                  <span className="text-red-500 font-bold text-3xs">{character.stats.deathCountdown} / 5</span>
                </div>
              </div>
            )}

            {/* Fatigue Bar */}
            <div>
              <div className="flex justify-between items-center text-3xs mb-1 font-semibold">
                <span className="text-slate-400">Fatigue Points</span>
                <span className={character.stats.fatigue < 0 ? "text-rose-400" : "text-amber-400"}>
                  {character.stats.fatigue !== undefined ? character.stats.fatigue.toFixed(1) : 0} / {character.stats.maxFatigue || 15}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-900 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${character.stats.fatigue < 0 ? 'bg-rose-600 animate-pulse' : 'bg-amber-500'}`}
                  style={{ width: `${Math.max(0, Math.min(100, ((character.stats.fatigue || 0) / (character.stats.maxFatigue || 15)) * 100))}%` }}
                />
              </div>
            </div>

            {/* Arcane SP Bar */}
            {character.stats.maxArcaneSP > 0 && (
              <div>
                <div className="flex justify-between items-center text-3xs mb-1 font-semibold">
                  <span className="text-slate-400">Arcane Spell Points</span>
                  <span className="text-purple-400">{character.stats.arcaneSP} / {character.stats.maxArcaneSP}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-purple-500 rounded-full"
                    style={{ width: `${(character.stats.arcaneSP / character.stats.maxArcaneSP) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Divine SP Bar */}
            {character.stats.maxDivineSP > 0 && (
              <div>
                <div className="flex justify-between items-center text-3xs mb-1 font-semibold">
                  <span className="text-slate-400">Divine Spell Points</span>
                  <span className="text-cyan-400">{character.stats.divineSP} / {character.stats.maxDivineSP}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full"
                    style={{ width: `${(character.stats.divineSP / character.stats.maxDivineSP) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* SP Conversion UI */}
            {character.stats.maxArcaneSP > 0 && character.stats.maxDivineSP > 0 && (
              <div className="border-t border-slate-900/60 pt-2">
                <div className="flex gap-1.5 justify-between text-[10px]">
                  <button
                    type="button"
                    onClick={() => onConvertSP('arcane_to_divine')}
                    disabled={character.stats.arcaneSP < 3}
                    className="flex-1 py-1 px-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all hover:bg-slate-850 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-center font-bold"
                  >
                    Arcane → Divine (3:1)
                  </button>
                  <button
                    type="button"
                    onClick={() => onConvertSP('divine_to_arcane')}
                    disabled={character.stats.divineSP < 3}
                    className="flex-1 py-1 px-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all hover:bg-slate-850 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-center font-bold"
                  >
                    Divine → Arcane (3:1)
                  </button>
                </div>
              </div>
            )}

            {/* Core Stats values */}
            <div className="border-t border-slate-900/60 pt-3">
              <h4 ref={statsDetailsRef} tabIndex={-1} className="text-3xs uppercase tracking-widest text-slate-500 font-bold mb-2">Core Stats</h4>
              <div className="grid grid-cols-2 gap-2 text-2xs">
                {ATTRIBUTE_LIST.map((attr) => {
                  const abbr = { power: 'PWR', coordination: 'CRD', vigor: 'VIG', willpower: 'WIL', intellect: 'INT', charisma: 'CHA', attunement: 'ATT', empathy: 'EMP' }[attr.id] || attr.id.slice(0, 3).toUpperCase();
                  return (
                    <div key={attr.id} title={attr.name} className="flex justify-between items-center gap-1 bg-slate-950/50 px-2 py-1.5 rounded border border-slate-900">
                      <span className="text-slate-400 font-mono text-[10px] tracking-wider">{abbr}</span>
                      <strong className="text-amber-450">{character.attributes[attr.id] || 1}</strong>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Signature Elemental Ability Card */}
            {character.stats?.elementalAbility && (() => {
              const elemKey = (character.stats.elementalAbility || '').toLowerCase();
              const ability = ELEMENTAL_ABILITIES[elemKey];
              if (!ability) return null;
              const isUsed = Boolean(character.stats.elementalAbilityUsed);

              return (
                <div className="border-t border-slate-900/60 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                    <span className="text-3xs uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1 min-w-0">
                      <span>{ability.icon}</span> Elemental Ability
                    </span>
                    <span
                      title={isUsed ? 'Rest for 8 hours to recharge' : 'Ready to use'}
                      className={`text-4xs px-1.5 py-0.5 rounded font-extrabold uppercase border whitespace-nowrap shrink-0 ${
                        isUsed 
                          ? 'bg-slate-900 text-slate-500 border-slate-800' 
                          : 'bg-emerald-950/40 text-emerald-400 border-emerald-500/40 animate-pulse'
                      }`}
                    >
                      {isUsed ? 'Expended' : 'Ready'}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-slate-950/80 border border-slate-850">
                    <div className="text-2xs font-bold text-amber-300 font-serif mb-0.5">
                      {ability.name}
                    </div>
                    <div className="text-3xs text-slate-400 leading-tight">
                      {ability.effect}
                    </div>
                    {elemKey === 'water' && onCastTideMend && !activeEnemy && !isUsed && (
                      <button
                        type="button"
                        onClick={() => onCastTideMend(settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                        disabled={isLoading}
                        className="mt-1.5 w-full py-1 rounded bg-sky-950/30 hover:bg-sky-950/50 border border-sky-700/40 text-sky-400 hover:text-sky-300 text-3xs font-extrabold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        🌊 Use Tide Mend
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Active Keystone Resonances Card */}
          {activeKeystones.length > 0 && (
            <div className="rounded border border-amber-500/30 bg-slate-950/60 p-4 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="text-3xs uppercase tracking-widest text-amber-400 font-bold font-serif flex items-center gap-1.5">
                  <span>✨</span>
                  <span>Keystone Resonances</span>
                </h4>
                <span className="text-4xs font-mono text-amber-300 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-500/30">
                  {activeKeystones.length} / 5 Active
                </span>
              </div>
              <div className="space-y-1.5">
                {activeKeystones.map(shard => (
                  <div key={shard.id} className="text-2xs bg-slate-900/60 p-2 rounded border border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-amber-200 font-bold">
                        <span>{shard.icon}</span>
                        <span>{shard.perkName}</span>
                      </span>
                      <span className="text-4xs font-mono uppercase text-slate-400">{shard.element}</span>
                    </div>
                    <p className="text-4xs text-slate-300 mt-1 leading-relaxed font-sans">{shard.perkDesc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Skills Card */}
          <div className="rounded border border-slate-800 bg-slate-950/45 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-2xs uppercase tracking-widest text-slate-500 font-bold">Skills</h3>
              <span className="px-2 py-1 rounded bg-emerald-950/40 border border-emerald-700/30 text-emerald-300 text-4xs font-extrabold uppercase">
                {character.skillPoints || 0} Skill Pts
              </span>
            </div>
            {skillSpendMessage && (
              <p className="mb-2 text-4xs text-amber-300 bg-slate-950/70 border border-amber-800/30 rounded px-2 py-1">
                {skillSpendMessage}
              </p>
            )}
            <div className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
              {SKILLS_LIST.map((sk) => {
                const rank = character.skills[sk.id] || 0;
                const cost = skillRankCost(rank);
                const canSpend = spendSkillPoints && rank < 5 && (character.skillPoints || 0) >= cost;
                if (rank <= 0 && (character.skillPoints || 0) <= 0) return null; // Only show trained skills unless points can be spent.
                return (
                  <div key={sk.id} className="flex justify-between items-center gap-2 text-2xs border-b border-slate-900 pb-1">
                    <span className="text-slate-350 capitalize truncate">{sk.name}</span>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-450 font-extrabold text-3xs">
                        {rank}/5
                      </span>
                      {spendSkillPoints && rank < 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            const result = spendSkillPoints(sk.id);
                            if (result.ok) {
                              setSkillSpendMessage(`${sk.name} increased to rank ${result.newRank}. Spent ${result.cost} skill point${result.cost === 1 ? '' : 's'}.`);
                            } else if (result.reason === 'not_enough_points') {
                              setSkillSpendMessage(`${sk.name} needs ${result.cost} skill points. You have ${result.available}.`);
                            } else {
                              setSkillSpendMessage(`${sk.name} is already at maximum rank.`);
                            }
                          }}
                          disabled={!canSpend}
                          title={rank >= 5 ? 'Maximum rank' : `Spend ${cost} skill point${cost === 1 ? '' : 's'} to increase ${sk.name}`}
                          className="px-1.5 py-0.5 rounded bg-emerald-700 text-slate-950 text-4xs font-extrabold uppercase disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed hover:brightness-110"
                        >
                          +{cost}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {Object.values(character.skills).every(v => v === 0) && (
                <p className="text-3xs text-slate-550 italic">No trained skills.</p>
              )}
            </div>
          </div>

          <PendingStoryRewards character={character} onClaim={claimPendingRewardChoice} />

          {/* Equipped Items Card */}
          <div className="rounded border border-amber-500/20 bg-slate-950/45 p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-2xs uppercase tracking-widest text-slate-500 font-bold">Equipped Gear</h3>
              <button
                type="button"
                onClick={() => setIsEquipmentOpen(true)}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-850 hover:border-amber-500/40 text-amber-450 hover:text-amber-455 text-5xs font-extrabold uppercase tracking-wider transition-all cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="space-y-2 text-2xs">
              <div className="flex justify-between items-center border-b border-slate-900/50 pb-1.5">
                <span className="text-slate-400 font-medium">Right Hand:</span>
                <strong className={character.equipment?.hand_right ? "text-amber-455 truncate max-w-[130px]" : "text-slate-650 italic"}>
                  {character.equipment?.hand_right || 'Empty'}
                </strong>
              </div>
              <div className="flex justify-between items-center border-b border-slate-900/50 pb-1.5">
                <span className="text-slate-400 font-medium">Left Hand:</span>
                <strong className={character.equipment?.hand_left ? "text-amber-455 truncate max-w-[130px]" : "text-slate-650 italic"}>
                  {character.equipment?.hand_left || 'Empty'}
                </strong>
              </div>
              <div className="flex justify-between items-center border-b border-slate-900/50 pb-1.5">
                <span className="text-slate-400 font-medium">Armor (Body):</span>
                <strong className={character.equipment?.body ? "text-amber-455 truncate max-w-[130px]" : "text-slate-650 italic"}>
                  {character.equipment?.body || 'Empty'}
                </strong>
              </div>
              <div className="flex justify-between items-center pb-0.5">
                <span className="text-slate-400 font-medium">Backpack:</span>
                <strong className={character.equipment?.backpack ? "text-amber-455 truncate max-w-[130px]" : "text-slate-650 italic"}>
                  {character.equipment?.backpack || 'None'}
                </strong>
              </div>
            </div>
          </div>

          {/* Backpack Inventory */}
          <div className="rounded border border-slate-800 bg-slate-950/45 p-4">
            <h3 className="text-2xs uppercase tracking-widest text-slate-500 font-bold mb-2">Inventory</h3>
            <ul className="space-y-1 text-2xs text-slate-355 font-medium">
              {character.inventory.map((item, idx) => {
                const isRations = item.toLowerCase().includes('rations');
                const nameLower = item.toLowerCase();
                const isBandage = nameLower.includes('bandage');
                const isHealerKit = nameLower.includes("healer's kit") || nameLower.includes("healer's satchel");
                const isHerb = nameLower.includes('herb') || nameLower.includes('poultice');
                const isPotion = nameLower.includes('potion') || nameLower.includes('elixir') || nameLower.includes('flask') || nameLower.includes('vial') || nameLower.includes('brew');
                const isUsable = !isThrowOnly(item) && (isBandage || isHealerKit || isHerb || isPotion);
                const itemDetails = getItemDetails(item);
                const itemHelp = itemDetails?.properties || itemDetails?.desc || describeGear(item) || 'Standard adventuring gear.';
                const infoKey = `side-${idx}`;
                return (
                  <li key={idx} className="border-b border-slate-900/40 py-1">
                    <div className="flex items-center justify-between gap-2 capitalize">
                      <span className="flex items-center gap-1.5 truncate pr-1" title={item}>
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                        <span className="truncate">{item}</span>
                        <button
                          type="button"
                          onClick={() => setOpenItemInfo(openItemInfo === infoKey ? null : infoKey)}
                          aria-label={`About ${item}`}
                          title={itemHelp}
                          className="tap-area w-4 h-4 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-[9px] font-bold text-slate-400 hover:text-amber-300 flex items-center justify-center flex-shrink-0 cursor-pointer"
                        >
                          ?
                        </button>
                      </span>
                      <div className="flex gap-1.5 items-center flex-shrink-0">
                      {isRiteItem(item) && canPerformRite && (
                        <button
                          type="button"
                          onClick={handlePerformRite}
                          disabled={isLoading || enemyAttacksQueue.length > 0}
                          className="px-1.5 py-0.5 rounded bg-violet-950 text-violet-300 border border-violet-500/30 hover:bg-violet-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Perform
                        </button>
                      )}
                      {isStarfallBowstring(item) && (
                        <button
                          type="button"
                          onClick={handleInstallBowstring}
                          disabled={isLoading || enemyAttacksQueue.length > 0}
                          className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/30 hover:bg-sky-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Install
                        </button>
                      )}
                      {isUsable && (
                        <button
                          type="button"
                          onClick={() => onUseInventoryItem(item, settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                          disabled={isLoading || enemyAttacksQueue.length > 0}
                          className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Use
                        </button>
                      )}
                      {isRations && (character.daysWithoutFood > 0 || (character.stats.fatigue !== undefined && character.stats.fatigue < character.stats.maxFatigue)) && (
                        <button
                          type="button"
                          onClick={onEatRation}
                          disabled={isLoading || enemyAttacksQueue.length > 0}
                          className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Eat
                        </button>
                      )}
                      {(() => {
                        const slot = getItemSlot(item);
                        if (!slot) return null;
                        const isEquipped = Object.values(character.equipment || {}).includes(item);
                        return (
                          <button
                            type="button"
                            onClick={() => onToggleEquip(item)}
                            className={`px-1.5 py-0.5 rounded text-3xs font-extrabold uppercase transition-all cursor-pointer border ${
                              isEquipped
                                ? 'bg-slate-900 text-amber-500 border-amber-500/35 hover:bg-slate-850'
                                : 'bg-amber-950 text-amber-400 border-amber-500/15 hover:bg-amber-900/40'
                            }`}
                          >
                            {isEquipped ? 'Unequip' : 'Equip'}
                          </button>
                        );
                      })()}
                      </div>
                    </div>
                    {openItemInfo === infoKey && (
                      <p className="mt-1 px-2 py-1 rounded bg-slate-900/80 border border-slate-800 text-[10px] normal-case text-slate-300 leading-snug">
                        {itemHelp}
                        <span className="text-slate-500 ml-1">({itemDetails.weight} lbs · {itemDetails.volume} L)</span>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Collapsible Accordions for New Fields */}
          <div className="space-y-4">
            
            {/* Quest Log & Intel Accordion */}
            {activeAdventure && (
              <div className="rounded border border-amber-500/35 bg-slate-950/60 overflow-hidden shadow-sm shadow-amber-500/5">
                <button
                  type="button"
                  onClick={() => setIsQuestLogOpen(!isQuestLogOpen)}
                  className="w-full px-4 py-2.5 bg-amber-950/20 hover:bg-amber-950/30 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-amber-400 font-bold transition-all border-b border-amber-500/10"
                >
                  <span className="flex items-center gap-1.5 font-serif">
                    📜 Quest Log & Intel
                  </span>
                  <span>{isQuestLogOpen ? '▼' : '▶'}</span>
                </button>
                {isQuestLogOpen && (
                  <div className="p-3 space-y-4 bg-slate-950/40 text-2xs leading-normal">
                    
                    {/* Legacy Objectives (shown only for adventures without spoiler-free Quest Progress steps) */}
                    {(!activeAdventure.questSteps || activeAdventure.questSteps.length === 0) && (
                    <div className="space-y-1.5">
                      <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Objectives</h5>
                      <ul className="space-y-1 text-slate-355 font-medium">
                        {activeAdventure.objectives
                          .map(sanitizePlayerObjective)
                          .filter(Boolean)
                          .map((obj, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-amber-500/70 mt-0.5">✦</span>
                              <span>{obj}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                    )}

                    {/* Discoveries: what each item found this adventure is for (utils/discoveries.js) */}
                    {(character.progression?.discoveries?.[activeAdventureId] || []).length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-900">
                        <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Discoveries</h5>
                        <ul className="space-y-1.5">
                          {character.progression.discoveries[activeAdventureId].map((d) => {
                            const loan = character.progression?.loans?.[d.item];
                            return (
                              <li key={d.item} className="bg-slate-900/40 p-1.5 rounded border border-slate-900/60">
                                <div className="flex justify-between items-center gap-2 font-bold text-slate-200">
                                  <span>🔎 {d.item}</span>
                                  {loan && (
                                    <span className={`text-4xs uppercase font-semibold tracking-wider ${loan.status === 'kept' ? 'text-red-400' : loan.status === 'active' ? 'text-amber-300' : 'text-emerald-400'}`}>
                                      {LOAN_STATUS_LABEL[loan.status]}
                                    </span>
                                  )}
                                </div>
                                {d.note && <p className="text-3xs text-slate-400 mt-0.5 font-normal leading-relaxed">{d.note}</p>}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Encountered NPCs (hide unmet/secret NPCs so twists are never spoiled) */}
                    {activeAdventure.npcs && activeAdventure.npcs.length > 0 && (() => {
                      const GENERIC_FIRST_WORDS = new Set([
                        'deep', 'dark', 'iron', 'high', 'lord', 'lady', 'king', 'queen', 'unit',
                        'captain', 'brother', 'sister', 'elder', 'master', 'shadow', 'blood',
                        'stone', 'fire', 'frost', 'giant', 'brood', 'runaway', 'unfinished',
                        'coral', 'drowned', 'mother', 'father', 'baron', 'overseer', 'dread',
                        'ancient', 'lost', 'pale', 'gray', 'grey', 'black', 'white', 'silver',
                        'golden', 'clockwork', 'brass', 'hollow', 'silent', 'weeping', 'broken',
                      ]);
                      const metNpcs = activeAdventure.npcs.filter((npc) => {
                        const full = String(npc.name || '').trim().toLowerCase();
                        if (!full) return false;
                        if (transcriptLower.includes(full)) return true;
                        const first = full.split(/\s+/)[0];
                        return first.length >= 5 && !GENERIC_FIRST_WORDS.has(first) && transcriptLower.includes(first);
                      });
                      if (!metNpcs.length) return null;
                      return (
                        <div className="space-y-1.5 pt-3 border-t border-slate-900">
                          <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Known NPCs</h5>
                          <div className="space-y-2">
                            {metNpcs.map((npc, idx) => {
                              const cleanDesc = sanitizePlayerNpcDesc(npc.desc);
                              return (
                                <div key={idx} className="bg-slate-900/40 p-1.5 rounded border border-slate-900/60">
                                  <div className="flex justify-between items-center font-bold text-slate-200">
                                    <span>{npc.name}</span>
                                    <span className="text-4xs text-amber-555/85 uppercase font-semibold tracking-wider">{npc.role}</span>
                                  </div>
                                  {cleanDesc && (
                                    <p className="text-3xs text-slate-400 mt-0.5 font-normal leading-relaxed">{cleanDesc}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Settings / Locations */}
                    {activeAdventure.settings && activeAdventure.settings.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-900">
                        <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Locations</h5>
                        <div className="flex flex-wrap gap-1.5">
                          {activeAdventure.settings
                            .filter((loc) => !isSecretRoomHidden(activeAdventure, loc, character.progression))
                            .map((loc, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-350 text-3xs font-semibold"
                            >
                              📍 {loc}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ordered Main Quest Steps & Completed Optional Side Quests (spoiler-free) */}
                    {activeAdventure?.questSteps?.length > 0 && (() => {
                      const prog = getQuestStepProgress(activeAdventure, character.progression);
                      return (
                        <div className="space-y-1.5 pt-3 border-t border-slate-900">
                          <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">
                            Quest Progress ({prog.completed.length}/{prog.total})
                          </h5>
                          <ul className="space-y-1 text-slate-355 font-medium text-3xs">
                            {prog.completed.map((step) => (
                              <li key={step.id} className="flex items-start gap-1.5 text-emerald-400/80 line-through">
                                <span>✓</span>
                                <span>{step.title}</span>
                              </li>
                            ))}
                            {prog.active && (
                              <li className="flex items-start gap-1.5 text-amber-300 font-bold">
                                <span>▸</span>
                                <span>{prog.active.title}</span>
                              </li>
                            )}
                          </ul>
                        </div>
                      );
                    })()}

                    {activeAdventure?.sideQuests?.length > 0 && (() => {
                      const doneIds = new Set(character.progression?.completedSideQuests?.[activeAdventure.id] || []);
                      const doneList = activeAdventure.sideQuests.filter(q => doneIds.has(q.id));
                      if (doneList.length === 0) return null;
                      return (
                        <div className="space-y-1 pt-2 border-t border-slate-900">
                          <h5 className="text-3xs uppercase tracking-wider text-sky-400/90 font-bold font-serif">
                            ✨ Side Quests Completed ({doneList.length}/{activeAdventure.sideQuests.length})
                          </h5>
                          <ul className="space-y-1 text-sky-200/90 text-3xs">
                            {doneList.map(q => (
                              <li key={q.id} className="flex items-start gap-1.5">
                                <span>★</span>
                                <span>{q.title}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })()}

                    {/* Active Quests */}
                    {character.active_quests && character.active_quests.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-900">
                        <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Active Quests</h5>
                        <ul className="space-y-1 text-slate-355 font-medium">
                          {character.active_quests.map((quest, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-amber-500/70 mt-0.5">⚔️</span>
                              <span>{quest}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Active Companions & Teamwork Allies */}
                    {character.companions && character.companions.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-900">
                        <h5 className="text-3xs uppercase tracking-wider text-indigo-400 font-bold font-serif flex items-center gap-1.5">
                          <span>🤝</span>
                          <span>Companions & Allies</span>
                        </h5>
                        <ul className="space-y-1 text-slate-355 font-medium">
                          {character.companions.map((compItem, idx) => {
                            const comp = typeof compItem === 'string' ? getCompanionById(compItem) : compItem;
                            if (!comp) return null;
                            return (
                              <li key={idx} className="flex flex-col gap-0.5 bg-slate-950/60 p-2 rounded border border-indigo-900/30">
                                <div className="flex items-center gap-1.5 text-indigo-300 font-bold text-3xs">
                                  <span>{comp.icon || '🤝'}</span>
                                  <span>{comp.name}</span>
                                </div>
                                <span className="text-5xs text-slate-400 pl-4">
                                  {comp.role} (+{comp.assistBonus || 1} all · +1d2 {comp.skills.map(getSkillLabel).join(', ')})
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Completed Quests */}
                    {character.completed_quests && character.completed_quests.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t border-slate-900">
                        <h5 className="text-3xs uppercase tracking-wider text-emerald-500/80 font-bold font-serif">Completed Quests</h5>
                        <ul className="space-y-1 text-slate-450 font-medium">
                          {character.completed_quests.map((quest, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 line-through">
                              <span className="text-emerald-500/70 mt-0.5">✓</span>
                              <span>{quest}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  </div>
                )}
              </div>
            )}

            {/* Chronicle & Standing Accordion */}
            <div className="rounded border border-amber-500/35 bg-slate-950/60 overflow-hidden shadow-sm shadow-amber-500/5">
              <button
                type="button"
                onClick={() => setIsChronicleOpen(!isChronicleOpen)}
                className="w-full px-4 py-2.5 bg-amber-955/20 hover:bg-amber-955/30 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-amber-400 font-bold transition-all border-b border-amber-500/10"
              >
                <span className="flex items-center gap-1.5 font-serif">
                  📖 Chronicle & Standings
                </span>
                <span>{isChronicleOpen ? '▼' : '▶'}</span>
              </button>
              {isChronicleOpen && (
                <div className="p-3 space-y-4 bg-slate-950/40 text-2xs leading-normal">
                  {/* Major Events */}
                  <div className="space-y-1.5">
                    <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Major Chronicles</h5>
                    {(!character.storyEvents || character.storyEvents.length === 0) ? (
                      <p className="text-3xs text-slate-550 italic">No chronicles recorded yet.</p>
                    ) : (
                      <ul className="space-y-1 text-slate-355 font-medium list-disc list-inside">
                        {character.storyEvents.map((evt, idx) => (
                          <li key={idx} className="text-slate-350">{evt}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Critical Choices */}
                  <div className="space-y-1.5 pt-3 border-t border-slate-900">
                    <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Decisive Choices</h5>
                    {(!character.choicesMade || Object.keys(character.choicesMade).length === 0) ? (
                      <p className="text-3xs text-slate-550 italic">No critical choices logged yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {Object.entries(character.choicesMade).map(([key, val]) => (
                          <div key={key} className="flex justify-between items-center bg-slate-900/40 p-1.5 rounded border border-slate-900/60">
                            <span className="text-slate-400 capitalize">{key.replace(/_/g, ' ')}:</span>
                            <strong className="text-amber-350 font-serif">{val.replace(/_/g, ' ')}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Local Reputation */}
                  <div className="space-y-1.5 pt-3 border-t border-slate-900">
                    <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Local Standings</h5>
                    {(!character.localEconomy?.relationships || Object.keys(character.localEconomy.relationships).length === 0) ? (
                      <p className="text-3xs text-slate-550 italic">No merchant standing established.</p>
                    ) : (
                      <div className="space-y-1">
                        {Object.entries(character.localEconomy.relationships).map(([name, score]) => {
                          let stand = 'Neutral';
                          let colorClass = 'text-slate-400';
                          if (score <= -30) { stand = 'Banned'; colorClass = 'text-red-500'; }
                          else if (score <= -11) { stand = 'Disliked'; colorClass = 'text-red-400/80'; }
                          else if (score >= 80) { stand = 'Allied'; colorClass = 'text-emerald-400'; }
                          else if (score >= 50) { stand = 'Respected'; colorClass = 'text-emerald-500/80'; }
                          else if (score >= 11) { stand = 'Friendly'; colorClass = 'text-emerald-500/60'; }
                          return (
                            <div key={name} className="flex justify-between items-center bg-slate-900/40 p-1.5 rounded border border-slate-900/60">
                              <span className="text-slate-350">{name}:</span>
                              <strong className={`${colorClass} font-bold`}>{score > 0 ? `+${score}` : score} ({stand})</strong>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* General Relationships */}
                  <div className="space-y-1.5 pt-3 border-t border-slate-900">
                    <h5 className="text-3xs uppercase tracking-wider text-amber-500/80 font-bold font-serif">Social Bonds</h5>
                    {(!character.relationships || Object.keys(character.relationships).length === 0) ? (
                      <p className="text-3xs text-slate-550 italic">No social bonds recorded yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {Object.entries(character.relationships).map(([name, standing]) => (
                          <div key={name} className="flex justify-between items-center bg-slate-900/40 p-1.5 rounded border border-slate-900/60">
                            <span className="text-slate-350">{name}:</span>
                            <strong className="text-emerald-500/70 font-bold capitalize">{standing}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Wealth & Currency Collapsible Accordion */}
            <div className="rounded border border-slate-800 bg-slate-950/45 overflow-hidden">
              <button
                type="button"
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="w-full px-4 py-2.5 bg-slate-900/60 hover:bg-slate-900 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-slate-350 font-bold transition-all"
              >
                <span>Wealth & Currency</span>
                <span>{isCurrencyOpen ? '▼' : '▶'}</span>
              </button>
              {isCurrencyOpen && (
                <div className="p-3 bg-slate-950/60 border-t border-slate-900 space-y-2 text-2xs font-semibold">
                  <div className="bg-slate-950/50 p-1.5 rounded border border-slate-900 space-y-1">
                    <span className="text-slate-400 block text-3xs uppercase tracking-wider mb-1">Purse & Wealth</span>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="p-1 rounded bg-slate-900 border border-slate-850">
                        <div className="text-[10px] text-amber-500 font-bold">{character.currency?.gp ?? character.currency?.gold ?? 0}</div>
                        <div className="text-[9px] text-slate-500">GP</div>
                      </div>
                      <div className="p-1 rounded bg-slate-900 border border-slate-850">
                        <div className="text-[10px] text-slate-300 font-bold">{character.currency?.sp ?? 0}</div>
                        <div className="text-[9px] text-slate-500">SP</div>
                      </div>
                      <div className="p-1 rounded bg-slate-900 border border-slate-850">
                        <div className="text-[10px] text-amber-700 font-bold">{character.currency?.cp ?? 0}</div>
                        <div className="text-[9px] text-slate-500">CP</div>
                      </div>
                    </div>
                  </div>
                  {(character.currency?.fateCoins || 0) > 0 && (
                    <div className="flex justify-between items-center bg-slate-950/50 p-1.5 rounded border border-slate-900">
                      <span className="text-slate-400">Fate Coins</span>
                      <strong className="text-indigo-400">{character.currency.fateCoins}</strong>
                    </div>
                  )}
                  <div className="flex justify-between items-center bg-slate-950/50 p-1.5 rounded border border-slate-900">
                    <span className="text-slate-400">Morality Vector</span>
                    <strong className={character.morality > 0 ? "text-emerald-450" : character.morality < 0 ? "text-rose-455" : "text-slate-450"}>
                      {character.morality ?? 0} ({character.morality >= 45 ? "Heroic" : character.morality >= 15 ? "Idealist" : character.morality <= -45 ? "Villainous" : character.morality <= -15 ? "Pragmatist" : "Neutral"})
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* Storage Vault Collapsible Accordion (only shown when storage has items) */}
            {(character.storage || []).length > 0 && (
              <div className="rounded border border-slate-800 bg-slate-950/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsStorageOpen(!isStorageOpen)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 hover:bg-slate-900 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-slate-355 font-bold transition-all"
                >
                  <span>Storage Vault</span>
                  <span>{isStorageOpen ? '▼' : '▶'}</span>
                </button>
                {isStorageOpen && (
                  <div className="p-3 bg-slate-950/60 border-t border-slate-900">
                    <ul className="space-y-1 text-2xs text-slate-350 font-medium">
                      {(character.storage || []).map((item, idx) => (
                        <li key={idx} className="flex items-center gap-2 capitalize">
                          <span className="w-1 h-1 rounded-full bg-amber-500/65" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Strongholds Collapsible Accordion (only shown when strongholds exist) */}
            {(character.strongholds || []).filter(s => s && s.toLowerCase() !== 'none').length > 0 && (
              <div className="rounded border border-slate-800 bg-slate-950/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsStrongholdsOpen(!isStrongholdsOpen)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 hover:bg-slate-900 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-slate-350 font-bold transition-all"
                >
                  <span>Strongholds</span>
                  <span>{isStrongholdsOpen ? '▼' : '▶'}</span>
                </button>
                {isStrongholdsOpen && (
                  <div className="p-3 bg-slate-950/60 border-t border-slate-900">
                    <ul className="space-y-1 text-2xs text-slate-350 font-medium">
                      {(character.strongholds || []).filter(s => s && s.toLowerCase() !== 'none').map((base, idx) => (
                        <li key={idx} className="flex items-center gap-2 capitalize">
                          <span className="w-1.5 h-1.5 border border-amber-500/40 rounded-sm" />
                          {base}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Relationships Collapsible Accordion (only shown when relationships exist) */}
            {Object.keys(character.relationships || {}).length > 0 && (
              <div className="rounded border border-slate-800 bg-slate-950/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsRelationshipsOpen(!isRelationshipsOpen)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 hover:bg-slate-900 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-slate-350 font-bold transition-all"
                >
                  <span>Relationships</span>
                  <span>{isRelationshipsOpen ? '▼' : '▶'}</span>
                </button>
                {isRelationshipsOpen && (
                  <div className="p-3 bg-slate-950/60 border-t border-slate-900 space-y-1.5 text-2xs font-semibold">
                    {Object.keys(character.relationships || {}).map((npc) => (
                      <div key={npc} className="flex justify-between items-center border-b border-slate-900 pb-1">
                        <span className="text-slate-355">{npc}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-emerald-450 text-3xs font-extrabold uppercase">
                          {character.relationships[npc]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Narrative Scars Collapsible Accordion (only shown when scars exist) */}
            {(character.scars?.notes || []).length > 0 && (
              <div className="rounded border border-slate-800 bg-slate-950/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsScarsOpen(!isScarsOpen)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 hover:bg-slate-900 text-left flex justify-between items-center text-2xs uppercase tracking-widest text-slate-355 font-bold transition-all"
                >
                  <span>Narrative Scars</span>
                  <span>{isScarsOpen ? '▼' : '▶'}</span>
                </button>
                {isScarsOpen && (
                  <div className="p-3 bg-slate-950/60 border-t border-slate-900">
                    <ul className="space-y-1.5 text-3xs text-rose-350 leading-relaxed font-semibold">
                      {(character.scars?.notes || []).map((scar, idx) => (
                        <li key={idx} className="border-b border-slate-900/50 pb-1 font-medium">
                          ⚠️ {scar}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        <div className="border-t border-slate-900 pt-2.5 flex flex-col gap-1.5">
          {isSaveMenuOpen && (
            <div className="flex flex-col gap-1.5 pb-1.5 border-b border-slate-900/80 animate-fadeIn">
              {onExportSaveFile && (
                <button
                  type="button"
                  onClick={onExportSaveFile}
                  className="w-full py-1.5 px-2.5 rounded text-3xs uppercase tracking-wider font-bold border border-blue-900/40 text-blue-400 bg-blue-950/15 hover:bg-blue-950/35 hover:border-blue-600 cursor-pointer text-center transition-all"
                >
                  📥 Download Save (.json)
                </button>
              )}
              <button
                type="button"
                onClick={handleQuitAdventure}
                className="w-full py-1.5 px-2.5 rounded text-3xs uppercase tracking-wider font-bold border border-amber-900/40 text-amber-400 bg-amber-950/15 hover:bg-amber-950/35 hover:border-amber-600 cursor-pointer text-center transition-all"
              >
                {isArena ? 'Yield Bout (Loss)' : isPatrol ? 'Flee Patrol (No Spoils)' : character.is_free_roaming ? '🗺️ Return to Region Map' : 'Forfeit Adventure'}
              </button>
              <button
                type="button"
                onClick={onResetGame}
                className="w-full py-1.5 px-2.5 rounded text-3xs uppercase tracking-wider font-bold border border-rose-900/40 text-rose-400 bg-rose-950/15 hover:bg-rose-950/35 hover:border-rose-600 cursor-pointer text-center transition-all"
              >
                End Saga (Delete Hero)
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleExitAdventure}
              className="py-1.5 px-2 rounded text-3xs uppercase tracking-wider font-bold border border-emerald-900/40 text-emerald-400 bg-emerald-950/15 hover:bg-emerald-950/35 hover:border-emerald-600 cursor-pointer text-center transition-all whitespace-nowrap"
            >
              Save &amp; Exit
            </button>
            <button
              type="button"
              onClick={() => setIsSaveMenuOpen(v => !v)}
              className={`py-1.5 px-2 rounded text-3xs uppercase tracking-wider font-bold border cursor-pointer text-center transition-all whitespace-nowrap ${
                isSaveMenuOpen
                  ? 'border-amber-500/50 text-amber-300 bg-amber-950/25'
                  : 'border-slate-800 text-slate-400 bg-slate-900/60 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              Manage {isSaveMenuOpen ? '▲' : '▾'}
            </button>
          </div>
        </div>
      </div>

      {isStatsOpen && (
        <div
          onClick={() => setIsStatsOpen(false)}
          className={`absolute inset-0 z-20 bg-black/60 ${isDesktopLayout ? 'hidden' : ''}`}
        />
      )}

      {/* ----------------- CENTER PANEL (Narration & Checks Interface) ----------------- */}
      <div className={`flex-1 min-w-0 flex flex-col border-r border-slate-900 ${isDesktopLayout ? 'h-full min-h-0 overflow-hidden' : 'shrink-0'}`}>
        
        {/* Header */}
        <div className="flex flex-wrap shrink-0 items-center justify-between gap-2 border-b border-slate-900 px-3 py-2 bg-slate-900/10 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setIsStatsOpen(!isStatsOpen)}
              title={isStatsOpen ? 'Hide character sheet sidebar' : 'Show character sheet sidebar'}
              className={`p-1.5 rounded border cursor-pointer shrink-0 transition-all flex items-center gap-1 text-xs font-semibold ${
                isStatsOpen
                  ? 'bg-amber-500/10 border-amber-500/55 text-amber-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-400'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span className="hidden sm:inline">Hero</span>
            </button>
            <h2 className="font-bold text-xs sm:text-sm text-amber-400 tracking-wider flex flex-wrap items-center gap-1.5">
              <span className="whitespace-nowrap">{character.setting.toUpperCase()} CHRONICLES</span>
              {settings.sandboxMode && (
                <span
                  onClick={onOpenSettings}
                  className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35 text-amber-400 text-5xs font-bold uppercase tracking-wider animate-pulse cursor-pointer hover:bg-amber-500/20 whitespace-nowrap"
                  title="Running keyless mock mode. Click to configure API keys."
                >
                  ⚠️ Sandbox Mode
                </span>
              )}
              <AccountStatusPills gems={gems} userProfile={userProfile} onOpenAccount={onOpenAccount} compact />
              {activeKeystones.length > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1.5 ml-1">
                  {activeKeystones.map(shard => (
                    <span
                      key={shard.id}
                      className="px-1.5 py-0.5 rounded text-4xs font-mono bg-amber-950/40 border border-amber-500/30 text-amber-200 flex items-center gap-1 shadow-sm"
                      title={`${shard.name} (${shard.fontTitle})\n${shard.perkName}: ${shard.perkDesc}`}
                    >
                      <span>{shard.icon}</span>
                      <span className="hidden md:inline font-bold">{shard.perkName}</span>
                    </span>
                  ))}
                </span>
              )}
              <span className="hidden">
                💎 {gems} Gems
              </span>
            </h2>
          </div>


          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsHelpOpen(true)}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-slate-400 hover:text-amber-400 cursor-pointer transition-colors text-xs font-semibold flex items-center gap-1.5"
              title="View Game Rules & Tutorial"
            >
              <span>❔</span>
              <span>Rules</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-slate-400 hover:text-amber-400 cursor-pointer transition-colors text-xs font-semibold flex items-center gap-1.5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
              <span>Keys</span>
            </button>

            <button
              onClick={onOpenAccount}
              className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-slate-400 hover:text-amber-400 cursor-pointer transition-colors text-xs font-semibold flex items-center gap-1.5"
              title="Manage Account Subscriptions and API Keys"
            >
              <span>👤</span>
              <span>Account</span>
            </button>
            
            <button
              onClick={() => setIsJournalOpen(!isJournalOpen)}
              className={`p-1.5 rounded border transition-all text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                isJournalOpen
                  ? 'bg-amber-500/10 border-amber-500/55 text-amber-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-400'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>Journal</span>
            </button>

            <button
              onClick={() => {
                setIsDiceLogOpen(false);
                setIsEquipmentOpen(prev => !prev);
              }}
              className={`p-1.5 rounded border transition-all text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                isEquipmentOpen
                  ? 'bg-amber-500/10 border-amber-500/55 text-amber-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-400'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <span>Inventory &amp; Gear</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsEquipmentOpen(false);
                setIsDiceLogOpen(prev => !prev);
              }}
              className={`p-1.5 rounded border transition-all text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                isDiceLogOpen
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40'
              }`}
              title="View Action & Dice Roll Log (Hotkey: L)"
            >
              <span>🎲</span>
              <span>Dice Log</span>
              {diceRollLog.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-4xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {diceRollLog.length}
                </span>
              )}
            </button>

            {onOpenMusic && (
              <button type="button" onClick={onOpenMusic} aria-label="Music player"
                className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 cursor-pointer text-xs font-semibold flex items-center gap-1.5">
                <span>🎵</span>
                <span>Music</span>
              </button>
            )}
          </div>
        </div>

        <div className="player-vitals" role="status" aria-label="Character status">
          <span className="vital-hp">HP <strong>{character.stats.hp} / {character.stats.maxHp}</strong>
            {(character.stats.tempHp || 0) > 0 && ` (+${character.stats.tempHp} barrier)`}</span>
          <span className="vital-fatigue">Fatigue <strong>{(character.stats.fatigue ?? 0).toFixed(1)} / {character.stats.maxFatigue ?? 15}</strong></span>
          {character.stats.fatigue < 0 && <span className="vital-hp">Check penalty: -{Math.floor(Math.abs(character.stats.fatigue) * 2)}</span>}
          {character.stats.maxArcaneSP > 0 && <span>Arcane SP <strong>{character.stats.arcaneSP} / {character.stats.maxArcaneSP}</strong></span>}
          {character.stats.maxDivineSP > 0 && <span>Divine SP <strong>{character.stats.divineSP} / {character.stats.maxDivineSP}</strong></span>}
        </div>

        {/* Narrative Output area */}
        <div ref={narrativePanelRef} data-testid="narrative-panel" className={`overflow-y-auto p-4 space-y-5 custom-scrollbar bg-slate-950/60 ${isDesktopLayout ? 'flex-1 min-h-48' : 'shrink-0 h-96'}`}>
          
          {history.length === 0 && (
            <div className="rounded border border-amber-500/10 bg-slate-900/30 p-5 text-center">
              <h3 className="text-lg font-bold text-amber-400 mb-2 font-serif">Welcome to your Saga</h3>
              <p className="text-sm text-slate-400 max-w-lg mx-auto mb-4 leading-relaxed">
                State your character's action below. If you are doing something challenging, click <strong>Roll: Auto</strong> to choose a <strong>Skill Focus</strong> and <strong>Difficulty</strong>.
              </p>
              <div className="flex flex-col gap-2 max-w-sm mx-auto">
                <button
                  onClick={() => setInputText("Wake up in a mossy stone ruin as a magical storm gathers overhead")}
                  className="py-1.5 px-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-2xs text-left rounded cursor-pointer font-medium hover:border-amber-500/30 text-amber-400"
                >
                  🔮 "Wake up in a mossy stone ruin as a magical storm gathers."
                </button>
              </div>
            </div>
          )}

          {hiddenHistoryCount > 0 && (
            <div className="flex justify-center py-2">
              <button
                type="button"
                onClick={() => setVisibleHistoryCount((c) => c + 40)}
                className="px-3.5 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-amber-500/30 text-amber-300 text-3xs font-bold uppercase tracking-wider cursor-pointer transition-colors shadow"
              >
                📜 Show Earlier Chronicles ({hiddenHistoryCount} earlier)
              </button>
            </div>
          )}

          {visibleHistory.map((turn, sliceIdx) => {
            const idx = hiddenHistoryCount + sliceIdx;
            const isUser = turn.role === 'user';
            
            return (
              <div
                key={idx}
                data-turn={idx}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-fadeIn`}
              >
                <div className={`
                  max-w-xl md:max-w-2xl px-4 py-3 rounded-lg text-sm leading-relaxed
                  ${isUser 
                    ? 'bg-amber-950/40 border border-amber-500/25 text-amber-200 font-medium rounded-br-none' 
                    : 'bg-slate-900/50 border border-slate-800 text-slate-200 rounded-bl-none'
                  }
                `}>
                  {isUser ? (
                    <div className="flex flex-col">
                      <span className="text-4xs uppercase tracking-widest text-amber-450 font-bold mb-1 select-none">
                        Action
                      </span>
                      {renderMessageContent(turn.content)}
                    </div>
                  ) : (
                    <div className="narration-content">
                      <div className="text-4xs uppercase tracking-widest text-slate-500 font-bold mb-1 select-none flex justify-between">
                        <span>{activeGm.name}</span>
                        {turn.isManualImage && <span className="text-amber-550 lowercase italic">Materialization complete (-{activeGm.id === 'titan' ? '2K' : '10K'} power)</span>}
                      </div>
                      
                      {renderMessageContent(turn.content, narrationDestinations)}

                      {(turn.momentImages || []).filter(m => m && m.src).map(moment => (
                        <figure key={moment.key} className="mt-4 rounded-lg overflow-hidden border border-amber-900/40 bg-slate-950 shadow-md">
                          <img
                            src={moment.src}
                            alt={moment.caption}
                            className="w-full h-auto object-cover object-center"
                            loading="lazy"
                          />
                          <figcaption className="bg-slate-900/60 p-2 text-4xs uppercase tracking-widest text-amber-200/80 text-center border-t border-slate-900">
                            {moment.caption}
                          </figcaption>
                        </figure>
                      ))}

                      {turn.imageUrl && !String(turn.imageUrl).includes('pollinations.ai') && (
                        <div className="mt-4 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 shadow-md">
                          <img
                            src={turn.imageUrl}
                            alt={turn.imageTitle || activeAdventure?.name || 'Scene'}
                            className="w-full h-auto max-h-80 object-cover object-center"
                            loading="lazy"
                          />
                          <div className="bg-slate-900/60 p-2 text-4xs uppercase tracking-widest text-amber-200/80 text-center border-t border-slate-900">
                            {turn.imageTitle || activeAdventure?.name || 'Scene'}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (!history.length || history[history.length - 1].role !== 'model' || !history[history.length - 1].content) && (
            <div className="flex flex-col items-start animate-pulse">
              <div className="max-w-xl bg-slate-900/40 border border-slate-800 px-4 py-3 rounded-lg rounded-bl-none text-sm space-y-2">
                <span className="text-4xs uppercase tracking-widest text-slate-500 font-bold block">
                  {activeGm.name} is weaving the saga...
                </span>
                <div className="h-4 bg-slate-850 rounded w-64" />
                <div className="h-4 bg-slate-850 rounded w-80" />
                <SlowNotice />
              </div>
            </div>
          )}

          {/* Non-blocking Adventure Concluded banner so the player reads the epilogue first */}
          {isUpgradeScreenVisible && !showMilestoneModal && (
            <div className="p-4 rounded-lg border-2 border-emerald-500/60 bg-emerald-950/35 text-center space-y-2 shadow-lg">
              <h4 className="font-serif text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                🏆 Adventure Concluded
              </h4>
              <p className="text-xs text-slate-300">
                Take a moment to read your epilogue above, then {isReplayedQuest ? '' : 'claim your rewards and '}return to the world map.
              </p>
              {character.progression?.droppedPack && (
                <p className="text-xs text-slate-300">
                  Your pack is still in {character.progression.droppedPack.location}. You will collect it on your way out.
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowMilestoneModal(true)}
                className="px-5 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold uppercase tracking-widest cursor-pointer transition-all shadow"
              >
                {isReplayedQuest ? 'Conclude Adventure' : <>Claim Rewards &amp; Conclude Adventure</>}
              </button>
            </div>
          )}

          {apiError && (
            <div ref={errorRef} role="alert" className="p-4 rounded border border-rose-500/30 bg-rose-950/20 text-rose-455 text-xs font-semibold leading-relaxed">
              <h4 className="font-bold mb-1 text-rose-400">{playErrorText(apiError).title}</h4>
              <p>{playErrorText(apiError, rewardedAdsEnabled).text}</p>
              <div className="flex flex-wrap gap-2.5 mt-3">
                <button
                  type="button"
                  onClick={onRetryLastAction}
                  disabled={!canRetryLastAction}
                  className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Retry Last Action
                </button>
                {!settings.sandboxMode && recoveryAction && (
                  <button
                    type="button"
                    onClick={() => onOpenAccount({ section: recoveryAction.section, message: apiError })}
                    className="px-3 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    {recoveryAction.label} ↗
                  </button>
                )}
              </div>
            </div>
          )}

          {warningMessage && (
            <div className="p-3 rounded border border-amber-500/20 bg-amber-950/15 text-amber-400 text-xs font-medium text-center animate-pulse">
              ⚠️ {warningMessage}
            </div>
          )}

          {/* Current Room Illustration (shown even when combat triggers on entry, unless already embedded in history) */}
          {!isLoading && !arenaOver && !patrolOver && character.stats.hp > -5 && activeRoomImage && !history.some((m) => m.imageUrl === activeRoomImage) && (
            <div className="rounded border border-slate-850 bg-slate-900/40 overflow-hidden mt-2">
              <img
                src={activeRoomImage}
                alt={activeRoom || 'Current adventure location'}
                className="w-full max-h-44 object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Free-roam return banner so visiting a completed area always has a 1-click map exit */}
          {character.is_free_roaming && !isLoading && (
            <div className="p-2.5 rounded border border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between gap-2 text-xs text-emerald-200 mt-2">
              <span>Visiting completed area (rest, trade, or converse freely).</span>
              <button
                type="button"
                onClick={handleQuitAdventure}
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold text-3xs uppercase tracking-wider cursor-pointer shrink-0 transition-colors"
              >
                🗺️ Return to Region Map
              </button>
            </div>
          )}

          {/* Suggested Actions rendered at the bottom of the scrollable story feed (hidden during active combat, free roam, or after conclusion) */}
          {!isLoading && !activeEnemy && !arenaOver && !patrolOver && !isUpgradeScreenVisible && !character.is_free_roaming && character.stats.hp > -5 && enemyAttacksQueue.length === 0 && activeRoomChoices.length > 0
            /* While a roll is pending, the room's stock choices would only distract from it. */
            && !(gmCheck && !checkDeclined && dynamicSuggestions.length === 0) && (
            <div className="rounded border border-slate-850 bg-slate-900/40 overflow-hidden mt-2">
              {activeRoomChoices.length > 0 && (
                <div className="p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-3xs uppercase tracking-widest text-slate-400 font-bold">Suggested Actions</span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    {activeRoomChoices.map((choice, idx) => {
                      const rank = character.skills?.[choice.skill] || 0;
                      const skillName = choice.skill ? getSkillLabel(choice.skill) : '';
                      const difficultyLabel = DIFFICULTY_LABELS[choice.difficulty] || choice.difficulty;

                      return (
                        <button
                          key={`${choice.text}-${idx}`}
                          type="button"
                          onClick={() => handleSuggestedChoice(choice)}
                          disabled={isLoading}
                          className="min-h-16 rounded border border-slate-800 bg-slate-950/70 hover:bg-slate-900 hover:border-amber-500/40 disabled:opacity-45 text-left p-2.5 transition-all cursor-pointer"
                        >
                          <span className="block text-xs font-bold text-slate-200 leading-snug">{stripEngineTags(choice.text)}</span>
                          <span className="block mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            {choice.skill ? `${skillName} | ${difficultyLabel} | Rank ${rank}` : 'No roll'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button type="button" onClick={() => {
                    setInputText('');
                    setSkillFocus('');
                    inputRef.current?.focus();
                  }} disabled={isLoading}
                    className="text-xs text-slate-400 hover:text-amber-400 disabled:opacity-40 transition-colors cursor-pointer">
                    Do something else...
                  </button>
                </div>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Narrative inputs or Defense Queue Panel */}
        {character.progression?.interruptedAdventureId && character.stats.hp > 0 && !activeEnemy && enemyAttacksQueue.length === 0 && (
          <div className="border-t border-amber-800 p-3">
            <button type="button" disabled={isLoading} onClick={returnToInterruptedAdventure}
              className="px-4 py-2 rounded border border-amber-700 text-amber-400 disabled:opacity-50">
              Return to {ADVENTURES_LIST.find(entry => entry.id === character.progression.interruptedAdventureId)?.name || 'interrupted adventure'}
            </button>
          </div>
        )}
        {arenaOver ? (
          <div className="border-t border-slate-900 p-6 bg-slate-950 flex flex-col items-center justify-center gap-3 text-center">
            <span className="text-3xl">🏟️</span>
            <h3 className="text-sm font-extrabold uppercase font-serif text-amber-400 tracking-wider">Bout Over</h3>
            <p className="text-2xs text-slate-400 max-w-xs leading-relaxed">
              {character.progression?.lastArenaResult?.outcome === 'victory'
                ? 'The crowd is still chanting your name. Your purse is in your pack.'
                : 'The surgeons have patched you up. There is always another bout.'}
            </p>
            <button
              type="button"
              onClick={onLeaveArena}
              className="px-5 py-2 rounded font-black text-3xs uppercase tracking-widest bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer"
            >
              Return to the Map
            </button>
          </div>
        ) : patrolOver ? (
          <div className="border-t border-slate-900 p-6 bg-slate-950 flex flex-col items-center justify-center gap-3 text-center">
            <span className="text-3xl">🛡️</span>
            <h3 className="text-sm font-extrabold uppercase font-serif text-amber-400 tracking-wider">Patrol Over</h3>
            <p className="text-2xs text-slate-400 max-w-xs leading-relaxed">
              The road is quiet again.{patrolPaid ? ' Your spoils are in your pack.' : ''}
            </p>
            <button
              type="button"
              onClick={onLeavePatrol}
              className="px-5 py-2 rounded font-black text-3xs uppercase tracking-widest bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer"
            >
              Return to the Map
            </button>
          </div>
        ) : character.stats.hp <= -5 ? (
          <div className="border-t border-rose-950 p-6 bg-rose-950/10 flex flex-col items-center justify-center gap-3 text-center">
            <span className="text-3xl">💀</span>
            <h3 className="text-sm font-extrabold uppercase font-serif text-red-500 tracking-wider">You Have Died</h3>
            <p className="text-2xs text-slate-400 max-w-xs leading-relaxed">
              Your hit points fell to -5 or lower. Return to consecrated ground to continue your saga, at a permanent cost.
            </p>
            <button
              type="button"
              onClick={beginResurrection}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-950 border border-red-900/30 text-red-400 text-3xs font-extrabold uppercase tracking-wider rounded transition-all cursor-pointer shadow-md"
            >
              Return to Life
            </button>
          </div>
        ) : enemyAttacksQueue && enemyAttacksQueue.length > 0 ? (
          <div className="border-t border-slate-900 p-4 bg-slate-950 flex flex-col gap-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-900/60">
              <h3 className="text-xs font-bold font-serif text-rose-455 uppercase tracking-widest flex items-center gap-1.5">
                <span>⚔️ Incoming Enemy Attacks ({enemyAttacksQueue.length})</span>
              </h3>
              <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-500/30 text-rose-400 text-5xs font-extrabold uppercase tracking-wider animate-pulse">
                Defense Required
              </span>
            </div>

            {(() => {
              const attack = enemyAttacksQueue[0];
              const defenseCount = character.stats.defenseCount || 0;
              const activePenalty = defenseCount * -2;
              const { shieldName, weaponName } = getEquippedDefenseGear(character.equipment);
              
              return (
                <div className="space-y-3">
                  <p className="text-xs text-slate-350 leading-relaxed">
                    <strong className="text-amber-400 font-serif">{attack.name}</strong> attacks you!
                    <span className="text-slate-450 text-2xs block mt-1 leading-normal font-semibold">
                      Attack check: {attack.diceExpr} | Damage: {attack.damageExpr} ({attack.damageType}) | Primary resistance: {attack.vsSkill || 'acrobatics/blocking'}
                    </span>
                  </p>
                  
                  {activePenalty !== 0 && (
                    <div className="text-[10px] text-amber-500 font-extrabold uppercase animate-pulse">
                      ⚠️ Cumulative Defense Penalty: {activePenalty} to your roll (defenses resolved this turn: {defenseCount})
                    </div>
                  )}

                  {isMentalAttack(attack) ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => onResolveEnemyAttack('ward', 0)}
                      disabled={isLoading}
                      title="Mental or magical attack: armor, dodging and shields don't help. Rolls Willpower + Empathy + Divine Communion or Arcane Drawing (whichever is higher)."
                      className="flex-1 py-2 rounded bg-slate-900 hover:bg-slate-800 border border-violet-800/60 hover:border-violet-400/60 text-violet-200 hover:text-violet-300 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Resist (Willpower)</span>
                    </button>
                  </div>
                  ) : (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => onResolveEnemyAttack('acrobatics', 0)}
                      disabled={isLoading}
                      className="flex-1 py-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/35 text-slate-200 hover:text-amber-400 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Dodge (Acrobatics)</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => onResolveEnemyAttack('blocking', 0)}
                      disabled={isLoading || (!shieldName && !weaponName)}
                      className={`flex-1 py-2 rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                        (shieldName || weaponName)
                          ? 'bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/35 text-slate-200 hover:text-amber-400 cursor-pointer'
                          : 'bg-slate-950 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                      title={(!shieldName && !weaponName) ? "Requires a weapon or shield equipped" : ""}
                    >
                      <span>Block (Blocking)</span>
                      {!shieldName && !weaponName && <span className="text-5xs font-sans italic text-slate-600">(No Weapon/Shield)</span>}
                      {!shieldName && weaponName && <span className="text-5xs font-sans italic text-amber-500/70">(Parry)</span>}
                    </button>
                  </div>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <form onSubmit={handleSubmit} aria-label="Your next action" className={`action-composer shrink-0 border-t border-slate-900 p-3 bg-slate-950 flex flex-col gap-1.5 [&>*]:shrink-0 ${isDesktopLayout ? 'max-h-[44%] overflow-y-auto custom-scrollbar' : ''}`}>
            
            {/* Active Enemy HP HUD */}
            {activeEnemy && (
              <div className="bg-rose-950/20 border border-rose-900/40 rounded-lg p-3 mb-1.5 flex flex-col sm:flex-row gap-2 sm:gap-4 justify-between sm:items-center animate-fadeIn">
                <div className="sm:flex-1">
                  <div className="flex justify-between items-center gap-3 mb-1 text-2xs">
                    <span className="font-serif font-black text-rose-400 uppercase tracking-widest min-w-0">
                      ⚔️ Combat: {activeEnemy.name}
                      {activeEnemy.style && activeEnemy.style !== 'none' && FIGHTING_STYLES[activeEnemy.style] && (
                        <span className="ml-2 normal-case tracking-normal font-sans font-semibold text-amber-300/90" title="Fighting style: see Rules, Weapons & Fighting Styles">
                          {FIGHTING_STYLES[activeEnemy.style].icon} {FIGHTING_STYLES[activeEnemy.style].label}
                        </span>
                      )}
                      <ConditionChips list={activeEnemy.conditions} className="ml-2 align-middle" />
                    </span>
                    <span className="font-mono font-bold text-rose-400 whitespace-nowrap shrink-0">{activeEnemy.hp} / {activeEnemy.maxHp} HP</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="bg-rose-600 h-full transition-all duration-300" 
                      style={{ width: `${Math.max(0, Math.min(100, (activeEnemy.hp / activeEnemy.maxHp) * 100))}%` }}
                    />
                  </div>
                </div>
                <div className="text-[10px] text-slate-400 font-mono pr-12 sm:pr-0 sm:text-right sm:flex-shrink-0">
                  <div>Armor Soak: {activeEnemy.armorSoak}</div>
                  <div>Def: {activeEnemy.defenses?.dodge || activeEnemy.defenses?.block || '10'}</div>
                </div>
              </div>
            )}

            {/* Counter-Attack Opportunities Banner */}
            {counterOpportunities && counterOpportunities.length > 0 && (
              <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-3 mb-1.5 animate-pulse">
                <div className="text-2xs font-serif font-black text-amber-400 uppercase tracking-wider mb-2">
                  ⚡ Opportunity Counter-Attack Triggered!
                </div>
                <div className="flex flex-wrap gap-2">
                  {counterOpportunities.map((type) => {
                    let label = "";
                    let btnClass = "";
                    if (type === 'melee') { label = "Melee Counter"; btnClass = "bg-amber-600 hover:bg-amber-500 text-slate-950 border border-amber-400/40"; }
                    else if (type === 'ranged') { label = "Ranged Counter"; btnClass = "bg-sky-700 hover:bg-sky-650 text-slate-100 border border-sky-500/40"; }
                    else if (type === 'arcane') { label = "Arcane Counter"; btnClass = "bg-violet-700 hover:bg-violet-600 text-slate-100 border border-violet-500/40"; }
                    else if (type === 'divine') { label = "Divine Counter"; btnClass = "bg-emerald-700 hover:bg-emerald-650 text-slate-100 border border-emerald-500/40"; }
                    
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => onExecuteCounterAttack(type, settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                        className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${btnClass}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ground Items and Current Location Status Header */}
            {(() => {
              const displayRoom = activeRoom || 'Unknown Room';
              const groundItems = droppedItems[activeAdventureId]?.[displayRoom] || [];
              const droppedPack = character.progression?.droppedPack || null;
              const packIsHere = !!(droppedPack
                && (!droppedPack.adventureId || droppedPack.adventureId === activeAdventureId)
                && String(droppedPack.location || '').toLowerCase() === String(displayRoom).toLowerCase());
              const packCount = droppedPack ? ((droppedPack.backpack ? 1 : 0) + (droppedPack.items?.length || 0)) : 0;

              return (
                <div className="flex flex-wrap justify-between items-center gap-2 bg-slate-900/60 border border-slate-850 px-3 py-1.5 rounded-lg text-2xs mb-1">
                  <div className="flex flex-wrap items-center gap-2 text-slate-350 font-bold">
                    <span>
                      <span className="text-amber-500 font-serif">📍 Location:</span>{' '}
                      <span className="text-slate-200 capitalize font-medium">{displayRoom}</span>
                    </span>
                    {packIsHere && onPickUpPack && (
                      <button
                        type="button"
                        onClick={() => onPickUpPack()}
                        disabled={isLoading}
                        className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        🎒 Pick Up Pack ({packCount})
                      </button>
                    )}
                    {droppedPack && !packIsHere && (
                      <span className="px-2 py-0.5 rounded bg-rose-950/50 border border-rose-500/35 text-rose-300 text-4xs font-semibold">
                        ⚠️ Pack left in {droppedPack.location} ({packCount} items)
                      </span>
                    )}
                    {!droppedPack && !activeEnemy && onDropPack && (character.equipment?.backpack || (character.inventory || []).length > 0) && (
                      <button
                        type="button"
                        onClick={() => onDropPack(false)}
                        disabled={isLoading}
                        title="Prepare for a fight: set down your backpack and carried items for free (0 turns). Remember to pick it up before leaving!"
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500/40 text-slate-300 hover:text-amber-300 text-4xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        🎒 Drop Pack (Free)
                      </button>
                    )}
                    {character.progression?.packAnimal && (() => {
                      const animal = character.progression.packAnimal;
                      if (animal.status === 'fled') {
                        return (
                          <span className="px-2 py-0.5 rounded bg-sky-950/50 border border-sky-500/30 text-sky-300 text-4xs font-semibold">
                            {animal.icon || '🫏'} {animal.name} bolted to safety (rejoins after adventure/in town)
                          </span>
                        );
                      }
                      if (activeEnemy) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => setIsSaddlebagOpen((v) => !v)}
                          className="px-2 py-0.5 rounded bg-sky-950/50 hover:bg-sky-900/60 border border-sky-500/40 text-sky-200 text-4xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                        >
                          {animal.icon || '🫏'} Saddlebags ({animal.saddlebags?.length || 0}/{animal.capacity || 12})
                        </button>
                      );
                    })()}
                  </div>
                  
                  {groundItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-slate-400 mt-1 sm:mt-0 font-medium max-h-20 overflow-y-auto custom-scrollbar pr-1">
                      <span className="text-amber-500 font-serif">📦 Ground:</span>
                      {groundItems.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onPickUpItem(item)}
                          title="Click to pick up item"
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600/25 border border-slate-700 hover:border-amber-500/40 text-slate-300 hover:text-amber-400 font-bold text-3xs transition-all cursor-pointer flex items-center gap-1"
                        >
                          <span>{item}</span>
                          <span className="text-4xs text-amber-500/70">➕</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(character.companions || []).map((c) => {
                      const id = c?.id || c;
                      const comp = getCompanionById(id);
                      if (!comp) return null;
                      const assistAction = activeEnemy
                        ? `Signal ${comp.name} to flank and assist against ${activeEnemy.name}`
                        : `Ask ${comp.name} to scout ahead, watch for traps, and share what they notice here`;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={isLoading}
                          onClick={() => onSendAction(assistAction, activeEnemy ? null : 'perception', 'novice', 0)}
                          title={`${comp.name} · +1 all checks · +1d2 ${comp.skills.slice(0, 3).map(getSkillLabel).join(', ')}`}
                          className="px-2 py-0.5 rounded bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-200 text-4xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-40 transition-colors whitespace-nowrap"
                        >
                          🤝 Ask {shortName(comp.name)} (1 Turn)
                        </button>
                      );
                    })}
                    {activeAdventure?.settings?.length > 1 && activeRoom && (
                      <button
                        type="button"
                        onClick={() => setIsAreaMapOpen(!isAreaMapOpen)}
                        className={`px-2 py-0.5 rounded text-4xs font-bold uppercase tracking-wider border cursor-pointer transition-colors whitespace-nowrap ${
                          isAreaMapOpen
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-amber-300'
                        }`}
                        title="Toggle Area Map & connected exits"
                      >
                        🗺️ Map {isAreaMapOpen ? '▲' : '▾'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Compact Saddlebags drawer (out of combat while pack animal is following) */}
            {isSaddlebagOpen && !activeEnemy && character.progression?.packAnimal?.status === 'following' && (() => {
              const animal = character.progression.packAnimal;
              return (
                <div className="rounded border border-sky-500/35 bg-slate-900/70 p-2.5 mb-1 text-3xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-300">{animal.icon || '🫏'} {animal.name} Saddlebags ({animal.saddlebags?.length || 0}/{animal.capacity || 12}) · 0 lb on you</span>
                    <button type="button" onClick={() => setIsSaddlebagOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="text-4xs uppercase tracking-wider text-slate-400 font-bold block">Load from Pack</span>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                        {(character.inventory || []).map((item, idx) => (
                          <button
                            key={`${item}-${idx}`}
                            type="button"
                            onClick={() => onLoadSaddlebag?.(item)}
                            disabled={(animal.saddlebags?.length || 0) >= (animal.capacity || 12)}
                            className="px-1.5 py-0.5 rounded bg-slate-950 hover:bg-sky-950 border border-slate-800 hover:border-sky-500/40 text-slate-300 text-4xs cursor-pointer disabled:opacity-40"
                          >
                            {item} 📥
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-4xs uppercase tracking-wider text-sky-400 font-bold block">In Saddlebags</span>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                        {(animal.saddlebags || []).length === 0 ? (
                          <span className="text-4xs text-slate-500 italic">Empty</span>
                        ) : (
                          animal.saddlebags.map((item, idx) => (
                            <button
                              key={`${item}-${idx}`}
                              type="button"
                              onClick={() => onUnloadSaddlebag?.(idx)}
                              className="px-1.5 py-0.5 rounded bg-sky-950/60 hover:bg-emerald-950 border border-sky-500/30 text-sky-200 text-4xs cursor-pointer"
                            >
                              {item} 📤
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {vendorsHere.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-1">
                {vendorsHere.map((v) => (
                  <figure key={v.name} className="rounded border border-slate-850 bg-slate-900/35 overflow-hidden">
                    {v.src && (
                      <img
                        src={v.src}
                        alt={v.name}
                        className="w-full aspect-[16/9] object-cover object-top"
                        onError={(event) => { event.currentTarget.style.display = 'none'; }}
                      />
                    )}
                    <figcaption className="px-2 py-1 text-3xs text-slate-300">
                      <span className="font-bold text-amber-300">{v.name}</span>
                      {v.role && <span className="text-slate-500"> · {v.role}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
            {merchantsHere.length > 0 && onTrade && (
              <button
                type="button"
                onClick={() => setIsTradeOpen(true)}
                disabled={!!activeEnemy || isLoading}
                title={activeEnemy ? 'No trading in the middle of a fight.' : 'Buy and sell at the prices set by the game.'}
                className="w-full mb-1 px-3 py-2 rounded border border-amber-600/40 bg-amber-950/30 hover:bg-amber-900/40 disabled:opacity-40 disabled:cursor-not-allowed text-2xs font-bold text-amber-300 text-left cursor-pointer flex items-center justify-between gap-2"
              >
                <span>🛒 Trade with {merchantsHere.map((m) => m.name).join(' or ')}</span>
                <span className="text-4xs text-amber-500/80 uppercase tracking-widest">Buy &amp; sell</span>
              </button>
            )}
            {isTradeOpen && merchantsHere.length > 0 && (
              <TradeModal
                merchants={merchantsHere}
                character={character}
                adventureId={activeAdventureId}
                onTrade={onTrade}
                onUndoTrade={onUndoTrade}
                onHaggle={onHaggle}
                onReturnLoan={onReturnLoan}
                onClose={(summary) => { setIsTradeOpen(false); onTradeLog?.(summary); }}
              />
            )}

            {/* Unlockable Companion Recruitment option (once encountered in their room) */}
            {(() => {
              if (!activeAdventureId || !onRecruitCompanion || character.is_free_roaming) return null;
              const unlockedIds = new Set(character.progression?.unlockedCompanions?.[activeAdventureId] || []);
              const separatedIds = new Set(character.progression?.separatedCompanions || []);
              const recruitedIds = new Set((character.companions || []).map((c) => c?.id || c));
              const roomLower = String(activeRoom || '').trim().toLowerCase();
              const available = getCompanionsForAdventure(activeAdventureId).filter(
                (c) => (unlockedIds.has(c.id) || separatedIds.has(c.id)) && !recruitedIds.has(c.id) && String(c.originRoom || '').trim().toLowerCase() === roomLower
              );
              if (!available.length) return null;
              return (
                <div className="space-y-1 mb-1">
                  {available.map((comp) => {
                    const isReRecruit = separatedIds.has(comp.id);
                    return (
                    <button
                      key={comp.id}
                      type="button"
                      disabled={isLoading || !!activeEnemy}
                      onClick={() => setRecruitModalComp(comp)}
                      className="w-full px-3 py-2 rounded border border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/45 disabled:opacity-40 text-2xs font-bold text-emerald-200 text-left cursor-pointer flex items-center justify-between gap-2 transition-colors"
                    >
                      <span>{comp.icon} {isReRecruit ? 'Re-Recruit' : 'Recruit'} {comp.name}</span>
                      <span className="text-4xs text-emerald-400 uppercase tracking-widest">View Assist &amp; Recruit</span>
                    </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* Expandable Area / Dungeon Mini-Map (toggled from Scene Strip above) */}
            {isAreaMapOpen && activeAdventure?.settings?.length > 1 && activeRoom && (() => {
              const visited = new Set(visitedRooms[activeAdventureId] || [activeRoom]);
              const exits = (activeAdventure.settingConnections?.[activeRoom] || []).filter(
                (r) => !isSecretRoomHidden(activeAdventure, r, character.progression)
              );
              const unlockedExits = exits.filter(
                (r) => !isRoomLocked(activeAdventure, r, character.progression)
              );
              const visibleRooms = activeAdventure.settings.filter(
                (r) => !isSecretRoomHidden(activeAdventure, r, character.progression)
              );
              return (
                <div className="rounded border border-slate-850 bg-slate-900/60 px-3 py-2 mb-1 space-y-1.5 animate-fadeIn">
                  <div className="flex flex-wrap gap-1.5">
                    {visibleRooms.map((room) => {
                      const isHere = room === activeRoom;
                      const isAdjacent = exits.includes(room);
                      const isSeen = visited.has(room);
                      const isSecret = isSecretRoom(activeAdventure, room);
                      if (isAdjacent) {
                        const locked = isRoomLocked(activeAdventure, room, character.progression);
                        if (locked) {
                          return (
                            <span
                              key={room}
                              title={getRoomLockReason(activeAdventure, room)}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold border bg-slate-900/90 border-amber-500/30 text-amber-300/75 cursor-not-allowed"
                            >
                              🔒 {room}
                            </span>
                          );
                        }
                        return (
                          <button
                            key={room}
                            type="button"
                            disabled={isLoading || !!activeEnemy}
                            onClick={() => {
                              setIsAreaMapOpen(false);
                              onSendAction(`Move to ${room}`, null, 'novice', 0);
                            }}
                            title={activeEnemy ? 'Resolve combat before moving' : `Travel to ${room}`}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                              isSecret
                                ? 'bg-amber-950/60 hover:bg-amber-900/70 border-amber-400/70 text-amber-200'
                                : 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-500/50 text-emerald-200'
                            }`}
                          >
                            {isSecret ? '✦ ' : '→ '}{room}
                          </button>
                        );
                      }
                      return (
                        <span
                          key={room}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            isHere
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : isSecret
                              ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                              : isSeen
                              ? 'bg-slate-900 border-slate-700 text-slate-300'
                              : 'bg-slate-950/60 border-slate-850 text-slate-500'
                          }`}
                        >
                          {isHere ? '📍 ' : isSecret ? '✦ ' : isSeen ? '✓ ' : '? '}{room}
                        </span>
                      );
                    })}
                  </div>
                  {unlockedExits.length > 0 && (
                    <p className="text-[10px] text-slate-400">
                      Click a green exit to travel: <span className="text-emerald-300 font-medium">{unlockedExits.join(' · ')}</span>
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Suggested Actions moved to bottom of scrollable story feed above to keep the composer compact */}
            
            {/* Check Configurations Bar (tucked behind Roll: Auto toggle to keep composer clean) */}
            {(showRollOptions || skillFocus) && (
            <div className="flex flex-wrap gap-2 mb-1 text-2xs font-semibold text-slate-400 bg-slate-900/50 border border-slate-800/70 rounded-lg px-2.5 py-1.5 animate-fadeIn">
            <div className="flex items-center gap-1.5">
              <span>Skill Focus:</span>
              <select
                aria-label="Skill focus"
                value={skillFocus}
                onChange={(e) => setSkillFocus(e.target.value)}
                disabled={isLoading}
                className="bg-slate-900 border border-slate-850 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-amber-500 capitalize"
              >
                <option value="" className="bg-slate-900 text-slate-200">Auto (GM / Narrative)</option>
                {SKILLS_LIST.map((sk) => (
                  <option key={sk.id} value={sk.id} className="bg-slate-900 text-slate-200">{sk.name}</option>
                ))}
              </select>
            </div>

            {skillFocus && (
              <div className="flex gap-2 items-center animate-fadeIn">
                <div className="flex items-center gap-1.5">
                  <span>Vs. Difficulty:</span>
                  <select
                    aria-label="Difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    disabled={isLoading}
                    className="bg-slate-900 border border-slate-850 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-amber-500"
                  >
                    <option value="novice" className="bg-slate-900 text-slate-200">Novice (Easy)</option>
                    <option value="professional" className="bg-slate-900 text-slate-200">Professional (Moderate)</option>
                    <option value="veteran" className="bg-slate-900 text-slate-200">Veteran (Hard)</option>
                    <option value="legendary" className="bg-slate-900 text-slate-200">Legendary (Extreme)</option>
                  </select>
                </div>
                {['arcane_shaping', 'divine_manifestation'].includes(skillFocus) && (
                  <div className="flex items-center gap-1.5 border-l border-slate-800 pl-2">
                    <span>Channel SP:</span>
                    <select
                      aria-label="Spell points to channel"
                      value={spSpend}
                      onChange={(e) => setSpSpend(parseInt(e.target.value, 10))}
                      disabled={isLoading}
                      className="bg-slate-900 border border-slate-850 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-amber-500"
                    >
                      {Array.from({ length: (character.skills[skillFocus] || 0) + 1 }, (_, i) => (
                        <option key={i} value={i} className="bg-slate-900 text-slate-200">{i} SP</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
            </div>
            )}

            {/* Bend Luck (utils/luck.js): armed here, spent by the next roll. */}
            <div className="flex flex-wrap items-center gap-2">
            {onToggleBendLuck && luckRank(character) > 0 && (() => {
              const rank = luckRank(character);
              const armed = isLuckArmed(character);
              const left = bendLuckLeft(character);
              const bonus = bendLuckBonus(rank);
              const canArm = armed || left > 0;
              return (
                <button
                  type="button"
                  onClick={() => onToggleBendLuck()}
                  disabled={isLoading || !canArm}
                  title={armed
                    ? 'Armed: your next skill check, attack or defense is rolled twice and the better kept. Press again to cancel.'
                    : `Roll your next skill check, attack or defense twice${bonus ? ` (the second at +${bonus})` : ''} and keep the better. While dying, it holds the death countdown for one action instead.`}
                  className={`flex items-center gap-1 px-2 py-1 rounded border text-2xs font-extrabold transition-all ${
                    armed
                      ? 'bg-emerald-900/50 border-emerald-500/60 text-emerald-300 animate-pulse cursor-pointer'
                      : canArm
                        ? 'bg-slate-900 border-emerald-800/50 text-emerald-400 hover:text-emerald-300 hover:border-emerald-600/60 cursor-pointer'
                        : 'bg-slate-955 border-slate-900 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <span>🍀 {armed ? 'Luck bent: next roll' : 'Bend Luck'}</span>
                  <span className="font-medium">{armed ? '(cancel)' : `${left}/${bendLuckUses(rank)}${bonus ? `, +${bonus}` : ''}`}</span>
                </button>
              );
            })()}
          </div>

            {/* Tactical Combat Maneuvers Panel */}
            {(() => {
              const rightWep = character.equipment?.hand_right;
              const leftWep = character.equipment?.hand_left;
              const rangedWep = [rightWep, leftWep].find(w => w && /bow|sling/i.test(w));
              const hasRangedWeapon = Boolean(rangedWep);
              const isSlingWep = Boolean(rangedWep && /\bsling\b/i.test(rangedWep));
              // A crossbow shoots bolts, a bow arrows, a sling stones (no arrows needed).
              const ammoKind = ammoKindForWeapon(rangedWep);
              const arrowCount = countAmmo(character.inventory, ammoKind);
              const hasArrows = isSlingWep || arrowCount > 0 || (ammoKind === 'bolt' && Boolean(character.stats?.weaponUnloaded));
              const spentCount = spentTotal(character.stats?.spentAmmo);

              if (!activeEnemy && spentCount > 0 && onSearchForSpentAmmo) {
                return (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 mb-2 flex items-center justify-between gap-3">
                    <span className="text-2xs text-slate-300">
                      🏹 {spentCount} {spentCount === 1 ? 'thing you shot or threw lies' : 'things you shot or threw lie'} on the field. Thrown weapons always come back; arrows and bolts that struck come back more often than misses, and a Perception check decides how well you search.
                    </span>
                    <button
                      type="button"
                      onClick={() => onSearchForSpentAmmo()}
                      disabled={isLoading}
                      className="shrink-0 px-3 py-2 rounded bg-sky-955/20 hover:bg-sky-950/40 border border-sky-900/30 text-sky-400 hover:text-sky-300 text-2xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      🔍 Search (Perception)
                    </button>
                  </div>
                );
              }

              return activeEnemy && enemyAttacksQueue.length === 0 ? (
                <div ref={maneuversRef} className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 mb-2">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5 pb-1 border-b border-slate-800/60">
                    <span className="text-3xs uppercase tracking-widest text-slate-400 font-bold font-serif">⚔️ Tactical Combat Maneuvers</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!character.equipment?.hand_right && (() => {
                        const meleeInBag = (character.inventory || []).find((item) => {
                          const w = getWeaponType(item);
                          return w && !w.ranged;
                        });
                        if (!meleeInBag || !onEquipItem) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => onEquipItem(meleeInBag, 'hand_right')}
                            disabled={isLoading}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-4xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                            title={`Equip ${meleeInBag} in your main hand`}
                          >
                            ⚔️ Equip {meleeInBag}
                          </button>
                        );
                      })()}
                      {!character.progression?.droppedPack && onDropPack && (character.equipment?.backpack || (character.inventory || []).length > 0) && (
                        <button
                          type="button"
                          onClick={() => onDropPack(true)}
                          disabled={isLoading}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500/40 text-slate-200 hover:text-amber-300 text-4xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                          title="Shrug off your backpack and carried items mid-fight to fight unburdened (costs 1 turn; remember to grab it before leaving or fleeing!)"
                        >
                          🎒 Drop Pack (1 Turn)
                        </button>
                      )}
                      {combatStance && (
                        <span className="text-5xs px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-405 border border-amber-500/30 uppercase font-black tracking-wider animate-pulse">
                          Active Stance: {combatStance.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 mb-2.5">
                    <button
                      key="melee"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('melee', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading}
                      className="py-2 rounded bg-rose-955/20 hover:bg-rose-950/40 border border-rose-900/30 text-rose-400 hover:text-rose-300 text-2xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                    >
                      <span>⚔️ Melee Strike</span>
                      <span
                        title={character.equipment?.hand_right || "Unarmed"}
                        className="text-[8px] font-sans font-medium text-rose-500/70 capitalize truncate max-w-full px-1.5"
                      >
                        {character.equipment?.hand_right || "Unarmed"}
                      </span>
                    </button>

                    <button
                      key="ranged"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('ranged', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading || !hasRangedWeapon || !hasArrows}
                      className={`py-2 rounded text-2xs font-extrabold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-0.5 ${
                        hasRangedWeapon && hasArrows
                          ? 'bg-sky-955/20 hover:bg-sky-950/40 border border-sky-900/30 text-sky-400 hover:text-sky-300 cursor-pointer'
                          : 'bg-slate-950 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                      title={!hasRangedWeapon ? "No bow/crossbow equipped" : !hasArrows ? (ammoKind === 'bolt' ? 'No crossbow bolts in inventory' : 'No arrows in inventory') : ""}
                    >
                      <span>🏹 Ranged Shot</span>
                      <span className="text-[8px] font-sans font-medium text-sky-500/70">
                        {arrowCount} {ammoKind === 'bolt' ? 'Bolts' : 'Arrows'}
                      </span>
                    </button>

                    <button
                      key="arcane_attack"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('arcane_attack', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading || (character.stats?.arcaneSP || 0) <= 0 || (character.skills?.arcane_shaping || 0) === 0}
                      className={`py-2 rounded text-2xs font-extrabold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-0.5 ${
                        (character.stats?.arcaneSP || 0) > 0 && (character.skills?.arcane_shaping || 0) > 0
                          ? 'bg-violet-955/20 hover:bg-violet-950/40 border border-violet-900/30 text-violet-400 hover:text-violet-300 cursor-pointer'
                          : 'bg-slate-955 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                    >
                      <span>🔮 Arcane Attack</span>
                      <span className="text-[8px] font-sans font-medium text-violet-500/70">
                        1 SP ({character.stats?.arcaneSP || 0} left) | 2d6
                      </span>
                    </button>

                    <button
                      key="divine_attack"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('divine_attack', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading || (character.stats?.divineSP || 0) <= 0 || (character.skills?.divine_manifestation || 0) === 0}
                      className={`py-2 rounded text-2xs font-extrabold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-0.5 ${
                        (character.stats?.divineSP || 0) > 0 && (character.skills?.divine_manifestation || 0) > 0
                          ? 'bg-emerald-955/20 hover:bg-emerald-950/40 border border-emerald-900/30 text-emerald-405 hover:text-emerald-300 cursor-pointer'
                          : 'bg-slate-955 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                    >
                      <span>☀️ Divine Attack</span>
                      <span className="text-[8px] font-sans font-medium text-emerald-500/70">
                        1 SP ({character.stats?.divineSP || 0} left) | 2d6
                      </span>
                    </button>
                  </div>

                  {(() => {
                    // One button per thing you can throw (utils/ammoRecovery.js, utils/throwing.js).
                    const throwables = listThrowables(character.inventory, character.equipment);
                    if (!throwables.length) return null;
                    const byName = [];
                    throwables.forEach(t => {
                      const seen = byName.find(b => b.name === t.name);
                      if (seen) seen.count += t.count; else byName.push({ ...t });
                    });
                    const iconFor = (p) => (p.effect === 'smoke' ? '💨' : p.effect === 'entangle' ? '🕸️' : p.holy ? '💧' : p.key === 'acid' ? '🧪' : p.key === 'rocks' ? '🪨' : '🗡️');
                    const summary = (p) => (p.effect === 'smoke' ? 'smoke: -3 to hit'
                      : p.effect === 'entangle' ? 'entangles 0-3 rounds'
                        : `${p.quick ? `${p.quick}× ` : ''}${p.dice}${p.hit ? `, ${p.hit > 0 ? '+' : ''}${p.hit}` : ''}`);
                    return (
                      <div className="mb-2.5">
                        <div className="text-[9px] uppercase tracking-widest text-teal-500/80 font-bold mb-1">Throw (Thrown Weapons)</div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {byName.map(t => (
                            <button
                              key={t.name}
                              type="button"
                              onClick={() => onExecuteCombatManeuver('throw', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode, t.name)}
                              disabled={isLoading}
                              title={describeGear(t.name) || t.profile.trait || ''}
                              className="py-1.5 px-2 rounded bg-teal-950/30 hover:bg-teal-950/50 border border-teal-800/40 text-teal-400 hover:text-teal-300 text-3xs font-extrabold tracking-wide transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                            >
                              <span className="truncate max-w-full">{iconFor(t.profile)} {t.name} ×{t.count}</span>
                              <span className="text-[8px] font-sans font-medium text-teal-500/70 normal-case">{summary(t.profile)}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {(() => {
                    // All 5 elemental powers (Fire, Earth, Water, Air, Aether)
                    const level = character.stats?.level || 1;
                    const powers = {
                      fire: { id: 'cinderbreath', label: '🔥 Cinderbreath', note: `${cinderbreathDice(level)} fire, can't be dodged, sets the foe Burning`, title: 'Cannot be dodged; only a shield can block it. The foe Burns for 2 rounds.', style: 'bg-orange-950/30 hover:bg-orange-950/50 border border-orange-700/40 text-orange-400 hover:text-orange-300', noteStyle: 'text-orange-500/70' },
                      earth: { id: 'stone_mantle', label: '⛰️ Stone Mantle', note: `+1d6 soak against blows for ${stoneMantleRounds(level)} rounds`, title: 'Living stone: +1d6 soak against physical blows, on top of your armor. Uses your action.', style: 'bg-stone-900/40 hover:bg-stone-900/60 border border-stone-600/40 text-stone-300 hover:text-stone-200', noteStyle: 'text-stone-400/70' },
                      water: { id: 'tide_mend', label: '🌊 Tide Mend', note: `heal ${tideMendDice(level)}, staunch bleeding, wash out burning and poison`, title: 'Heals, eases bleeding by 2 tiers, and puts out burning and poison. Uses your action.', style: 'bg-sky-950/30 hover:bg-sky-950/50 border border-sky-700/40 text-sky-400 hover:text-sky-300', noteStyle: 'text-sky-500/70' },
                      air: { id: 'gale_flash', label: '🌬️ Gale Flash', note: 'blinds the foe (-3 atk / -2 def) for 2 rounds', title: 'Blinding burst of wind and dust that Blinds your enemy for 2 rounds.', style: 'bg-cyan-950/30 hover:bg-cyan-950/50 border border-cyan-700/40 text-cyan-300 hover:text-cyan-200', noteStyle: 'text-cyan-400/70' },
                      aether: { id: 'threadstep', label: '✨ Threadstep', note: 'blink clear of restraints/prone & +3 to your next roll', title: 'Fold space to escape restraints or prone and gain +3 on your next roll.', style: 'bg-violet-950/30 hover:bg-violet-950/50 border border-violet-700/40 text-violet-300 hover:text-violet-200', noteStyle: 'text-violet-400/70' },
                    };
                    const power = powers[(character.stats?.elementalAbility || '').toLowerCase()];
                    if (!power) return null;
                    const spent = Boolean(character.stats?.elementalAbilityUsed);
                    return (
                      <button
                        key={power.id}
                        type="button"
                        onClick={() => onExecuteCombatManeuver(power.id, settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                        disabled={isLoading || spent}
                        title={spent ? 'Spent: rest to recharge' : power.title}
                        className={`w-full mb-2.5 py-2 rounded text-2xs font-extrabold uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-0.5 ${
                          spent
                            ? 'bg-slate-955 text-slate-650 border border-slate-900 cursor-not-allowed'
                            : `${power.style} cursor-pointer`
                        }`}
                      >
                        <span>{power.label}</span>
                        <span className={`text-[8px] font-sans font-medium normal-case ${spent ? '' : power.noteStyle}`}>
                          {spent ? 'Spent: rest to recharge' : `${power.note} | once per rest`}
                        </span>
                      </button>
                    );
                  })()}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      key="block"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('block', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading}
                      className="py-1.5 rounded bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-amber-500/20 text-slate-300 hover:text-white text-3xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <span>🛡️ Block Stance</span>
                    </button>

                    <button
                      key="arcane_block"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('arcane_block', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading || (character.stats?.arcaneSP || 0) <= 0}
                      className={`py-1.5 rounded text-3xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${
                        (character.stats?.arcaneSP || 0) > 0
                          ? 'bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-violet-500/20 text-slate-350 hover:text-white cursor-pointer'
                          : 'bg-slate-955 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                    >
                      <span>🔮 Arcane Block</span>
                    </button>

                    <button
                      key="divine_block"
                      type="button"
                      onClick={() => onExecuteCombatManeuver('divine_block', settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode)}
                      disabled={isLoading || (character.stats?.divineSP || 0) <= 0}
                      className={`py-1.5 rounded text-3xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${
                        (character.stats?.divineSP || 0) > 0
                          ? 'bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-emerald-500/20 text-slate-350 hover:text-white cursor-pointer'
                          : 'bg-slate-955 text-slate-650 border border-slate-900 cursor-not-allowed'
                      }`}
                    >
                      <span>🕊️ Divine Block</span>
                    </button>
                  </div>
                </div>
              ) : null;
            })()}

          {/* Input Mode Toggles & Active Roll Modifier Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex flex-wrap max-w-full items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-850">
              <span className="text-4xs uppercase tracking-widest text-slate-500 font-bold px-1.5 select-none">
                Mode:
              </span>
              <button
                type="button"
                onClick={() => setInputMode('act')}
                className={`px-2.5 py-1 rounded text-3xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                  inputMode !== 'ooc'
                    ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
                title="Act or speak in character (put dialogue in quotes if you like)"
              >
                <span>🎭</span>
                <span>Act / Say</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode('ooc')}
                className={`px-2.5 py-1 rounded text-3xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                  inputMode === 'ooc'
                    ? 'bg-violet-500 text-slate-950 shadow-sm shadow-violet-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
                title="Out-of-Character questions or meta-clarification to GM"
              >
                <span>💡</span>
                <span>OOC</span>
              </button>
              <details className="ooc-help">
                <summary aria-label="What does OOC mean?" title="What does OOC mean?">?</summary>
                <p>Out of character: ask the GM a question about rules or the situation, rather than speaking or acting as your character.</p>
              </details>
              <button
                type="button"
                onClick={() => setShowRollOptions(prev => !prev)}
                className={`ml-1 px-2.5 py-1 rounded text-3xs font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 border ${
                  skillFocus || showRollOptions
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
                title="Override automatic skill check selection"
              >
                <span>🎲</span>
                <span>{skillFocus ? (SKILLS_LIST.find(s => s.id === skillFocus)?.name || skillFocus) : 'Roll: Auto'}</span>
              </button>
            </div>

            {nextRollModifier !== 0 && (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-full text-3xs font-extrabold uppercase tracking-wider leading-snug border shadow-sm transition-all animate-pulse ${
                nextRollModifier > 0
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300 shadow-amber-500/10'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300 shadow-rose-500/10'
              }`}>
                <span>{nextRollModifier > 0 ? '⭐' : '⚠️'}</span>
                <span>
                  {nextRollModifier > 0 ? `Active Roleplay Bonus: +${nextRollModifier} to Next Roll` : `Active Roleplay Penalty: ${nextRollModifier} to Next Roll`}
                </span>
              </div>
            )}
          </div>

          {activeEnemy && !skillFocus && inputMode !== 'ooc' && /\b(attack|strike|cast|spell|fire|aether|slash|stab|shoot|hit|smite)\b/i.test(inputText) && (
            <p className="text-4xs text-amber-300 bg-amber-950/35 border border-amber-500/30 rounded px-2.5 py-1">
              💡 Tip: Click a <strong>Tactical Combat Maneuver</strong> button above (e.g. Arcane Attack / Melee Strike) or select a <strong>Skill Focus</strong> so the engine rolls your attack.
            </p>
          )}

          {gmCheck && !skillFocus && inputMode !== 'ooc' && !isLoading && (
            <button
              type="button"
              onClick={() => {
                if (activeEnemy) setSkillFocus(gmCheck.skillId);
                else setDeclinedCheck(checkDeclined ? null : lastMessage);
                inputRef.current?.focus();
              }}
              className="w-full text-left px-3 py-2 rounded bg-amber-950/40 border border-amber-500/50 hover:border-amber-400 text-xs font-bold text-amber-200 cursor-pointer transition-colors"
            >
              {activeEnemy
                ? `🎲 The GM calls for a roll: ${gmCheck.skillName} (${gmCheck.difficulty}). Tap to use it, then say how.`
                : checkDeclined
                  ? `No roll: do something else. Tap to attempt the ${gmCheck.skillName} roll after all.`
                  : `🎲 This is risky. Say how you do it, and the engine rolls ${gmCheck.skillName} (${gmCheck.difficulty}). Tap to do something else instead.`}
            </button>
          )}

          {/* On a phone the form is taller than the screen: keep the box in reach. */}
          <div className={`flex gap-2 ${isDesktopLayout ? '' : 'sticky bottom-0 z-20 -mx-3 -mb-3 px-3 py-2 bg-slate-950 border-t border-slate-900'}`}>
            <input
              ref={inputRef}
              aria-label="Your action or dialogue"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isLoading}
              placeholder={
                inputMode === 'ooc'
                  ? `Ask the GM an out-of-character question or clarification [OOC]...`
                  : skillFocus
                  ? `State how you attempt your ${SKILLS_LIST.find(s=>s.id===skillFocus)?.name}...`
                  : `Act or speak ("in quotes") as ${character.name}...`
              }
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800/80 rounded focus:outline-none focus:border-amber-500 text-sm font-medium text-slate-200 placeholder-slate-500 disabled:opacity-40 transition-opacity"
            />
            
            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              className="px-5 py-2.5 rounded bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-md shadow-amber-500/5 flex items-center gap-1.5"
            >
              <span>Commit</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>

        </form>
        )}

        {/* AdSense banner under the input (free engine only; only on active chronicle screens) */}
        {showAdSidebar && displayAdsEnabled && ADSENSE_SLOTS.inline && history.length > 0 && (
          <div className="w-full bg-slate-950 border-t border-slate-900 py-1.5 flex flex-col items-center justify-center gap-1 select-none shrink-0">
            <span className="text-[8px] uppercase tracking-widest text-slate-600 font-bold">Advertisement</span>
            <div className="w-full max-w-[728px] min-h-[90px] overflow-hidden">
              <AdSlot slot={ADSENSE_SLOTS.inline} format="horizontal" style={{ height: 90 }} />
            </div>
          </div>
        )}

      </div>

      {/* ----------------- AD BANNER SIDEBAR (Free engine only, turned off for subscribers) ----------------- */}
      {showAdSidebar && isDesktopLayout && displayAdsEnabled && ADSENSE_SLOTS.sidebar && history.length > 0 && (
        <div className="w-[176px] border-l border-slate-900 bg-slate-950/80 p-2 flex flex-col items-center justify-start shrink-0 h-full">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2 mt-2">Advertisement</span>
          <div className="w-[160px] min-h-[600px] overflow-hidden">
            <AdSlot slot={ADSENSE_SLOTS.sidebar} format="vertical" style={{ width: 160, height: 600 }} />
          </div>
          <p className="text-[8px] text-slate-600 mt-2 text-center leading-normal px-1">
            Ads help pay for Shattered Saga's AI storytellers. Subscribers play ad-free.
          </p>
        </div>
      )}

      {/* ----------------- RIGHT PANEL (Adventure Journal) ----------------- */}
      {isJournalOpen && (
        // On a phone it covers the screen like the gear panel; placed below the story, it opened out of sight.
        <div className={`shrink-0 border-slate-900 p-4 flex flex-col overflow-hidden ${isDesktopLayout ? 'w-64 lg:w-72 border-l h-full bg-slate-900/25' : 'absolute inset-0 z-40 bg-slate-950'}`}>
          <h3 className="text-2xs uppercase tracking-widest text-slate-500 font-bold border-b border-slate-900 pb-2 mb-3 flex flex-wrap items-center justify-between gap-1.5">
            <span className="shrink-0">Journal</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const payload = {
                    exportedAt: new Date().toISOString(),
                    adventureId: activeAdventureId,
                    currentLocation: activeRoom,
                    character: {
                      name: character.name,
                      stats: character.stats,
                      skills: character.skills,
                      companions: character.companions,
                      inventory: character.inventory,
                      equipment: character.equipment,
                      progression: character.progression,
                    },
                    journal,
                    debugLog,
                    history,
                  };
                  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${(character.name || 'hero').replace(/\s+/g, '_')}_${activeAdventureId || 'saga'}_debug.json`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                }}
                disabled={history.length === 0}
                className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-850 hover:border-sky-500/40 text-sky-400 hover:text-sky-300 text-5xs font-bold uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                title="Download raw GM replies, tags, rolls, and state as JSON for debugging"
              >
                Debug JSON
              </button>
              <button
                type="button"
                onClick={() => printAdventureLog(character, history)}
                disabled={history.length === 0}
                className="px-2 py-0.5 rounded bg-slate-950 border border-slate-850 hover:border-amber-500/40 text-amber-450 hover:text-amber-400 text-5xs font-bold uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1"
                title="Print full adventure story log to PDF"
              >
                <span>Print</span>
                <span>📄</span>
              </button>
              {!isDesktopLayout && (
                <button type="button" aria-label="Close journal" onClick={() => setIsJournalOpen(false)}
                  className="ml-2 min-w-10 min-h-10 rounded bg-slate-900 border border-slate-800 text-slate-300 text-sm cursor-pointer">✕</button>
              )}
            </div>
          </h3>

          <div className="flex-1 overflow-y-auto space-y-5 custom-scrollbar pr-1 pb-4">
            
            <div className="space-y-1">
              <h4 className="text-3xs uppercase font-bold text-amber-505">The Story So Far</h4>
              {stripJournalTags(journal.storySoFar) ? (
                <p className="text-xs text-slate-350 leading-relaxed italic">
                  "{stripJournalTags(journal.storySoFar)}"
                </p>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  A new legend is waiting to be written. The chronicle is blank.
                </p>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-900/60">
              <h4 className="text-3xs uppercase font-bold text-amber-505">Recent Chronicles</h4>
              {journal.recentTurns.length === 0 ? (
                <p className="text-xs text-slate-550 italic">No turns completed yet.</p>
              ) : (
                <ul className="space-y-2">
                  {journal.recentTurns.map((turn, idx) => (
                    <li key={idx} className="text-xs p-2 rounded bg-slate-950/40 border border-slate-900/50 text-slate-400 font-medium">
                      ⚔️ "{stripJournalTags(turn)}"
                    </li>
                  ))}
                </ul>
              )}
            </div>

          </div>

          <div className="border-t border-slate-900 pt-3 text-3xs text-slate-550 text-center">
            Journal auto-summarizes every 5 user actions.
          </div>
        </div>
      )}


      {/* ----------------- MILESTONE LEVEL UP SCREEN OVERLAY ----------------- */}
      {isUpgradeScreenVisible && showMilestoneModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg border-2 border-emerald-500 bg-slate-900 p-6 shadow-2xl shadow-emerald-500/20 text-left relative animate-scaleUp">
            
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            
            <h2 className="text-2xl font-extrabold text-emerald-400 mb-1 font-serif tracking-wide text-center uppercase">
              {isReplayedQuest ? 'Quest Replayed' : 'Chronicle Milestone Achieved!'}
            </h2>
            {!isReplayedQuest && <p className="text-amber-300 text-xs font-extrabold uppercase tracking-widest text-center mb-1">
              ⭐ Level Up! Level {character.stats.level} → Level {(character.stats.level || 1) + 1}
            </p>}
            <p className="text-slate-350 text-xs font-semibold text-center mb-5">
              {isReplayedQuest
                ? 'You earned this quest\'s level and rewards the first time, so a replay is for the story alone.'
                : 'You completed the adventure. Your growth is now awarded as engine-tracked points and rewards.'}
            </p>
            {(character.progression?.pendingRewardChoices || []).length > 0 && (
              <div className="mb-4 p-3 rounded bg-amber-950/35 border border-amber-500/40 text-xs text-amber-200 text-center">
                <strong className="text-amber-300 uppercase tracking-wider">Special Story Reward Unlocked:</strong>{' '}
                You have {character.progression.pendingRewardChoices.length} signature reward choice{character.progression.pendingRewardChoices.length > 1 ? 's' : ''} ready to claim on the continent map or your Hero sheet!
              </div>
            )}

            <div className="space-y-4">
              {/* Milestone Rewards */}
              {!isReplayedQuest && <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-1">
                <h4 className="text-3xs uppercase font-bold text-slate-500">Guaranteed Rewards</h4>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="rounded bg-emerald-950/40 border border-emerald-700/30 p-2 text-center">
                    <div className="text-lg font-black text-emerald-300">+{milestoneRewards.skillPoints}</div>
                    <div className="text-4xs uppercase text-slate-400 font-bold">Skill Points</div>
                  </div>
                  <div className="rounded bg-amber-955/35 border border-amber-700/30 p-2 text-center">
                    <div className="text-lg font-black text-amber-300">+{milestoneRewards.availableTrainings ?? milestoneRewards.trainingSlots}</div>
                    <div className="text-4xs uppercase text-slate-400 font-bold">Downtime Training</div>
                  </div>
                  <div className="rounded bg-slate-900 border border-slate-800 p-2 text-center">
                    <div className="text-lg font-black text-slate-200">+{formatCoin(milestoneRewards.baseCurrencyCp)}</div>
                    <div className="text-4xs uppercase text-slate-400 font-bold">Coin</div>
                  </div>
                </div>
                <p className="text-3xs text-slate-500 mt-2">
                  Most tested skill: <span className="text-emerald-400 font-bold">{mostUsedSkillName}</span>. Skill ranks now use spendable points; raising a rank costs current rank + 1.
                </p>
              </div>}

              {/* Optional Portrait Refinement */}
              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-3">
                <h4 className="text-3xs uppercase font-bold text-slate-505 font-serif tracking-wider">Update Portrait</h4>
                <div className="flex gap-3 items-center">
                  <div className="relative w-16 h-16 rounded border border-slate-800 bg-slate-900 overflow-hidden flex-shrink-0">
                    {character.portraitUrl ? (
                      <img
                        src={character.portraitUrl}
                        alt="Portrait Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500 font-serif text-xs">?</div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <input
                      type="file"
                      ref={levelUpFileRef}
                      onChange={handleUploadLevelUpPortrait}
                      className="hidden"
                      accept="image/*"
                    />
                    <button
                      type="button"
                      onClick={() => levelUpFileRef.current?.click()}
                      className="w-full py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-amber-450 hover:text-amber-400 text-4xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-center"
                    >
                      Upload Portrait
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsGalleryOpen(true)}
                      className="w-full py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-amber-450 hover:text-amber-400 text-4xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-center"
                    >
                      Preset Gallery
                    </button>
                  </div>
                </div>
                <p className="text-4xs text-slate-550 leading-normal">
                  You can upload a custom image or select a new pre-generated character portrait from our library.
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-center border-t border-slate-850 pt-4">
              <button
                type="button"
                onClick={() => {
                  executeMilestoneUpgrades();
                }}
                className="px-6 py-3 rounded text-xs font-bold bg-emerald-500 text-slate-950 uppercase tracking-widest hover:brightness-110 active:scale-95 cursor-pointer shadow-lg hover:shadow-emerald-500/10 transition-all"
              >
                Conclude Milestone
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Preset Portrait Gallery Modal */}
      {isGalleryOpen && (() => {
        const filteredPresets = PRESET_METADATA.filter(p => {
          const matchGender = galleryGenderFilter === 'All' || p.gender.toLowerCase() === galleryGenderFilter.toLowerCase();
          const matchAge = galleryAgeFilter === 'All' || p.age.toLowerCase() === galleryAgeFilter.toLowerCase();
          return matchGender && matchAge;
        });

        return (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 overflow-y-auto">
            <div className="w-full max-w-4xl rounded-lg border-2 border-amber-500 bg-slate-900 p-6 shadow-2xl shadow-amber-500/20 text-left relative flex flex-col h-[85vh] max-h-[750px] animate-scaleUp">
              
              {/* Header border */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600" />
              
              <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-2">
                <h2 className="text-xl font-bold text-amber-400 font-serif tracking-wide">
                  PRESET PORTRAIT LIBRARY
                </h2>
                <button
                  type="button"
                  onClick={() => setIsGalleryOpen(false)}
                  className="text-slate-450 hover:text-rose-450 text-sm font-bold uppercase cursor-pointer"
                >
                  Close ✕
                </button>
              </div>

              {/* Filters Bar */}
              <div className="flex flex-wrap gap-4 items-center justify-between border-b border-slate-800/60 pb-3 mb-4 bg-slate-950/40 p-2.5 rounded">
                <div className="flex items-center gap-4">
                  {/* Gender Filter */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Gender:</span>
                    <select
                      aria-label="Portrait gender"
                      value={galleryGenderFilter}
                      onChange={(e) => {
                        setGalleryGenderFilter(e.target.value);
                      }}
                      className="px-2 py-1 bg-slate-950 border border-slate-850 rounded text-slate-200 text-xs font-semibold focus:outline-none focus:border-amber-500"
                    >
                      <option value="All" className="bg-slate-900 text-slate-200">All Genders</option>
                      <option value="Male" className="bg-slate-900 text-slate-200">Male</option>
                      <option value="Female" className="bg-slate-900 text-slate-200">Female</option>
                      <option value="Other" className="bg-slate-900 text-slate-200">Other / Non-binary</option>
                    </select>
                  </div>
                  {/* Age Filter */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Age:</span>
                    <select
                      aria-label="Portrait age"
                      value={galleryAgeFilter}
                      onChange={(e) => {
                        setGalleryAgeFilter(e.target.value);
                      }}
                      className="px-2 py-1 bg-slate-950 border border-slate-850 rounded text-slate-200 text-xs font-semibold focus:outline-none focus:border-amber-500"
                    >
                      <option value="All" className="bg-slate-900 text-slate-200">All Ages</option>
                      <option value="youth" className="bg-slate-900 text-slate-200">Youthful</option>
                      <option value="middle" className="bg-slate-900 text-slate-200">Middle Age</option>
                      <option value="elder" className="bg-slate-900 text-slate-200">Elder</option>
                    </select>
                  </div>
                </div>
                
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                  {filteredPresets.length} Portraits Found
                </div>
              </div>

              {/* Grid display of portraits */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-2 flex flex-wrap gap-3 pb-4">
                {filteredPresets.map((preset) => {
                  return (
                    <button
                      key={preset.index}
                      type="button"
                      onClick={() => handleSelectPreset(preset.index)}
                      className={`aspect-square relative rounded border border-slate-800 bg-slate-950 overflow-hidden hover:border-amber-500 group transition-all cursor-pointer block ${isDesktopLayout ? 'w-[calc((100%-8*12px)/9)]' : 'w-[calc((100%-3*12px)/4)]'}`}
                    >
                      <img
                        src={preset.path}
                        alt={`Preset ${preset.index}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-black/60 p-0.5 text-center text-[8px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        Preset {preset.index}
                      </div>
                    </button>
                  );
                })}
                {filteredPresets.length === 0 && (
                  <div className="col-span-full py-12 text-center text-slate-550 font-serif text-sm">
                    No presets match the selected filters.
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* ----------------- SLIDE-OUT EQUIPMENT DRAWER ----------------- */}
      {isEquipmentOpen && (
        <div
          onClick={() => setIsEquipmentOpen(false)}
          className="absolute inset-0 z-38 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      <div
        aria-hidden={!isEquipmentOpen}
        className={`absolute top-0 right-0 z-40 h-full w-80 sm:w-96 border-l border-slate-900 bg-slate-950/95 backdrop-blur-md shadow-2xl transition-transform duration-300 flex flex-col p-4 ${
          isEquipmentOpen ? 'translate-x-0 visible pointer-events-auto' : 'translate-x-full invisible pointer-events-none hidden'
        }`}
      >
        <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
          <h3 className="text-xs uppercase tracking-widest text-amber-400 font-extrabold flex items-center gap-1.5 font-serif">
            <span>🎒 Character Gear & Pack</span>
          </h3>
          <button
            type="button"
            aria-label="Close inventory and gear"
            onClick={() => setIsEquipmentOpen(false)}
            className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Section 1: Carrying Capacity Gauges */}
        {(() => {
          const enc = calculateWeightAndVolume(character);
          return (
            <div className="space-y-3 bg-slate-900/40 p-3 rounded border border-slate-900/80 mb-4 flex-shrink-0">
              {/* Weight Bar */}
              <div>
                <div className="flex justify-between items-center text-3xs font-bold uppercase text-slate-400 mb-1">
                  <span>Carried Weight</span>
                  <span className={enc.isOverloaded ? "text-rose-400 font-extrabold animate-pulse" : (enc.isSlowed ? "text-amber-500 font-bold" : "text-amber-400")}>
                    {enc.totalWeight} / {enc.maxWeight} lbs ({enc.weightRatio}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded bg-slate-950 border border-slate-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      enc.isOverloaded ? 'bg-rose-600' : (enc.isSlowed ? 'bg-amber-600' : 'bg-emerald-600')
                    }`}
                    style={{ width: `${Math.min(100, enc.weightRatio)}%` }}
                  />
                </div>
              </div>

              {/* Volume Bar */}
              <div>
                <div className="flex justify-between items-center text-3xs font-bold uppercase text-slate-400 mb-1">
                  <span>Backpack Volume</span>
                  <span className={enc.volumeRatio > 100 ? "text-rose-400 font-extrabold animate-pulse" : "text-amber-450"}>
                    {enc.totalVolume} / {enc.maxVolume} L ({enc.volumeRatio}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded bg-slate-950 border border-slate-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      enc.volumeRatio > 100 ? 'bg-rose-600' : (enc.volumeRatio > 75 ? 'bg-amber-600' : 'bg-indigo-600')
                    }`}
                    style={{ width: `${Math.min(100, enc.volumeRatio)}%` }}
                  />
                </div>
              </div>

              {/* Status Banner */}
              {enc.isEncumbered && (
                <div className={`p-2 rounded border text-3xs font-semibold ${
                  enc.isOverloaded 
                    ? 'bg-rose-950/20 border-rose-500/30 text-rose-400' 
                    : (enc.isSlowed ? 'bg-amber-950/20 border-amber-500/30 text-amber-400' : 'bg-yellow-950/15 border-yellow-500/20 text-yellow-450')
                }`}>
                  <div className="font-bold uppercase mb-0.5">
                    ⚠️ {enc.isOverloaded ? 'Overloaded' : (enc.isSlowed ? 'Slowed' : 'Encumbered')} Load
                  </div>
                  <p className="leading-relaxed text-slate-400">
                    {enc.isOverloaded 
                      ? 'Cannot move easily. Risks collapse. Physical actions require Vigor check and consume double fatigue.' 
                      : `Suffer a ${enc.penaltyPercentage}% speed penalty and -${Math.abs(enc.rollModifier)} to physical checks.`}
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Section 2: Equipment Paper-Doll Slots */}
        <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar space-y-4 pr-1 pb-4">
          <div>
            <h4 className="text-3xs uppercase tracking-widest text-slate-500 font-bold mb-2">Equipped Slots</h4>
            
            <div className="grid grid-cols-2 gap-2 text-2xs">
              {/* Head / Neck */}
              {(() => {
                const renderSlot = (slotId, label, icon) => {
                  const itemName = character.equipment?.[slotId];
                  return (
                    <div 
                      key={slotId}
                      className={`p-2 rounded border bg-slate-950/60 flex flex-col justify-between transition-all group relative cursor-pointer ${
                        itemName 
                          ? 'border-amber-500/30 hover:border-amber-500/50 hover:bg-slate-900/40' 
                          : 'border-slate-900 hover:border-slate-800 hover:bg-slate-900/25'
                      }`}
                      onClick={() => {
                        if (itemName) onUnequipItem(slotId);
                      }}
                      title={itemName ? "Click to unequip" : "No item equipped. To equip, choose an item from Backpack Contents below."}
                    >
                      <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase tracking-wider font-bold select-none">
                        <span>{label}</span>
                        <span>{icon}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between min-h-[16px]">
                        <span className={`text-3xs font-bold truncate ${itemName ? 'text-amber-400' : 'text-slate-655 italic'}`}>
                          {itemName || 'Empty'}
                        </span>
                        {itemName && (
                          <span className="text-[9px] text-slate-550 group-hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity font-extrabold uppercase ml-1 flex-shrink-0">
                            ✖
                          </span>
                        )}
                      </div>
                    </div>
                  );
                };

                const leftHipHasSheath = character.equipment?.hip_left === 'Weapon Sheath';
                const rightHipHasSheath = character.equipment?.hip_right === 'Weapon Sheath';

                return (
                  <>
                    {renderSlot('head', 'Head / Helm', '🪖')}
                    {renderSlot('neck', 'Neck / Amulet', '📿')}
                    {renderSlot('body', 'Body / Armor', '🛡️')}
                    {renderSlot('legs', 'Legs / Pants', '👖')}
                    {renderSlot('feet', 'Feet / Boots', '🥾')}
                    {renderSlot('hands', 'Hands / Gloves', '🧤')}
                    {renderSlot('hand_right', 'Right Hand', '⚔️')}
                    {renderSlot('hand_left', 'Left Hand', '🛡️')}
                    {renderSlot('ring_left', 'Left Ring', '💍')}
                    {renderSlot('ring_right', 'Right Ring', '💍')}
                    {renderSlot('backpack', 'Backpack Slot', '🎒')}
                    {renderSlot('hip_left', 'Left Hip Gear', '🎒')}
                    {renderSlot('hip_right', 'Right Hip Gear', '🎒')}
                    
                    {leftHipHasSheath && renderSlot('hip_left_sheathed', 'Left Sheath Weapon', '🗡️')}
                    {rightHipHasSheath && renderSlot('hip_right_sheathed', 'Right Sheath Weapon', '🗡️')}
                  </>
                );
              })()}
            </div>
            {(() => {
              const dual = getDualWield(character.equipment);
              if (!dual) return null;
              const main = getDualWieldPenalty(dual.main, 'main');
              const off = getDualWieldPenalty(dual.off, 'off');
              return (
                <p className="mt-2 text-[10px] text-amber-300/90 leading-snug">
                  ⚔️ Dual wielding: each melee attack strikes twice. Main hand {main.hit} to hit{main.damage ? ` and ${main.damage} damage` : ''};
                  off hand {off.hit} to hit{off.damage ? ` and ${off.damage} damage` : ''}. Lighter weapons cost less. You can parry with the main hand (no shield block).
                </p>
              );
            })()}
            <CombatStatsPanel character={character} />
          </div>

          {/* Section 3: Backpack Inventory */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className="text-3xs uppercase tracking-widest text-slate-500 font-bold">Backpack Contents</h4>
              <span className="flex items-center gap-2">
                {onPickUpRocks && !activeEnemy && (
                  <button
                    type="button"
                    onClick={() => onPickUpRocks()}
                    disabled={isLoading}
                    title="Pick up rocks to throw (free, up to 6). Not during a fight."
                    className="text-[10px] px-1.5 py-0.5 rounded border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600 cursor-pointer"
                  >
                    🪨 Pick up rocks
                  </button>
                )}
                <span className="text-[10px] text-slate-500 font-bold">
                  {character.inventory?.length || 0} Items
                </span>
              </span>
            </div>

            {(!character.inventory || character.inventory.length === 0) ? (
              <div className="text-3xs text-slate-600 italic py-4 text-center border border-dashed border-slate-900 rounded bg-slate-950/20">
                Your pack is empty.
              </div>
            ) : (
              <ul className="space-y-1.5">
                {character.inventory.map((item, idx) => {
                  const details = getItemDetails(item);
                  const isEquipped = Object.values(character.equipment || {}).includes(item);
                  
                  // Usable checks
                  const nameLower = item.toLowerCase();
                  const isRations = nameLower.includes('rations');
                  const isBandage = nameLower.includes('bandage');
                  const isHealerKit = nameLower.includes("healer's kit") || nameLower.includes("healer's satchel");
                  const isHerb = nameLower.includes('herb') || nameLower.includes('poultice');
                  const isPotion = nameLower.includes('potion') || nameLower.includes('elixir') || nameLower.includes('flask') || nameLower.includes('vial') || nameLower.includes('brew');
                  const isUsable = !isThrowOnly(item) && (isBandage || isHealerKit || isHerb || isPotion);

                  const leftHipHasSheath = character.equipment?.hip_left === 'Weapon Sheath';
                  const rightHipHasSheath = character.equipment?.hip_right === 'Weapon Sheath';

                  return (
                    <li 
                      key={idx} 
                      className={`p-2 rounded border bg-slate-900/30 flex flex-col relative transition-all ${
                        isEquipped ? 'border-amber-500/20 bg-amber-500/5' : 'border-slate-900/60'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="flex items-center gap-1.5 text-2xs font-semibold text-slate-300 truncate" title={item}>
                          <span className="truncate">{item}</span>
                          <button
                            type="button"
                            onClick={() => setOpenItemInfo(openItemInfo === `pack-${idx}` ? null : `pack-${idx}`)}
                            aria-label={`About ${item}`}
                            title={details.properties || details.desc || describeGear(item) || 'Standard adventuring gear.'}
                            className="tap-area w-4 h-4 rounded-full bg-slate-900 border border-slate-700 hover:border-amber-400 text-[9px] font-bold text-slate-400 hover:text-amber-300 flex items-center justify-center flex-shrink-0 cursor-pointer"
                          >
                            ?
                          </button>
                        </span>
                        <span className="text-[10px] text-slate-555 flex-shrink-0 font-medium">
                          {details.weight} lbs / {details.volume} L
                        </span>
                      </div>
                      {openItemInfo === `pack-${idx}` && (
                        <span className="text-[10px] text-sky-300/90 bg-slate-950/80 border border-slate-800 rounded px-2 py-1 leading-snug mt-1">
                          {details.properties || details.desc || describeGear(item) || 'Standard adventuring gear.'}
                        </span>
                      )}

                      <div className="flex justify-between items-center mt-1.5 border-t border-slate-950 pt-1.5">
                        <span className="text-[10px] text-slate-500 font-semibold select-none">
                          {isEquipped ? 'Equipped' : (details.slot ? `Slot: ${details.slot.toUpperCase()}` : 'Storage')}
                        </span>
                        <div className="flex gap-1.5 items-center">
                          {/* Equip button with sub-dropdown options */}
                          {details.slot && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeItemMenu === idx) {
                                    setActiveItemMenu(null);
                                  } else {
                                    setActiveItemMenu(idx);
                                  }
                                }}
                                className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-800 text-3xs font-extrabold uppercase transition-all cursor-pointer flex items-center gap-0.5"
                              >
                                <span>Equip</span>
                                <span className="text-[8px]">▼</span>
                              </button>
                              
                              {activeItemMenu === idx && (
                                <div className="absolute right-0 bottom-6 z-50 min-w-[120px] rounded bg-slate-900 border border-slate-800 shadow-2xl p-1 flex flex-col gap-0.5 text-left select-none">
                                  {(() => {
                                    const slots = [];
                                    if (details.slot === 'hand') {
                                      if (needsBothHands(item)) {
                                        slots.push({ id: 'hand_right', label: 'Both Hands ⚔️' });
                                      } else {
                                        slots.push({ id: 'hand_right', label: 'Right Hand ⚔️' });
                                        slots.push({ id: 'hand_left', label: 'Left Hand 🛡️' });
                                      }
                                      if (leftHipHasSheath && (details.subslot === 'small' || details.subslot === 'medium')) {
                                        slots.push({ id: 'hip_left_sheathed', label: 'Sheath Left 🗡️' });
                                      }
                                      if (rightHipHasSheath && (details.subslot === 'small' || details.subslot === 'medium')) {
                                        slots.push({ id: 'hip_right_sheathed', label: 'Sheath Right 🗡️' });
                                      }
                                    } else if (details.slot === 'ring') {
                                      slots.push({ id: 'ring_left', label: 'Left Ring 💍' });
                                      slots.push({ id: 'ring_right', label: 'Right Ring 💍' });
                                    } else if (details.slot === 'hip') {
                                      slots.push({ id: 'hip_left', label: 'Left Hip 🎒' });
                                      slots.push({ id: 'hip_right', label: 'Right Hip 🎒' });
                                    } else {
                                      slots.push({ id: details.slot, label: `Equip ${details.slot.toUpperCase()}` });
                                    }

                                    return slots.map(sl => (
                                      <button
                                        key={sl.id}
                                        type="button"
                                        onClick={() => {
                                          onEquipItem(item, sl.id);
                                          setActiveItemMenu(null);
                                        }}
                                        className="px-2 py-1 text-left hover:bg-slate-850 hover:text-amber-400 rounded text-3xs font-semibold cursor-pointer"
                                      >
                                        {sl.label}
                                      </button>
                                    ));
                                  })()}
                                </div>
                              )}
                            </div>
                          )}

                          {isRiteItem(item) && canPerformRite && (
                            <button
                              type="button"
                              onClick={() => {
                                handlePerformRite();
                                setActiveItemMenu(null);
                              }}
                              disabled={isLoading || enemyAttacksQueue.length > 0}
                              className="px-1.5 py-0.5 rounded bg-violet-950 text-violet-300 border border-violet-500/30 hover:bg-violet-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40"
                            >
                              Perform
                            </button>
                          )}

                          {isStarfallBowstring(item) && (
                            <button
                              type="button"
                              onClick={() => {
                                handleInstallBowstring();
                                setActiveItemMenu(null);
                              }}
                              disabled={isLoading || enemyAttacksQueue.length > 0}
                              className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/30 hover:bg-sky-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40"
                            >
                              Install
                            </button>
                          )}

                          {isUsable && (
                            <button
                              type="button"
                              onClick={() => {
                                onUseInventoryItem(item, settings.sandboxMode ? '' : settings.keys[activeGm.id], settings.sandboxMode);
                                setActiveItemMenu(null);
                              }}
                              disabled={isLoading || enemyAttacksQueue.length > 0}
                              className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40"
                            >
                              Use
                            </button>
                          )}

                          {isRations && (character.daysWithoutFood > 0 || (character.stats.fatigue !== undefined && character.stats.fatigue < character.stats.maxFatigue)) && (
                            <button
                              type="button"
                              onClick={() => {
                                onEatRation();
                                setActiveItemMenu(null);
                              }}
                              disabled={isLoading || enemyAttacksQueue.length > 0}
                              className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-900 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40"
                            >
                              Eat
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onDropItem(item);
                              setActiveItemMenu(null);
                            }}
                            disabled={isLoading}
                            className="px-1.5 py-0.5 rounded bg-rose-955/20 hover:bg-rose-900/30 text-rose-400 border border-rose-500/20 text-3xs font-extrabold uppercase transition-all cursor-pointer disabled:opacity-40"
                          >
                            Drop
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {isGmPickerOpen && onSwapGm && (
        <GmPickerModal
          activeGmId={activeGm.id}
          balance={signedIn ? energyBalance : null}
          isByok={settings?.engineTier === 'byok'}
          onSelect={onSwapGm}
          onClose={() => setIsGmPickerOpen(false)}
        />
      )}

      {/* Death: blocks all play until the player chooses how to return. */}
      <ResurrectionModal
        pendingResurrection={pendingResurrection}
        character={character}
        onConfirm={completeResurrection}
      />

      {/* Companion Recruitment Info & Confirm Modal */}
      {recruitModalComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-emerald-500/50 bg-slate-950 p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-serif text-lg font-extrabold text-amber-300 flex items-center gap-2">
                  <span>{recruitModalComp.icon}</span>
                  <span>Recruit {recruitModalComp.name}</span>
                </h3>
                <p className="text-3xs uppercase tracking-widest text-emerald-400 font-bold mt-0.5">
                  {recruitModalComp.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecruitModalComp(null)}
                className="text-slate-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{recruitModalComp.desc}</p>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2 text-xs text-slate-300">
              <p className="text-3xs uppercase tracking-wider font-bold text-amber-400">How Companions Help</p>
              <p className="text-slate-300 leading-relaxed">
                Companions <strong>assist you</strong> rather than acting or fighting independently — they don&apos;t take separate turns, attack on their own, or take damage.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-200">
                <li><strong>+1 bonus</strong> on <strong>all skill rolls</strong> while traveling with you.</li>
                <li><strong>+1 extra skill die (+1d2)</strong> on their specialty skills: <span className="text-emerald-300 font-semibold">{recruitModalComp.skills.map(getSkillLabel).join(', ')}</span>.</li>
                <li>Campfire / shelter rest duties, plus a permanent parting relic when the adventure ends.</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRecruitModalComp(null)}
                className="px-4 py-2 rounded bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Not Yet
              </button>
              <button
                type="button"
                onClick={() => {
                  onRecruitCompanion?.(recruitModalComp.id);
                  setRecruitModalComp(null);
                }}
                className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider cursor-pointer shadow"
              >
                Recruit {shortName(recruitModalComp.name)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Campfire Interlude & Companion Rest Duties */}
      <CampfireModal
        character={character}
        location={activeRoom}
        isOpen={isCampfireOpen}
        onClose={() => setIsCampfireOpen(false)}
        onConfirmRest={(companionDutyId) => {
          setIsCampfireOpen(false);
          onRest(companionDutyId);
        }}
      />

      {/* Onboarding Help & Rules Modal */}
      {isHelpOpen && (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in font-sans">
          <div className="w-full max-w-3xl bg-slate-950 border border-amber-900/35 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            
            {/* Modal Header */}
            <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold font-serif text-amber-400 tracking-wider flex items-center gap-2">
                  <span>📜 Chronicles of the Shattered Saga: Rulebook</span>
                </h3>
                <p className="text-3xs text-slate-400 uppercase tracking-widest mt-0.5">
                  Understand attributes, skill tests, combat maneuvers, and survival states.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold p-1 bg-slate-800 rounded cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-300 text-2xs leading-relaxed bg-slate-950/90 custom-scrollbar">
              
              {/* Section 1: The Rolling Mechanic */}
              <section className="space-y-2 border-b border-slate-900 pb-4">
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-serif">1. Opposed Skill & Attribute Checks</h4>
                <p>
                  Every challenge in Shattered Saga is resolved using a <strong>Step-Die Dice Rolling Formula</strong>:
                </p>
                <div className="bg-slate-900 border border-slate-850 p-3 rounded-lg text-center font-mono text-3xs text-amber-400 select-all">
                  Check Roll = [Primary Attribute Die] + [Secondary Attribute Die] + [Skill Focus Ranks] + [Modifiers]
                </div>
                <ul className="list-disc pl-5 space-y-1 mt-2 text-slate-400">
                  <li><strong>Attributes</strong> dictate the die size (e.g. Score 1 = d4, Score 2 = d6, Score 3 = d8, Score 4 = d10, Score 5 = d12, Score 6+ = d20).</li>
                  <li><strong>Skill Focus</strong> adds flat bonuses (e.g. +1 for Novice rank, up to +5 for Legendary rank).</li>
                  <li>Your roll is compared directly to the challenge difficulty or opponent roll. A positive margin represents a <strong>Success</strong>, while a negative margin results in a <strong>Failure</strong> or <strong>Complication</strong>.</li>
                </ul>
              </section>

              {/* Section 2: Combat & Armor Soak */}
              <section className="space-y-2 border-b border-slate-900 pb-4">
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-serif">2. Combat Resolution &amp; Defense</h4>
                <p>
                  When enemies attack, they place actions in the <strong>🛡️ Defense Required</strong> queue. You must react before you can perform another narrative turn:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                  <li><strong>Acrobatics (Dodge)</strong>: Uses Coordination + Vigor. Avoids all damage on success. Heavy armor applies penalties (Medium: -1, Heavy: -2).</li>
                  <li><strong>Blocking (Block)</strong>: Uses Power + Coordination. Requires a weapon or shield to be equipped.</li>
                  <li><strong>Damage Mitigation (Soak)</strong>: If an attack hits, your equipped armor rolls to absorb raw damage:
                    <ul className="list-circle pl-5 mt-1 space-y-0.5 text-slate-450">
                      <li>Light Armor: Soaks 1d3 damage.</li>
                      <li>Medium Armor: Soaks 1d4 damage.</li>
                      <li>Heavy Armor: Soaks 1d6 damage.</li>
                    </ul>
                  </li>
                </ul>
              </section>

              {/* Section 3: Fatigue, Food, & Survival */}
              <section className="space-y-2 border-b border-slate-900 pb-4">
                <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider font-serif">3. Survival, Fatigue, & Starvation</h4>
                <p>
                  Time flows dynamically. Travel and stressful actions burn calories and drain your stamina:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
                  <li><strong>Starvation</strong>: If you go past midnight without eating Rations, your hunger rises. Each starving day applies a cumulative <strong>-1 penalty</strong> to all check rolls. Eating a Ration cleanses hunger instantly.</li>
                  <li><strong>Exhaustion</strong>: Stamina points (SP) represent your energy. Letting your fatigue drop below 0 triggers Exhaustion, applying a severe penalty: <strong>-2 penalty per negative SP tier</strong>.</li>
                  <li><strong>Recovery</strong>: Eat rations to recover fatigue, or choose the "Rest" downtime option at taverns/campfires between adventures.</li>
                </ul>
              </section>

              {/* Section 4: Dynamic NPC Memory */}
              <section className="space-y-2">
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-serif">4. The Living World & NPC Memory</h4>
                <p>
                  The AI Game Master acts as a storyteller and holds structural memories of your character:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                  <li>NPCs remember your honesty, threats, and deals. Their trust and fear parameters are injected into GMs prompts to alter dialog and quest outcomes.</li>
                  <li>Items dropped on the ground remain in that specific room. At the end of the adventure, the village guards salvage what was left behind and place it in your persistent <strong>Stronghold Chest</strong>.</li>
                </ul>
              </section>

            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-900 border-t border-slate-800 px-6 py-4 flex justify-end">
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 border border-amber-550 text-slate-950 font-bold text-3xs font-extrabold uppercase tracking-wider rounded transition-colors cursor-pointer shadow-md"
              >
                Close Rulebook
              </button>
            </div>
            
          </div>
        </div>
      )}

      {/* ----------------- FLASHING ROLEPLAY MODIFIER TOAST/BANNER ----------------- */}
      {activeRoleplayToast && (
        <aside
          aria-label="Roleplay Modifier Banner"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92%] sm:w-auto px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md flex items-center gap-3 transition-all animate-bounceOnce ${
            activeRoleplayToast.amount > 0
              ? 'bg-gradient-to-r from-amber-950/95 via-slate-950/95 to-emerald-950/95 border-amber-400/80 shadow-amber-500/20 text-amber-200'
              : 'bg-gradient-to-r from-rose-950/95 via-slate-950/95 to-amber-950/95 border-rose-500/80 shadow-rose-500/20 text-rose-200'
          }`}
        >
          <div className="text-2xl flex-shrink-0 animate-pulse">
            {activeRoleplayToast.amount > 0 ? '🌟' : '⚠️'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-serif font-black text-xs uppercase tracking-wider">
                {activeRoleplayToast.amount > 0 ? 'In-Character Commendation' : 'Out-of-Character Hesitation'}
              </span>
              <span className={`px-1.5 py-0.5 rounded text-4xs font-mono font-black uppercase tracking-wider ${
                activeRoleplayToast.amount > 0
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-rose-500 text-white'
              }`}>
                {activeRoleplayToast.amount > 0 ? `+${activeRoleplayToast.amount} Roll Bonus` : `${activeRoleplayToast.amount} Roll Penalty`}
              </span>
            </div>
            <p className="text-2xs text-slate-300 mt-0.5 leading-snug">
              {activeRoleplayToast.amount > 0
                ? 'The GM favored your vivid portrayal! +1 bonus granted to your next action roll.'
                : 'The GM noted out-of-character hesitation or meta-friction. -1 penalty applied to your next action roll.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoleplayToast(null)}
            aria-label="Dismiss Roleplay Toast"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer flex-shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </aside>
      )}

      {/* ----------------- SLIDE-OUT ACTION & DICE ROLL LOG DRAWER ----------------- */}
      {isDiceLogOpen && (
        <div
          onClick={() => setIsDiceLogOpen(false)}
          className="absolute inset-0 z-38 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      <div
        aria-hidden={!isDiceLogOpen}
        className={`absolute top-0 right-0 z-40 h-full w-80 sm:w-[440px] md:w-[480px] border-l border-slate-850 bg-slate-950/95 backdrop-blur-md shadow-2xl transition-transform duration-300 flex flex-col p-4 ${
          isDiceLogOpen ? 'translate-x-0 visible pointer-events-auto' : 'translate-x-full invisible pointer-events-none hidden'
        }`}
      >
        <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-base">🎲</span>
            <div>
              <h3 className="text-xs uppercase tracking-widest text-amber-400 font-extrabold font-serif">
                Action & Dice Roll Log
              </h3>
              <span className="text-4xs text-slate-500 font-medium">
                Chronological Step-Die & Combat Breakdown
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {diceRollLog.length > 0 && (
              <button
                type="button"
                onClick={clearDiceRollLog}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-400 text-4xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                title="Clear roll log history"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsDiceLogOpen(false)}
              className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              aria-label="Close Dice Log"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1 mb-3 bg-slate-900/60 p-1 rounded-lg border border-slate-850 text-3xs">
          {['all', 'skills', 'combat', 'roleplay'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setDiceLogFilter(tab)}
              className={`flex-1 py-1 rounded font-extrabold uppercase tracking-wider transition-all cursor-pointer text-center ${
                diceLogFilter === tab
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? `All (${diceRollLog.length})` :
               tab === 'skills' ? 'Skills' :
               tab === 'combat' ? 'Combat' : 'Roleplay'}
            </button>
          ))}
        </div>

        {/* Roll List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
          {(() => {
            const filtered = diceRollLog.filter(entry => {
              if (diceLogFilter === 'skills') return entry.type === 'skill_check';
              if (diceLogFilter === 'combat') return ['combat_attack', 'combat_defense', 'combat_stance'].includes(entry.type);
              if (diceLogFilter === 'roleplay') return entry.type === 'roleplay_modifier';
              return true;
            });

            if (filtered.length === 0) {
              return (
                <div className="p-8 text-center text-slate-500 text-xs">
                  <span className="text-3xl block mb-2 opacity-40">🎲</span>
                  <p className="font-semibold text-slate-400">No rolls recorded in this category yet.</p>
                  <p className="text-3xs text-slate-600 mt-1">
                    Rolls from skill checks, melee & ranged strikes, defensive reactions, and GM roleplay awards will be preserved here.
                  </p>
                </div>
              );
            }

            return filtered.map((entry) => (
              <div
                key={entry.id}
                className={`p-3 rounded-lg border transition-all text-2xs ${
                  entry.type === 'skill_check'
                    ? entry.success
                      ? 'bg-emerald-955/20 border-emerald-500/30'
                      : 'bg-rose-955/20 border-rose-500/30'
                    : entry.type === 'combat_attack'
                    ? entry.hit
                      ? 'bg-amber-955/20 border-amber-500/30'
                      : 'bg-slate-900/60 border-slate-800'
                    : entry.type === 'combat_defense'
                    ? entry.success
                      ? 'bg-emerald-955/20 border-emerald-500/30'
                      : 'bg-rose-955/20 border-rose-500/30'
                    : entry.type === 'roleplay_modifier'
                    ? entry.amount > 0
                      ? 'bg-amber-955/25 border-amber-400/40'
                      : 'bg-rose-955/25 border-rose-400/40'
                    : 'bg-slate-900/50 border-slate-800'
                }`}
              >
                {/* Header row */}
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-serif font-black uppercase tracking-wider text-slate-200">
                    {entry.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {entry.day && (
                      <span className="text-4xs text-slate-500 font-mono">
                        {formatTime(entry.day, entry.hour || 12)}
                      </span>
                    )}
                    {entry.type === 'skill_check' && (
                      <span className={`px-1.5 py-0.2 rounded text-4xs font-mono font-black uppercase ${
                        entry.tie || entry.margin === 0
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : entry.success
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      }`}>
                        {entry.tie || entry.margin === 0
                          ? 'STANDOFF (0)'
                          : entry.success
                          ? `SUCCESS (+${entry.margin})`
                          : `FAILURE (${entry.margin})`}
                      </span>
                    )}
                    {entry.type === 'combat_attack' && (
                      <span className={`px-1.5 py-0.2 rounded text-4xs font-mono font-black uppercase ${
                        entry.hit ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {entry.hit ? 'HIT' : 'MISS'}
                      </span>
                    )}
                    {entry.type === 'combat_defense' && (
                      <span className={`px-1.5 py-0.2 rounded text-4xs font-mono font-black uppercase ${
                        entry.success ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      }`}>
                        {entry.success ? 'DEFENDED' : 'HIT TAKEN'}
                      </span>
                    )}
                    {entry.type === 'roleplay_modifier' && (
                      <span className={`px-1.5 py-0.2 rounded text-4xs font-mono font-black uppercase ${
                        entry.amount > 0 ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-rose-500 text-white font-bold'
                      }`}>
                        {entry.amount > 0 ? `+${entry.amount} BONUS` : `${entry.amount} PENALTY`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Subtitle / summary */}
                {entry.subtitle && (
                  <div className="text-3xs text-slate-400 mb-1.5 font-medium">
                    {entry.subtitle}
                  </div>
                )}

                {/* Step-Die Math Breakdown for Skill Checks */}
                {entry.type === 'skill_check' && (
                  <div className="bg-slate-950/80 rounded p-2 border border-slate-850/80 space-y-1 font-mono text-3xs">
                    <div className="flex justify-between text-slate-350">
                      <span>Player Roll:</span>
                      <span className="font-bold text-amber-300">
                        {entry.playerTotal}
                        <span className="font-normal text-slate-500 ml-1">
                          ({String(entry.primaryAttr || '').replace(/^\w/, c => c.toUpperCase())} {entry.primaryRoll} + {String(entry.secondaryAttr || '').replace(/^\w/, c => c.toUpperCase())} {entry.secondaryRoll} + Skill {entry.skillRoll}{entry.roleplayModifier ? ` + Mod ${entry.roleplayModifier > 0 ? '+' : ''}${entry.roleplayModifier}` : ''}{entry.potencyModifier ? ` + Potency +${entry.potencyModifier}` : ''})
                        </span>
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-350">
                      <span>Resistance DC:</span>
                      <span className="font-bold text-slate-200">
                        {entry.resistanceTotal}
                        {entry.resistanceBase && (
                          <span className="font-normal text-slate-500 ml-1">
                            (Base {entry.resistanceBase}{entry.resistanceModifier ? ` ${entry.resistanceModifier > 0 ? '+' : '-'} ${entry.potencyModifier ? 'Spell' : 'Mod'} ${Math.abs(entry.resistanceModifier)}` : ''})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-900 pt-1 text-slate-400">
                      <span>Outcome Margin:</span>
                      <span className={`font-bold ${entry.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {entry.margin >= 0 ? `+${entry.margin}` : entry.margin}
                      </span>
                    </div>
                  </div>
                )}

                {/* Details narrative / notice for Combat and Roleplay */}
                {entry.type !== 'skill_check' && entry.detailsText && (
                  <div className="bg-slate-950/60 rounded p-2 border border-slate-850/60 text-3xs text-slate-350 leading-relaxed font-mono whitespace-pre-wrap">
                    {entry.detailsText.replace(/^\[Combat Action:\s*/i, '').replace(/\]$/, '')}
                  </div>
                )}
              </div>
            ));
          })()}
        </div>
      </div>

    </div>
  );
}
