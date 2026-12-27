// Downtown trade hubs, taverns, and merchants database for completed adventures.
import { shopPriceCp } from './economy';

export const TAVERNS = {
  elemental_crucible: {
    name: "Fivefold Shrine Sanctuary",
    keeper: "Ilyra of the Fivefold Font",
    portrait: "ilyra_of_the_fivefold_font", // public/images/npcs/<adventure>/ilyra_of_the_fivefold_font.webp
    location: "Fivefold Gate",
    mealName: "Font Communion & Consecrated Nectar",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The Mirror of Affinity reflects the elemental balance of your soul, not your strength.",
      "The Guardians of Earth and Fire have argued since the high font cracked.",
      "Aether threads vibrate when planar static approaches from the capital."
    ]
  },
  ashveil_keep: {
    name: "Dermot's Hearthstone Inn",
    keeper: "Dermot Greaves",
    portrait: "dermot_greaves", // public/images/npcs/<adventure>/dermot_greaves.webp
    location: "Ashveil Village Square",
    mealName: "Hearty Mutton Stew & Crusty Bread",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Vance the blacksmith is worried about the quality of coal coming from the south.",
      "Martha says the children used to talk about a hidden trapdoor in the old chapel graveyard.",
      "The Voss family line hasn't been heard of in the capital for over a century."
    ]
  },
  saltblood_mines: {
    name: "The Rusty Shackle Mess",
    keeper: "Krag",
    portrait: "krag", // public/images/npcs/<adventure>/krag.webp
    location: "Prisoner Barracks",
    mealName: "Salted Moss Gruel & Weak Ale",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The guards take twice as long to rotate during the midnight shift change.",
      "Threx keeps all his gold ledgers in an ironbox hidden beneath his office floorboards.",
      "Prisoners talk of a redvein ore vein that glows when there is elemental magic nearby."
    ]
  },
  clockwork_conservatory: {
    name: "The Steam & Spindle Tavern",
    keeper: "Vian",
    portrait: "vian", // public/images/npcs/<adventure>/vian.webp
    location: "Steam-Weaving Gallery",
    mealName: "Steam-Cooked Sausages & Potato Mash",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The Baron's automated servants are wound using brass keys that are coded by serial numbers.",
      "There is a locked chrono-vault beneath the steam gallery that ticks at different rates.",
      "A rogue guardian Unit-7 was spotted wandering the botanical gardens at twilight."
    ]
  },
  obsidian_vault: {
    name: "The Basalt Tankard Tavern",
    keeper: "Breka",
    portrait: "breka", // public/images/npcs/<adventure>/breka.webp (dwarf woman; she/her, never he/him)
    location: "Basalt Ridge Gatehouse",
    mealName: "Spiced Lava-Ridge Roasted Tubers",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The molten lava tubes are unstable. Avoid wearing heavy iron armor if you fall in.",
      "The ancient altar of embers has a slot shaped like a burning heart.",
      "Smugglers carry fire-resistant cloaks to bypass the sulfuric vents."
    ]
  },
  sunken_spire: {
    name: "Archivist's Sanctuary",
    keeper: "Faelar",
    portrait: "faelar", // public/images/npcs/<adventure>/faelar.webp
    location: "Flooded Library Entrance",
    mealName: "Submerged Elven Rations & Kelp Tea",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The elven library towers were submerged during the planar convergence.",
      "Some scroll cases are sealed with water-resistant wax to protect the scrolls.",
      "A tidal siphon junction controls the water levels in the lower archives."
    ]
  },
  astral_sky: {
    name: "The Windrunner's Rest Stop",
    keeper: "Sora",
    portrait: "sora", // public/images/npcs/<adventure>/sora.webp
    location: "Windrunner Sky-Bridges",
    mealName: "Airdraft Nectar & Sweet-Grain Wafers",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Strong wind gusts can carry lightweight travelers off the sky-bridges.",
      "The focal altar is connected to leyline channels floating in the clouds.",
      "Gravity anomalies are more frequent near the clockwork conservatory."
    ]
  },
  iron_colosseum: {
    name: "The Gladiator's Quarters",
    keeper: "Garr",
    portrait: "garr", // public/images/npcs/<adventure>/garr.webp
    location: "Slave Pens",
    mealName: "Gladiator Slop & Barley Tea",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The champion dias is guarded by elite soldiers loyal to the Colosseum Master.",
      "You can bypass the training sand guards by climbing the beast gates.",
      "Merchants in the noble gallery buy items at twice their standard value."
    ]
  },
  blackroot_hollow: {
    name: "The Silk Weaver's Hearth Inn",
    keeper: "Huld",
    portrait: "huld", // public/images/npcs/<adventure>/huld.webp
    location: "Blackroot Village Edge",
    mealName: "Roasted Cave Mushroom & Onion Soup",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Miners refuse to enter the lower molt rift due to spider skittering noises.",
      "Webbed roots can be dissolved using alchemical acid or burned away.",
      "The egg nursery is guarded by a massive brood mother spider."
    ]
  },
  greywash_bandit_crown: {
    name: "The Smuggler's Cask Inn",
    keeper: "Dermot",
    portrait: "dermot", // public/images/npcs/<adventure>/dermot.webp
    location: "Smuggler Mill Base",
    mealName: "Forest Venison Jerky & Honey Mead",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The bandit crown is secretly funded by a wealthy grain merchant.",
      "Deserter camps hold stolen military shields and iron chainmail.",
      "The smuggler base uses the old mill waterwheel to power a hidden lift."
    ]
  },
  merrin_abbey_plague_bells: {
    name: "The Chained Bell Tavern",
    keeper: "Eamon",
    portrait: "eamon", // public/images/npcs/<adventure>/eamon.webp
    location: "Sickfield Hamlet",
    mealName: "Thin Onion Broth & Stale Rye Bread",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The plague bells only ring when the abbey gates are locked from inside.",
      "The infirmary cloister contains botanical records of healing herbs.",
      "The Abbot was last seen carrying a golden signet ring into the tower."
    ]
  },
  glass_orchard_masquerade: {
    name: "The Crystal Goblet Lounge",
    keeper: "Lord Julian",
    portrait: "lord_julian", // public/images/npcs/<adventure>/lord_julian.webp
    location: "Glass Orchard Ballroom",
    mealName: "Spiced Masquerade Wine & Sweet Fruit Skewers",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "An assassination plot is planned for the fountain toast at midnight.",
      "The mirrors in the hedge maze are arranged to reflect invisible light.",
      "Glass orchard trees grow crystal fruit that can be used for alchemy."
    ]
  },
  drowned_market: {
    name: "The Drowned Sailor's Ethereal Tap",
    keeper: "Ghostly Bill",
    portrait: "ghostly_bill", // public/images/npcs/<adventure>/ghostly_bill.webp
    location: "Ghost Bazaar Aisles",
    mealName: "Tidal Eel Stew & Ghostly Ale",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The market dead trade in memories, names, and old historical records.",
      "Ghost bazaar merchants only accept copper and silver coins.",
      "The council vault drowned when the sea walls were intentionally broken."
    ]
  },
  thorn_treaty: {
    name: "The Boundary Stone Inn",
    keeper: "Fletcher",
    portrait: "fletcher", // public/images/npcs/<adventure>/fletcher.webp
    location: "Boundary Stone Field",
    mealName: "Spit-Roasted Pheasant & Hard Cider",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The boundary stones are inscribed with protective sigils that repel roots.",
      "Villagers plan to raid the orchard graves for weapons.",
      "The oath stone circle glows during the solstice."
    ]
  },
  brass_plague_tinkertown: {
    name: "The Gearwise Taproom",
    keeper: "Gizmo",
    portrait: "gizmo", // public/images/npcs/<adventure>/gizmo.webp
    location: "Ticking Market Street",
    mealName: "Lubricated Mushroom Stew & Barley Tea",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The clockwork servants believe biological flesh is inefficient.",
      "Tinkertown workshops sell smithing tools and spare clockwork parts.",
      "The logic foundry core is protected by an automated password system."
    ]
  },
  harvest_hill_hunger: {
    name: "The Feast Hall Hearth",
    keeper: "Elder Thomas",
    portrait: "elder_thomas", // public/images/npcs/<adventure>/elder_thomas.webp
    location: "Choosing Feast Hall",
    mealName: "Thick Cornbread & Sweet Squash Mash",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "The village crops grow three times faster than normal due to a hidden pact.",
      "The hill shrine cellar leads to root chambers beneath the hill.",
      "Elder Thomas hides a silver signet ring in his grain sacks."
    ]
  },
  mirror_war_saint_orra: {
    name: "The Chapel Hospice",
    keeper: "Sister Clara",
    portrait: "sister_clara", // public/images/npcs/<adventure>/sister_clara.webp
    location: "Saint Orra Chapel",
    mealName: "Blessed Wheat Loaf & Spring Water",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Reflected double villagers have a slight silver tint in their eyes.",
      "The chapel mirror requires holy water to cleanse its reflections.",
      "Some doubles are kinder and more helpful than the originals."
    ]
  },
  frostfire_crypt: {
    name: "Frostfire Altar Rest",
    keeper: "Crypt-keeper Silas",
    portrait: "crypt_keeper_silas", // public/images/npcs/<adventure>/crypt_keeper_silas.webp
    location: "Frostfire Crypt Vault",
    mealName: "Ember-Baked Tubers & Melted Ice-Water",
    mealPriceCp: 10,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Silas was once a royal scribe before the frost froze the crypt gates.",
      "Frostfire weapons require both coal and frost shards to retain their properties.",
      "The royal tomb is sealed with a combination key matching the Voss coat of arms."
    ]
  },
  // Peoples hub (data/peoples.js): the goblin village, found through the goblin traders.
  gutterstone_warren: {
    name: "The Leaky Kettle",
    keeper: "Grub-Mother Wickit",
    portrait: "gutterstone_warren/grub_mother_wickit", // an elderly goblin woman: she/her
    location: "Gutterstone Warren",
    mealName: "Mushroom-and-Snail Stew with Acorn Bread",
    mealPriceCp: 6,
    mealFatigueReduce: 2,
    rumorPriceCp: 30,
    rumors: [
      "Skritt was born in the Warren. He sends word home when he can, and he speaks well of the friend who spared him.",
      "The clans keep a long memory. A goblin helped is a debt; a goblin hurt is a feud.",
      "Gash Ironear's war band camps in the gorse when they hunt the ones who wronged the clans."
    ]
  },
  // Peoples hub (data/peoples.js): the dwarf forge hold, found through the dwarf caravan.
  emberdeep_hold: {
    name: "The Anvil and Ember",
    keeper: "Old Durgan Coalbeard",
    portrait: "emberdeep_hold/durgan_coalbeard", // an elderly dwarf man: he/him
    location: "Emberdeep Hold",
    mealName: "Smoked Mountain Goat and Black Rye",
    mealPriceCp: 12,
    mealFatigueReduce: 3,
    rumorPriceCp: 60,
    rumors: [
      "Lothar the Smelter still argues that the Fire Core should never have been touched. He argues it loudly.",
      "Breka of the Basalt Tankard was born in Emberdeep. She left to see the world above and never came back for long.",
      "The clans weigh a stranger by one thing: what they did with the Fire Core."
    ]
  },
  // Peoples hub (data/peoples.js): the last elven home, found through the elven wayfarers.
  silverlight_refuge: {
    name: "The Last Lantern",
    keeper: "Lady Senna of the Last Lantern",
    portrait: "silverlight_refuge/lady_senna", // an elven ghost: she/her
    location: "Silverlight Refuge",
    mealName: "Moonleaf Tea and Honeyed Waybread",
    mealPriceCp: 10,
    mealFatigueReduce: 3,
    rumorPriceCp: 60,
    rumors: [
      "Faelar of the Archivist's Sanctuary is the only living elf who chose to live among humans. The Refuge still argues about it.",
      "Vaelin Deep-Eye was the last archivist of the Sunken Spire. If he was freed, the dead say he is at peace at last.",
      "The elven dead do not forgive easily, but they remember every prayer said for them."
    ]
  },
  // Peoples hub (data/peoples.js): the tide-folk town, found through the tide-folk salvagers.
  pearlgate_grotto: {
    name: "The Tidewrack Tavern",
    keeper: "Tobin Saltgill",
    portrait: "pearlgate_grotto/tobin_saltgill", // a tide-folk man: he/him
    location: "Pearlgate Grotto",
    mealName: "Kelp-Wrapped Fish and Sea-Salt Bread",
    mealPriceCp: 8,
    mealFatigueReduce: 2,
    rumorPriceCp: 40,
    rumors: [
      "Mother-of-Pearl Jax of the drowned market is tide-folk. Half the Grotto owes her a favor; the other half owes her money.",
      "The corsairs of the Boiling Sea hunt tide-folk for their pearls. Nobody here sails east.",
      "Skarra the Drowner leads the raiders who punish grave-robbers. Nobody here will say where she sleeps."
    ]
  },
  // Peoples hub (data/peoples.js): the sky-folk town, found through the skiff traders.
  hightether_aerie: {
    name: "The Updraft",
    keeper: "Cirrus Lightfoot",
    portrait: "hightether_aerie/cirrus_lightfoot", // a young sky-folk man: he/him
    location: "Hightether Aerie",
    mealName: "Skyfruit Stew and Cloudbread",
    mealPriceCp: 9,
    mealFatigueReduce: 2,
    rumorPriceCp: 50,
    rumors: [
      "Sora of the Windrunner's Rest Stop was born here in the Aerie. She went down to the bridges to keep groundlings from falling off them.",
      "Elder Oron is the only groundling scholar the sky-folk elders will listen to.",
      "Storm-Captain Harrow hunts the one who claimed the Focal Core. The elders pretend not to know."
    ]
  }
};

