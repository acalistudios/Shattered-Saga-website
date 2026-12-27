// Structured Game Rules & Help Content for Shattered Saga
// Powers in-game help modals, rulebook drawers, and player guides. This is the
// source of truth: GAME_RULES.md is generated from it (data/gameRulesDoc.js).

export const GAME_RULES_SECTIONS = [
  {
    id: 'world_and_lore',
    title: 'The Shattered Realm & Cosmology',
    icon: '🌍',
    subsections: [
      {
        title: 'The Fivefold Font & The Ancient Calamity',
        content: [
          'The Shattered Realm was once unified under an ancient covenant of elemental balance centered at The Fivefold Font in Aethelgard.',
          'Five ancient champions attempted to seize every element simultaneously, cracking the central font and fracturing the spiritual equilibrium of the land.',
          'The cataclysm tore the empire apart into isolated city-states, lawless highways, and dangerous frontiers now troubled by rising planar static.'
        ]
      },
      {
        title: 'The Five Cosmic Elements',
        content: [
          'Air (Swift & Free): Masters of speed, perception, wind currents, and ranged marksmanship.',
          'Earth (Resilient & Dense): Anchored in endurance, heavy stone, physical fortitude, and craftsmanship.',
          'Fire (Volatile & Fierce): Driven by passion, explosive martial strength, courage, and searing combustion.',
          'Water (Flowing & Adaptable): Bound to healing, empathy, fluid movement, and spiritual cleansing.',
          'Aether (Ethereal & Planar): Attuned to the metaphysical weave, sacred relics, spatial seams, and memory.'
        ]
      },
      {
        title: 'The Four Geographic Provinces',
        content: [
          'Region 1: Aethelgard (Central Heartland) — 9 adventures: The Elemental Crucible, Ashveil Keep, Saltblood Mines, Sunken Spire, Clockwork Conservatory, Greywash Bandit Crown, Thorn Treaty, Harvest Hill Hunger, Mirror War of Saint Orra.',
          'Region 2: Ignis Ridge (Volcanic Calderas) — 3 adventures: The Obsidian Vault, Chains of the Iron Colosseum, The Brass Plague of Tinkertown.',
          'Region 3: Frostfire Glacier (The Permafrost) — 3 adventures: The Frostfire Crypt, Webbed Cavern of Blackroot Hollow, Plague Bells of Merrin Abbey.',
          'Region 4: The Sapphire Deep (Abyssal Seas & Sky) — 3 adventures: Threads of the Astral Sky, The Glass Orchard Masquerade, The Drowned Market of Bellweather Quay.'
        ]
      }
    ]
  },
  {
    id: 'core_loop',
    title: 'The Core Loop & Action Economy',
    icon: '⚔️',
    subsections: [
      {
        title: 'The Narrative Cycle',
        content: [
          '1. The Chronicler narrates the immediate tactical scene, NPC dialogue, and environmental hazards.',
          '2. You declare your character intent using suggested actions or natural language typing. Use quotes for speech: "Stand back, Vance!"',
          '3. For uncertain or dangerous actions, the engine rolls an Opposed Check instantly: Primary Die + Secondary Die + Skill Ranks (as 1d2 coin flips) + Modifiers vs. Challenge Resistance.',
          '4. The Chronicler narrates the outcome based on your Margin of Success, while the engine updates HP, Fatigue, and Inventory.'
        ]
      },
      {
        title: 'Turn & Time Economy',
        content: [
          'Each tactical turn represents ~10 seconds of combat or 10-15 minutes of dungeon/wilderness exploration.',
          'You may take 1 Primary Action (attack, cast, sprint, pick lock) alongside reasonable Free Actions (drawing a blade, dropping an item, battle cries).',
          'You eat 1 ration each day: one is used from your pack as each midnight passes, and a camp with a ration uses one too. Each day without food is -1 to every roll until you eat. A rest at your own home or rented room includes meals and uses no rations.'
        ]
      }
    ]
  },
  {
    id: 'character_creation',
    title: 'Character Creation & Professions',
    icon: '👤',
    subsections: [
      {
        title: 'The 14 Canonical Professions',
        content: [
          // Must match PROFESSIONS in data/gms.js (the skills a character actually starts with).
          'Bandit: Cunning highwayman; skilled in Stealth, Lockpicking, One-Handed Weapons, and Thievery.',
          'Bard: Traveling skald and poet; skilled in Performance, Deception, Negotiation, and One-Handed Weapons.',
          'Cleric: Ordained chapel minister; skilled in Divine Communion, Lore, Healing, and Blocking.',
          'Craftsman: Artisan builder; skilled in Crafting, Appraise, Smithing, and Negotiation.',
          'Duelist: Disciplined blade fencer; skilled in One-Handed Weapons, Acrobatics, Blocking, and Performance.',
          'Farmer: Hardy tiller; skilled in Survival, Herbalism, Animal Rapport, and Negotiation.',
          'Healer: Field apothecary; skilled in Healing, Herbalism, Insight, and Lore.',
          'Hunter: Wilderness tracker; skilled in Marksmanship, Tracking, Trapping, and Perception.',
          'Merchant: Shrewd trader; skilled in Negotiation, Appraise, Languages, and Leadership.',
          'Sailor: Veteran coastal mariner; skilled in Athletics, Blocking, Survival, and Brawling.',
          'Scholar: Academic researcher; skilled in Lore, Languages, Arcane Drawing, and Arcane Shaping.',
          'Shaman: Elemental seer; skilled in Arcane Drawing, Divine Communion, Animal Rapport, and Herbalism.',
          'Soldier: Castle garrison infantry; skilled in Two-Handed Weapons, Blocking, Athletics, and Leadership.',
          'Wilderness Guide: Trail scout; skilled in Survival, Tracking, Perception, and Athletics.'
        ]
      },
      {
        title: 'Granular Roleplay Modifiers (-3 to +3)',
        content: [
          'Virtue Alignment: +1 when upholding virtue under peril or temptation; -1 for direct violation.',
          'Vice Temptation: +1 when struggling against or mastering vice in character; -1 for mindless indulgence.',
          'Philosophical Conviction: +1 when acting on core life philosophy; -1 for acting against core creed.',
          'Cumulative Modifier: Can stack from -3 to +3 on your next roll, flashing on-screen and logging in the Action Log.'
        ]
      }
    ]
  },
  {
    id: 'opposed_rolls',
    title: 'Opposed Skill & Attribute Checks',
    icon: '🎲',
    subsections: [
      {
        title: 'The Step-Die Progression',
        content: [
          'Primary Attribute Die: Score 1 (1d4), 2 (1d6), 3 (1d8), 4 (1d10), 5 (1d12), 6+ (1d20). Represents raw natural aptitude.',
          'Secondary Attribute Die: Score 1 (1d2), 2 (1d2+1), 3 (1d4), 4 (1d4+1), 5 (1d6), 6+ (1d10). Represents supporting finesse.',
          'Skill Ranks (0-5): Each rank adds 1d2 (coin flip: 1 or 2). Gives reliable, training-based consistency instead of wild variance.'
        ]
      },
      {
        title: 'Margins of Success',
        content: [
          'Critical Triumph (+8 or higher): Spectacular victory; the Game Master adds a bonus to the outcome.',
          'Standard Success (+1 to +7): Clean, decisive execution of intent.',
          'Dynamic Standoff (0 — Tie): Tense stalemate, locked blades, or temporary impasse.',
          'Failure with Complication (-1 to -7): Clean miss or success at heavy cost.',
          'Catastrophic Fumble (-8 or lower): Disastrous failure; the Game Master adds a mishap.',
          'In combat the dice decide it: an attack that beats the defense by 8 or more is a critical hit and deals +3 damage. An attack that misses by 8 or more is a fumble and leaves you Off Balance (-2 to your dodges and blocks) until your next action. When you dodge, block or resist a foe by 8 or more, the foe has fumbled and you get a counter-attack for certain.'
        ]
      },
      {
        title: 'Bend Luck',
        content: [
          'With at least one rank of Luck, press Bend Luck (beside Skill Focus) before a roll. Your next skill check, attack or defense is rolled twice and the better result kept; the second roll gets +1 for every 2 ranks of Luck. Press it again before rolling to cancel and keep the use.',
          'Uses recharge at rest. Luck 1: 1 use, no bonus. Luck 2: 1 use, +1. Luck 3: 2 uses, +1. Luck 4: 2 uses, +2. Luck 5: 3 uses, +2. Luck 6: 3 uses, +3.',
          'An attack that strikes twice (two weapons, a short bow) bends only its first roll. Counter-attacks do not use it.',
          'While you are dying, a bent use holds the death countdown for one action instead of helping a roll.'
        ]
      }
    ]
  },
  {
    id: 'combat_and_tactics',
    title: 'Combat, Defenses & Warfare',
    icon: '🛡️',
    subsections: [
      {
        title: 'Active Defenses',
        content: [
          'Acrobatics (Dodge): Coordination + Vigor. Completely avoids damage on success (Medium armor -1, Heavy armor -2, and -1 for every two metal helm/leg/foot/hand pieces).',
          'Blocking (Shield/Parry): Power + Coordination. A shield adds to the roll (Buckler +1, Wooden +2, Iron or steel +3, Tower or heavy +4) and, on success, soaks damage (Wooden or buckler 1d4, Iron or steel 1d6, Tower or heavy 1d8, plus any +N on the shield). Parrying with a weapon and no shield soaks 1d2 with a one-handed weapon or 1d4 with a two-handed one. Dodge avoids all damage; Block makes up for it with the shield bonus and works in heavy armor.',
          'Resist (Willpower): Willpower + Empathy + your Divine Communion or Arcane Drawing ranks, whichever is higher. When an attack is mental or magical (a curse, terror, possession), the defense buttons become a single Resist button. Success avoids it entirely; armor and shields do nothing against it.',
          'Armor: body armor soaks damage when you are hit (light 1d3, medium 1d4, heavy 1d6). Helmets, leggings, boots and gloves add to it: each metal piece counts 2 and each leather piece 1, and every 4 adds +1 soak (a full metal set +2, a full leather set +1). Every two metal pieces cost -1 on dodges, and a full metal set of four also costs -1 on blocks. A blow that gets past your defense always does at least 1 damage, however good your armor.',
          'Your Combat Stats panel (in Equipment) shows your current to-hit, damage, attacks per action, soak, dodge, block and resist.'
        ]
      },
      {
        title: 'Multi-Defense & Swarm Penalty (-2 Cumulative)',
        content: [
          'Each defensive reaction beyond the first in the same round suffers a cumulative -2 penalty (-2 on 2nd, -4 on 3rd, -6 on 4th).',
          'Tactical rule: Avoid being surrounded by minions or taking multiple flurries from rapid foes without cover!'
        ]
      },
      {
        title: 'Weapons & Fighting Styles',
        content: [
          'Weapons held in one hand use the One-Handed Weapons skill; weapons held in both use Two-Handed Weapons; bows and crossbows use Marksmanship. Each item shows its damage, skill and hands in your inventory and in shops.',
          'One-handed: dagger 1d4+1; shortsword, hatchet 1d6; rapier 1d6 (Finesse, +1 to hit); spear 1d6 (Reach, +1 to your first defense each round); mace 1d6 (Crushing, +2 damage against medium or heavy armor); sword, axe 1d8; flail 1d8 (wraps around shields so they add nothing to a block, but -1 to hit).',
          'Two-handed: greatsword and war scythe 1d10 (balanced); halberd 1d10 (its haft parries 1d6); warhammer 1d10 (Crushing +1); battle axe 1d12 (unwieldy, -1 to hit). A weapon that takes both hands, bows included, leaves none for a shield or second weapon: equipping one puts the other in your pack.',
          'Bows: short bow 1d6, two quick shots per action at -2 each; longbow 1d8, +1 to hit; crossbow 1d10+1 whose bolts ignore 2 armor, but it must reload after every shot (the next ranged action reloads). Every item shows its trait in the shop and your inventory.',
          'Throwing: in combat, Throw sends a spare weapon from your pack at the foe (Coordination + Power + Thrown Weapons). The weapon in your hand stays there. Throwing knife 1d4+1, +1 to hit; throwing axe 1d8+1, -1 to hit; javelin 1d6+1, ignores 1 armor. A spare dagger, hatchet or spear can be thrown too, at -1 to hit. Only a shield stops a thrown weapon. Blacksmiths, fletchers, arena quartermasters, hunters and road peddlers sell them.',
          'More to throw: darts (two throws each action, 1d3 each); rocks (1d2, -1 to hit; pick up to 6 for free from the Backpack panel outside a fight); acid flask (2d4 that ignores armor, used up); holy water (2d6 against undead, demons and spirits, 1 against the living; a hit weakens an incorporeal foe so steel can harm it; used up).',
          'Smoke bomb: acrid smoke gives the foe -3 to hit for 3 rounds. In a melee you are in the cloud too and choke as badly; from range (with a bow or crossbow, or against an archer) you stay clear. Gladiator Net: no damage and no shield can stop it, only a dodge; a caught foe is entangled for 0-3 rounds and can do nothing but struggle free.',
          'Nothing you throw affects an incorporeal foe except holy water.',
          'Ammunition: bows shoot arrows and crossbows shoot bolts. After a fight, Search (Perception) for what you shot: with a good search an arrow that struck comes back half the time and one that missed a third of the time; bolts are sturdier (60% and 40%). A careless search halves those chances. Thrown weapons always come back. Whatever you leave behind is gone once you rest.',
          'Dual wielding: hold a one-handed melee weapon in each hand and every melee attack strikes twice, at a penalty that depends on the weapon in each hand. Light weapons (daggers, knives, torches): no penalty in the main hand, -1 to hit in the off hand. Heavier one-handers: main hand -1 to hit, off hand -2 to hit and -1 damage. You can parry with the main-hand weapon, but there is no shield bonus or shield soak.',
          'Fighting styles: two-handed fighters have a small edge on shield fighters, shield fighters on dual wielders, and dual wielders on two-handed fighters. Archers do well against everyone except shields. The edges are small: any style can win any fight. Enemies show their style beside their name in combat.',
          'Heavy blow: a two-handed attack weakens a shield (its block bonus and block die count three-quarters). Quick blows: a shield blocks each of the two strikes of a dual wielder. Arrows: no weapon can parry an arrow, and without a shield you defend against one at -2; a shield blocks arrows normally.',
          'Enemies with a shield block your attacks instead of dodging: a block still lets part of the blow through, after their armor and the shield die.',
          'Hunger, exhaustion and a heavy load lower your attack rolls, dodges and blocks, as well as your skill checks.'
        ]
      },
      {
        title: 'Heavy Armor',
        content: [
          'Shops sell nothing heavier than chainmail (medium armor). Plate armor (heavy: absorbs 1d6, +2 against blades, -2 against blunt blows, -2 to dodge, very heavy) is earned.',
          'Durn\'s Arena Plate: the Iron Colosseum\'s special reward, for defeating the champion or winning the tournament.',
          'Forged Plate Armor: a smith (Vance in Ashveil, Hask at Basalt Ridge, the arena quartermaster) forges it from 4 Steel Plates or Iron Ingots in any mix, for a 4 gp fee and 2 days, on the Forge tab. With Smithing 3 and smithing tools you can do the work yourself at their forge, paying nothing but the metal.',
          'Steel Plates come from plate-armored Inquisition knights, who ride the roads from level 7. Iron Ingots are sold by traveling merchants (Jory Pike, Tarn Barley, Pell Windledger) and sometimes found on late road bands. Chainmail cannot be broken down into plates.'
        ]
      },
      {
        title: 'Combat Conditions',
        content: [
          'Conditions change the dice for a few rounds, on you or on an enemy. They show as small tags beside your Health Points and beside the enemy name.',
          'Stunned: -2 to attacks, dodges, blocks and Resist. Blinded: -3 to attacks, -2 to dodges and blocks. Prone: -1 to attacks, -2 to dodges and blocks. Frightened: -2 to attacks and Resist.',
          'Burning: 1d4 fire damage each round, which armor does not stop. Stone Mantle (yours only): +1d6 soak against physical blows, on top of your armor.',
          'Choking Smoke: -3 to attacks. Entangled (foes only, from the Gladiator Net): cannot attack, only struggle free; -2 to dodges and blocks.',
          'Conditions come from the story (a shield bash, a blinding flash, a fall) and from powers. The Game Master can set one for at most 3 rounds at a time; the engine counts them down and ends them, and they end with the fight.'
        ]
      }
    ]
  },
  {
    id: 'tactical_survival_guide',
    title: 'Tactical Survival & Boss Encounters',
    icon: '🧭',
    subsections: [
      {
        title: 'The Investigative Mindset (Tactics vs. Brute Force)',
        content: [
          'Shattered Saga is not a hack-and-slash brawler where raw martial force solves every crisis.',
          'Many encounters are investigative and tactical puzzles: gather local intelligence from NPCs like Martha and Vance before embarking.',
          'Search for sacred relics, ciphered notes, signet rings, and holy water fonts in ruins before challenging the depths.',
          'Ghosts bound by oaths, cowardly goblins, and ancient guardians can often be pacified, bargained with, or outmaneuvered.'
        ]
      },
      {
        title: 'Boss Encounters & The Malachar Rule',
        content: [
          'Immunity to Mundane Steel: incorporeal and planar foes (like Malachar the Bound Demon) take no damage from ordinary weapons, and some take only half, until the story\'s weakness is used (holy water, a seal, an oath restored). Magic weapons (+N or story rewards), spells and divine power hurt them normally. The combat log says when steel passes through.',
          'Attempting to duel an ancient demon head-on with a starting character is swift suicide.',
          'The Ritual Solution: Dismantle bosses through preparation—restore Lord Aldric Voss’s broken oath with his signet ring, deploy chapel Holy Water to weaken incorporeal forms, and use sacred Binding Scrolls and Keystones to re-seal the horror while allies hold the line.'
        ]
      },
      {
        title: 'Opposed Check Strategy & Odds',
        content: [
          'Novice Challenges (EV ~6.0): Trained primary skills succeed ~85-90% of the time.',
          'Professional Challenges (EV ~8.0): Trained skills succeed ~70-75%; untrained attempts drop below 20%.',
          'Veteran Challenges (EV ~10.0): Specialized mastery required (~50-60% success for specialists; under 10% for novices).',
          'Rule of thumb: Play to your champion’s primary attributes and trained skill coins. Avoid low-die untrained rolls when an alternate route or ally exists.'
        ]
      }
    ]
  },
  {
    id: 'magic_system',
    title: 'Freeform Magic: Arcane & Divine',
    icon: '✨',
    subsections: [
      {
        title: 'Dual Energy Pools',
        content: [
          'Arcane Energy (arcaneSP): Powers Arcane Drawing and Arcane Shaping (elemental combustion, kinetic shields, lightning bursts).',
          'Divine Energy (divineSP): Powers Divine Communion and Divine Manifestation (holy smites, radiant healing, expelling undead).'
        ]
      },
      {
        title: 'Signature Elemental Powers',
        content: [
          'Each power can be used once between rests, and a camp with a ration recharges it.',
          'Fire (Cinderbreath): a Cinderbreath button in combat. The cone of flame cannot be dodged, so it always hits; only a shield can block it (your Attunement + Power + Arcane Shaping against the foe’s block). It deals 2d6 fire damage (3d6 from level 5, 4d6 from level 9) past half the foe’s armor and sets it Burning for 2 rounds. A shield block takes the shield die off the damage and the flames do not take hold. Creatures of fire are unharmed; creatures of ice take half again as much.',
          'Earth (Stone Mantle): a Stone Mantle button in combat. It takes your action and needs no roll: for 3 rounds (4 from level 5, 5 from level 9) you have +1d6 soak against physical blows, on top of your armor. It does not help against curses or terror.',
          'Air (Gale Flash): ask the Game Master to use it; a foe that fails to resist is Blinded for 2 rounds.',
          'Water (Tide Mend): a Tide Mend button, in combat or on your character panel outside it. It takes your action and needs no roll: heal 1d6+2 HP (2d6+2 from level 5, 3d6+2 from level 9), ease bleeding by 2 tiers (Tier 1 and 2 stop), and wash out burning and poison.',
          'Aether (Threadstep): ask the Game Master to use it; step 15 yards along an aether thread, slip a restraint, or turn one failed check (not an attack) into a narrow success.'
        ]
      }
    ]
  },
  {
    id: 'survival_and_health',
    title: 'Survival, Injury & Camping',
    icon: '🏕️',
    subsections: [
      {
        title: 'Healing & Useful Items',
        content: [
          'Items that grant "+1 to a skill" add it to your checks with that skill, as their text says. Relics must be worn or equipped and work anywhere. Adventure items (maps, ledgers, keys, masks) work while carried, during their own adventure. A charm that works "once per adventure" helps one check in each adventure. Items that say "when equipped" must be equipped.',
          'Bandage: 1 HP and stops bleeding. Healing herbs or a poultice: Vigor die + Healing ranks + 1d6 HP. Healer\'s satchel: the same with 2d6, stops bleeding and clears conditions.',
          'Minor potion: 2d6+2 HP and stops bleeding. Major potion: 4d6+4 HP, stops bleeding and restores 3 Arcane and 3 Divine SP. Holy water, drunk: 1d6 HP, stops bleeding, clears conditions (or throw it at the unholy).',
          'Venom vial or ember oil: coat the weapon in your hand; your next 3 melee hits each deal +1d4 that armor does not stop. Venom does nothing to the undead, constructs or spirits; oil does nothing to creatures of fire.',
          'Scrolls: study one for +2 (common) or +4 (rare) on your next Lore, Languages or Arcane check. Crafting and smithing tools: +1 to those checks while carried. Fine clothing: +1 to Negotiation, Deception and Performance. A fire-resistant cloak turns 2 of any fire damage.'
        ]
      },
      {
        title: 'Resting & Camping',
        content: [
          'Camp with a ration (8 hours): fully restores Fatigue and Arcane & Divine Energy, recharges your elemental power, and heals 25% of Max HP plus 1 per Healing rank. A character at 0 HP or below needs real healing first.',
          'Camp without food: heals nothing and restores no magic, but you get back half your Fatigue. Hunger then lowers every roll until you eat.',
          'Home: 8 hours in a house you own or a room you rent restores everything, meals included. It uses no rations.',
          'Inn: a paid room at a tavern restores more than a camp; the innkeeper lists what each room gives.',
          'Setting out on an adventure begins it fully rested. Going back to a finished place does not: rest there to recover Fatigue and Energy.'
        ]
      },
      {
        title: 'Venous Bleeding & Direct Pressure',
        content: [
          'Venous bleeding deals direct damage every 3 rounds. Wiping with a cloth does nothing.',
          'Can only be staunched by sustained direct pressure (occupies hands for 2 rounds), First Aid bandages, or Water/Divine healing.',
          'Warning: Stabilizing at 1 HP without staunching bleed will cause re-collapse on the next bleed tick!'
        ]
      },
      {
        title: 'Scaled Encumbrance',
        content: [
          // Must match calculateWeightAndVolume in utils/items.js.
          'Your load is the fuller of your carried weight and your pack volume, against what your build can carry.',
          'Up to half capacity: no effect. Above half: Encumbered, with -1 to checks, attacks, dodges and blocks for every 10% above half, and fatigue costs rising 2% for every 1% above half.',
          'Above three-quarters: Slowed. Above full capacity: Overloaded, with heavy penalties and a risk of collapse. Drop or stow gear to recover.'
        ]
      },
      {
        title: 'Darkness & Torches',
        content: [
          'Darkness is judged by the Game Master: expect it to make spotting things and shooting harder, and carry a torch or lantern into caves and crypts.'
        ]
      }
    ]
  },
  {
    id: 'ai_and_ui',
    title: 'AI Game Master & Interface',
    icon: '🖥️',
    subsections: [
      {
        title: 'Player-to-GM Communication',
        content: [
          'Use quotation marks for character speech: "Stand down, Vance."',
          'Use [OOC: ...] or ((out of character)) to clarify intent or correct GM misunderstandings directly without breaking narrative flow.',
          'The engine prevents godmoding: declare intent, not direct outcomes.'
        ]
      },
      {
        title: 'Save Slots & Hotkeys',
        content: [
          '2 complimentary Cloud Save Slots; additional slots (up to 8 total) unlock permanently for 5 Gems each.',
          'Hotkeys: L opens and closes the dice log; Escape closes it.',
          'Mobile devices feature an expandable bottom touch drawer for instant one-tap navigation.'
        ]
      }
    ]
  },
  {
    id: 'travel_and_companions',
    title: 'Travel Encounters & Teamwork Allies',
    icon: '🐎',
    subsections: [
      {
        title: 'Road Patrols & Highway Hazards',
        content: [
          'Between adventures or during transit across dangerous frontiers, outlaws, brigands, and monsters roam the high roads.',
          'One patrol is available before your first completed adventure. Each newly completed adventure replaces your allowance with two patrols; unused patrols do not bank. Resting does not replenish the allowance. Once you have completed all 18 adventures, your patrols and arena bouts each refill 7 game days after you use the first one.',
          'A patrol is a GM-run scene: choose your own actions, fight, negotiate, or escape. Setting out costs 3 fatigue; at least four hours pass. You must have positive fatigue and sufficient HP to start. Negative fatigue imposes a check penalty of floor(2 × fatigue deficit).',
          'Rougher bands also work the roads: zealot processions, toll-road crossbowmen, anarchist gangs and Inquisition enforcers. They grow with you: a single weak foe at level 1, a pair from level 3, and more skilled and harder-hitting at higher levels. They are meant to wear you down before your next adventure, not to kill you. With two attackers each extra defense in a round is harder, so good armor pays for itself. Each band can also be talked down, outwitted or avoided.',
          'Goblin clans roam the roads of Aethelgard, and they remember Skritt. If Skritt traveled with you, goblin traders hail you on the road and can show you the way to Gutterstone Warren, their village, where you can trade and rest. Strangers meet a hungry toll band; finish Ashveil Keep without Skritt and a goblin war band hunts you instead. Peaceful meetings raise your standing with the clans and fights lower it, and that standing decides which goblins you meet next.',
          'Dwarf clans keep the roads of Ignis Ridge, and they judge you by what you did with the Fire Core in the Obsidian Vault. Save the ridge and a forge caravan greets you and can show you the way to Emberdeep Hold, where the best plate and mail are forged. Strangers meet stern hold wardens at the road gate; steal the Fire Core and a dwarf war party comes for you. As with the goblins, peaceful meetings raise your standing and fights lower it.',
          'On the drowned roads of the Sapphire Deep you may meet elves (a few living scholars and many restless dead) and tide-folk, merfolk who walk on land. The elves judge you by what happened to the Sunken Spire archive; the tide-folk by how you dealt with the Drowned Market. Friends meet wayfarers and salvagers who can lead them to Silverlight Refuge or Pearlgate Grotto; strangers meet a ghostly procession or reef wardens; those who wronged them meet drowned knights or raiders.',
          'High in the Astral Reach the sky-folk, light-boned archers with feathered crests, sail cloud-skiffs between the floating isles. They judge you by what you did with the Focal Core in Threads of the Astral Sky: keep the sky whole and a skiff trader can lead you to Hightether Aerie; strangers meet wind wardens on the high bridges; claim the core for yourself and storm raiders drop out of the clouds.',
          'At higher levels the roads of every region grow more dangerous. From level 5, brigands travel with hedge-mages whose arcane bolts go straight through armor; from level 8, cultists of the Hooked Eye curse travelers through a demonic pact. Spells and curses are resisted with Willpower (Resist), not dodged or blocked, so a strong will, wards and holy power matter as much as good armor. Holy Water breaks a cult priest\'s chant.',
          'Patrol spoils are engine-defined: consumables, a chance of one gear item, and gold capped at 2 gp per character level (maximum 20 gp), never above the authored reward. Escaping pays no spoils. Unlocked region maps remain accessible for recovery.'
        ]
      },
      {
        title: 'Companions & Teamwork Assists',
        content: [
          'Solo adventurers can recruit allies across the campaign (e.g. Skritt the Goblin Scout in Ashveil Keep, Kaelen the Miner in Saltblood, Silas the Hound in Blackroot Hollow, Sister Maren in Merrin Abbey, Cog-Tail the Familiar in Clockwork Conservatory).',
          'Active companions provide an automatic +1 Teamwork Assist bonus to skill checks matching their specialized training.',
          'Companions shore up untrained skill weaknesses, allowing martial characters to overcome occult barriers or scholars to navigate dangerous wilderness traps.'
        ]
      }
    ]
  }
];
