// Item database and carrying capacity calculator for Shattered Saga
import { GENERIC_ITEM_VALUE_BY_NAME, coinValue } from '../data/economy';
import { parseStrungBow, STARFALL_BOWSTRING } from './bowstring';
import { gearValue } from '../data/gearStats';
import { isKeepsake } from '../data/trustGifts';

export const ITEMS_DATABASE = {
  // Backpacks (Gear Slot: backpack)
  'Small Backpack': { weight: 2.0, volume: 0, slot: 'backpack', capacity: 25.0, desc: 'A basic canvas backpack holding up to 25 L of gear.' },
  'Medium Backpack': { weight: 3.5, volume: 0, slot: 'backpack', capacity: 40.0, desc: 'A reinforced leather backpack holding up to 40 L of gear.' },
  'Large Backpack': { weight: 5.0, volume: 0, slot: 'backpack', capacity: 60.0, desc: 'A heavy-duty frame backpack holding up to 60 L of gear.' },

  // Belt / Hip Gear (Gear Slot: hip_left, hip_right)
  'Weapon Sheath': { weight: 1.0, volume: 1.0, slot: 'hip', desc: 'A leather belt frog to sheath a small or medium weapon.' },
  'Small Quiver': { weight: 1.0, volume: 1.5, slot: 'hip', capacity: 25, desc: 'A hip quiver storing up to 25 arrows.' },
  'Large Quiver': { weight: 2.0, volume: 2.5, slot: 'hip', capacity: 40, desc: 'A reinforced leather quiver storing up to 40 arrows.' },

  // Weapons & Shields (Slots: hand_left, hand_right, hip_left_sheathed, hip_right_sheathed)
  'Aether-Wrench': { weight: 3.0, volume: 2.0, slot: 'hand', subslot: 'medium', properties: '+1 Coordination rolls, bypass mechanical checks' },
  '+1 Dagger (Voss Crest)': { weight: 1.5, volume: 1.0, slot: 'hand', subslot: 'small', properties: '+1 Light Weapon. Fire affinity: light a normal flame once per rest/day.' },
  'Redvein-Tempered Shiv +1': { weight: 1.0, volume: 0.6, slot: 'hand', subslot: 'small', properties: '+1 One-Handed Weapons, 1d4+1 piercing. Forged from scrap mine steel and Redvein dust; hums faintly near cursed ore.' },
  '+1 Shield (Voss Crest)': { weight: 6.0, volume: 4.0, slot: 'hand', subslot: 'large', properties: '+1 Blocking, soak 1d6 + 1. Aether affinity: reveal alignment, curse, undead taint, or possession once per rest/day.' },
  'Glass Thorn Dagger': { weight: 1.5, volume: 1.0, slot: 'hand', subslot: 'small', properties: '+1 Light Weapon, 1d4 piercing. On hit, 50% poison chance; poisoned enemy has a 25% chance to miss its next attack. Water affinity raises the poison chance to 75%.' },
  'Black-Crown Longbow': { weight: 3.5, volume: 3.0, slot: 'hand', subslot: 'large', properties: '+1 ranged combat, +1 damage, requires arrows. Fire affinity adds +2 fire damage once per 8 hours.' },
  'Basalt Warhammer': { weight: 8.0, volume: 5.0, slot: 'hand', subslot: 'large', properties: 'Heavy blunt weapon' },
  'Basalt Warhammer +2': { weight: 8.0, volume: 5.0, slot: 'hand', subslot: 'large', properties: '+2 Two-Handed Weapons, 1d10 blunt. Once per rest, add +2 fire damage on a hit; Fire affinity resets this every 8 hours.' },
  'Flame-ward Shield': { weight: 7.0, volume: 4.0, slot: 'hand', subslot: 'large', properties: 'Resist fire damage' },
  'Flame-ward Shield +2': { weight: 7.0, volume: 4.0, slot: 'hand', subslot: 'large', properties: '+2 Blocking against fire, heat, and elemental attacks; +1 Blocking otherwise; soak 1d6 + 2. Fire affinity ignores first fire damage once per 8 hours.' },
  'Sky-Stalker Bow': { weight: 3.5, volume: 3.5, slot: 'hand', subslot: 'large', properties: 'Requires arrows' },
  'Sky-Stalker Composite Bow +2': { weight: 3.5, volume: 3.5, slot: 'hand', subslot: 'large', properties: '+2 ranged combat, 1d8+1 piercing, requires arrows. Air affinity ignores wind, height, and unstable footing penalties.' },
  'Starfall Bowstring +3': { weight: 0.2, volume: 0.2, slot: null, subslot: null, properties: 'Install on one bow, permanently (Install button in the inventory): the bow becomes +3 plus half its own bonus, rounded up. Once per rest, an arrow strikes an incorporeal, flying, or astral target normally; Air affinity also ignores cover.' },
  'Champion Maul +2': { weight: 9.0, volume: 6.0, slot: 'hand', subslot: 'large', properties: '+2 Two-Handed Weapons, 1d10+1 blunt. Earth affinity knocks prone on critical hit.' },
  'Frostfire Glaive +3': { weight: 8.5, volume: 6.0, slot: 'hand', subslot: 'large', properties: '+3 Two-Handed Weapons, 1d10 edged or piercing. Once per rest, add +3 elemental damage; Water affinity may slow instead of damaging.' },
  'Dawnbound Sickle +3': { weight: 2.0, volume: 1.5, slot: 'hand', subslot: 'medium', properties: '+3 One-Handed Weapons, 1d6 edged. Strong against roots, vines, famine spirits, and pact-bound growth; Earth affinity grants rooted resistance once per rest.' },
  "Kaelen's Tempered Sledge": { weight: 7.0, volume: 4.5, slot: 'hand', subslot: 'large', properties: 'Heavy Weapon +1; deals devastating crushing blows; grants +1 to Athletics and Smithing checks.' },
  'Torch': { weight: 1.0, volume: 1.0, slot: 'hand', subslot: 'small', properties: 'Illuminates dark areas, inflicts fire damage' },
  'Wooden Shield': { weight: 5.0, volume: 3.5, slot: 'hand', subslot: 'large', properties: 'Basic shield' },
  'Iron Greatsword': { weight: 9.0, volume: 6.0, slot: 'hand', subslot: 'large', properties: 'Two-handed heavy weapon' },
  'Steel Shortsword': { weight: 3.0, volume: 2.0, slot: 'hand', subslot: 'medium', properties: 'Standard sidearm' },
  'Hunting Bow': { weight: 3.0, volume: 3.0, slot: 'hand', subslot: 'large', properties: 'Ranged weapon' },
  'Iron Hatchet': { weight: 2.5, volume: 1.5, slot: 'hand', subslot: 'medium', properties: 'Light chopping tool' },

  // Weapons with traits (Hans 2026-11-18; stats and traits in data/gearStats.js)
  'Short Bow': { weight: 2.0, volume: 2.5, slot: 'hand', subslot: 'large', properties: 'Quick: two shots per action' },
  'Longbow': { weight: 3.0, volume: 3.5, slot: 'hand', subslot: 'large', properties: 'Steady, powerful shots' },
  'Crossbow': { weight: 6.0, volume: 4.0, slot: 'hand', subslot: 'large', properties: 'Hard-hitting, armor-piercing, slow to reload' },
  'Rapier': { weight: 2.5, volume: 2.0, slot: 'hand', subslot: 'medium', properties: 'Finesse blade' },
  'Spear': { weight: 4.0, volume: 4.0, slot: 'hand', subslot: 'large', properties: 'Reach' },
  'Throwing Knife': { weight: 0.5, volume: 0.3, slot: 'hand', subslot: 'small', properties: 'Made to throw' },
  'Throwing Axe': { weight: 1.5, volume: 1.0, slot: 'hand', subslot: 'medium', properties: 'Made to throw' },
  'Javelin': { weight: 2.0, volume: 3.0, slot: 'hand', subslot: 'medium', properties: 'Made to throw' },
  // Heavy armor and its metal (Hans 2026-11-20; utils/forging.js).
  'Steel Plate': { weight: 4.0, volume: 2.0, slot: null, subslot: null, properties: 'Armor plate stripped from a plate-armored knight. A smith forges 4 Steel Plates or Iron Ingots into plate armor.' },
  'Iron Ingot': { weight: 5.0, volume: 1.0, slot: null, subslot: null, properties: 'Smelted iron. A smith forges 4 Iron Ingots or Steel Plates into plate armor.' },
  'Forged Plate Armor': { weight: 45.0, volume: 18.0, slot: 'body', properties: 'Heavy armor: absorbs 1d6 damage (+2 against blades, -2 against blunt blows), -2 to dodge, very heavy.' },
  "Durn's Arena Plate": { weight: 45.0, volume: 18.0, slot: 'body', properties: 'Heavy armor from the arena champion: absorbs 1d6 damage (+2 against blades, -2 against blunt blows), -2 to dodge, very heavy.' },
  'Darts': { weight: 0.5, volume: 0.3, slot: null, subslot: null, properties: 'Thrown two at a time, 1d3 each' },
  'Rocks': { weight: 3.0, volume: 1.5, slot: null, subslot: null, properties: 'Thrown: 1d2, -1 to hit' },
  'Flail': { weight: 5.0, volume: 3.0, slot: 'hand', subslot: 'medium', properties: 'Wraps around shields' },
  'Mace': { weight: 4.0, volume: 2.5, slot: 'hand', subslot: 'medium', properties: 'Crushing' },
  'Battle Axe': { weight: 8.0, volume: 5.0, slot: 'hand', subslot: 'large', properties: 'Huge, unwieldy blows' },
  'Halberd': { weight: 9.0, volume: 6.5, slot: 'hand', subslot: 'large', properties: 'Long haft for parrying' },
  'Warhammer': { weight: 8.0, volume: 5.0, slot: 'hand', subslot: 'large', properties: 'Crushing' },

  // Worn Gear (Slots: head, neck, body, legs, feet, hands_gloves)
  'Leather Helmet': { weight: 2.0, volume: 2.0, slot: 'head', desc: 'Basic leather protection.' },
  'Iron Plate Helm': { weight: 4.0, volume: 3.0, slot: 'head', desc: 'Heavy steel helmet.' },
  'Mage Hood': { weight: 0.5, volume: 1.0, slot: 'head', desc: 'Soft fabric hood.' },
  'Saint Orra\'s Veil +3': { weight: 0.2, volume: 0.5, slot: 'head', properties: '+3 Insight or Divine Communion when judging truth, possession, doubles, or reflected identities. Aether affinity sees through one illusion, possession, or false double once per rest.' },
  'Holy Emblem': { weight: 0.2, volume: 0.2, slot: 'neck', properties: 'Sacred focus. Grants +1 to Divine Communion and Divine Manifestation checks when worn or carried.' },
  'Polished Holy Emblem': { weight: 0.2, volume: 0.2, slot: 'neck', properties: 'Consecrated focus. Grants +1 to Divine Communion and Divine Manifestation checks when worn or carried.' },
  'Silver Holy Symbol': { weight: 0.3, volume: 0.2, slot: 'neck', properties: 'Silver sacred focus. Grants +1 to Divine Communion and Divine Manifestation checks when worn or carried.' },
  'Gilded Holy Symbol': { weight: 0.4, volume: 0.3, slot: 'neck', properties: 'Gilded sacred focus. Grants +2 to Divine Communion and Divine Manifestation checks when worn or carried.' },
  'Gilded Holy Symbol +1': { weight: 0.4, volume: 0.3, slot: 'neck', properties: 'Masterwork gilded focus. Grants +2 to Divine Communion and Divine Manifestation checks when worn or carried.' },
  'Demon-Cult Amulet': { weight: 0.5, volume: 0.5, slot: 'neck', properties: 'Amulet of shadow' },
  'Living Thorn Charm': { weight: 0.3, volume: 0.4, slot: 'neck', properties: '+1 Survival, Tracking, or Animal Rapport in forests and wild growth. Earth affinity identifies safe forage and clean water without a check.' },
  'Amulet of Tide-Taming': { weight: 0.5, volume: 0.5, slot: 'neck', properties: 'Breathe underwater for one scene once per rest; +1 Survival or Athletics in water hazards. Water affinity extends breathing to close allies.' },
  "Silas's Bone Fang": { weight: 0.2, volume: 0.2, slot: 'neck', properties: 'Grants +1 to Animal Rapport and all rolls involving animals.' },
  'Blessed Bell Clapper': { weight: 0.8, volume: 0.6, slot: 'neck', properties: 'Once per rest, restore full Divine SP or stabilize all dying allies in the scene. Aether affinity repels undead for one round.' },
  'Frostfire Heart': { weight: 1.0, volume: 1.0, slot: 'neck', properties: 'Once per rest, choose Flame Stance or Frost Stance for one scene. Water affinity grants party cold ward during Frost Stance.' },
  'Leather Armor': { weight: 12.0, volume: 6.0, slot: 'body', desc: 'Light leather padding.' },
  'Steel Chainmail': { weight: 25.0, volume: 10.0, slot: 'body', desc: 'Heavy chainmail protection.' },
  'Mage Robes': { weight: 3.0, volume: 4.0, slot: 'body', desc: 'Cloth robes flowing with mana.' },
  'Leather Pants': { weight: 4.0, volume: 3.0, slot: 'legs', desc: 'Sturdy leather leggings.' },
  'Plate Greaves': { weight: 8.0, volume: 4.0, slot: 'legs', desc: 'Heavy metal shin guards.' },
  'Leather Boots': { weight: 3.0, volume: 3.0, slot: 'feet', desc: 'Worn traveler boots.' },
  'Steel Sabatons': { weight: 5.0, volume: 3.5, slot: 'feet', desc: 'Heavy plate sabatons.' },
  'Leather Gloves': { weight: 1.0, volume: 1.0, slot: 'hands', desc: 'Supple leather gloves.' },
  'Plate Gauntlets': { weight: 2.5, volume: 1.5, slot: 'hands', desc: 'Heavy steel gauntlets.' },

  // Jewelry (Slots: ring_left, ring_right)
  'Aldric\'s Signet Ring': { weight: 0.1, volume: 0.1, slot: 'ring', properties: 'Voss crest signet' },
  'Silver Ring': { weight: 0.1, volume: 0.1, slot: 'ring', properties: 'Simple ring' },
  'Gold Ring': { weight: 0.1, volume: 0.1, slot: 'ring', properties: 'Valuable gold band' },

  // Base Items & Consumables (Inventory only)
  'Bedroll': { weight: 3.0, volume: 3.5, desc: 'Cushioned travel roll. Carrying one grants +2 bonus HP recovery whenever you take a fed 8-hour rest.' },
  'Tinderbox': { weight: 0.5, volume: 0.5, desc: 'Flint, steel, and dry charcloth. Lights campfires and torches reliably without a survival check.' },
  'Waterskin': { weight: 1.0, volume: 1.0, desc: 'Holds clean drinking water. Carrying one keeps you hydrated on the road and grants +1 bonus HP recovery on a fed rest.' },
  'Lockpicks': { weight: 0.3, volume: 0.2, properties: 'Spring-steel picks and tension wrench. Required for Lockpicking checks on locked chests, manacles, and doors.' },
  'Rope (50 ft)': { weight: 5.0, volume: 3.0, desc: 'Sturdy hempen coil for climbing shafts, lashing loads, crossing chasms, or binding captives.' },
  'Spider-Silk Bundle': { weight: 1.0, volume: 1.5, properties: 'Crafting material. During downtime, upgrade one body armor to gain +1 soak against piercing damage.' },
  'Rations': { weight: 0.5, volume: 0.5, desc: 'Trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Rations (5)': { weight: 2.5, volume: 2.5, desc: '5 days of trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Rations (4)': { weight: 2.0, volume: 2.0, desc: '4 days of trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Rations (3)': { weight: 1.5, volume: 1.5, desc: '3 days of trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Rations (2)': { weight: 1.0, volume: 1.0, desc: '2 days of trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Rations (1)': { weight: 0.5, volume: 0.5, desc: '1 day of trail food. Consuming 1 ration during an 8-hour rest restores fatigue, SP, and base HP (boosted by Bedroll & Waterskin).' },
  'Holy Water': { weight: 1.0, volume: 1.0, desc: 'Consecrated vial. Throw in combat for 2d6 radiant damage against unholy foes and to weaken incorporeal spirits.' },
  'Water-Breathing Elixir': { weight: 0.5, volume: 0.5, desc: 'Alchemical draught granting safe underwater breathing for one scene. Consumed on use.' },
  'Freezing Venom Vial': { weight: 0.5, volume: 0.5, desc: 'Coat a weapon before striking to add frost-venom damage on your next hit. Consumed on use.' },
  'Alchemical Acid Flask': { weight: 1.0, volume: 1.0, desc: 'Throw in combat for 2d4 corrosive damage that ignores armor.' },
  'Chronicle Hourglass': { weight: 1.0, volume: 1.0, desc: 'A magical hourglass that allows you to replay a completed quest. Consumed on use.' },
  'Pearl Memory Scale': { weight: 0.5, volume: 0.5, properties: 'Once per rest, immediately reroll a failed Lore, Insight, Perception, Negotiation, or Deception check with a +2 bonus. Cost: -1 to that skill until rest (waived for Aether affinity).' },
  'Masterwork Tool Kit +2': { weight: 5.0, volume: 4.0, slot: 'backpack', properties: '+2 Crafting and +2 Smithing checks when equipped or unpacked. Air affinity completes one field repair in half time once per rest.' },
  'Boiling Sea Charter': { weight: 0.1, volume: 0.1, desc: 'A maritime chart containing navigation offsets to sail safely through the Boiling Sea planar storms. Consumed on use.' },
  'Everwarm Elixir': { weight: 0.5, volume: 0.5, desc: 'An alchemical elixir that raises body temperature, shielding the drinker from absolute-zero freezing winds. Consumed on use.' },
  'Siren Glass Charm': { weight: 0.2, volume: 0.2, desc: 'A protective elven charm that resonates to disrupt the hypnotic frequencies of Siren songs. Consumed on use.' },
  "Skritt's Lockpick Shim": { weight: 0.1, volume: 0.1, properties: 'Grants +1 to Thievery and Trapping checks.' },
  'Clockwork Mainspring': { weight: 0.3, volume: 0.3, properties: 'Grants +1 to Crafting and Arcane Drawing checks.' },
  'Consecrated Healing Draught': { weight: 0.5, volume: 0.5, properties: "One-use miracle draught: Cleanses poison, disease, all bleeding tiers, and restores 6 HP. Confers Sister Maren's Benediction: +1 to social checks with local NPCs." },

  // Road-patrol & encounter loot (catalogued for inspection, equipping, and trade)
  'Bandit Iron Cleaver': { weight: 3.0, volume: 1.5, slot: 'hand', subslot: 'medium', desc: 'A heavy notched iron cleaver favored by highwaymen.' },
  'Brigand Hunting Sling': { weight: 0.4, volume: 0.3, slot: 'hand', subslot: 'small', desc: 'A braided leather hunting sling used to hurl stones from cover.' },
  'Goblin Sling': { weight: 0.3, volume: 0.2, slot: 'hand', subslot: 'small', desc: 'A scrap-leather goblin sling, rough but quick to loose.' },
  'Heavy Arena Spatha': { weight: 3.5, volume: 2.0, slot: 'hand', subslot: 'medium', desc: 'A broad-bladed pit-fighter sword built for punishing slashes.' },
  'Aether Shard': { weight: 0.3, volume: 0.2, desc: 'A faintly humming sliver of crystallized aether prized by arcane crafters and merchants.' },
  'Blight Ward Charm': { weight: 0.2, volume: 0.2, slot: 'neck', desc: 'A carved bog-wood charm hung against rot, fever, and creeping blight.' },
  'Volatile Brimstone': { weight: 0.5, volume: 0.4, desc: 'Pungent yellow brimstone chunks useful for alchemy, firestarters, or trade.' },
  'Gladiator Vow Token': { weight: 0.2, volume: 0.1, desc: 'A stamped bronze pit-mark traded among fighters and arena patrons.' },
  'Frost-Wolf Pelt': { weight: 4.0, volume: 3.5, desc: 'Thick silver-white winter pelt prized by furriers and northern outfitters.' },
  'Glacial Ice Crystal': { weight: 0.5, volume: 0.4, desc: 'A cold-forged shard of eternal ice that refuses to melt at room temperature.' },
  'Frost Ward Talisman': { weight: 0.3, volume: 0.2, slot: 'neck', desc: 'A silver-bound talisman etched with northern heat runes to blunt bitter cold.' },
  'Plague Doctor Mask': { weight: 0.8, volume: 1.0, slot: 'head', desc: 'A waxed leather beaked mask stuffed with cleansing herbs to filter foul air.' },
  'Consecrated Linen Wrap': { weight: 0.4, volume: 0.4, desc: 'Blessed temple linen used to bind grievous wounds and ward off infection.' },
  'Astral Shard': { weight: 0.3, volume: 0.2, desc: 'A starlight-flecked planar crystal sought by scholars and artificers.' },
  'Astral Focusing Prism': { weight: 0.6, volume: 0.5, desc: 'A faceted crystal lens that channels ambient aether; fetches a high price from mages.' },
  'Lucky Pebble': { weight: 0.1, volume: 0.1, desc: 'A smooth river stone worn glossy by anxious thumbs; travelers swear it brings good fortune.' },
  'Common Scroll': { weight: 0.2, volume: 0.2, desc: 'Rolled parchment holding readable lore, a regional chart, or a minor ritual reference.' },
  'Rare Scroll': { weight: 0.2, volume: 0.2, desc: 'Illuminated vellum inscribed with a coveted spell formula, forgotten secret, or historical record.' }
};

// Clean name helper (e.g. "Rations (5)" -> "Rations")
export function cleanItemName(itemName) {
  return itemName.replace(/\s*\(\d+\)$/, '').trim();
}

function getGenericValue(itemName) {
  // "Rations (3)" / "Ration (1)": priced per ration, whatever the plural.
  const rationQty = itemName.match(/^rations?\s*\((\d+)\)$/i);
  if (rationQty && GENERIC_ITEM_VALUE_BY_NAME.Ration) {
    const valueCp = parseInt(rationQty[1], 10) * GENERIC_ITEM_VALUE_BY_NAME.Ration.valueCp;
    return { valueCp, value: coinValue(valueCp), valueCategory: 'provisions' };
  }
  const exact = GENERIC_ITEM_VALUE_BY_NAME[itemName];
  const clean = GENERIC_ITEM_VALUE_BY_NAME[cleanItemName(itemName)];
  if (exact || clean) {
    const match = exact || clean;
    const qtyMatch = itemName.match(/\((\d+)\)/);
    if (qtyMatch && cleanItemName(itemName).toLowerCase().includes('ration')) {
      const valueCp = parseInt(qtyMatch[1], 10) * GENERIC_ITEM_VALUE_BY_NAME.Ration.valueCp;
      return { valueCp, value: coinValue(valueCp), valueCategory: 'provisions' };
    }
    return { valueCp: match.valueCp, value: match.value, valueCategory: match.category };
  }
  const nameLower = itemName.toLowerCase();
  // Ordinary weapons and shields are priced by what they do (data/gearStats.js),
  // so an iron shield is worth more than a wooden one. Enchanted (+N) gear
  // keeps the magical price bands below.
  if (!/\+\d/.test(itemName)) {
    const gear = gearValue(itemName);
    if (gear) return { valueCp: gear.valueCp, value: coinValue(gear.valueCp), valueCategory: gear.category };
  }
  const fallback = [
    ['+3', '+3 Weapon'],
    ['+2 shield', '+2 Shield'],
    ['+2', '+2 Weapon'],
    ['+1 shield', '+1 Shield'],
    ['+1', '+1 Weapon'],
    ['greatsword', 'Greatsword'],
    ['warhammer', 'Warhammer'],
    ['longsword', 'Longsword'],
    ['shortsword', 'Shortsword'],
    ['rapier', 'Shortsword'],
    ['cutlass', 'Shortsword'],
    ['hatchet', 'Hatchet'],
    ['dagger', 'Dagger'],
    ['knife', 'Knife'],
    ['bow', 'Hunting Bow'],
    ['shield', 'Wooden Shield'],
    ['chainmail', 'Steel Chainmail'],
    ['leather armor', 'Leather Armor'],
    ['helm', 'Plate Helm'],
    ['gauntlet', 'Plate Gauntlets'],
    ['backpack', 'Medium Backpack'],
    ['lockpick', 'Lockpicks'],
    ['tool', 'Crafting Tools'],
    ['satchel', 'Healer\'s Satchel'],
    ['bandage', 'Bandages (5)'],
    ['herb', 'Healing Herbs'],
    ['poultice', 'Poultice'],
    ['holy water', 'Holy Water'],
    ['acid', 'Acid Flask'],
    ['venom', 'Venom Vial'],
    ['elixir', 'Major Potion or Elixir'],
    ['potion', 'Minor Potion or Elixir'],
    ['scroll', 'Common Scroll'],
    ['ring', 'Silver Ring'],
    ['gem', 'Small Gemstone'],
    ['relic', 'Minor Relic'],
  ].find(([keyword]) => nameLower.includes(keyword));
  if (fallback) {
    const match = GENERIC_ITEM_VALUE_BY_NAME[fallback[1]];
    return { valueCp: match.valueCp, value: match.value, valueCategory: match.category };
  }
  return { valueCp: 0, value: coinValue(0), valueCategory: 'misc' };
}

/**
 * What a downtime merchant values an item at before their rate. Items the price
 * tables don't know are keepsakes worth 1 gp. Counted stacks must go through
 * getItemDetails: a table miss once priced "Rations (1)" at 1 gp, more than a
 * whole fresh pack cost.
 */
export function resaleValueCp(itemName) {
  if (isKeepsake(itemName)) return 0; // found to be given, never sold
  return GENERIC_ITEM_VALUE_BY_NAME[itemName]?.valueCp || getItemDetails(itemName).valueCp || 100;
}

/**
 * Take an item that left the pack off the body too. Worn gear is listed in both
 * places, so selling worn armor used to keep its protection. One worn copy is
 * cleared for each copy the pack no longer holds.
 */
export function clearLostEquipment(equipment, inventory, itemName) {
  const next = { ...(equipment || {}) };
  const held = (inventory || []).filter((i) => i === itemName).length;
  const worn = Object.keys(next).filter((slot) => next[slot] === itemName);
  for (const slot of worn.slice(0, Math.max(0, worn.length - held))) {
    next[slot] = null;
    // Losing a scabbard also empties it, as in unequipItem.
    if (`${slot}_sheathed` in next) next[`${slot}_sheathed`] = null;
  }
  return next;
}

// Get weight, volume, slot and properties for any item
export function getItemDetails(itemName) {
  if (!itemName) return { name: '', weight: 0, volume: 0, slot: null, subslot: null, properties: '', valueCp: 0, value: coinValue(0), valueCategory: 'misc' };

  if (isKeepsake(itemName)) {
    return { weight: 0.1, volume: 0.1, slot: null, subslot: null, desc: 'A keepsake. Somebody would treasure this.', properties: 'Gift for a trainer', valueCp: 0, value: coinValue(0), valueCategory: 'keepsake' };
  }

  // A Starfall-strung bow is its base bow plus the installed string.
  const strung = parseStrungBow(itemName);
  if (strung) {
    const bow = getItemDetails(strung.baseName);
    const string = getItemDetails(STARFALL_BOWSTRING);
    const valueCp = (bow.valueCp || 0) + (string.valueCp || 0);
    return {
      ...bow,
      valueCp,
      value: coinValue(valueCp),
      valueCategory: 'magical_weapons',
      properties: `${bow.properties ? `${bow.properties} ` : ''}Starfall Bowstring installed (permanent): +${strung.bonus} total. Once per rest, an arrow strikes an incorporeal, flying, or astral target normally; Air affinity also ignores cover.`,
    };
  }

  const clean = cleanItemName(itemName);
  const dbMatch = ITEMS_DATABASE[itemName] || ITEMS_DATABASE[clean];
  
  if (dbMatch) {
    const valueDetails = getGenericValue(itemName);
    // If it's a ration pack, scale weight/volume by current quantity
    const qtyMatch = itemName.match(/\((\d+)\)/);
    if (qtyMatch && clean.toLowerCase().includes('ration')) {
      const qty = parseInt(qtyMatch[1], 10);
      return {
        ...dbMatch,
        weight: qty * 0.5,
        volume: qty * 0.5,
        ...valueDetails
      };
    }
    return { ...dbMatch, ...valueDetails };
  }
  
  // Keyword fallbacks for dynamically generated items
  const nameLower = itemName.toLowerCase();
  let weight = 1.0;
  let volume = 1.0;
  let slot = null;
  let subslot = null;
  let properties = '';

  if (nameLower.includes('dagger') || nameLower.includes('knife')) {
    weight = 1.5; volume = 1.0; slot = 'hand'; subslot = 'small';
  } else if (nameLower.includes('shortsword') || nameLower.includes('rapier') || nameLower.includes('cutlass') || nameLower.includes('hatchet') || nameLower.includes('sickle') || nameLower.includes('mace') || nameLower.includes('club')) {
    weight = 3.0; volume = 2.0; slot = 'hand'; subslot = 'medium';
  } else if (nameLower.includes('sword') || nameLower.includes('greatsword') || nameLower.includes('axe') || nameLower.includes('warhammer') || nameLower.includes('hammer') || nameLower.includes('sledge') || nameLower.includes('maul') || nameLower.includes('spear') || nameLower.includes('glaive') || nameLower.includes('halberd') || nameLower.includes('scythe') || nameLower.includes('flail') || nameLower.includes('staff')) {
    weight = 6.0; volume = 4.0; slot = 'hand'; subslot = 'large';
  } else if (nameLower.includes('bow') || nameLower.includes('crossbow')) {
    weight = 3.5; volume = 3.0; slot = 'hand'; subslot = 'large';
  } else if (nameLower.includes('shield') || nameLower.includes('buckler')) {
    weight = 5.5; volume = 3.5; slot = 'hand'; subslot = 'large';
  } else if (nameLower.includes('helmet') || nameLower.includes('circlet') || nameLower.includes('hood') || nameLower.includes('cowl')) {
    weight = 2.0; volume = 2.0; slot = 'head';
  } else if (nameLower.includes('armor') || nameLower.includes('mail') || nameLower.includes('robes') || nameLower.includes('plate') || nameLower.includes('cuirass')) {
    weight = 15.0; volume = 7.0; slot = 'body';
  } else if (nameLower.includes('pants') || nameLower.includes('trousers') || nameLower.includes('greaves') || nameLower.includes('leggings')) {
    weight = 3.5; volume = 3.0; slot = 'legs';
  } else if (nameLower.includes('boots') || nameLower.includes('shoes') || nameLower.includes('sabatons')) {
    weight = 3.0; volume = 2.5; slot = 'feet';
  } else if (nameLower.includes('gloves') || nameLower.includes('gauntlets')) {
    weight = 1.0; volume = 1.0; slot = 'hands';
  } else if (nameLower.includes('ring')) {
    weight = 0.1; volume = 0.1; slot = 'ring';
  } else if (nameLower.includes('amulet') || nameLower.includes('necklace') || nameLower.includes('pendant') || nameLower.includes('talisman') || nameLower.includes('fang') || nameLower.includes('charm')) {
    weight = 0.3; volume = 0.5; slot = 'neck';
  } else if (nameLower.includes('backpack') || nameLower.includes('pack')) {
    weight = 3.0; volume = 0; slot = 'backpack';
  } else if (nameLower.includes('sheath') || nameLower.includes('frog') || nameLower.includes('belt')) {
    weight = 1.0; volume = 1.0; slot = 'hip';
  } else if (nameLower.includes('quiver')) {
    weight = 1.0; volume = 1.5; slot = 'hip';
  } else if (nameLower.includes('potion') || nameLower.includes('elixir') || nameLower.includes('flask') || nameLower.includes('vial') || nameLower.includes('brew') || nameLower.includes('draught')) {
    weight = 0.5; volume = 0.5;
  } else if (nameLower.includes('shim') || nameLower.includes('lockpick')) {
    weight = 0.1; volume = 0.1;
  } else if (nameLower.includes('ration') || nameLower.includes('food')) {
    weight = 0.5; volume = 0.5;
  }

  // Parse inline custom tags: e.g. "Lead Block (wt: 10, vol: 2)"
  const wtMatch = itemName.match(/wt:\s*([\d.]+)/i);
  const volMatch = itemName.match(/vol:\s*([\d.]+)/i);
  if (wtMatch) weight = parseFloat(wtMatch[1]);
  if (volMatch) volume = parseFloat(volMatch[1]);

  const valueDetails = getGenericValue(itemName);
  return { name: itemName, weight, volume, slot, subslot, properties, ...valueDetails };
}

// Calculate total weight, volume and encumbrance metrics
export function calculateWeightAndVolume(character) {
  const power = character.attributes?.power || 1;
  const vigor = character.attributes?.vigor || 1;

  // Companion pack-mule bonus: active companions help carry supplies (+20 lb, +15 L each)
  const companionCount = Array.isArray(character.companions) ? character.companions.length : 0;

  // Max weight = 30 + 15 * Power + 5 * Vigor + 20 * companions
  const maxWeight = 30 + 15 * power + 5 * vigor + companionCount * 20;

  // Max volume is determined by equipped backpack (default pockets = 8 L) + 15 L per companion
  const backpackItem = character.equipment?.backpack;
  const backpackDetails = backpackItem ? getItemDetails(backpackItem) : null;
  const maxVolume = (backpackDetails?.capacity || 8.0) + companionCount * 15;

  let totalWeight = 0;
  let totalVolume = 0;

  // Resolve sheathed arrow volume discounts
  let totalQuiverCapacity = 0;
  const hipSlots = ['hip_left', 'hip_right'];
  hipSlots.forEach(slot => {
    const eqItem = character.equipment?.[slot];
    if (eqItem) {
      const details = getItemDetails(eqItem);
      if (details.capacity && details.slot === 'hip') {
        // Quiver equipped
        totalQuiverCapacity += details.capacity;
      }
    }
  });

  // Keep track of arrows currently sheathed to subtract from backpack volume
  let sheathedArrowsCount = 0;

  // Gather equipped list to deduct volume
  const equippedList = Object.values(character.equipment || {}).filter(v => v !== null);

  (character.inventory || []).forEach(item => {
    const details = getItemDetails(item);
    totalWeight += details.weight;

    // Check if this item is currently equipped
    const eqIdx = equippedList.indexOf(item);
    if (eqIdx !== -1) {
      // Worn on body - takes 0 volume
      equippedList.splice(eqIdx, 1);
    } else {
      // Check for arrows to discount under quiver capacity
      const arrowMatch = item.match(/Arrows?\s*\((\d+)\)/i);
      if (arrowMatch && totalQuiverCapacity > sheathedArrowsCount) {
        const count = parseInt(arrowMatch[1], 10);
        const freeSlotsAvailable = totalQuiverCapacity - sheathedArrowsCount;
        const freeArrows = Math.min(count, freeSlotsAvailable);
        
        sheathedArrowsCount += freeArrows;
        
        // Calculate volume for remaining unsheathed arrows (each arrow pack defaults to 0.05 L volume)
        const leftCount = count - freeArrows;
        totalVolume += leftCount * 0.05;
      } else {
        // Normal item in backpack
        totalVolume += details.volume;
      }
    }
  });

  totalWeight = parseFloat(totalWeight.toFixed(1));
  totalVolume = parseFloat(totalVolume.toFixed(1));

  // Encumbrance calculations
  const weightRatio = totalWeight / maxWeight;
  const volumeRatio = totalVolume / maxVolume;
  
  let isEncumbered = false;
  let isSlowed = false;
  let isOverloaded = false;
  let penaltyPercentage = 0;
  let rollModifier = 0;

  const activeRatio = Math.max(weightRatio, volumeRatio);

  if (activeRatio > 1.0) {
    isOverloaded = true;
    isSlowed = true;
    isEncumbered = true;
  } else if (activeRatio > 0.85) {
    isSlowed = true;
    isEncumbered = true;
  } else if (activeRatio > 0.7) {
    isEncumbered = true;
  }

  // Scaling penalty starts at 70% capacity so normal starting gear + loot stay Light Load
  if (activeRatio > 0.7) {
    const pctAbove = (activeRatio - 0.7) * 100;
    penaltyPercentage = Math.round(pctAbove * 2);
    
    // Flat roll modifier penalty: -1 for every 15% above 70% capacity, capped at -6
    rollModifier = -Math.min(6, Math.max(1, Math.floor(pctAbove / 15)));
  }

  return {
    totalWeight,
    maxWeight,
    totalVolume,
    maxVolume,
    weightRatio: parseFloat((weightRatio * 100).toFixed(0)),
    volumeRatio: parseFloat((volumeRatio * 100).toFixed(0)),
    isEncumbered,
    isSlowed,
    isOverloaded,
    penaltyPercentage,
    rollModifier
  };
}

export function getItemSlot(itemName) {
  const details = getItemDetails(itemName);
  return details.slot;
}

/** Use carried hand slots, not inventory or obsolete weapon/shield aliases. */
export function getEquippedDefenseGear(equipment = {}) {
  const hands = [equipment?.hand_right, equipment?.hand_left].filter(Boolean);
  const isShield = name => /shield|buckler/i.test(name);
  const weaponName = hands.find(name => !isShield(name) && getItemDetails(name).slot === 'hand') || null;
  const shieldName = hands.find(isShield) || null;
  return { weaponName, shieldName };
}

/** Prompt notice appended to a player's action when carrying a heavy load. Keeps SLOWED distinct from OVERLOADED. */
export function formatEncumbrancePromptNotice(encumbrance) {
  if (!encumbrance || (!encumbrance.isOverloaded && !encumbrance.isSlowed)) return '';
  const drivenByVolume = encumbrance.volumeRatio > encumbrance.weightRatio;
  const loadPct = Math.max(encumbrance.weightRatio, encumbrance.volumeRatio);
  const loadKind = drivenByVolume ? 'pack volume' : 'weight';
  if (encumbrance.isOverloaded) {
    return `\n\n[WARNING: Player is OVERLOADED (${loadPct}% ${loadKind} capacity)! Physical movement and actions risk physical collapse. Double fatigue is consumed.]`;
  }
  return `\n\n[Notice: Player is SLOWED (${loadPct}% ${loadKind} capacity, still within carrying capacity — NOT overloaded). Movement is slightly heavier with a minor physical roll penalty; do not describe them as overloaded or exhausted unless their Fatigue stat is actually low.]`;
}

/** Status summary for the GM system prompt's Encumbrance block. */
export function formatEncumbranceStatusLine(encumbrance) {
  if (encumbrance?.isOverloaded) return 'OVERLOADED (Risks collapse, cannot move easily, 2x fatigue costs, heavy penalties)';
  if (encumbrance?.isSlowed) return 'SLOWED (within capacity, NOT overloaded; slightly heavier movement only — check Fatigue stat before describing exhaustion)';
  if (encumbrance?.isEncumbered) return 'ENCUMBERED';
  return 'Light Load';
}