export const MERCHANT_POOLS = {
  blacksmith: [
    { item: "Dagger", baseChance: 0.9, maxStock: 3 },
    { item: "Throwing Knife", baseChance: 0.8, maxStock: 4 },
    { item: "Throwing Axe", baseChance: 0.6, maxStock: 2 },
    { item: "Javelin", baseChance: 0.5, maxStock: 3 },
    { item: "Shortsword", baseChance: 0.8, maxStock: 2 },
    { item: "Longsword", baseChance: 0.7, maxStock: 1 },
    { item: "Greatsword", baseChance: 0.4, maxStock: 1 },
    { item: "Warhammer", baseChance: 0.5, maxStock: 1 },
    { item: "Battle Axe", baseChance: 0.4, maxStock: 1 },
    { item: "Halberd", baseChance: 0.3, maxStock: 1 },
    { item: "Mace", baseChance: 0.6, maxStock: 1 },
    { item: "Flail", baseChance: 0.4, maxStock: 1 },
    { item: "Rapier", baseChance: 0.4, maxStock: 1 },
    { item: "Spear", baseChance: 0.6, maxStock: 2 },
    { item: "Wooden Shield", baseChance: 0.8, maxStock: 2 },
    { item: "Iron Shield", baseChance: 0.5, maxStock: 1 },
    { item: "Leather Armor", baseChance: 0.6, maxStock: 1 },
    { item: "Steel Chainmail", baseChance: 0.3, maxStock: 1 },
    { item: "Leather Helmet", baseChance: 0.5, maxStock: 1 },
    { item: "Leather Boots", baseChance: 0.6, maxStock: 1 },
    { item: "Leather Gloves", baseChance: 0.6, maxStock: 1 },
    { item: "Leather Pants", baseChance: 0.5, maxStock: 1 },
    { item: "Plate Helm", baseChance: 0.4, maxStock: 1 },
    { item: "Plate Gauntlets", baseChance: 0.4, maxStock: 1 },
    { item: "Plate Greaves", baseChance: 0.3, maxStock: 1 },
    { item: "Steel Sabatons", baseChance: 0.3, maxStock: 1 }
  ],
  provisioner: [
    { item: "Rations (5)", baseChance: 1.0, maxStock: 6 },
    { item: "Torch", baseChance: 1.0, maxStock: 10 },
    { item: "Tinderbox", baseChance: 0.9, maxStock: 3 },
    { item: "Waterskin", baseChance: 0.9, maxStock: 4 },
    { item: "Bedroll", baseChance: 0.8, maxStock: 2 },
    { item: "Rope (50 ft)", baseChance: 0.7, maxStock: 2 },
    { item: "Small Backpack", baseChance: 0.6, maxStock: 1 },
    { item: "Medium Backpack", baseChance: 0.4, maxStock: 1 }
  ],
  fletcher: [
    { item: "Hunting Bow", baseChance: 0.8, maxStock: 2 },
    { item: "Short Bow", baseChance: 0.7, maxStock: 1 },
    { item: "Longbow", baseChance: 0.5, maxStock: 1 },
    { item: "Crossbow", baseChance: 0.5, maxStock: 1 },
    { item: "Arrows (20)", baseChance: 0.95, maxStock: 5 },
    { item: "Crossbow Bolts (20)", baseChance: 0.95, maxStock: 5 },
    { item: "Javelin", baseChance: 0.7, maxStock: 4 },
    { item: "Throwing Knife", baseChance: 0.5, maxStock: 3 },
    { item: "Darts (10)", baseChance: 0.7, maxStock: 3 },
    { item: "Leather Armor", baseChance: 0.6, maxStock: 2 }
  ],
  apothecary: [
    { item: "Bandages (5)", baseChance: 0.95, maxStock: 4 },
    { item: "Healing Herbs", baseChance: 0.8, maxStock: 4 },
    { item: "Poultice", baseChance: 0.7, maxStock: 2 },
    { item: "Holy Water", baseChance: 0.5, maxStock: 2 },
    { item: "Acid Flask", baseChance: 0.4, maxStock: 2 },
    { item: "Minor Potion or Elixir", baseChance: 0.3, maxStock: 1 },
    { item: "Everwarm Elixir", baseChance: 1.0, maxStock: 1 }
  ],
  lore_keeper: [
    { item: "Common Scroll", baseChance: 0.7, maxStock: 3 },
    { item: "Rare Scroll", baseChance: 0.3, maxStock: 1 },
    { item: "Chronicle Hourglass", baseChance: 1.0, maxStock: 1 },
    { item: "Boiling Sea Charter", baseChance: 1.0, maxStock: 1 }
  ],
  jeweler: [
    { item: "Silver Ring", baseChance: 0.8, maxStock: 2 },
    { item: "Gold Ring", baseChance: 0.4, maxStock: 1 },
    { item: "Signet Ring", baseChance: 0.2, maxStock: 1 },
    { item: "Siren Glass Charm", baseChance: 1.0, maxStock: 1 }
  ]
};

