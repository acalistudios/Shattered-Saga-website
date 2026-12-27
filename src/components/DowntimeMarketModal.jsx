import { useState, useEffect } from 'react';
import { TAVERNS, EXCLUSIVE_STOCK, getTrainerConfig } from '../data/downtimeMerchants';
import { countPlateMetal, forgeBlocker, isForgeMerchant, PLATE_RECIPE } from '../utils/forging';
import { ADVENTURE_ECONOMY_METADATA } from '../data/adventureEconomy';
import { describeGear } from '../data/gearStats';
import { calculateWeightAndVolume, clearLostEquipment, getItemDetails } from '../utils/items';
import { sellBaseCp } from '../utils/resale';
import { isKeepsake } from '../data/trustGifts';
import { canChatToday, giftHint, isTrustGiftTrainer, keepsakeStanding, lovesGift, recordChat, townHints } from '../utils/trustGifts';
import { GENERIC_ITEM_VALUE_BY_NAME, coinValue } from '../data/economy';
import { ADVENTURES_LIST } from '../data/adventures';
import { SKILLS_LIST } from '../data/gms';
import artManifest from '../data/artManifest.json';
import { discoveredPeopleHubs } from '../data/peoples';
import { merchantPortraitPath } from '../utils/artMoments';
import {
  HOUSE_BUY_PRICE_CP,
  HOUSE_RENT_PRICE_CP,
  HOUSE_RENT_DAYS,
  getPurseCp,
  getHubHousingStatus,
  buyTownHouse,
  rentTownRoom,
  restAtTownHome,
  depositToTownChest,
  withdrawFromTownChest,
} from '../utils/housingEngine';
import {
  PACK_ANIMAL_LIST,
  getPackAnimal,
  buyPackAnimal,
  loadToSaddlebag,
  unloadFromSaddlebag,
  rejoinPackAnimal,
} from '../utils/packAnimalEngine';

const PAINTED = new Set(artManifest);

