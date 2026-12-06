// Ordered Main Quest Steps, Locked Room Progression, and Optional Side Quests
// for all 18 Shattered Saga adventures (45–75 turn tabletop pacing architecture).

export const ADVENTURE_DEPTH_METADATA = {
  elemental_crucible: {
    questSteps: [
      { id: 'ec_enter_gate', title: 'Read the Fivefold Gate', summary: 'Approach the five-spoked shrine door and learn how the elemental trials answer.' },
      { id: 'ec_fire_earth', title: 'Endure Flame & Stone', summary: 'Pass the trials of the Cinder Trial Grove and Granite Burden Hall.' },
      { id: 'ec_air_water', title: 'Walk Wind & Memory', summary: 'Cross the Skyblind Walk and face the Tide Memory Pool.' },
      { id: 'ec_aether_weave', title: 'Thread the Aether Nave', summary: 'Hold your discipline through the starlight threads of the Aether Thread Nave.' },
      { id: 'ec_mirror_awakening', title: 'Face the Mirror of Affinity', summary: 'Confront your reflection and claim your elemental awakening.' },
    ],
    roomLocks: {
      'Mirror of Affinity': { reason: 'Sealed behind the five elemental handprints — requires completing the outer shrine trials.' },
    },
    sideQuests: [
      {
        id: 'ec_calm_cinder_stag',
        title: 'Calm the Cinder Stag',
        hint: 'In Cinder Trial Grove, redirect wildfire away from the flame-seed pods or bow calmly to the Cinder Stag.',
        rewardText: '+2 Morality & the Cinder Stag\'s warmth steadies your fire/heat resistance in the final trial.',
        reward: { morality: 2, climaxNote: 'The Cinder Stag\'s blessing steadies your spirit against elemental backlash in the Mirror of Affinity.' },
      },
      {
        id: 'ec_steady_granite_pillars',
        title: 'Stabilize the Granite Pillars',
        hint: 'In Granite Burden Hall, shore up the fracturing stone monoliths to protect the ancient shrine alcoves.',
        rewardText: '+1 gp 5 sp in ancient shrine offerings & +1 Morality.',
        reward: { coinCp: 150, morality: 1 },
      },
      {
        id: 'ec_heal_phantom_regret',
        title: 'Soothe the Tide Memory Pool',
        hint: 'In Tide Memory Pool, confront an honest regret or channel healing vitality into the churning water.',
        rewardText: '+2 Morality & clarity against your Mirror of Affinity reflection.',
        reward: { morality: 2, climaxNote: 'Having faced your regret cleanly in the Tide Pool, your Mirror reflection cannot rattle your resolve.' },
      },
    ],
  },

  ashveil_keep: {
    questSteps: [
      { id: 'ashveil_investigate_village', title: 'Investigate the Village Trouble', summary: 'Speak with Ashveil villagers to learn what happened and prepare for the hill.' },
      { id: 'ashveil_breach_keep', title: 'Cross the Graveyard & Breach the Keep', summary: 'Navigate the Yew Graveyard and force or sneak past the Keep Gatehouse or Old Crypt Passage.' },
      { id: 'ashveil_uncover_secret', title: 'Uncover the Keep\'s Secret', summary: 'Investigate the Ruined Barracks, Lord\'s Study, or Chapel to learn how the binding seal and Voss oath work.' },
      { id: 'ashveil_reach_sublevel', title: 'Unlock & Descend to the Prison Sub-Level', summary: 'Open the warded descent below the keep and confront or parley with Aldric Voss.' },
      { id: 'ashveil_finale', title: 'Free the Children & Resolve the Binding', summary: 'Rescue Oswin, Tam, and Lira and decide the fate of Malachar.' },
    ],
    roomLocks: {
      'Keep Gatehouse': { reason: 'Heavy rusted portcullis and barred sally door — requires Vance\'s keystone, picking the latch, or working the winch.' },
      'Old Crypt Passage': { reason: 'Hidden moss-choked mausoleum slab — requires tracking or Perception in Yew Graveyard to locate and pry open.' },
      "Lord's Study": { reason: 'Heavy blackwood door with a rusted Voss crest lock — requires lockpicking, a watch key from the Barracks, or forcing entry.' },
      'Prison Sub-Level': { reason: 'Barred iron grate and warded stone descent — requires Vance\'s keystone, the Chapel altar clue, or breaking the ward.' },
    },
    sideQuests: [
      {
        id: 'consecrate_yew_graves',
        title: 'Consecrate the Disturbed Graves',
        hint: 'In Yew Graveyard, examine the disturbed village tombs and offer a prayer, ward, or burial rite.',
        rewardText: '+1 gp 5 sp, +2 Morality, and wards off a shadow ambush on the graveyard road.',
        reward: { coinCp: 150, morality: 2, climaxNote: 'The consecrated graveyard wards keep stray shadow hounds from ambushing you on the hill.' },
      },
      {
        id: 'restore_aldric_honor',
        title: 'Restore Lord Aldric\'s Honor',
        hint: 'Recover Aldric\'s signet ring or journal in the Lord\'s Study and honour his true oath at the Chapel altar.',
        rewardText: '+2 Morality & Aldric Voss lends his spectral shield in the finale.',
        reward: { morality: 2, climaxNote: 'Lord Aldric Voss recognises his honoured oath and stands with you to shield the children against Malachar.' },
      },
      {
        id: 'soothe_trapped_children',
        title: 'Soothe & Tend the Trapped Children',
        hint: 'In the Prison Sub-Level, talk with, comfort, or heal Oswin, Tam, and Lira while figuring out how to break the chalk circles.',
        rewardText: '+2 Morality & weakens Malachar\'s grip on the ritual circles.',
        reward: { morality: 2, climaxNote: 'Calmed and steadied, Oswin, Tam, and Lira resist Malachar\'s whispers, weakening the demon\'s hold on the ritual.' },
      },
    ],
  },

  saltblood_mines: {
    questSteps: [
      { id: 'saltblood_escape_cage', title: 'Break Out of the Intake Cage', summary: 'Slip your restraints or cage bars and get past the surface guard room.' },
      { id: 'saltblood_barracks_plan', title: 'Gather Intel in the Prisoner Barracks', summary: 'Speak with Sera, Bram, Mirra, or Kael to learn patrol routes and where confiscated gear is held.' },
      { id: 'saltblood_breach_processing', title: 'Breach the Processing Hall', summary: 'Get past the barred guard checkpoint and ore crushers by stealth, combat, or diversion.' },
      { id: 'saltblood_strike_or_reclaim', title: 'Reclaim Gear or Strike the Deep Vein', summary: 'Raid the Supply Depot for your belongings and/or disrupt the Redvein operation.' },
      { id: 'saltblood_confront_threx', title: 'Confront Overseer Threx & Escape', summary: 'Topple Threx or lead the prisoner breakout back to the surface.' },
    ],
    roomLocks: {
      'Processing Hall': { reason: 'Barred guard checkpoint between the barracks and ore crushers — requires guard keys, a diversion, or overpowering the sentry.' },
      'Supply Depot': { reason: 'Iron-bound quartermaster door — requires the red-striped key, lockpicking, or Kael\'s back-vent route.' },
      "Threx's Office": { reason: 'Reinforced overseer door guarded by Threx\'s loyalists — requires clearing the checkpoint, a disguise, or a miner diversion.' },
    },
    sideQuests: [
      {
        id: 'craft_redvein_shiv',
        title: 'Forge a Redvein-Tempered Shiv',
        hint: 'Scavenge scrap steel and Redvein grit in the Barracks or Processing Hall to craft an improvised enchanted knife.',
        rewardText: 'Redvein-Tempered Shiv +1 (+1 One-Handed Weapons, 1d4+1 piercing).',
        reward: { item: 'Redvein-Tempered Shiv +1' },
      },
      {
        id: 'tend_dust_sick_miners',
        title: 'Tend the Dust-Sick Miners',
        hint: 'Help Mirra treat poisoned prisoners in the Prisoner Barracks via Healing, Herbalism, or Alchemy.',
        rewardText: '+2 Morality & miners share guard shift timings to ease stealth/ambushes.',
        reward: { morality: 2, climaxNote: 'Grateful miners share exact guard shift gaps, granting an advantage when sneaking or ambushing Threx\'s men.' },
      },
      {
        id: 'crack_threx_ledger',
        title: 'Uncover Threx\'s Smuggling Ledger',
        hint: 'Break into Threx\'s locked strongbox in Threx\'s Office to expose his buyers and hidden payroll.',
        rewardText: '+3 gp & extra leverage to turn mine guards against Threx.',
        reward: { coinCp: 300, climaxNote: 'Threx\'s smuggling ledger proves he skims guard pay, making waverers ready to stand down or turn on him.' },
      },
    ],
  },

  obsidian_vault: {
    questSteps: [
      { id: 'ov_gatehouse', title: 'Breach the Basalt Ridge Gatehouse', summary: 'Survive the sulfur ridge and lower or cross the obsidian gatehouse.' },
      { id: 'ov_vents', title: 'Cross the Sulfuric Vents Chamber', summary: 'Find a safe path past the erupting fissures and meet the ridge dwarves or spirits.' },
      { id: 'ov_lava_tube', title: 'Traverse the Molten Lava Tube', summary: 'Cross the obsidian shelves and evade or defeat the basalt guardians.' },
      { id: 'ov_learn_core', title: 'Learn the Truth of the Fire Core', summary: 'Decide whether the core should be stabilized, forged, destroyed, or claimed.' },
      { id: 'ov_altar_ember', title: 'Confront Ember Maw at the Altar', summary: 'Overcome or calm Ember Maw and settle the fate of Ignis Ridge.' },
    ],
    roomLocks: {
      'Molten Lava Tube': { reason: 'Superheated magma sluice blocks the passage — requires cooling vents, diverting boulders, or an alchemical ward.' },
      'Altar of Ember': { reason: 'Sealed basalt vault doors — requires activating the ridge runes or breaking the Warden\'s seal.' },
    },
    sideQuests: [
      {
        id: 'ov_lothar_forge',
        title: 'Aid Lothar\'s Cooling Forge',
        hint: 'Help Lothar the Smelter stabilize his heat-cracked forge bellows or salvage pure ore near the gatehouse.',
        rewardText: '+2 gp & a chilled tempering balm that weakens Ember Maw\'s magma hide.',
        reward: { coinCp: 200, morality: 1, climaxNote: 'Lothar\'s chilled tempering balm lets your strikes crack Ember Maw\'s molten crust more easily.' },
      },
      {
        id: 'ov_aria_litany',
        title: 'Read Aria\'s Flame Litany',
        hint: 'Listen to Aria the Flame-Speaker and decipher the ancient fire-containment runes in the vents.',
        rewardText: '+2 Morality & deeper control over the Fire Core ritual.',
        reward: { morality: 2, climaxNote: 'Aria\'s containment litany lowers the difficulty of stabilizing or calming the Fire Core.' },
      },
      {
        id: 'ov_basalt_cache',
        title: 'Salvage the Dwarven Ore Cache',
        hint: 'Spot and recover a sealed dwarven ingot chest tucked along the Molten Lava Tube shelf.',
        rewardText: 'Iron Ingot & +2 gp 5 sp.',
        reward: { item: 'Iron Ingot', coinCp: 250 },
      },
    ],
  },

  sunken_spire: {
    questSteps: [
      { id: 'ss_enter_rotunda', title: 'Enter the Flooded Library', summary: 'Navigate the tidal undertow into the submerged elven entrance rotunda.' },
      { id: 'ss_read_runes', title: 'Decipher the Hall of Forgotten Runes', summary: 'Read the elven planar treaties and map the spire\'s drainage system.' },
      { id: 'ss_siphon_junction', title: 'Master the Tidal Siphon Junction', summary: 'Repair or override the bronze pressure valves to open the inner sanctuary.' },
      { id: 'ss_meet_vaelin', title: 'Parley with Archivist Vaelin Deep-Eye', summary: 'Earn Vaelin\'s trust or challenge his vigil over the drowned archive.' },
      { id: 'ss_archive_fate', title: 'Decide the Lost Chronicle\'s Fate', summary: 'Preserve, free Vaelin, sell, or recover the ancient elven archive before high tide.' },
    ],
    roomLocks: {
      'Tidal Siphon Junction': { reason: 'Flooded pressure bulkhead — requires reading the water-mana runes or diving through the side sluice.' },
      'Planar Archives Sanctuary': { reason: 'Bronze tidal vault door — requires reversing the siphon pressure valves in the Junction.' },
    },
    sideQuests: [
      {
        id: 'ss_seal_siphon',
        title: 'Seal the Cracked Siphon',
        hint: 'In Tidal Siphon Junction, weld or brace the ruptured bronze conduit before it floods the lower stacks.',
        rewardText: '+2 gp, +1 Morality & buys extra dry time in the Sanctuary.',
        reward: { coinCp: 200, morality: 1, climaxNote: 'With the siphon braced, the Sanctuary holds back the rising tide longer.' },
      },
      {
        id: 'ss_catalog_scrolls',
        title: 'Rescue the Waterlogged Scrolls',
        hint: 'In Hall of Forgotten Runes, carefully salvage undamaged illuminated vellum before the tide ruins it.',
        rewardText: 'Common Scroll & +1 gp 5 sp.',
        reward: { item: 'Common Scroll', coinCp: 150 },
      },
      {
        id: 'ss_pray_archivists',
        title: 'Honour the Drowned Archivists',
        hint: 'Offer a respectful prayer or Elvish verse for the spirits bound to the flooded stacks.',
        rewardText: '+2 Morality & Archivist Vaelin greets you with respect.',
        reward: { morality: 2, climaxNote: 'Vaelin Deep-Eye senses your reverence for the elven dead and lowers his guard during parley.' },
      },
    ],
  },

  astral_sky: {
    questSteps: [
      { id: 'as_sky_bridges', title: 'Cross the Windrunner Sky-Bridges', summary: 'Endure the roaring altitude and time the reverse-gravity pulses across the first chasm.' },
      { id: 'as_leyline_isles', title: 'Explore the Floating Leyline Isles', summary: 'Cross the drifting isles and learn how the planar static destabilizes the sky.' },
      { id: 'as_gravity_spires', title: 'Stabilize the Gravity Siphon Spires', summary: 'Re-knot the frayed gravity filaments or disarm the cosmic alignment clamps.' },
      { id: 'as_approach_altar', title: 'Ascend to the Astral Focal Altar', summary: 'Ride the updrafts or lash an anchor line to reach the storm-ringed central altar.' },
      { id: 'as_focal_fate', title: 'Settle the Focal Core', summary: 'Defeat or calm the vortex elemental and stabilize, release, or claim the Focal Core.' },
    ],
    roomLocks: {
      'Gravity Siphon Spires': { reason: 'Severed sky-chain gap — requires lashing a drifting anchor chain or riding a leyline tether from the Isles.' },
      'Astral Focal Altar': { reason: 'Howling vortex barrier — requires stabilizing the Gravity Siphon Spires first.' },
    },
    sideQuests: [
      {
        id: 'as_anchor_skiff',
        title: 'Rescue a Drifting Sky-Skiff',
        hint: 'Along the Sky-Bridges or Leyline Isles, haul in a torn tether to save a stranded sky-folk supply skiff.',
        rewardText: '+3 gp, +2 Morality & sky-folk gratitude.',
        reward: { coinCp: 300, morality: 2, climaxNote: 'Sky-folk scouts signal safe wind-lanes, aiding your approach to the Focal Altar.' },
      },
      {
        id: 'as_leyline_ward',
        title: 'Ground a Rogue Leyline Rift',
        hint: 'In Floating Leyline Isles, siphon or ground a crackling static arc before it shatters a floating causeway.',
        rewardText: 'Aether Shard & steadies footing in the storm.',
        reward: { item: 'Aether Shard', climaxNote: 'Grounded leyline arcs reduce lightning static around the Astral Focal Altar.' },
      },
      {
        id: 'as_wind_cairn',
        title: 'Honour the Sky-Folk Wind Cairn',
        hint: 'Pause at a weathered sky-cairn and speak a wind-blessing or restore its fallen stones.',
        rewardText: '+2 Morality & +1 gp 5 sp in votive coins.',
        reward: { coinCp: 150, morality: 2 },
      },
    ],
  },

  clockwork_conservatory: {
    questSteps: [
      { id: 'cc_rotunda', title: 'Stabilize the Brass Rotunda', summary: 'Assess Baron von Rictor\'s locked conservatory and inspect the erratic planetary astrolabe.' },
      { id: 'cc_steam_gallery', title: 'Clear the Steam-Weaving Gallery', summary: 'Shut down scalding pressure valves and fight or outwit the runaway loom constructs.' },
      { id: 'cc_arboretum', title: 'Unlock the Clockwork Arboretum', summary: 'Open the sealed glass doors and navigate the brass flora and mantis sentry.' },
      { id: 'cc_lab_vault', title: 'Breach the Alchemical Lab & Chronos Vault', summary: 'Decode the regulator blueprints, open the vault, and deal with the temporal trap.' },
      { id: 'cc_boiler_core', title: 'Confront Unit-7 in the Boiler Core', summary: 'Halt, repair, or destroy Unit-7 and prevent the mainspring fracture.' },
    ],
    roomLocks: {
      'The Clockwork Arboretum': { reason: 'Sealed behind a celestial brass lock — requires gear keys, solvent from the Lab, or picking the mechanism.' },
      'The Chronos Vault': { reason: 'Hardened clockwork resin & temporal lock — requires alchemical solvent or deciphering the artificer blueprints.' },
      'The Boiler Core Basement': { reason: 'Blast bulkhead sealed by Unit-7\'s security protocol — requires the Vault override or forcing the steam hatch.' },
    },
    sideQuests: [
      {
        id: 'cc_brass_songbirds',
        title: 'Calm the Brass Songbirds',
        hint: 'In The Clockwork Arboretum, harmonize with or repair the agitated mechanical songbirds.',
        rewardText: '+2 Morality & the birds chime warnings when Unit-7\'s drones patrol.',
        reward: { morality: 2, climaxNote: 'The pacified brass songbirds alert you to Unit-7\'s movements in the Basement.' },
      },
      {
        id: 'cc_music_box',
        title: 'Recover Baron von Rictor\'s Music Box',
        hint: 'Search the Alchemical Lab or Chronos Vault for the Baron\'s gentle lullaby cylinder.',
        rewardText: '+2 gp & grants a peaceful way to halt Unit-7\'s maternal combat protocol.',
        reward: { coinCp: 200, climaxNote: 'Playing Baron von Rictor\'s music-box melody calms Unit-7, opening a peaceful override.' },
      },
      {
        id: 'cc_steam_traps',
        title: 'Purge the Gallery Pressure Traps',
        hint: 'In The Steam-Weaving Gallery, bleed the secondary boilers so the conservatory vents safely.',
        rewardText: 'Aether Shard & clears scalding steam hazards from the Basement.',
        reward: { item: 'Aether Shard', climaxNote: 'Bled steam lines clear visibility and prevent scalding vents during the Boiler Core fight.' },
      },
    ],
  },

  frostfire_crypt: {
    questSteps: [
      { id: 'fc_vestibule', title: 'Kindle the Runic Vestibule', summary: 'Survive the sub-zero chill, aid the frostbitten explorer, and decipher the archway runes.' },
      { id: 'fc_reliquary', title: 'Brave the Sunken Reliquary', summary: 'Deal with the ice-spiders and recover the frost-sealed relic below.' },
      { id: 'fc_catacombs', title: 'Search the Glyphed Catacombs', summary: 'Read the containment litany and repair the consecrated brazier chain.' },
      { id: 'fc_glacial_reach', title: 'Survive the Glacial Reach & Sarcophagus', summary: 'Cross the pendulum traps and unseal the Sarcophagus Chamber.' },
      { id: 'fc_core_vault', title: 'Face Warlord Kaelen-Ghar', summary: 'Confront the Frostfire Wraith in the Core Vault and settle the crypt\'s seal.' },
    ],
    roomLocks: {
      'The Sarcophagus Chamber': { reason: 'Glacial ice barrier — requires lighting the twin braziers or deciphering the cryo-runes.' },
      'The Core Vault': { reason: 'Frost-fused warlord seal — requires breaking or unlocking the Sarcophagus Chamber latch.' },
    },
    sideQuests: [
      {
        id: 'fc_twin_braziers',
        title: 'Light the Twin Vestibule Braziers',
        hint: 'Use flint, tinder, alchemy, or fire to kindle both bronze braziers in the Runic Vestibule.',
        rewardText: '+1 gp 5 sp & weakens Kaelen-Ghar\'s glacial frost armor.',
        reward: { coinCp: 150, climaxNote: 'The lit vestibule braziers warm the crypt, weakening Kaelen-Ghar\'s frostfire shield.' },
      },
      {
        id: 'fc_tend_explorer',
        title: 'Tend the Frostbitten Explorer',
        hint: 'Warm, heal, or comfort the frostbitten explorer slumped in the Runic Vestibule.',
        rewardText: '+2 Morality & he shares his hand-drawn map of the pendulum traps.',
        reward: { morality: 2, climaxNote: 'The explorer\'s trap notes give you a clear edge crossing the Glacial Reach.' },
      },
      {
        id: 'fc_containment_litany',
        title: 'Transcribe the Containment Litany',
        hint: 'In The Glyphed Catacombs, study and transcribe the ancient binding litany.',
        rewardText: 'Frost Ward Talisman & lowers the DC to rebind the Frostfire Wraith.',
        reward: { item: 'Frost Ward Talisman', climaxNote: 'Reciting the complete containment litany disrupts Kaelen-Ghar\'s Freezing Howl.' },
      },
    ],
  },

  iron_colosseum: {
    questSteps: [
      { id: 'ic_slave_pens', title: 'Survive the Slave Pens', summary: 'Deal with your manacles, size up the scarred trainer, and survive the pit bruisers.' },
      { id: 'ic_training_sand', title: 'Prove Yourself on the Training Sand', summary: 'Win a trial bout or earn respect from the arena gladiators and overseers.' },
      { id: 'ic_underworks', title: 'Infiltrate the Beast Gate Underworks', summary: 'Navigate the beast pits, winches, and kennel master\'s keys.' },
      { id: 'ic_noble_gallery', title: 'Expose or Sway the Noble Gallery', summary: 'Uncover the rigged matches or rally the roaring crowd to your side.' },
      { id: 'ic_champion_dais', title: 'Face Champion Durn on the Dais', summary: 'Defeat Durn, win your freedom, or ignite an arena uprising.' },
    ],
    roomLocks: {
      'Beast Gate Underworks': { reason: 'Barred kennel gate — requires stealing the kennel key, earning pit access, or picking the lock.' },
      'Noble Gallery': { reason: 'Guarded praetorian stairs — requires a herald disguise, crowd acclaim, or sneaking through the Underworks.' },
      'Champion Dais': { reason: 'Iron arena portcullis — opens only after proving yourself on the Training Sand or triggering the grand bout.' },
    },
    sideQuests: [
      {
        id: 'ic_scrap_blade',
        title: 'Forge an Arena Scrap Blade',
        hint: 'In Slave Pens or Training Sand, sharpen salvaged iron into a balanced pit-fighter weapon.',
        rewardText: 'Heavy Arena Spatha & +1 gp in pit wagers.',
        reward: { item: 'Heavy Arena Spatha', coinCp: 100 },
      },
      {
        id: 'ic_soothe_beast',
        title: 'Soothe the Starved Pit Beast',
        hint: 'In Beast Gate Underworks, calm or feed the cornered arena beast instead of tormenting it.',
        rewardText: '+2 Morality & the beast refuses to attack you if loosed in the finale.',
        reward: { morality: 2, climaxNote: 'The calmed pit beast remembers your kindness and turns on the arena guards instead of you.' },
      },
      {
        id: 'ic_rigged_ledger',
        title: 'Expose the Rigged Betting Ledger',
        hint: 'In Noble Gallery, catch the corrupt betting lord bribing gatekeepers and expose the fix.',
        rewardText: '+3 gp, +2 Morality & the crowd roars in your favour on the Champion Dais.',
        reward: { coinCp: 300, morality: 2, climaxNote: 'Knowing the match was rigged, the roaring crowd backs you, rattling Champion Durn.' },
      },
    ],
  },

  blackroot_hollow: {
    questSteps: [
      { id: 'bh_village_edge', title: 'Investigate Blackroot Village Edge', summary: 'Speak with the anxious villagers and elderly beekeeper to learn what dragged victims into the woods.' },
      { id: 'bh_mine_mouth', title: 'Breach the Abandoned Mine Mouth', summary: 'Cut or burn through the heavy webbing and pick a safe branch into the hollow.' },
      { id: 'bh_root_gallery', title: 'Cross the Webbed Root Gallery', summary: 'Navigate the subterranean root chasm and deal with the spider ambush.' },
      { id: 'bh_egg_nursery', title: 'Clear or Slip Past the Egg Nursery', summary: 'Disrupt the nesting chambers without alerting the entire brood.' },
      { id: 'bh_molt_rift', title: 'Confront Mother Silken in the Molt Rift', summary: 'Rescue the captives and defeat or drive off the spider queen.' },
    ],
    roomLocks: {
      'Egg Nursery': { reason: 'Tar-thick silk barrier & vibration strands — requires cutting/burning through or finding a root bypass.' },
      'Lower Molt Rift': { reason: 'Collapsed root-shaft sealed with cocoon webbing — requires crossing the Egg Nursery safely.' },
    },
    sideQuests: [
      {
        id: 'bh_repellent_salve',
        title: 'Brew Hedda\'s Repellent Salve',
        hint: 'Near Blackroot Village Edge, gather wild pennyroyal and sulfur-weed with Hedda to brew a spider-repellent balm.',
        rewardText: '+1 gp & reduces spider ambush/poison hazards in the caverns.',
        reward: { coinCp: 100, morality: 1, climaxNote: 'Hedda\'s pungent salve disorients smaller brood spiders during the Lower Molt Rift fight.' },
      },
      {
        id: 'bh_rescue_cart',
        title: 'Free the Webbed Villager Cart',
        hint: 'Near the village edge or mine mouth, calm the terrified horses and cut free the webbed supply cart.',
        rewardText: '+2 Morality & +1 gp 5 sp gratitude from the villagers.',
        reward: { coinCp: 150, morality: 2 },
      },
      {
        id: 'bh_burn_eggs',
        title: 'Purge the Outer Egg Clusters',
        hint: 'In Egg Nursery, burn or collapse the pulsating brood clutches before they hatch.',
        rewardText: 'Spider-Silk Bundle & prevents reinforcements in the finale.',
        reward: { item: 'Spider-Silk Bundle', climaxNote: 'With the outer egg clutches destroyed, Mother Silken cannot summon fresh hatchlings.' },
      },
    ],
  },

  greywash_bandit_crown: {
    questSteps: [
      { id: 'gb_road_ambush', title: 'Investigate Greywash Road', summary: 'Aid the bruised courier at the burned wagon and learn how the three camps operate.' },
      { id: 'gb_hungry_pines', title: 'Disrupt Hungry Pines Camp', summary: 'Scout, sabotage, or raid the first bandit camp in the pines.' },
      { id: 'gb_deserter_ridge', title: 'Handle Deserter Ridge Camp', summary: 'Win over the former soldiers or break their enforcers.' },
      { id: 'gb_smuggler_mill', title: 'Crack the Smuggler Mill Base', summary: 'Infiltrate the watermill to recover stolen grain and locate Crown Hollow.' },
      { id: 'gb_crown_hollow', title: 'Confront Rusk Fen at Crown Hollow', summary: 'Defeat, capture, or negotiate with the Bandit Crown to free Greywash Road.' },
    ],
    roomLocks: {
      'Smuggler Mill Base': { reason: 'Barricaded mill doors & watch posts — requires intel from the outer camps, climbing the mill wheel, or forcing entry.' },
      'Crown Hollow': { reason: 'Hidden ravine approach — requires tracks or maps from the Smuggler Mill or Deserter Ridge.' },
    },
    sideQuests: [
      {
        id: 'gb_aid_courier',
        title: 'Escort & Tend the Wounded Courier',
        hint: 'On Greywash Road, bandage the courier and recover his scattered dispatch satchel.',
        rewardText: '+2 Morality, +1 gp 5 sp & reveals a hidden scout trail.',
        reward: { coinCp: 150, morality: 2, climaxNote: 'The courier\'s dispatch reveals a back ridge overlooking Crown Hollow.' },
      },
      {
        id: 'gb_spike_ballista',
        title: 'Sabotage the Pine Camp Ballista',
        hint: 'In Hungry Pines Camp, sneak in and spike the bandits\' heavy road ballista.',
        rewardText: '+2 gp & removes heavy siege fire from later bandit encounters.',
        reward: { coinCp: 200, climaxNote: 'With the ballista spiked, Rusk Fen\'s camps cannot pin you down with heavy bolts.' },
      },
      {
        id: 'gb_turn_deserters',
        title: 'Win Over the Deserter Squad',
        hint: 'At Deserter Ridge Camp, appeal to the deserters\' old regimental oaths or offer amnesty.',
        rewardText: '+2 Morality & the deserters refuse to reinforce Rusk Fen.',
        reward: { morality: 2, climaxNote: 'The swayed deserters stand down, leaving Rusk Fen isolated at Crown Hollow.' },
      },
    ],
  },

  merrin_abbey_plague_bells: {
    questSteps: [
      { id: 'ma_sickfield', title: 'Investigate Sickfield Hamlet', summary: 'Speak with the fevered villagers below the hill and learn why the abbey locked its gates.' },
      { id: 'ma_abbey_gate', title: 'Breach the Chained Abbey Gate', summary: 'Scale the wall, break the chains, or convince the monks to admit you.' },
      { id: 'ma_infirmary', title: 'Investigate the Infirmary Cloister', summary: 'Aid the exhausted healer and question the tense senior monk.' },
      { id: 'ma_reliquary', title: 'Search the Reliquary Library', summary: 'Uncover the history of the great bells and the unburied dead.' },
      { id: 'ma_bell_tower', title: 'Silence the Bell Tower Before Nightfall', summary: 'Confront the Bell Grief and break the plague curse over Merrin Abbey.' },
    ],
    roomLocks: {
      'Chained Abbey Gate': { reason: 'Heavy iron chains bolted from inside — requires scaling the wall, breaking the chains, or persuading the gatekeeper.' },
      'Reliquary Library': { reason: 'Locked cloister archive — requires Prior Malrec\'s key, Sister Maren\'s help, or lockpicking.' },
      'Bell Tower': { reason: 'Barred belfry stair — requires the Reliquary records or forcing the oak door.' },
    },
    sideQuests: [
      {
        id: 'ma_treat_sickfield',
        title: 'Treat the Sickfield Families',
        hint: 'In Sickfield Hamlet, brew fever-bark tea or tend weeping wounds for the quarantined villagers.',
        rewardText: '+2 Morality & Consecrated Linen Wrap.',
        reward: { item: 'Consecrated Linen Wrap', morality: 2 },
      },
      {
        id: 'ma_malrec_ledger',
        title: 'Uncover Prior Malrec\'s Locked Ledger',
        hint: 'In Infirmary Cloister or Reliquary Library, expose why Prior Malrec sealed the gates.',
        rewardText: '+2 gp & exposes Malrec\'s guilt so the monks rally behind you.',
        reward: { coinCp: 200, climaxNote: 'The abbey monks learn the truth and join your solemn hymn in the Bell Tower.' },
      },
      {
        id: 'ma_unburied_names',
        title: 'Consecrate the Unburied Names',
        hint: 'In Reliquary Library, translate the parchment roll of the unburied dead and pray over their names.',
        rewardText: '+2 Morality & weakens the Bell Grief\'s wailing wrath.',
        reward: { morality: 2, climaxNote: 'Speaking the forgotten names calms the Bell Grief, making the spirits easier to release.' },
      },
    ],
  },

  glass_orchard_masquerade: {
    questSteps: [
      { id: 'go_lantern_walk', title: 'Gain Entry at Lantern Walk', summary: 'Secure an invitation, disguise, or shadow route past the manor sentries.' },
      { id: 'go_mirror_hedge', title: 'Navigate the Mirror Hedge', summary: 'Cross the razor-edged mirror maze and spot the hidden factions at work.' },
      { id: 'go_ballroom', title: 'Investigate the Glass Orchard Ballroom', summary: 'Mingle with masked nobles and identify who is targeted before midnight.' },
      { id: 'go_servant_passage', title: 'Slip Through the Servant Passage', summary: 'Bypass security sweeps to uncover the conspirator\'s weapon or cipher.' },
      { id: 'go_midnight_fountain', title: 'Stop the Plot at Midnight Fountain', summary: 'Unmask and stop the Vesper Knife before the midnight chime.' },
    ],
    roomLocks: {
      'Servant Passage': { reason: 'Glass-tumbler service door — requires a lifted key, lockpicking, or squeezing through the dumbwaiter.' },
      'Midnight Fountain': { reason: 'Guarded inner garden gate — requires uncovering the conspirator\'s trail in the Ballroom or Passage.' },
    },
    sideQuests: [
      {
        id: 'go_spy_signals',
        title: 'Decode the Rival Spy Signals',
        hint: 'In Mirror Hedge, read the candle-flicker hand signals exchanged between undercover agents.',
        rewardText: '+2 gp & reveals the assassin\'s mask before the finale.',
        reward: { coinCp: 200, climaxNote: 'You already recognise the Vesper Knife\'s telltale mask and stance at the Fountain.' },
      },
      {
        id: 'go_protect_servant',
        title: 'Protect the Trembling Servant',
        hint: 'Look out for the frightened servant who pressed the cracked mask into your hands.',
        rewardText: '+2 Morality & they unlock a quiet shortcut through the Servant Passage.',
        reward: { morality: 2, climaxNote: 'The grateful servant tips you off to the conspirator\'s escape route.' },
      },
      {
        id: 'go_blackmail_fruit',
        title: 'Pluck the Blackmail Glass Fruit',
        hint: 'In Glass Orchard Ballroom, identify and harvest the humming glass fruit holding the host\'s darkest secret.',
        rewardText: '+3 gp & powerful leverage to force an immediate confession.',
        reward: { coinCp: 300, climaxNote: 'Holding the whispered glass secret lets you corner the conspirator without bloodshed.' },
      },
    ],
  },

  drowned_market: {
    questSteps: [
      { id: 'dm_tide_flats', title: 'Cross the Empty Tide Flats', summary: 'Navigate the moonlit mudflats and reach Bellweather Quay before the tide turns.' },
      { id: 'dm_ghost_bazaar', title: 'Explore the Ghost Bazaar Aisles', summary: 'Speak with Nera Saltveil and the translucent merchants to learn what binds the market.' },
      { id: 'dm_memory_stall', title: 'Investigate the Memory Stall', summary: 'Inspect the maritime contracts and learn the truth of the town\'s drowning.' },
      { id: 'dm_council_vault', title: 'Breach the Sunken Council Vault', summary: 'Recover the true drowning records from the locked brass box.' },
      { id: 'dm_tide_gate', title: 'Face the Tide Bailiff at the Returning Gate', summary: 'Settle the drowned market\'s debt and escape before the sea reclaims the quay.' },
    ],
    roomLocks: {
      'Sunken Council Vault': { reason: 'Water-clogged vault door patrolled by spectral bailiffs — requires lifted keys, stealth, or lockpicking.' },
      'Returning Tide Gate': { reason: 'Chained seawall gate — requires breaking the Bailiff\'s charter or hauling the seawall chain.' },
    },
    sideQuests: [
      {
        id: 'dm_settle_debt',
        title: 'Settle a Ghost Peddler\'s Debt',
        hint: 'In Ghost Bazaar Aisles, listen to a bound shade\'s sorrow and trade fairly to release their debt.',
        rewardText: '+2 Morality & the freed shade warns you of the Tide Bailiff\'s traps.',
        reward: { morality: 2, climaxNote: 'Freed bazaar shades hold back the Tide Bailiff\'s watchmen at the Returning Gate.' },
      },
      {
        id: 'dm_counterfeit_charter',
        title: 'Expose the Counterfeit Charter',
        hint: 'In Memory Stall, invoke old Bellweather maritime law to expose an extortionate contract.',
        rewardText: '+2 gp 5 sp & weakens the Tide Bailiff\'s legal authority.',
        reward: { coinCp: 250, climaxNote: 'Exposed legal fraud strips the Tide Bailiff of his spectral claim over you.' },
      },
      {
        id: 'dm_harbormaster_log',
        title: 'Recover Harbormaster Quill\'s Log',
        hint: 'In Sunken Council Vault, salvage the sealed harbour logbook proving who opened the sluices.',
        rewardText: '+2 gp & +1 Morality.',
        reward: { coinCp: 200, morality: 1 },
      },
    ],
  },

  thorn_treaty: {
    questSteps: [
      { id: 'tt_boundary_stones', title: 'Inspect the Boundary Stone Field', summary: 'Prevent immediate bloodshed between the two banners and read the weathered treaty stones.' },
      { id: 'tt_milltown_hall', title: 'Question Milltown Hall', summary: 'Speak with Reeve Hollis and examine the timber ledgers.' },
      { id: 'tt_orchard_graves', title: 'Investigate the Orchard Graves', summary: 'Diagnose the black root-blight and track the claw marks into the forest.' },
      { id: 'tt_deep_path', title: 'Brave the Thornwold Deep Path', summary: 'Pass the bramble snares and encounter Warden Sella or the guardian stag.' },
      { id: 'tt_oath_circle', title: 'Parley or Clash at the Oath Stone Circle', summary: 'Confront Briar-Eyed Leth and forge a lasting peace or break the thorn curse.' },
    ],
    roomLocks: {
      'Thornwold Deep Path': { reason: 'Living wall of snapping brambles — requires Warden Sella\'s guide-mark, survival tracking, or clearing the snares.' },
      'Oath Stone Circle': { reason: 'Interlocked thorn hedge — opens only after passing the Deep Path and learning the First Canopy Accord.' },
    },
    sideQuests: [
      {
        id: 'tt_root_blight',
        title: 'Diagnose the Orchard Root-Blight',
        hint: 'In Orchard Graves, extract and study the weeping black ichor infecting the apple roots.',
        rewardText: '+1 gp 5 sp, +1 Morality & proves who broke the forest pact first.',
        reward: { coinCp: 150, morality: 1, climaxNote: 'Proof of the root-blight\'s true source cools Briar-Eyed Leth\'s fury.' },
      },
      {
        id: 'tt_timber_ledgers',
        title: 'Expose the False Timber Ledgers',
        hint: 'In Milltown Hall, uncover hidden illegal logging records inside fey borders.',
        rewardText: '+2 gp & forces the timber magnates to accept an honest treaty.',
        reward: { coinCp: 200, climaxNote: 'With the false ledgers exposed, Milltown agrees to restore the boundary stones.' },
      },
      {
        id: 'tt_guardian_stag',
        title: 'Honour the Barbed Guardian Stag',
        hint: 'On Thornwold Deep Path, approach the guardian stag peacefully with calm murmurs or an offering.',
        rewardText: '+2 Morality & the stag guides you safely to the Oath Stone Circle.',
        reward: { morality: 2, climaxNote: 'The Guardian Stag vouches for your honour before Briar-Eyed Leth.' },
      },
    ],
  },

  brass_plague_tinkertown: {
    questSteps: [
      { id: 'bp_market_street', title: 'Assess Ticking Market Street', summary: 'Speak with Baker Omel, fend off brass hornets, and trace the green steam pulses.' },
      { id: 'bp_workshop', title: 'Investigate Gearwise Workshop', summary: 'Speak with Jannik Gearwise and learn how the brass conversion spreads.' },
      { id: 'bp_bakery', title: 'Search the Converted Bakery', summary: 'Deal with the mechanical baker and test a cure or solvent on the brass ticks.' },
      { id: 'bp_registry_hall', title: 'Infiltrate Servant Registry Hall', summary: 'Decode the punch-card directives and seize the master logic card.' },
      { id: 'bp_logic_foundry', title: 'Shut Down Matron 12 in the Foundry', summary: 'Override or destroy Matron 12\'s conversion protocols to save Tinkertown.' },
    ],
    roomLocks: {
      'Servant Registry Hall': { reason: 'Magnetic tumbler blast door — requires Jannik\'s workshop access, lockpicking, or an artificer vocal code.' },
      'Central Logic Foundry': { reason: 'Sealed logic bulkhead — requires the master logic card from Servant Registry Hall or cutting the power conduits.' },
    },
    sideQuests: [
      {
        id: 'bp_omel_wife',
        title: 'Find Baker Omel\'s Missing Wife',
        hint: 'Follow clues from Ticking Market Street to the Converted Bakery to locate and aid Omel\'s wife.',
        rewardText: '+2 Morality & +2 gp gratitude from Baker Omel.',
        reward: { coinCp: 200, morality: 2 },
      },
      {
        id: 'bp_ground_surge',
        title: 'Ground the Workshop Electrical Surge',
        hint: 'In Gearwise Workshop, forge or wire copper lightning rods to protect the street from rogue arcs.',
        rewardText: '+2 gp & reduces electrical hazards inside the Central Logic Foundry.',
        reward: { coinCp: 200, climaxNote: 'Grounded workshop coils drain Matron 12\'s surge attacks in the Foundry.' },
      },
      {
        id: 'bp_decode_cards',
        title: 'Decode the Servant Punch-Cards',
        hint: 'In Servant Registry Hall, translate the binary punch-card directives controlling the automatons.',
        rewardText: 'Aether Shard & grants a clean override bonus against Matron 12.',
        reward: { item: 'Aether Shard', climaxNote: 'Decoded punch-card routines let you rewrite Matron 12\'s directives with lower difficulty.' },
      },
    ],
  },

  harvest_hill_hunger: {
    questSteps: [
      { id: 'hh_wheat_road', title: 'Investigate Golden Wheat Road', summary: 'Examine the roadside sickle, notice the drought boundary, and speak with the nervous villagers.' },
      { id: 'hh_feast_hall', title: 'Survive the Choosing Feast Hall', summary: 'Attend the feast, inspect the ceremonial wine and blackened grain, and press Elder Rowan.' },
      { id: 'hh_root_cellar', title: 'Breach Elder\'s Root Cellar', summary: 'Uncover the iron-clamped trapdoor and the dark growth beneath the village.' },
      { id: 'hh_hill_shrine', title: 'Read the Pact at the Hill Shrine', summary: 'Decipher the blood contract on the sacrificial pillar and learn how to sever it.' },
      { id: 'hh_root_heart', title: 'End the Hunger in the Root-Heart Chamber', summary: 'Confront the Hill Hunger and break or reshape the village\'s generational pact.' },
    ],
    roomLocks: {
      "Elder's Root Cellar": { reason: 'Iron-clamped cellar door — requires prying it open, lifting Elder Rowan\'s key, or sneaking away from the feast.' },
      'Hill Shrine': { reason: 'Warded hilltop shrine gate — requires uncovering the cellar archway or confronting the elders.' },
      'Root-Heart Chamber': { reason: 'Tangled subterranean root seal — requires deciphering the Hill Shrine pact or severing the roots with consecrated salt/steel.' },
    },
    sideQuests: [
      {
        id: 'hh_sanctify_sickle',
        title: 'Claim & Sanctify the Verge Sickle',
        hint: 'Retrieve the half-buried sickle beside the milestone and coat or bless it against the root-blight.',
        rewardText: '+1 Morality & extra effectiveness against the subterranean roots.',
        reward: { morality: 1, climaxNote: 'The sanctified sickle slices cleanly through the Root-Heart\'s protective arteries.' },
      },
      {
        id: 'hh_warn_children',
        title: 'Protect Nell & the Village Children',
        hint: 'Speak quietly with Nell of the Empty Chair and ensure the children are kept away from the shrine.',
        rewardText: '+2 Morality & rallies remorseful villagers to stand with you.',
        reward: { morality: 2, climaxNote: 'Freed from fear for their children, the villagers help swear the oath that breaks the pact.' },
      },
      {
        id: 'hh_salt_grain',
        title: 'Salt the Blighted Grain Stores',
        hint: 'In Elder\'s Root Cellar, destroy or salt the parasitic tribute sacks feeding the Hill Hunger.',
        rewardText: '+2 gp & weakens the Hill Hunger\'s regeneration in the Root-Heart Chamber.',
        reward: { coinCp: 200, climaxNote: 'Starved of its cellar tribute, the Hill Hunger starts the finale weakened.' },
      },
    ],
  },

  mirror_war_saint_orra: {
    questSteps: [
      { id: 'mw_village_green', title: 'Calm the Village Green', summary: 'Observe the arguing doubles and prevent mob violence while spotting the mirror tells.' },
      { id: 'mw_chapel', title: 'Question Father Elian at the Chapel', summary: 'Inspect the rippling silver altar mirror and learn why the reflections stopped fading.' },
      { id: 'mw_reflections', title: 'Brave the Hall of Reflections', summary: 'Navigate the shattered mirror gallery and confront your own reflection\'s doubts.' },
      { id: 'mw_vestry', title: 'Search the Vestry Archive', summary: 'Decipher the mirrored manuscripts and recover Saint Orra\'s true oath or silver prism.' },
      { id: 'mw_dawn_threshold', title: 'Face the Silver Contrary at Dawn', summary: 'Resolve the mirror war before the doubles become permanent at sunrise.' },
    ],
    roomLocks: {
      'Vestry Archive': { reason: 'Locked vestry door — requires Father Elian\'s trust, lockpicking, or spotting the true key.' },
      'Dawn Mirror Threshold': { reason: 'Sealed silver refraction veil — requires cracking the Hall of Reflections node or recovering Saint Orra\'s oath.' },
    },
    sideQuests: [
      {
        id: 'mw_stop_mob',
        title: 'Stop the Village Green Mob',
        hint: 'On Village Green, talk down terrified villagers before they harm an innocent neighbor or double.',
        rewardText: '+2 Morality & earns the village\'s calm cooperation.',
        reward: { morality: 2 },
      },
      {
        id: 'mw_comfort_mara',
        title: 'Counsel Mara-Twice',
        hint: 'Speak compassionately with Mara-Twice, who genuinely believes she is the original person.',
        rewardText: '+2 Morality & reveals how the Silver Contrary feeds on hidden hypocrisy.',
        reward: { morality: 2, climaxNote: 'Mara-Twice\'s honesty reveals the Silver Contrary\'s weakness to open confession.' },
      },
      {
        id: 'mw_orra_oath',
        title: 'Recover Saint Orra\'s True Oath',
        hint: 'In Vestry Archive, translate the mirrored script to recover the original Oath of Truthfulness.',
        rewardText: 'Common Scroll & weakens the Silver Contrary\'s illusions.',
        reward: { item: 'Common Scroll', climaxNote: 'Reciting Saint Orra\'s original oath shatters the Silver Contrary\'s mirror clones.' },
      },
    ],
  },
};