export const EXCLUSIVE_STOCK = {
  "Vance Coalhand": [
    { item: "Plate Helm", priceCp: 300, reqRelationship: 50, stock: 1 },
    { item: "Steel Chainmail", priceCp: 1200, reqRelationship: 80, stock: 1 }
  ],
  "Mirra Fen": [
    { item: "Healing Herbs", priceCp: 50, reqRelationship: 50, stock: 3 },
    { item: "Poultice", priceCp: 80, reqRelationship: 70, stock: 1 }
  ],
  "Bram": [
    { item: "Rope (50 ft)", priceCp: 80, reqRelationship: 50, stock: 2 },
    { item: "Medium Backpack", priceCp: 100, reqRelationship: 80, stock: 1 }
  ],
  "Cogsmith Kael": [
    { item: "Tinderbox", priceCp: 25, reqRelationship: 50, stock: 2 },
    { item: "Brass Gears", priceCp: 150, reqRelationship: 75, stock: 1 }
  ],
  "Dennis": [
    { item: "Acid Flask", priceCp: 100, reqRelationship: 60, stock: 2 },
    { item: "Minor Potion or Elixir", priceCp: 250, reqRelationship: 80, stock: 1 }
  ],
  "Silas": [
    { item: "Common Scroll", priceCp: 150, reqRelationship: 50, stock: 2 },
    { item: "Rare Scroll", priceCp: 400, reqRelationship: 80, stock: 1 }
  ],
  "Frost-Weaver Karen": [
    { item: "Shortsword", priceCp: 90, reqRelationship: 50, stock: 2 },
    { item: "Wooden Shield", priceCp: 85, reqRelationship: 70, stock: 1 }
  ],
  "Captain Harek": [
    { item: "Longsword", priceCp: 250, reqRelationship: 50, stock: 1 },
    { item: "Steel Chainmail", priceCp: 1100, reqRelationship: 80, stock: 1 }
  ],
  "Master Kaelen": [
    { item: "Fire-Resistant Cloak", priceCp: 500, reqRelationship: 60, stock: 1 },
    { item: "Ember Oil", priceCp: 150, reqRelationship: 80, stock: 2 }
  ],
  "Arena Quartermaster": [
    { item: "Warhammer", priceCp: 450, reqRelationship: 50, stock: 1 },
    { item: "Greatsword", priceCp: 450, reqRelationship: 75, stock: 1 }
  ],
  "Slave-master Horg": [
    { item: "Rope (50 ft)", priceCp: 90, reqRelationship: 50, stock: 2 }
  ],
  "Spidery Weaver": [
    { item: "Small Backpack", priceCp: 45, reqRelationship: 50, stock: 2 },
    { item: "Medium Backpack", priceCp: 90, reqRelationship: 75, stock: 1 }
  ],
  "Hermit Healer": [
    { item: "Healing Herbs", priceCp: 45, reqRelationship: 50, stock: 3 },
    { item: "Poultice", priceCp: 70, reqRelationship: 70, stock: 2 }
  ],
  "Smuggler Pete": [
    { item: "Lockpicks", priceCp: 80, reqRelationship: 50, stock: 3 },
    { item: "Poison Vial", priceCp: 120, reqRelationship: 70, stock: 2 }
  ],
  "Warden Elenya": [
    { item: "Hunting Bow", priceCp: 260, reqRelationship: 60, stock: 1 },
    { item: "Arrows (20)", priceCp: 8, reqRelationship: 50, stock: 3 }
  ],
  "Father Thomas": [
    { item: "Holy Water", priceCp: 100, reqRelationship: 50, stock: 2 },
    { item: "Bandages (5)", priceCp: 25, reqRelationship: 70, stock: 2 }
  ],
  "Ned": [
    { item: "Torch", priceCp: 1, reqRelationship: 40, stock: 5 }
  ],
  "Lord Julian": [
    { item: "Silver Ring", priceCp: 120, reqRelationship: 50, stock: 2 },
    { item: "Gold Ring", priceCp: 350, reqRelationship: 75, stock: 1 }
  ],
  "Madame Sophie": [
    { item: "Silk Robes", priceCp: 200, reqRelationship: 60, stock: 1 }
  ],
  "Forester Jack": [
    { item: "Wooden Shield", priceCp: 80, reqRelationship: 50, stock: 2 },
    { item: "Rope (50 ft)", priceCp: 85, reqRelationship: 70, stock: 1 }
  ],
  "Gethin": [
    { item: "Healing Herbs", priceCp: 40, reqRelationship: 50, stock: 4 },
    { item: "Acid Flask", priceCp: 90, reqRelationship: 80, stock: 2 }
  ],
  "Faelar": [
    { item: "Common Scroll", priceCp: 140, reqRelationship: 55, stock: 2 }
  ],
  "Drowned Custodian": [
    { item: "Tinderbox", priceCp: 30, reqRelationship: 50, stock: 2 }
  ],
  "Spectral Merchant": [
    { item: "Relic Amulet", priceCp: 600, reqRelationship: 75, stock: 1 }
  ],
  "Sunken Merchant": [
    { item: "Waterskin", priceCp: 12, reqRelationship: 40, stock: 2 }
  ],
  "Scrap-King Barnaby": [
    { item: "Brass Gears", priceCp: 130, reqRelationship: 60, stock: 2 },
    { item: "Lockpicks", priceCp: 90, reqRelationship: 55, stock: 3 }
  ],
  "Clockwork Doctor": [
    { item: "Minor Potion or Elixir", priceCp: 220, reqRelationship: 70, stock: 2 },
    { item: "Bandages (5)", priceCp: 20, reqRelationship: 50, stock: 3 }
  ],
  "Thomas": [
    { item: "Rations (5)", priceCp: 22, reqRelationship: 50, stock: 4 }
  ],
  "Earth Shaman": [
    { item: "Healing Herbs", priceCp: 45, reqRelationship: 50, stock: 3 }
  ],
  "Sister Clara": [
    { item: "Holy Water", priceCp: 80, reqRelationship: 60, stock: 2 },
    { item: "Bandages (5)", priceCp: 18, reqRelationship: 50, stock: 4 }
  ],
  "Mirrored Merchant": [
    { item: "Mirror Shard", priceCp: 300, reqRelationship: 70, stock: 1 }
  ]
};