export default function DowntimeMarketModal({
  onMusicChange,
  character,
  isOpen,
  initialTab = 'buy',
  onClose,
  buyItemFromMerchant,
  sellItemToMerchant,
  adjustMerchantRelationship,
  buyTavernService,
  triggerPriceRecovery,
  initializeMerchantStock,
  trainSkillWithMerchant,
  forgePlateArmorAt,
  onUpdateCharacterStats
}) {
  const [selectedHubId, setSelectedHubId] = useState(null);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [activeTab, setActiveTab] = useState(initialTab || 'buy'); // 'buy' | 'sell' | 'tavern' | 'interact' | 'stash' | 'train'
  const [interactMessage, setInteractMessage] = useState('');
  const [giftItemName, setGiftItemName] = useState('');
  useEffect(() => {
    onMusicChange?.(isOpen ? { id: selectedHubId || 'market', tavern: activeTab === 'tavern' } : null);
  }, [onMusicChange, isOpen, activeTab, selectedHubId]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'buy');
    }
  }, [isOpen, initialTab]);

  // Shown beside the purse: buying used to overload the pack without a word.
  const load = calculateWeightAndVolume(character);
  const loadPct = Math.round(Math.max(load.weightRatio, load.volumeRatio));
  const relationships = character.localEconomy?.relationships || {};
  const currentRelation = selectedMerchant ? (relationships[selectedMerchant.name] || 0) : 0;
  // Underworld mentors (Old Salk, Candle Nix, ...) favor outlaws: for them a
  // NEGATIVE reputation is good standing. The shop used the raw number, so a
  // character Old Salk would train at -15 was "Hostile" with a markup there,
  // and at -30 was banned from his shop. `standing` is reputation as THIS
  // merchant sees it; training checks the raw value against its own rule.
  const isUnderworldMerchant = !!(selectedMerchant && getTrainerConfig(selectedMerchant.name)?.evil);
  const standing = isUnderworldMerchant ? -currentRelation : currentRelation;

  // Trigger price recovery on modal load & rejoin any fled pack animal in town
  useEffect(() => {
    if (isOpen) {
      triggerPriceRecovery();
      if (onUpdateCharacterStats && character?.progression?.packAnimal?.status === 'fled') {
        onUpdateCharacterStats(prev => rejoinPackAnimal(prev).character);
      }
    }
  }, [isOpen]);

  // Lazy-initialize merchant stock when selected merchant changes
  useEffect(() => {
    if (isOpen && selectedMerchant && !selectedMerchant.isTavern) {
      initializeMerchantStock(selectedMerchant.name, standing);
    }
  }, [isOpen, selectedMerchant]);

  if (!isOpen) return null;

  const completedAdventures = character.completed_adventures || [];
  
  // Find completed adventures (plus the starting hub, Ashveil Village) that have merchant metadata or a tavern definition
  const unlockedHubs = ADVENTURES_LIST.filter(adv => {
    const isUnlocked = adv.id === 'ashveil_keep' || completedAdventures.includes(adv.id);
    const hasEconomy = ADVENTURE_ECONOMY_METADATA[adv.id]?.merchants?.length > 0;
    const hasTavern = !!TAVERNS[adv.id];
    return isUnlocked && (hasEconomy || hasTavern);
  }).concat(discoveredPeopleHubs(character)); // e.g. the goblin village (data/peoples.js)

  // Default to first unlocked hub if none selected
  if (unlockedHubs.length > 0 && !selectedHubId) {
    setSelectedHubId(unlockedHubs[0].id);
  }

  const activeHub = unlockedHubs.find(hub => hub.id === selectedHubId);

  // Get merchants for active hub
  const hubEconomy = activeHub ? ADVENTURE_ECONOMY_METADATA[activeHub.id] : null;
  let merchantsList = [];
  if (hubEconomy && hubEconomy.merchants) {
    merchantsList = [...hubEconomy.merchants];
  }

  // Inject tavern keeper as a merchant if defined (merge tavern services if keeper is already a merchant in this hub)
  const tavernDef = activeHub ? TAVERNS[activeHub.id] : null;
  if (tavernDef) {
    const existingIdx = merchantsList.findIndex(m => m.name === tavernDef.keeper);
    if (existingIdx >= 0) {
      merchantsList[existingIdx] = {
        ...merchantsList[existingIdx],
        hasTavern: true,
      };
    } else {
      merchantsList.push({
        name: tavernDef.keeper,
        role: 'Tavern Keeper',
        location: tavernDef.location,
        isTavern: true,
        hasTavern: true,
        portrait: tavernDef.portrait,
        notes: `Proprietor of ${tavernDef.name}.`
      });
    }
  }

  // Set default merchant if none selected
  if (merchantsList.length > 0 && (!selectedMerchant || !merchantsList.find(m => m.name === selectedMerchant.name))) {
    setSelectedMerchant(merchantsList[0]);
  }

  // The selected merchant's or keeper's portrait, once it has been painted.
  const portraitSrc = activeHub && selectedMerchant?.portrait ? merchantPortraitPath(activeHub.id, selectedMerchant.portrait) : null;
  const merchantPortrait = portraitSrc && PAINTED.has(portraitSrc) ? portraitSrc : null;

  const isBanned = standing <= -30;

  // Determine relationship rank label
  let relationRank = 'Neutral';
  let rankColor = 'text-slate-400';
  if (standing <= -30) {
    relationRank = 'Banned 🔒';
    rankColor = 'text-red-500 font-extrabold';
  } else if (standing <= -11) {
    relationRank = 'Hostile';
    rankColor = 'text-red-400';
  } else if (standing >= 80) {
    relationRank = 'Allied';
    rankColor = 'text-emerald-400 font-extrabold';
  } else if (standing >= 50) {
    relationRank = 'Respected';
    rankColor = 'text-amber-400';
  } else if (standing >= 11) {
    relationRank = 'Friendly';
    rankColor = 'text-emerald-500';
  }

  // Dynamic calculations
  const calculateBuyPrice = (itemName, baseCp) => {
    const isShady = selectedMerchant && (
      (selectedMerchant.name || '').toLowerCase().includes('smuggler') ||
      (selectedMerchant.name || '').toLowerCase().includes('slave') ||
      (selectedMerchant.role || '').toLowerCase().includes('fence') ||
      (selectedMerchant.role || '').toLowerCase().includes('smuggler') ||
      (selectedMerchant.role || '').toLowerCase().includes('outlaw') ||
      (selectedMerchant.role || '').toLowerCase().includes('black market') ||
      (selectedMerchant.notes || '').toLowerCase().includes('shady') ||
      (selectedMerchant.notes || '').toLowerCase().includes('stolen') ||
      (selectedMerchant.name || '').toLowerCase().includes('horg') ||
      (selectedMerchant.name || '').toLowerCase().includes('pete')
    );

    const morality = character.morality || 0;
    let moralityFactor = 0; // positive is discount, negative is surcharge/penalty
    if (isShady) {
      if (morality <= -30) {
        moralityFactor = Math.abs(morality) * 0.0015; // up to 15% discount for evil
      } else if (morality >= 30) {
        moralityFactor = -morality * 0.002; // up to 20% surcharge for good
      }
    } else {
      if (morality >= 30) {
        moralityFactor = morality * 0.0015; // up to 15% discount for good
      } else if (morality <= -30) {
        moralityFactor = -Math.abs(morality) * 0.002; // up to 20% surcharge for evil
      }
    }

    // Buy price modifier is -0.2% per relationship point
    // Combine relations discount factor and morality factor
    const discountFactor = (1 - (standing * 0.002)) - moralityFactor;
    let finalPrice = Math.max(1, Math.round(baseCp * discountFactor));
    
    // Clamp to ensure it doesn't fall below sell price
    const sellPrice = calculateSellPrice(itemName, baseCp);
    if (finalPrice < sellPrice) {
      finalPrice = sellPrice;
    }
    return finalPrice;
  };

  const calculateSellPrice = (itemName, baseCp) => {
    const isShady = selectedMerchant && (
      (selectedMerchant.name || '').toLowerCase().includes('smuggler') ||
      (selectedMerchant.name || '').toLowerCase().includes('slave') ||
      (selectedMerchant.role || '').toLowerCase().includes('fence') ||
      (selectedMerchant.role || '').toLowerCase().includes('smuggler') ||
      (selectedMerchant.role || '').toLowerCase().includes('outlaw') ||
      (selectedMerchant.role || '').toLowerCase().includes('black market') ||
      (selectedMerchant.notes || '').toLowerCase().includes('shady') ||
      (selectedMerchant.notes || '').toLowerCase().includes('stolen') ||
      (selectedMerchant.name || '').toLowerCase().includes('horg') ||
      (selectedMerchant.name || '').toLowerCase().includes('pete')
    );

    const morality = character.morality || 0;
    let moralityFactor = 0; // positive increases sell rate, negative decreases sell rate
    if (isShady) {
      if (morality <= -30) {
        moralityFactor = Math.abs(morality) * 0.0015; // up to +15% sell price for evil
      } else if (morality >= 30) {
        moralityFactor = -morality * 0.002; // up to -20% sell price for good
      }
    } else {
      if (morality >= 30) {
        moralityFactor = morality * 0.0015; // up to +15% sell price for good
      } else if (morality <= -30) {
        moralityFactor = -Math.abs(morality) * 0.002; // up to -20% sell price for evil
      }
    }

    // Base sell rate is 50%
    // Relation modifier is +0.25% per relationship point
    const relationFactor = 0.50 + (standing * 0.0025) + moralityFactor;
    
    // Decay factors
    const mercDecayMap = character.localEconomy?.decay?.[selectedMerchant?.name] || {};
    const itemDecayCount = mercDecayMap[itemName] || 0;
    
    const regDecayMap = character.localEconomy?.regionDecay?.[selectedHubId] || {};
    const itemRegionDecayCount = regDecayMap[itemName] || 0;

    const decayFactor = Math.pow(0.95, itemDecayCount) * Math.pow(0.97, itemRegionDecayCount);

    // Apply modifiers
    let finalSellRate = relationFactor * decayFactor;
    // Cap minimum sell rate at 20%
    if (finalSellRate < 0.20) finalSellRate = 0.20;

    let finalPrice = Math.max(1, Math.round(baseCp * finalSellRate));
    
    // Clamp so sell price doesn't exceed base buy price
    if (finalPrice > baseCp) {
      finalPrice = baseCp;
    }
    return finalPrice;
  };

  // Helper to format copper value into gold/silver/copper string
  const formatCoins = (cp) => {
    const val = coinValue(cp);
    const parts = [];
    if (val.gp > 0) parts.push(`${val.gp} gp`);
    if (val.sp > 0) parts.push(`${val.sp} sp`);
    if (val.cp > 0 || parts.length === 0) parts.push(`${val.cp} cp`);
    return parts.join(', ');
  };

  // Get stock for sale
  let merchantStock = [];
  if (selectedMerchant) {
    if (selectedMerchant.isTavern) {
      merchantStock = [
        { name: "Ration", valueCp: 5 },
        { name: "Rations (5)", valueCp: 25 }
      ];
    } else {
      // 1. Get generated pool stock from character state
      const poolStock = character.localEconomy?.merchantStock?.[selectedMerchant.name] || [];
      merchantStock = poolStock.filter(s => s.stock > 0).map(s => ({
        name: s.item,
        valueCp: s.priceCp,
        stock: s.stock
      }));

      // 2. Add fixed items from selectedMerchant's sells list (filtered to prevent duplicates)
      const standardSells = selectedMerchant.sells || [];
      standardSells.forEach(s => {
        if (!merchantStock.find(mItem => mItem.name === s.item)) {
          const itemInfo = GENERIC_ITEM_VALUE_BY_NAME[s.item] || { valueCp: s.priceCp || 100 };
          merchantStock.push({
            name: s.item,
            valueCp: itemInfo.valueCp,
            stock: s.stock
          });
        }
      });

      // 3. Add rare exclusive items based on relationship
      const rareItems = EXCLUSIVE_STOCK[selectedMerchant.name] || [];
      rareItems.forEach(rare => {
        if (standing >= rare.reqRelationship) {
          if (!merchantStock.find(mItem => mItem.name === rare.item)) {
            merchantStock.push({
              name: rare.item,
              valueCp: rare.priceCp,
              stock: rare.stock,
              isRare: true
            });
          }
        }
      });
    }
  }

  // The underworld counts trust downward, so say which way the number should go.
  const standingText = (delta) => {
    const shown = isUnderworldMerchant ? -delta : delta;
    return `Standing ${shown > 0 ? '+' : ''}${shown}${isUnderworldMerchant ? ' (in the underworld, lower is more trusted)' : ''}.`;
  };

  // Interactions change STANDING with this merchant. For underworld merchants
  // that means moving reputation the other way: a gift or good chat pushes it
  // negative (deeper in their circle), and being caught stealing pushes it
  // positive. Before this, getting caught robbing Old Salk (-40) unlocked his
  // outlaw tutelage.
  const adjustStanding = (delta) => {
    adjustMerchantRelationship(selectedMerchant.name, isUnderworldMerchant ? -delta : delta);
  };

  // Handle interaction actions
  const handleChat = () => {
    if (isBanned || !canChatToday(character, selectedMerchant.name)) return;
    onUpdateCharacterStats?.(prev => recordChat(prev, selectedMerchant.name));
    
    const roll = Math.floor(Math.random() * 20) + 1;
    const charisma = character.attributes?.charisma || 1;
    const totalRoll = roll + charisma;
    
    if (totalRoll >= 12) {
      adjustStanding(2);
      setInteractMessage(`Success! You engage in pleasant conversation and compliment their wares. (Roll: ${totalRoll} vs 12). ${standingText(2)}${isTrustGiftTrainer(selectedMerchant.name) ? ` You learn something: ${giftHint(selectedMerchant.name)}` : ''}`);
    } else {
      adjustStanding(-1);
      setInteractMessage(`Oops! You accidentally say something awkward and annoy them. (Roll: ${totalRoll} vs 12). ${standingText(-1)}`);
    }
  };

  const handleGiveGift = () => {
    if (isBanned) return;
    if (!giftItemName) return;

    const itemIdx = character.inventory.indexOf(giftItemName);
    if (itemIdx === -1) return;

    // Trainers care for particular things; a keepsake meant for someone else is kept too.
    const trainer = isTrustGiftTrainer(selectedMerchant.name);
    const loved = lovesGift(selectedMerchant.name, giftItemName);
    if (!loved && (trainer || isKeepsake(giftItemName))) {
      setInteractMessage(trainer
        ? `${selectedMerchant.name} thanks you, but hands the ${giftItemName} back. Something more personal would mean more.`
        : `${selectedMerchant.name} hands the ${giftItemName} back: "Somebody out there would treasure this."`);
      return;
    }

    const giftValue = sellBaseCp(giftItemName);

    // Gift relation points: 1 point per 50 cp value (min 2, max 10)
    const points = loved ? keepsakeStanding(selectedMerchant.name) : Math.max(2, Math.min(10, Math.floor(giftValue / 50)));

    // Consume the item immutably via state updater
    if (onUpdateCharacterStats) {
      onUpdateCharacterStats(prev => {
        const nextInv = [...(prev.inventory || [])];
        const idx = nextInv.indexOf(giftItemName);
        if (idx !== -1) nextInv.splice(idx, 1);
        return { ...prev, inventory: nextInv, equipment: clearLostEquipment(prev.equipment, nextInv, giftItemName) };
      });
    }
    adjustStanding(points);

    setInteractMessage(loved
      ? `${selectedMerchant.name} goes quiet, then holds the ${giftItemName} close. You have earned real trust. ${standingText(points)}`
      : `You gift a ${giftItemName} to ${selectedMerchant.name}. They accept it warmly! ${standingText(points)}`);
    setGiftItemName('');
  };

  const handleSteal = () => {
    if (isBanned) return;

    const roll = Math.floor(Math.random() * 20) + 1;
    const coord = character.attributes?.coordination || 1;
    const thievery = character.skills?.thievery || 0;
    const totalRoll = roll + coord + thievery * 2;

    if (totalRoll >= 15) {
      // Steal a random item from standard stock
      if (merchantStock.length === 0) {
        setInteractMessage("There is nothing to steal!");
        return;
      }
      const randomItem = merchantStock[Math.floor(Math.random() * merchantStock.length)];

      // Add to inventory immutably via state updater
      if (onUpdateCharacterStats) {
        onUpdateCharacterStats(prev => ({
          ...prev,
          inventory: [...(prev.inventory || []), randomItem.name],
        }));
      }
      setInteractMessage(`Success! You slide a ${randomItem.name} into your pack without anyone noticing. (Thievery roll: ${totalRoll} vs 15).`);
    } else {
      // Busted! Huge relationship penalty
      adjustStanding(-40);
      setInteractMessage(`Caught! The merchant calls you a thief and kicks you out! (Thievery roll: ${totalRoll} vs 15). Standing -40.`);
    }
  };

  const pickHub = (id) => {
    setSelectedHubId(id);
    setSelectedMerchant(null);
    setInteractMessage('');
  };
  const pickMerchant = (m) => {
    if (!m) return;
    setSelectedMerchant(m);
    setInteractMessage('');
    setActiveTab(m.isTavern ? 'tavern' : 'buy');
  };
  const purseText = formatCoins((character.currency?.gp ?? character.currency?.gold ?? 0) * 100 + (character.currency?.sp || 0) * 10 + (character.currency?.cp || 0));
  const loadColor = load.isOverloaded ? 'text-red-400 font-bold' : load.isEncumbered ? 'text-amber-300' : 'text-slate-400';
  const loadText = `🎒 Load ${loadPct}%${load.isOverloaded ? ' (overloaded!)' : load.isSlowed ? ' (slowed)' : load.isEncumbered ? ' (encumbered)' : ''}`;
  const phoneSelect = 'w-full min-w-0 min-h-10 px-2 rounded bg-slate-900 border border-slate-700 text-3xs font-bold text-amber-300';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-2 md:p-4">
      {/* Phones get the full dynamic viewport height; the fixed 620px desktop
          height overflowed short screens and left no room once stacked. */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-4xl w-full h-[calc(100dvh-1rem)] md:h-[620px] shadow-2xl flex flex-col overflow-hidden relative font-sans text-slate-100">
        
        {/* Header */}
        <div className="bg-slate-950 px-4 py-2 md:p-4 border-b border-slate-850 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛒</span>
            <div>
              <h2 className="text-lg font-bold text-amber-400 font-serif">Downtime Marketplace</h2>
              <p className="hidden md:block text-5xs text-slate-400 uppercase tracking-widest">Trade, rest, and build relationships in completed towns</p>
            </div>
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 font-bold text-lg p-1.5 hover:bg-slate-900 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Outer Layout Grid. Stacks below md: side-by-side, the fixed 240px
            sidebar left the merchant panel ~100px wide on a 375px phone, which
            clipped every price and hid the Skill Training buttons entirely. */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">

          {/* Sidebar - Trade Hubs & Merchant List */}
          {/* On a phone the two lists took a third of the screen and pushed the
              goods below it, so there they are two drop-downs and one line. */}
          <div className="md:hidden shrink-0 bg-slate-950/65 border-b border-slate-850 p-3 flex flex-col gap-2">
            {unlockedHubs.length === 0 ? (
              <p className="text-3xs text-slate-400 italic">No trade hubs unlocked yet. Complete adventures to unlock towns!</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="Town" value={activeHub?.id || ''} onChange={(e) => pickHub(e.target.value)} className={phoneSelect}>
                  {!activeHub && <option value="">Choose a town</option>}
                  {unlockedHubs.map(hub => <option key={hub.id} value={hub.id}>{hub.name}</option>)}
                </select>
                {activeHub && (
                  <select aria-label="Merchant" value={merchantsList.findIndex((m) => m.name === selectedMerchant?.name)} onChange={(e) => pickMerchant(merchantsList[e.target.value])} className={phoneSelect}>
                    {!selectedMerchant && <option value={-1}>Choose a merchant</option>}
                    {merchantsList.map((m, idx) => <option key={`${m.name}-${idx}`} value={idx}>{m.name} ({m.role})</option>)}
                  </select>
                )}
              </div>
            )}
            <div className="flex justify-between text-3xs font-mono text-slate-300">
              <span>💰 {purseText}</span>
              <span className={loadColor}>{loadText}</span>
            </div>
          </div>
          <div className="hidden w-full md:w-60 shrink-0 bg-slate-950/65 border-b md:border-b-0 md:border-r border-slate-850 p-3 md:p-4 md:flex flex-col gap-4 overflow-y-auto">
            
            {/* Hubs Selector */}
            <div>
              <label className="text-6xs text-slate-500 font-bold uppercase tracking-wider block mb-2">Select Trade Hub</label>
              {unlockedHubs.length === 0 ? (
                <div className="text-4xs text-slate-500 italic p-2 border border-dashed border-slate-800 rounded">
                  No trade hubs unlocked yet. Complete adventures to unlock towns!
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {unlockedHubs.map(hub => (
                    <button
                      key={hub.id}
                      onClick={() => pickHub(hub.id)}
                      className={`w-full text-left px-3 py-2 rounded text-3xs font-serif font-bold transition-all border cursor-pointer ${
                        selectedHubId === hub.id
                          ? 'bg-amber-950/30 border-amber-600/50 text-amber-300 shadow-[0_0_10px_rgba(217,119,6,0.15)]'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-350 hover:text-slate-200'
                      }`}
                    >
                      🏰 {hub.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Merchants in Selected Hub */}
            {activeHub && (
              <div>
                <label className="text-6xs text-slate-500 font-bold uppercase tracking-wider block mb-2">Local Merchants</label>
                <div className="flex flex-col gap-1">
                  {merchantsList.map((m, idx) => (
                    <button
                      key={`${activeHub.id}-${m.name}-${m.isTavern ? 'tavern' : 'merchant'}-${idx}`}
                      onClick={() => pickMerchant(m)}
                      className={`w-full text-left px-3 py-2 rounded text-3xs transition-all border cursor-pointer ${
                        selectedMerchant?.name === m.name
                          ? 'bg-slate-800 border-amber-500/40 text-amber-305'
                          : 'bg-slate-900/60 border-slate-850 hover:border-slate-800 text-slate-400 hover:text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>👤 {m.name}</span>
                        {((getTrainerConfig(m.name)?.evil ? -(relationships[m.name] || 0) : (relationships[m.name] || 0)) <= -30) && <span className="text-red-400">🔒</span>}
                      </div>
                      <div className="text-[10px] text-slate-500 italic mt-0.5">{m.role}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stronghold Wallet */}
            <div className="mt-auto pt-4 border-t border-slate-850 bg-slate-950/80 p-3 rounded-lg border border-slate-900">
              <span className="text-6xs text-slate-500 font-bold uppercase tracking-wider block mb-1.5">Stronghold Purse</span>
              <div className="text-xs font-serif font-black text-amber-400 flex items-center justify-between">
                <span>💰 Total Balance</span>
              </div>
              <div className="text-3xs text-slate-300 mt-1 font-mono">
                {purseText}
              </div>
              <div className={`text-3xs mt-1 font-mono ${loadColor}`}>
                {loadText}
              </div>
            </div>

          </div>

          {/* Main Panel */}
          <div className="flex-1 min-h-0 flex flex-col bg-slate-900/40 overflow-hidden">

            {selectedMerchant ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden p-3 md:p-6">

                {/* Merchant Bio & Relation Banner */}
                <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-3 md:p-4 mb-3 md:mb-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 relative">
                  <div className="flex items-center gap-3 min-w-0">
                  {merchantPortrait && (
                    <img
                      src={merchantPortrait}
                      alt={selectedMerchant.name}
                      className="w-20 md:w-36 aspect-[16/9] object-cover object-top rounded border border-slate-800 shrink-0"
                      onError={(event) => { event.currentTarget.style.display = 'none'; }}
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-amber-300 font-serif flex items-center gap-1.5">
                      {selectedMerchant.name}
                      <span className="text-4xs font-sans px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 italic">
                        {selectedMerchant.role}
                      </span>
                    </h3>
                    <p className="hidden md:block text-3xs text-slate-400 mt-1 max-w-lg leading-relaxed">
                      {selectedMerchant.notes || "Ready to trade and supply you for your journeys."}
                    </p>
                  </div>
                  </div>
                  
                  {/* Reputation Badge */}
                  <div className="flex items-baseline gap-2 sm:block sm:text-right sm:border-l border-slate-850 sm:pl-6 shrink-0">
                    <span className="text-6xs text-slate-500 font-bold uppercase tracking-wider block">Relationship</span>
                    <span className={`text-sm font-black font-serif block mt-0.5 ${rankColor}`}>
                      {relationRank}
                    </span>
                    <span className="text-4xs text-slate-400 font-mono mt-0.5 block">
                      {currentRelation > 0 ? `+${currentRelation}` : currentRelation} / 100
                    </span>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-800 mb-3 md:mb-4 gap-1 overflow-x-auto shrink-0">
                  {!selectedMerchant.isTavern && (
                    <>
                      <button
                        onClick={() => setActiveTab('buy')}
                        className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                          activeTab === 'buy' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Buy Stock
                      </button>
                      <button
                        onClick={() => setActiveTab('sell')}
                        className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                          activeTab === 'sell' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Sell Items
                      </button>
                    </>
                  )}
                  {(selectedMerchant.isTavern || selectedMerchant.hasTavern) && (
                    <button
                      onClick={() => setActiveTab('tavern')}
                      className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                        activeTab === 'tavern' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Tavern Services
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab('interact')}
                    className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                      activeTab === 'interact' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Interact & Influence
                  </button>

                  <button
                    onClick={() => setActiveTab('stash')}
                    className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                      activeTab === 'stash' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🏠 Home &amp; Storage
                  </button>

                  {getTrainerConfig(selectedMerchant.name) && (
                    <button
                      onClick={() => setActiveTab('train')}
                      className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                        activeTab === 'train' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      🎓 Skill Training
                    </button>
                  )}

                  {forgePlateArmorAt && isForgeMerchant(selectedMerchant) && (
                    <button
                      onClick={() => setActiveTab('forge')}
                      className={`px-3 md:px-4 py-2.5 md:py-2 whitespace-nowrap shrink-0 border-b-2 text-3xs font-bold transition-all cursor-pointer ${
                        activeTab === 'forge' ? 'border-amber-500 text-amber-305' : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ⚒️ Forge
                    </button>
                  )}
                </div>

                {/* Tab Contents */}
                {/* Desktop scrolls just the tab body; on phones the whole panel
                    scrolls instead, since the banner and tabs above left this
                    nested scroller ~60px tall at 375x812. */}
                <div className="md:flex-1 md:min-h-0 md:overflow-y-auto custom-scrollbar pr-2">
                  
                  {isBanned ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-red-955/20 border border-red-500/20 rounded-xl">
                      <span className="text-4xl mb-3">🔒</span>
                      <h4 className="text-red-400 font-serif font-black text-sm">Access Denied</h4>
                      <p className="text-3xs text-slate-400 mt-2 max-w-sm leading-relaxed">
                        {isUnderworldMerchant ? `${selectedMerchant.name} wants nothing to do with someone so lawful (reputation ${currentRelation >= 0 ? "+" : ""}${currentRelation}).` : `Your reputation with ${selectedMerchant.name} is too low (${currentRelation}).`} They have banned you from their shop, refuse to speak with you, and will refuse any gifts.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* BUY TAB */}
                      {activeTab === 'buy' && (
                        <div className="flex flex-col gap-2">
                          {merchantStock.length === 0 ? (
                            <p className="text-3xs text-slate-500 italic">No wares available.</p>
                          ) : (
                            merchantStock.map((stockItem, idx) => {
                              const baseCost = stockItem.valueCp;
                              const cost = calculateBuyPrice(stockItem.name, baseCost);
                              const walletCp = character.currency?.gp * 100 + character.currency?.sp * 10 + character.currency?.cp;
                              const canAfford = walletCp >= cost;

                              return (
                                <div
                                  key={idx}
                                  className={`flex justify-between items-center p-3 rounded-lg border bg-slate-950/30 transition-all ${
                                    stockItem.isRare ? 'border-amber-500/20 shadow-[0_0_8px_rgba(245,158,11,0.05)]' : 'border-slate-850'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-3xs font-bold text-slate-200">{stockItem.name}</span>
                                      {stockItem.isRare && (
                                        <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1 py-0.5 rounded font-black uppercase tracking-wider">
                                          Rare Exclusive
                                        </span>
                                      )}
                                    </div>
                                    {(() => {
                                      const details = getItemDetails(stockItem.name);
                                      const desc = describeGear(stockItem.name) || details?.properties || details?.desc || '';
                                      return desc ? (
                                        <p className="text-[10px] text-sky-300/80 mt-0.5 leading-snug max-w-md">{desc}</p>
                                      ) : null;
                                    })()}
                                    <div className="text-[10px] text-slate-400 mt-0.5 space-y-0.5">
                                      <div>Listed: {formatCoins(baseCost)}</div>
                                      <div className="flex gap-2 text-[9px] text-slate-500 font-mono">
                                        <span>Standing: {standing > 0 ? '-' : standing < 0 ? '+' : ''}{Math.round(Math.abs(standing) * 0.2)}%</span>
                                        {cost > baseCost && <span className="text-red-400/80">Penalty: +{Math.round(((cost / baseCost) - 1) * 100)}%</span>}
                                        {cost < baseCost && <span className="text-emerald-400/80">Discount: {Math.round((1 - (cost / baseCost)) * 100)}%</span>}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-4">
                                    <span className="font-mono text-xs font-bold text-amber-305">
                                      {formatCoins(cost)}
                                    </span>
                                    <button
                                      onClick={() => buyItemFromMerchant(selectedMerchant.name, stockItem.name, cost, 1)}
                                      disabled={!canAfford}
                                      className={`px-3 py-1.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                                        canAfford
                                          ? 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                                          : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                                      }`}
                                    >
                                      Buy Item
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}

                      {/* SELL TAB */}
                      {activeTab === 'sell' && (
                        <div className="flex flex-col gap-2">
                          {character.inventory.length === 0 ? (
                            <p className="text-3xs text-slate-500 italic">Your inventory is empty.</p>
                          ) : (
                            character.inventory.map((invItem, idx) => {
                              if (isKeepsake(invItem)) return null;
                              const baseCost = sellBaseCp(invItem);
                              const sellVal = calculateSellPrice(invItem, baseCost);

                              return (
                                <div key={idx} className="flex justify-between items-center p-3 rounded-lg border border-slate-850 bg-slate-950/30">
                                  <div>
                                    <span className="text-3xs font-bold text-slate-200">{invItem}</span>
                                    <div className="text-[10px] text-slate-400 mt-0.5 space-y-0.5">
                                      <div>Listed Value: {formatCoins(baseCost)}</div>
                                      {(() => {
                                        const isShady = selectedMerchant && (
                                          (selectedMerchant.name || '').toLowerCase().includes('smuggler') ||
                                          (selectedMerchant.name || '').toLowerCase().includes('slave') ||
                                          (selectedMerchant.role || '').toLowerCase().includes('fence') ||
                                          (selectedMerchant.role || '').toLowerCase().includes('smuggler') ||
                                          (selectedMerchant.role || '').toLowerCase().includes('outlaw') ||
                                          (selectedMerchant.role || '').toLowerCase().includes('black market') ||
                                          (selectedMerchant.notes || '').toLowerCase().includes('shady') ||
                                          (selectedMerchant.notes || '').toLowerCase().includes('stolen') ||
                                          (selectedMerchant.name || '').toLowerCase().includes('horg') ||
                                          (selectedMerchant.name || '').toLowerCase().includes('pete')
                                        );

                                        const morality = character.morality || 0;
                                        let moralityFactor = 0;
                                        if (isShady) {
                                          if (morality <= -30) {
                                            moralityFactor = Math.abs(morality) * 0.0015;
                                          } else if (morality >= 30) {
                                            moralityFactor = -morality * 0.002;
                                          }
                                        } else {
                                          if (morality >= 30) {
                                            moralityFactor = morality * 0.0015;
                                          } else if (morality <= -30) {
                                            moralityFactor = -Math.abs(morality) * 0.002;
                                          }
                                        }

                                        const relationFactor = 0.50 + (standing * 0.0025) + moralityFactor;
                                        const mercDecayMap = character.localEconomy?.decay?.[selectedMerchant?.name] || {};
                                        const itemDecayCount = mercDecayMap[invItem] || 0;
                                        const regDecayMap = character.localEconomy?.regionDecay?.[selectedHubId] || {};
                                        const itemRegionDecayCount = regDecayMap[invItem] || 0;
                                        const decayFactor = Math.pow(0.95, itemDecayCount) * Math.pow(0.97, itemRegionDecayCount);
                                        const finalSellRate = Math.max(0.20, relationFactor * decayFactor);

                                        return (
                                          <div className="flex flex-wrap gap-x-2 text-[9px] text-slate-500 font-mono">
                                            <span>Base: 50%</span>
                                            {standing !== 0 && (
                                              <span className={standing > 0 ? "text-emerald-500/80" : "text-red-500/80"}>
                                                Rep: {standing > 0 ? '+' : ''}{Math.round(standing * 0.25)}%
                                              </span>
                                            )}
                                            {moralityFactor !== 0 && (
                                              <span className={moralityFactor > 0 ? "text-emerald-500/80" : "text-red-500/80"}>
                                                Morality: {moralityFactor > 0 ? '+' : ''}{Math.round(moralityFactor * 100)}%
                                              </span>
                                            )}
                                            {(itemDecayCount > 0 || itemRegionDecayCount > 0) && (
                                              <span className="text-amber-500/80">
                                                Decay: -{Math.round((1 - decayFactor) * 100)}%
                                              </span>
                                            )}
                                            <span className="text-slate-400">Rate: {Math.round(finalSellRate * 100)}%</span>
                                          </div>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-4">
                                    <span className="font-mono text-xs font-bold text-emerald-400">
                                      {formatCoins(sellVal)}
                                    </span>
                                    <button
                                      onClick={() => sellItemToMerchant(selectedMerchant.name, selectedHubId, invItem, sellVal)}
                                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer transition-colors"
                                    >
                                      Sell Item
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}

                      {/* TAVERN SERVICES TAB */}
                      {activeTab === 'tavern' && tavernDef && (
                        <div className="flex flex-col gap-3">
                          
                          {/* Hearty Meal */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex justify-between items-center">
                            <div>
                              <h4 className="text-3xs font-bold text-amber-205">🥣 {tavernDef.mealName}</h4>
                              <p className="text-[10px] text-slate-450 mt-1">Consuming this hearty meal restores 2 points of physical fatigue (0 HP).</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-mono text-xs font-bold text-amber-400">{formatCoins(10)}</span>
                              <button
                                onClick={() => {
                                  buyTavernService(selectedMerchant.name, 'meal', 10, 0, 2);
                                  setInteractMessage(`You eat the ${tavernDef.mealName}. Your physical fatigue is partially restored!`);
                                }}
                                disabled={(character.currency?.gp * 100 + character.currency?.sp * 10 + character.currency?.cp) < 10}
                                className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-[10px] font-bold cursor-pointer transition-colors disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                              >
                                Purchase Meal
                              </button>
                            </div>
                          </div>

                          {/* Inn Lodging Rest */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex justify-between items-center">
                            <div>
                              <h4 className="text-3xs font-bold text-amber-205">🛌 Spend the Night (Inn Lodging)</h4>
                              <p className="text-[10px] text-slate-450 mt-1">Rent a private chamber. Fully restores your health (HP) and physical energy (Fatigue). Advances the game clock by 8 hours without consuming rations.</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-mono text-xs font-bold text-amber-400">{formatCoins(30)}</span>
                              <button
                                onClick={() => {
                                  buyTavernService(selectedMerchant.name, 'inn', 30, 0, 0, 8);
                                  setInteractMessage(`You spend the night in a comfortable bed at the inn. Time advances by 8 hours. Health and physical energy are completely restored!`);
                                }}
                                disabled={(character.currency?.gp * 100 + character.currency?.sp * 10 + character.currency?.cp) < 30}
                                className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-[10px] font-bold cursor-pointer transition-colors disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                Stay the Night
                              </button>
                            </div>
                          </div>

                          {/* Rumors */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex justify-between items-center">
                            <div>
                              <h4 className="text-3xs font-bold text-amber-205">📣 Listen for Rumors</h4>
                              <p className="text-[10px] text-slate-450 mt-1">Spend coins to hear local gossip and whispers about the region.</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-mono text-xs font-bold text-amber-400">{formatCoins(50)}</span>
                              <button
                                onClick={() => {
                                  const walletCp = character.currency?.gp * 100 + character.currency?.sp * 10 + character.currency?.cp;
                                  if (walletCp < 50) return;
                                  buyTavernService(selectedMerchant.name, 'rumor', 50, 0, 0);
                                  
                                  // Half the talk is about what the town's trainers miss.
                                  const hints = townHints(activeHub.id);
                                  const rumorList = hints.length && Math.random() < 0.5 ? hints : tavernDef.rumors || ["Nothing new in the tavern today."];
                                  const randomRumor = rumorList[Math.floor(Math.random() * rumorList.length)];
                                  setInteractMessage(`You slide some coins to ${selectedMerchant.name} who leans in and whispers: "${randomRumor}"`);
                                }}
                                disabled={(character.currency?.gp * 100 + character.currency?.sp * 10 + character.currency?.cp) < 50}
                                className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-[10px] font-bold cursor-pointer transition-colors disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                              >
                                Listen & Bribe
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* INTERACT TAB */}
                      {activeTab === 'interact' && (
                        <div className="flex flex-col gap-6">
                          
                          {/* Chat & Compliment */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex justify-between items-center">
                            <div>
                              <h4 className="text-3xs font-bold text-slate-200">💬 Compliment & Socialize</h4>
                              <p className="text-[10px] text-slate-450 mt-1">Chat up the merchant. Rolls Charisma (Difficulty 12). Success adds +2 reputation; fail subtracts -1. Once a day.</p>
                            </div>
                            <button
                              onClick={handleChat}
                              disabled={!canChatToday(character, selectedMerchant.name)}
                              className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-750 hover:border-amber-505 text-[10px] font-bold text-slate-200 hover:text-amber-305 transition-colors cursor-pointer"
                            >
                              {canChatToday(character, selectedMerchant.name) ? 'Engage Conversation' : 'Come back tomorrow'}
                            </button>
                          </div>

                          {/* Give Gift */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20">
                            <h4 className="text-3xs font-bold text-slate-200">🎁 Give a Gift</h4>
                            <p className="text-[10px] text-slate-450 mt-1">{isTrustGiftTrainer(selectedMerchant.name) ? 'Trainers care for two particular keepsakes, found by searching on adventures and on the road. A chat or a tavern rumor may tell you which.' : 'Offer an item from your pack. Generates relationship points (+2 to +10) based on item value.'}</p>
                            
                            <div className="flex gap-2 mt-3">
                              <select
                                aria-label="Gift"
                                value={giftItemName}
                                onChange={(e) => setGiftItemName(e.target.value)}
                                className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-3xs text-slate-200"
                              >
                                <option value="">-- Choose item to gift --</option>
                                {character.inventory.map((inv, idx) => (
                                  <option key={idx} value={inv}>{inv}</option>
                                ))}
                              </select>
                              <button
                                onClick={handleGiveGift}
                                disabled={!giftItemName}
                                className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                              >
                                Send Gift
                              </button>
                            </div>
                          </div>

                          {/* Steal */}
                          <div className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex justify-between items-center">
                            <div>
                              <h4 className="text-3xs font-bold text-red-400">🕵️ Attempt to Steal</h4>
                              <p className="text-[10px] text-slate-450 mt-1">Thievery roll (Difficulty 15). Success gets a free stock item; fail triggers a <strong className="text-rose-400">-40 reputation penalty</strong> (instant ban if relationship drops below -30).</p>
                            </div>
                            <button
                              onClick={handleSteal}
                              className="px-4 py-2 rounded bg-red-955/40 hover:bg-red-950 border border-red-500/20 hover:border-red-500/50 text-[10px] font-bold text-red-400 hover:text-red-305 transition-colors cursor-pointer"
                            >
                              Steal Item
                            </button>
                          </div>

                        </div>
                      )}

                      {/* HOME & STORAGE TAB */}
                      {activeTab === 'stash' && activeHub && (() => {
                        const housing = getHubHousingStatus(character, activeHub.id);
                        const purseCp = getPurseCp(character.currency);
                        const canRent = !housing.owned && purseCp >= HOUSE_RENT_PRICE_CP;
                        const canBuy = !housing.owned && purseCp >= HOUSE_BUY_PRICE_CP;

                        const handleRent = () => {
                          if (!onUpdateCharacterStats) return;
                          const res = rentTownRoom(character, activeHub.id);
                          if (!res.ok) {
                            setInteractMessage(`You need 5 gp to rent a room & lockbox in ${activeHub.name}.`);
                            return;
                          }
                          onUpdateCharacterStats(() => res.character);
                          setInteractMessage(`🔑 Rented a room & lockbox in ${activeHub.name} for ${HOUSE_RENT_DAYS} days (free rest + safe storage).`);
                        };

                        const handleBuy = () => {
                          if (!onUpdateCharacterStats) return;
                          const res = buyTownHouse(character, activeHub.id, activeHub.name);
                          if (!res.ok) {
                            setInteractMessage(`You need 35 gp to buy a safe house in ${activeHub.name}.`);
                            return;
                          }
                          onUpdateCharacterStats(() => res.character);
                          setInteractMessage(`🏠 Bought a permanent Safe House in ${activeHub.name}! Enjoy free rest and permanent safe storage.`);
                        };

                        const handleHomeRest = () => {
                          if (!onUpdateCharacterStats) return;
                          const res = restAtTownHome(character, activeHub.id);
                          if (!res.ok) return;
                          onUpdateCharacterStats(() => res.character);
                          setInteractMessage(`🛏️ Rested 8 hours for free at your ${activeHub.name} ${housing.owned ? 'Safe House' : 'rented room'}. Full HP, Fatigue, and SP restored!`);
                        };

                        const handleTownDeposit = (itemName) => {
                          if (!onUpdateCharacterStats) return;
                          const res = depositToTownChest(character, activeHub.id, itemName);
                          if (!res.ok) return;
                          onUpdateCharacterStats(() => res.character);
                          setInteractMessage(`Stored 📦 ${itemName} safely in your ${activeHub.name} chest.`);
                        };

                        const handleTownWithdraw = (idx) => {
                          if (!onUpdateCharacterStats) return;
                          const res = withdrawFromTownChest(character, activeHub.id, idx);
                          if (!res.ok) return;
                          onUpdateCharacterStats(() => res.character);
                          setInteractMessage(`Withdrew 🎒 ${res.itemName} from your ${activeHub.name} chest.`);
                        };

                        return (
                          <div className="space-y-4">
                            {/* Housing Status & Purchase/Rent Header */}
                            <div className="rounded-lg border border-amber-500/30 bg-slate-950/50 p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <h4 className="text-xs font-bold text-amber-300 font-serif uppercase tracking-wider">
                                    🏠 {activeHub.name} · {housing.owned ? 'Owned Safe House' : housing.rented ? `Rented Room (${housing.rentDaysLeft}d left)` : 'Town Housing & Safe Storage'}
                                  </h4>
                                  <p className="text-4xs text-slate-400 mt-0.5">
                                    {housing.active
                                      ? 'Free 8-hour rest (full HP, Fatigue & SP) and safe storage immune to death and captivity confiscation.'
                                      : 'Rent a room & lockbox or buy a permanent safe house for free rest and safe storage protected from death and captivity.'}
                                  </p>
                                </div>
                                {housing.active && (
                                  <button
                                    type="button"
                                    onClick={handleHomeRest}
                                    className="px-3 py-1.5 rounded bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-200 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                                  >
                                    🛏️ Free Rest (8h)
                                  </button>
                                )}
                              </div>

                              {housing.hasLockedItems && (
                                <p className="text-4xs text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded px-2.5 py-1.5">
                                  🔒 Your lease expired, but {housing.chest.length} stored item{housing.chest.length === 1 ? '' : 's'} remain safely locked here. Renew rent or buy the house to access them.
                                </p>
                              )}

                              {!housing.owned && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={handleRent}
                                    disabled={!canRent}
                                    title={canRent ? `Rent for ${HOUSE_RENT_DAYS} in-game days` : 'Requires 5 gp'}
                                    className="px-3 py-1.5 rounded bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-200 text-3xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                  >
                                    🔑 {housing.rented ? 'Extend Rent' : 'Rent Room & Lockbox'} · 5 gp ({HOUSE_RENT_DAYS}d)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleBuy}
                                    disabled={!canBuy}
                                    title={canBuy ? 'Permanent ownership in this town' : 'Requires 35 gp'}
                                    className="px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-3xs font-extrabold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                  >
                                    🏠 Buy Permanent Safe House · 35 gp
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Storage Chest (only unlocked when active housing exists) */}
                            {housing.active && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col border border-slate-850 bg-slate-950/20 rounded-lg p-4">
                                  <h4 className="text-3xs font-bold text-amber-205 mb-3 pb-1.5 border-b border-slate-800">🎒 Active Pack ({character.inventory.length})</h4>
                                  {character.inventory.length === 0 ? (
                                    <div className="text-3xs text-slate-500 italic py-6 text-center">Your pack is empty.</div>
                                  ) : (
                                    <ul className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                                      {character.inventory.map((item, idx) => (
                                        <li key={idx} className="flex justify-between items-center p-2 rounded bg-slate-900/60 border border-slate-850 text-3xs">
                                          <span className="font-semibold text-slate-250 capitalize">{item}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleTownDeposit(item)}
                                            className="px-2 py-1 rounded bg-amber-955 hover:bg-amber-600/20 text-4xs font-bold cursor-pointer transition-colors"
                                          >
                                            Store 📥
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                <div className="flex flex-col border border-slate-850 bg-slate-950/20 rounded-lg p-4">
                                  <h4 className="text-3xs font-bold text-amber-205 mb-3 pb-1.5 border-b border-slate-800">📦 {activeHub.name} Chest ({housing.chest.length})</h4>
                                  {housing.chest.length === 0 ? (
                                    <div className="text-3xs text-slate-500 italic py-6 text-center">Safe chest is empty.</div>
                                  ) : (
                                    <ul className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                                      {housing.chest.map((item, idx) => (
                                        <li key={idx} className="flex justify-between items-center p-2 rounded bg-slate-900/60 border border-slate-850 text-3xs">
                                          <span className="font-semibold text-slate-250 capitalize">{item}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleTownWithdraw(idx)}
                                            className="px-2 py-1 rounded bg-emerald-955 border border-emerald-800/40 text-emerald-400 hover:bg-emerald-600/20 text-4xs font-bold cursor-pointer transition-colors"
                                          >
                                            Withdraw 📤
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Town Stable & Pack Animal Section */}
                            {(() => {
                              const animal = getPackAnimal(character);
                              const handleBuyAnimal = (typeId) => {
                                if (!onUpdateCharacterStats) return;
                                const res = buyPackAnimal(character, typeId);
                                if (!res.ok) {
                                  setInteractMessage(res.reason === 'insufficient_gold' ? 'Not enough gold for that pack animal.' : 'Already owned.');
                                  return;
                                }
                                onUpdateCharacterStats(() => res.character);
                                setInteractMessage(`${res.animal.icon} Bought a ${res.animal.name} (${res.animal.capacity} saddlebag slots, 0 lb on you)!`);
                              };
                              const handleTownLoadBag = (itemName) => {
                                if (!onUpdateCharacterStats) return;
                                const res = loadToSaddlebag(character, itemName, { inTown: true });
                                if (!res.ok) {
                                  setInteractMessage(res.reason === 'full' ? 'Saddlebags are full.' : 'Could not load item.');
                                  return;
                                }
                                onUpdateCharacterStats(() => res.character);
                                setInteractMessage(`Loaded ${itemName} into ${animal.name}'s saddlebags.`);
                              };
                              const handleTownUnloadBag = (idx) => {
                                if (!onUpdateCharacterStats) return;
                                const res = unloadFromSaddlebag(character, idx, { inTown: true });
                                if (!res.ok) return;
                                onUpdateCharacterStats(() => res.character);
                                setInteractMessage(`Unloaded ${res.itemName} from ${animal.name}'s saddlebags.`);
                              };

                              return (
                                <div className="rounded-lg border border-sky-500/30 bg-slate-950/50 p-4 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <h4 className="text-xs font-bold text-sky-300 font-serif uppercase tracking-wider">
                                        {animal ? `${animal.icon} ${animal.name} · Saddlebags (${animal.saddlebags.length}/${animal.capacity})` : '🫏 Town Stable · Pack Animals'}
                                      </h4>
                                      <p className="text-4xs text-slate-400 mt-0.5">
                                        Pack animals carry gear at 0 lb on you, bolt to safety when combat starts, and rejoin you at adventure end or back in town.
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      {PACK_ANIMAL_LIST.map((opt) => {
                                        const isOwned = animal?.type === opt.id;
                                        const isDowngrade = animal && animal.capacity >= opt.capacity;
                                        if (isOwned || isDowngrade) return null;
                                        const canAfford = purseCp >= opt.priceCp;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => handleBuyAnimal(opt.id)}
                                            disabled={!canAfford}
                                            title={opt.desc}
                                            className="px-3 py-1.5 rounded bg-sky-950/60 hover:bg-sky-900/60 border border-sky-500/40 text-sky-200 text-3xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                          >
                                            {opt.icon} {animal ? `Upgrade to ${opt.name}` : `Buy ${opt.name}`} · {opt.priceCp / 100} gp ({opt.capacity} slots)
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {animal && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                                      <div className="flex flex-col border border-slate-850 bg-slate-950/20 rounded-lg p-3">
                                        <h5 className="text-3xs font-bold text-slate-300 mb-2 pb-1 border-b border-slate-800">🎒 Load from Pack ({character.inventory.length})</h5>
                                        {character.inventory.length === 0 ? (
                                          <div className="text-3xs text-slate-500 italic py-4 text-center">Pack is empty.</div>
                                        ) : (
                                          <ul className="space-y-1 max-h-[24vh] overflow-y-auto pr-1">
                                            {character.inventory.map((item, idx) => (
                                              <li key={idx} className="flex justify-between items-center p-1.5 rounded bg-slate-900/60 border border-slate-850 text-3xs">
                                                <span className="font-semibold text-slate-250 capitalize">{item}</span>
                                                <button
                                                  type="button"
                                                  onClick={() => handleTownLoadBag(item)}
                                                  disabled={animal.saddlebags.length >= animal.capacity}
                                                  className="px-2 py-0.5 rounded bg-sky-950 hover:bg-sky-800/50 border border-sky-500/30 text-sky-200 text-4xs font-bold cursor-pointer disabled:opacity-40"
                                                >
                                                  Load 📥
                                                </button>
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>

                                      <div className="flex flex-col border border-slate-850 bg-slate-950/20 rounded-lg p-3">
                                        <h5 className="text-3xs font-bold text-sky-300 mb-2 pb-1 border-b border-slate-800">{animal.icon} Saddlebags ({animal.saddlebags.length}/{animal.capacity})</h5>
                                        {animal.saddlebags.length === 0 ? (
                                          <div className="text-3xs text-slate-500 italic py-4 text-center">Saddlebags are empty.</div>
                                        ) : (
                                          <ul className="space-y-1 max-h-[24vh] overflow-y-auto pr-1">
                                            {animal.saddlebags.map((item, idx) => (
                                              <li key={idx} className="flex justify-between items-center p-1.5 rounded bg-slate-900/60 border border-slate-850 text-3xs">
                                                <span className="font-semibold text-slate-250 capitalize">{item}</span>
                                                <button
                                                  type="button"
                                                  onClick={() => handleTownUnloadBag(idx)}
                                                  className="px-2 py-0.5 rounded bg-emerald-955 border border-emerald-800/40 text-emerald-400 hover:bg-emerald-600/20 text-4xs font-bold cursor-pointer"
                                                >
                                                  Take 📤
                                                </button>
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                          </div>
                        );
                      })()}

                      {/* FORGE TAB: plate armor from Steel Plates / Iron Ingots (utils/forging.js) */}
                      {activeTab === 'forge' && forgePlateArmorAt && (() => {
                        const metal = countPlateMetal(character.inventory);
                        const smithBlocker = forgeBlocker(character, { self: false });
                        const selfBlocker = forgeBlocker(character, { self: true });
                        const run = (self) => {
                          const err = forgePlateArmorAt(selectedMerchant.name, { self });
                          setInteractMessage(err || (self
                            ? `You spend ${PLATE_RECIPE.days} days at ${selectedMerchant.name}'s forge and finish a suit of Forged Plate Armor. It is in your pack.`
                            : `${selectedMerchant.name} forges you a suit of plate armor over ${PLATE_RECIPE.days} days. Forged Plate Armor is in your pack.`));
                        };
                        return (
                          <div className="flex flex-col gap-3">
                            <div className="p-4 rounded-lg bg-amber-955/10 border border-amber-500/20">
                              <h4 className="text-3xs font-serif font-black text-amber-300">⚒️ Commission Plate Armor</h4>
                              <p className="text-[10px] text-slate-400 mt-1 max-w-lg leading-relaxed">
                                Bring {PLATE_RECIPE.pieces} Steel Plates or Iron Ingots in any mix. Plate armor is heavy armor: it absorbs 1d6 damage (+2 against blades, -2 against blunt blows), costs -2 to dodge, and weighs a lot. Steel Plates come from plate-armored knights; traveling merchants sell Iron Ingots.
                              </p>
                              <p className="text-[10px] text-slate-300 mt-2">
                                You carry <strong className="text-amber-300">{metal.plates}</strong> Steel Plate{metal.plates === 1 ? '' : 's'} and <strong className="text-amber-300">{metal.ingots}</strong> Iron Ingot{metal.ingots === 1 ? '' : 's'} ({metal.total}/{PLATE_RECIPE.pieces}).
                              </p>
                            </div>
                            {(character.inventory || []).some(i => /spider-silk bundle/i.test(i)) && !(character.progression?.armorUpgrades?.piercingSoak >= 1) && (
                              <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <div className="text-[10px] text-emerald-200">
                                  <strong>🧵 Spider-Silk Armor Lining</strong> · Consumes 1 Spider-Silk Bundle to permanently add <strong>+1 soak vs piercing damage</strong> to your body armor.
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!onUpdateCharacterStats) return;
                                    onUpdateCharacterStats(prev => {
                                      const nextInv = [...(prev.inventory || [])];
                                      const idx = nextInv.findIndex(i => /spider-silk bundle/i.test(i));
                                      if (idx === -1) return prev;
                                      nextInv.splice(idx, 1);
                                      return {
                                        ...prev,
                                        inventory: nextInv,
                                        progression: {
                                          ...(prev.progression || {}),
                                          armorUpgrades: { ...(prev.progression?.armorUpgrades || {}), piercingSoak: 1 },
                                        },
                                      };
                                    });
                                    setInteractMessage('Your body armor has been lined with Spider-Silk (+1 soak vs piercing damage)!');
                                  }}
                                  className="px-3 py-1.5 rounded bg-emerald-800 hover:bg-emerald-700 text-white text-4xs font-bold uppercase tracking-wider cursor-pointer"
                                >
                                  Reinforce Armor
                                </button>
                              </div>
                            )}
                            <div className="p-3 rounded-lg border border-slate-850 bg-slate-950/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                              <div className="text-[10px] text-slate-300">
                                <strong className="text-amber-200">{selectedMerchant.name} forges it</strong> · fee {formatCoins(PLATE_RECIPE.smithFeeCp)} · {PLATE_RECIPE.days} days
                              </div>
                              <button
                                type="button"
                                onClick={() => run(false)}
                                disabled={!!smithBlocker}
                                title={smithBlocker || ''}
                                className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-3xs font-extrabold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                Commission
                              </button>
                            </div>
                            <div className="p-3 rounded-lg border border-slate-850 bg-slate-950/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                              <div className="text-[10px] text-slate-300">
                                <strong className="text-amber-200">Forge it yourself</strong> · Smithing {PLATE_RECIPE.selfSmithingRank} and smithing tools · no fee · {PLATE_RECIPE.days} days
                              </div>
                              <button
                                type="button"
                                onClick={() => run(true)}
                                disabled={!!selfBlocker}
                                title={selfBlocker || ''}
                                className="px-3.5 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-3xs font-extrabold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                Use the forge
                              </button>
                            </div>
                            {(smithBlocker && selfBlocker) && <p className="text-[10px] text-slate-500 italic">{smithBlocker}</p>}
                          </div>
                        );
                      })()}

                      {/* TRAINING TAB */}
                      {activeTab === 'train' && (() => {
                        const trainerConfig = getTrainerConfig(selectedMerchant.name);
                        const skills = trainerConfig?.skills || [];
                        const reqRep = trainerConfig?.reqReputation ?? 10;
                        const isEvil = !!trainerConfig?.evil;
                        const meetsRep = isEvil ? (currentRelation <= reqRep) : (currentRelation >= reqRep);
                        const availableTrainings = character.availableTrainings ?? character.trainingSlots ?? 0;
                        const walletCp = (character.currency?.gp || 0) * 100 + (character.currency?.sp || 0) * 10 + (character.currency?.cp || 0);

                        return (
                          <div className="flex flex-col gap-4">
                            <div className="p-4 rounded-lg bg-amber-955/10 border border-amber-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                              <div>
                                <h4 className="text-3xs font-serif font-black text-amber-300 flex items-center gap-1.5">
                                  <span>🎓 Master Tutelage</span>
                                  {isEvil && <span className="text-4xs px-1.5 py-0.5 rounded bg-red-950/80 border border-red-800 text-red-300 font-sans font-bold">Underworld Mentor</span>}
                                </h4>
                                <p className="text-[10px] text-slate-400 mt-1 max-w-lg leading-relaxed">
                                  Train under-leveled skills up to Rank 3 (Journeyman). Training costs gold and requires active study time plus equal downtime integration. HP, Fatigue and Spell Points are fully restored, and bleeding stops.
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="px-3 py-1.5 bg-amber-950/40 border border-amber-800/40 text-[10px] font-extrabold text-amber-300 rounded shadow-inner whitespace-nowrap">
                                  Banked Sessions: {availableTrainings}
                                </div>
                              </div>
                            </div>

                            {/* Reputation Requirement Status Banner */}
                            {!meetsRep && (
                              <div className="p-3 bg-red-955/20 border border-red-500/30 rounded-lg text-3xs text-red-300 flex items-center gap-2">
                                <span className="text-base">🔒</span>
                                <div>
                                  <span className="font-bold">Tutelage Locked:</span>{' '}
                                  {isEvil
                                    ? `${selectedMerchant.name} only teaches those the underworld trusts, and there lower is better: standing must be ${reqRep} or below (yours is ${currentRelation > 0 ? '+' : ''}${currentRelation}). Lower it under Interact & Influence: the right keepsake counts most.`
                                    : `${selectedMerchant.name} only teaches trusted allies and requires a minimum standing of +${reqRep} (Your current standing: ${currentRelation >= 0 ? '+' : ''}${currentRelation}). Earn it under Interact & Influence: the right keepsake counts most.`}
                                </div>
                              </div>
                            )}

                            {skills.length === 0 ? (
                              <div className="text-center py-6 text-slate-500 text-3xs italic">This merchant does not offer specialized training.</div>
                            ) : (
                              <div className="grid grid-cols-1 gap-3">
                                {skills.map(skillId => {
                                  const skill = SKILLS_LIST.find(s => s.id === skillId) || { name: skillId, desc: "Special training." };
                                  const rank = character.skills?.[skillId] || 0;
                                  const targetRank = rank + 1;
                                  const isMaxTrainerRank = rank >= 3;

                                  // Cost calculation
                                  let baseCostCp = 500;
                                  if (targetRank === 2) baseCostCp = 2000;
                                  else if (targetRank === 3) baseCostCp = 4500;

                                  const absRel = Math.abs(currentRelation);
                                  let discountPercent = 0;
                                  if (absRel >= 80) discountPercent = 25;
                                  else if (absRel >= 50) discountPercent = 15;
                                  else if (absRel >= 11) discountPercent = 5;

                                  const finalCostCp = Math.max(1, Math.round(baseCostCp * (1 - discountPercent / 100)));
                                  const canAfford = walletCp >= finalCostCp;
                                  const hasBanked = availableTrainings > 0;

                                  // Time: studyDays = targetRank^2, downtimeDays = targetRank^2, totalDays = 2 * targetRank^2
                                  const studyDays = targetRank * targetRank;
                                  const totalDays = 2 * studyDays;

                                  const dieSteps = ['Untrained', '+1d2', '+2d2', '+3d2', '+4d2', '+5d2'];
                                  const currentDie = dieSteps[rank] || `+${rank}d2`;
                                  const targetDie = dieSteps[targetRank] || `+${targetRank}d2`;

                                  return (
                                    <div key={skillId} className="p-4 rounded-lg border border-slate-850 bg-slate-950/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <h5 className="text-2xs font-extrabold text-amber-200 capitalize">{skill.name}</h5>
                                          <span className="text-[9px] text-slate-500">
                                            (Rank {rank}/5 • {currentDie})
                                          </span>
                                          {discountPercent > 0 && (
                                            <span className="text-5xs font-bold text-emerald-400 border border-emerald-900 bg-emerald-950/30 px-1.5 py-0.5 rounded">
                                              {discountPercent}% Rep Discount
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[10px] text-slate-450 mt-1 max-w-md">{skill.desc}</p>
                                        {!isMaxTrainerRank && (
                                          <div className="text-5xs text-slate-500 mt-1.5 flex items-center gap-2">
                                            <span>Target: <strong className="text-amber-300 font-mono">{targetDie}</strong></span>
                                            <span>•</span>
                                            <span>Study: <strong className="text-slate-350">{studyDays}d</strong></span>
                                            <span>•</span>
                                            <span>Downtime: <strong className="text-slate-350">{studyDays}d</strong></span>
                                            <span>•</span>
                                            <span>Total Elapsed: <strong className="text-amber-300 font-mono">{totalDays} days</strong></span>
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                                        {isMaxTrainerRank ? (
                                          <div className="text-right">
                                            <span className="text-4xs font-bold text-amber-400 uppercase border border-amber-950 bg-amber-950/20 px-2 py-1 rounded block">
                                              Cap Reached (Rank {rank}/5)
                                            </span>
                                            <span className="text-5xs text-slate-500 mt-0.5 block">Higher ranks require quest crucibles</span>
                                          </div>
                                        ) : (
                                          <>
                                            <span className="font-mono text-3xs font-extrabold text-amber-400 whitespace-nowrap">
                                              {formatCoins(finalCostCp)}
                                            </span>
                                            <button
                                              onClick={() => {
                                                trainSkillWithMerchant(selectedMerchant.name, skillId);
                                                setInteractMessage(`Successfully completed ${studyDays} ${studyDays === 1 ? 'day' : 'days'} of ${skill.name} training under ${selectedMerchant.name} (Rank ${targetRank}), followed by ${studyDays} ${studyDays === 1 ? 'day' : 'days'} of downtime integration. Total elapsed time: ${totalDays} days. Cost: ${formatCoins(finalCostCp)}. HP and fatigue fully restored!`);
                                              }}
                                              disabled={!meetsRep || !hasBanked || !canAfford}
                                              className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-3xs font-extrabold cursor-pointer transition-colors disabled:bg-slate-800 disabled:text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                                              title={
                                                !meetsRep ? "Reputation requirement not met." :
                                                !hasBanked ? "No banked training sessions! Complete adventures to earn sessions." :
                                                !canAfford ? "Cannot afford this training cost." :
                                                `Train ${skill.name} to Rank ${targetRank}`
                                              }
                                            >
                                              {!meetsRep ? '🔒 Locked' : `Train Rank ${targetRank}`}
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Interaction Feedback Log */}
                      {interactMessage && (
                        <div className="mt-4 p-3 bg-slate-950/80 border border-amber-600/20 rounded-lg text-3xs text-amber-305 font-mono leading-relaxed">
                          ⚡ {interactMessage}
                        </div>
                      )}
                    </>
                  )}

                </div>

              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center p-6 text-slate-500 italic">
                Select a Trade Hub and a Merchant from the sidebar to trade.
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