export const TRAINING_EXPERTS = {
  // The Elemental Crucible
  "Ilyra of the Fivefold Font": { skills: ["arcane_drawing", "arcane_shaping"], reqReputation: 30 },

  // Ashveil Keep
  "Vance Coalhand": { skills: ["smithing", "heavy_weapons"], reqReputation: 10 },
  "Martha Greaves": { skills: ["negotiation", "leadership"], reqReputation: 10 },
  "Dermot Greaves": { skills: ["brawling", "insight"], reqReputation: 10 },

  // The Saltblood Mines
  "Mirra Fen": { skills: ["healing", "herbalism"], reqReputation: 20 },
  "Old Salk": { skills: ["brawling", "escapology"], reqReputation: -10, evil: true },
  "Krag": { skills: ["athletics", "performance"], reqReputation: 10 },

  // The Obsidian Vault
  "Hask of Basalt Ridge": { skills: ["survival", "blocking"], reqReputation: 15 },
  "Breka": { skills: ["intimidation", "brawling"], reqReputation: 10 },

  // Whispers of the Sunken Spire
  "Faelar": { skills: ["languages", "lore"], reqReputation: 30 },
  "Naelia the Diver": { skills: ["escapology", "athletics"], reqReputation: 15 },

  // Threads of the Astral Sky
  "Pell Windledger": { skills: ["marksmanship", "perception"], reqReputation: 20 },
  "Sora": { skills: ["acrobatics", "athletics"], reqReputation: 15 },

  // The Clockwork Conservatory
  "Gearwise Noma": { skills: ["crafting", "trapping"], reqReputation: 20 },
  "Vian": { skills: ["alchemy", "performance"], reqReputation: 10 },

  // The Frostfire Crypt
  "Corwin Vell": { skills: ["survival", "light_weapons"], reqReputation: 15 },
  "Crypt-keeper Silas": { skills: ["languages", "perception"], reqReputation: 30 },

  // Chains of the Iron Colosseum
  "Savax the Locker-Keeper": { skills: ["blocking", "heavy_weapons"], reqReputation: 10 },
  "Mirel Voss": { skills: ["intimidation", "deception"], reqReputation: -20, evil: true },
  "Garr": { skills: ["heavy_weapons", "trapping"], reqReputation: -10, evil: true },

  // Blackroot Hollow
  "Etta Bramble": { skills: ["crafting", "herbalism"], reqReputation: 10 },
  "Kessa Voss": { skills: ["tracking", "stealth"], reqReputation: 20 },
  "Huld": { skills: ["thrown_weapons", "animal_rapport"], reqReputation: 10 },

  // Greywash Bandit Crown
  "Jory Pike": { skills: ["light_weapons", "thrown_weapons"], reqReputation: 10 },
  "Candle Nix": { skills: ["thievery", "lockpicking"], reqReputation: -15, evil: true },
  "Dermot": { skills: ["deception", "thievery"], reqReputation: -10, evil: true },

  // Merrin Abbey Plague Bells
  "Sister Elowen": { skills: ["healing", "divine_communion"], reqReputation: 20 },
  "Eamon": { skills: ["divine_manifestation", "insight"], reqReputation: 20 },

  // The Glass Orchard Masquerade
  "Lord Julian": { skills: ["appraise", "deception"], reqReputation: 30 },
  "Velvet Min": { skills: ["stealth", "acrobatics"], reqReputation: -15, evil: true },

  // The Drowned Market
  "Mother-of-Pearl Jax": { skills: ["appraise", "negotiation"], reqReputation: -15, evil: true },
  "Ghostly Bill": { skills: ["luck", "languages"], reqReputation: 30 },

  // The Thorn Treaty
  "Alda Reed": { skills: ["survival", "marksmanship"], reqReputation: 10 },
  "Fletcher": { skills: ["animal_rapport", "tracking"], reqReputation: 15 },

  // The Brass Plague of Tinkertown
  "Nell Gearwise": { skills: ["smithing", "lockpicking"], reqReputation: 15 },
  "Baker Pell": { skills: ["alchemy", "healing"], reqReputation: 20 },
  "Gizmo": { skills: ["trapping", "luck"], reqReputation: 10 },

  // The Hunger Under Harvest Hill
  "Elder Thomas": { skills: ["negotiation", "leadership"], reqReputation: 20 },
  "Tarn Barley": { skills: ["herbalism", "lore"], reqReputation: 10 },

  // The Mirror War of Saint Orra
  "Sister Clara": { skills: ["divine_communion", "arcane_shaping"], reqReputation: 25 },
  "Cale of the Vestry": { skills: ["divine_manifestation", "arcane_drawing"], reqReputation: 25 },

  // Legacy aliases for existing saves/tests
  "Arena Quartermaster": { skills: ["blocking", "heavy_weapons"], reqReputation: 10 },
  "Silas": { skills: ["languages", "perception"], reqReputation: 30 },
  "Thomas": { skills: ["negotiation", "leadership"], reqReputation: 20 }
};

export function getTrainerConfig(merchantName) {
  const entry = TRAINING_EXPERTS[merchantName];
  if (!entry) return null;
  if (Array.isArray(entry)) {
    return { skills: entry, reqReputation: 10, evil: false };
  }
  return {
    skills: entry.skills || [],
    reqReputation: typeof entry.reqReputation === 'number' ? entry.reqReputation : 10,
    evil: !!entry.evil
  };
}

export const ADVENTURE_TRAINING_SLOTS = {
  elemental_crucible: 1,
  blackroot_hollow: 1,
  harvest_hill_hunger: 1,
  mirror_war_saint_orra: 1,
  obsidian_vault: 1,
  
  ashveil_keep: 2,
  saltblood_mines: 2,
  clockwork_conservatory: 2,
  sunken_spire: 2,
  astral_sky: 2,
  greywash_bandit_crown: 2,
  merrin_abbey_plague_bells: 2,
  glass_orchard_masquerade: 2,
  drowned_market: 2,
  thorn_treaty: 2,
  
  frostfire_crypt: 3,
  iron_colosseum: 3,
  brass_plague_tinkertown: 3
};

export function getMerchantType(merchant) {
  if (merchant.isTavern) return 'tavern';
  
  const roleLower = (merchant.role || '').toLowerCase();
  if (roleLower.includes('blacksmith') || roleLower.includes('armorer') || roleLower.includes('weaponsmith') || roleLower.includes('forge') || roleLower.includes('smith')) {
    return 'blacksmith';
  }
  // Before 'keeper' below: a storekeeper sells supplies, not lore.
  if (roleLower.includes('storekeeper') || roleLower.includes('provisioner') || roleLower.includes('general') || roleLower.includes('scavenger') || roleLower.includes('merchant') || roleLower.includes('trader')) {
    if (roleLower.includes('jeweler') || roleLower.includes('gem') || roleLower.includes('appraiser')) {
      return 'jeweler';
    }
    if (roleLower.includes('fletcher') || roleLower.includes('bowyer')) {
      return 'fletcher';
    }
    if (roleLower.includes('smuggler') || roleLower.includes('fence')) {
      return 'fence';
    }
    return 'provisioner';
  }
  if (roleLower.includes('healer') || roleLower.includes('apothecary') || roleLower.includes('shaman') || roleLower.includes('doctor') || roleLower.includes('alchemist')) {
    return 'apothecary';
  }
  if (roleLower.includes('archivist') || roleLower.includes('scribe') || roleLower.includes('keeper') || roleLower.includes('librarian')) {
    return 'lore_keeper';
  }
  
  const buys = merchant.buys || [];
  if (buys.includes('weapons') || buys.includes('armor')) return 'blacksmith';
  if (buys.includes('healing') || buys.includes('alchemy')) return 'apothecary';
  if (buys.includes('lore') || buys.includes('documents')) return 'lore_keeper';
  if (buys.includes('jewelry') || buys.includes('gems')) return 'jeweler';
  
  return 'provisioner';
}

/** What this merchant may stock: their trade's goods, and any `alsoStocks` items, which are always there. */
export function merchantPool(merchant) {
  return [
    ...(MERCHANT_POOLS[getMerchantType(merchant)] || []),
    ...(merchant.alsoStocks || []).map((item) => ({ item, baseChance: 1.0, maxStock: 1 })),
  ];
}

export function generateMerchantStock(merchant, relation = 0) {
  const pool = merchantPool(merchant);
  
  const stock = [];
  const relationBoost = Math.max(-0.2, Math.min(0.1, relation * 0.001));

  pool.forEach(entry => {
    const chance = entry.baseChance + relationBoost;
    if (Math.random() <= chance) {
      const qty = Math.floor(Math.random() * entry.maxStock) + 1;
      stock.push({
        item: entry.item,
        priceCp: shopPriceCp(entry.item),
        stock: qty
      });
    }
  });

  return stock;
}
