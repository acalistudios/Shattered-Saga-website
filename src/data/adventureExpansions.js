// Physical room expansions (+71 standard rooms across Regions 1–4) and
// Secret Rooms (+18 hidden chambers, 1 per adventure: 9 Both, 5 Treasure-Only, 4 Danger-Only).
// Scales all 18 Shattered Saga adventures to 8–14 rooms total (186 rooms across the campaign).

const c = (text, skill, intent = 'investigate', difficulty = 'professional') => ({
  text,
  skill,
  intent,
  difficulty,
});

export const ADVENTURE_EXPANSIONS = {
  // ── Region 1 (already 8–9 standard rooms; add 1 secret room each) ──
  ashveil_keep: {
    extraRooms: [],
    secretRooms: {
      'Voss Family Vault': {
        type: 'both',
        parentRoom: 'Old Crypt Passage',
        clue: 'A hairline seam behind a worn falcon relief in the crypt masonry releases a hidden counterweight door.',
        danger: 'Cursed silver-needle ward and an awakened Voss oath-skeleton guarding the reliquary.',
        treasure: 'Ancestral silver purse (+4 gp), Silver Ring, and an old Voss lineage seal.',
        desc: 'A dust-sealed ancestral vault behind the crypt masonry, lined with tarnished silver reliquaries and a silent skeletal warden.',
        fallbackImage: '/images/adventures/ashveil_keep/voss_family_vault.webp',
        choices: [
          c('Disarm the hairline silver-needle ward set into the vault coffer latch', 'trapping', 'utility', 'veteran'),
          c('Engage the awakened skeletal sentinel before it seals the stone door behind you', 'light_weapons', 'combat', 'professional'),
          c('Offer a solemn prayer to the Voss line to calm the guardian and claim the vault relic', 'divine_communion', 'magic', 'professional'),
        ],
      },
    },
  },

  saltblood_mines: {
    extraRooms: [],
    secretRooms: {
      "Smuggler's Redvein Cache": {
        type: 'treasure',
        parentRoom: 'Flooded Sump Tunnel',
        clue: 'A loose timber brace above the sump waterline hides a dry hollowed cubby marked with chalk.',
        treasure: 'Small Gemstone, Healing Herbs, Lockpicks, and 3 gp in skimming coin.',
        desc: 'A dry brick-lined crawlspace tucked above the brackish drainage channel, stacked with waxed smugglers sacks and spare tools.',
        fallbackImage: '/images/adventures/saltblood_mines/smugglers_redvein_cache.webp',
        choices: [
          c('Sift the waxed canvas bundles for hidden coin, gems, and useful escape tools', 'perception', 'investigate', 'novice'),
          c('Check the chalk tally marks on the beams to learn which guards run the side trade', 'appraise', 'investigate', 'professional'),
          c('Pack the dry rations and healing herbs quietly without leaving footprints in the silt', 'stealth', 'stealth', 'novice'),
        ],
      },
    },
  },

  blackroot_hollow: {
    extraRooms: [],
    secretRooms: {
      "Brood-Stalker's Sinkhole": {
        type: 'danger',
        parentRoom: 'Silk-Draped Cistern',
        clue: 'A vertical fissure behind the heaviest silk curtain exhales warm chitin-scented drafts and clicking echoes.',
        danger: 'A scarred albino brood-stalker ambushing from the slick limestone chimney.',
        desc: 'A narrow, slick-walled limestone sinkhole littered with shed carapaces where an apex subterranean hunter lurks.',
        fallbackImage: '/images/adventures/blackroot_hollow/brood_stalkers_sinkhole.webp',
        choices: [
          c('Drive back the lunging albino brood-stalker with steady steel before it pins you', 'heavy_weapons', 'combat', 'veteran'),
          c('Hurl a lit torch or alchemical spark into the silk-lined chimney to blind the hunter', 'thrown_weapons', 'combat', 'professional'),
          c('Read the predator stance and slip beneath its strike to collapse the ambush ledge', 'acrobatics', 'travel', 'veteran'),
        ],
      },
    },
  },

  thorn_treaty: {
    extraRooms: [],
    secretRooms: {
      'Hollow of the First Pact': {
        type: 'treasure',
        parentRoom: 'Moonlit Hollow',
        clue: 'Parting a curtain of pale night-blooming briar reveals an unscarred mossy hollow untouched by iron.',
        treasure: 'Consecrated Healing Draught, ancient silver votives (+3 gp), and a peaceful woodland blessing.',
        desc: 'A serene mossy sanctuary beneath intertwined silver-bark roots where antique offerings rest undisturbed in moonlight.',
        fallbackImage: '/images/adventures/thorn_treaty/hollow_of_the_first_pact.webp',
        choices: [
          c('Offer quiet reverence at the root-shrine before lifting the antique votive draught', 'divine_communion', 'magic', 'novice'),
          c('Study the untouched bark carvings to verify the earliest border pact between the villages', 'lore', 'investigate', 'professional'),
          c('Gather rare silver-petal healing herbs growing along the mossy spring', 'herbalism', 'utility', 'novice'),
        ],
      },
    },
  },

  elemental_crucible: {
    extraRooms: [],
    secretRooms: {
      'Sixth Shard Rift': {
        type: 'danger',
        parentRoom: 'Aether Thread Nave',
        clue: 'A shimmering tear in the mosaic floor hums out of tune with the five elemental arches.',
        danger: 'An unstable planar fracture discharging crackling elemental surges and a discordant shard-wisp.',
        desc: 'A fractured crystalline alcove suspended between elemental currents, vibrating with raw unaligned arcane force.',
        fallbackImage: '/images/adventures/elemental_crucible/sixth_shard_rift.webp',
        choices: [
          c('Weave a stabilizing counter-sigil to bind the discordant shard-wisp before it detonates', 'arcane_drawing', 'magic', 'veteran'),
          c('Brace your will and walk through the surging current to ground the cracked keystone', 'divine_communion', 'magic', 'veteran'),
          c('Shatter the rogue crystalline focus with a clean strike between lightning pulses', 'light_weapons', 'combat', 'veteran'),
        ],
      },
    },
  },

  greywash_bandit_crown: {
    extraRooms: [
      {
        name: 'Ravine Overlook',
        desc: 'A narrow pine-draped ridge above a misty gorge with stacked stone blinds overlooking the bandit camps below.',
        connectTo: ['Hungry Pines Camp', 'Deserter Ridge Camp'],
        fallbackImage: '/images/adventures/greywash_bandit_crown/ravine_overlook.webp',
        choices: [
          c('Scout the campfire numbers and sentry rotations across both ridges from pine cover', 'perception', 'investigate', 'novice'),
          c('Cut the bandits signal rope stretched across the gorge to isolate their patrols', 'stealth', 'stealth', 'professional'),
          c('Track boot prints along the rocky rim to find a hidden flank down the ravine', 'tracking', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Charred Watchtower',
        desc: 'A half-burned timber-and-stone lookout on a crag with blackened rafters and tattered black-crown pennants.',
        connectTo: ['Deserter Ridge Camp', 'Smuggler Mill Base', 'Crown Hollow'],
        fallbackImage: '/images/adventures/greywash_bandit_crown/charred_watchtower.webp',
        choices: [
          c('Climb the scorched stairs to search the lookout chest for signal flags and orders', 'athletics', 'travel', 'professional'),
          c('Disarm a wire-strung rockfall trap rigged across the ruined watchtower doorway', 'trapping', 'utility', 'professional'),
          c('Parley with the nervous deserter lookout before he blows his warning horn', 'intimidation', 'social', 'professional'),
        ],
      },
      {
        name: "Poacher's Hollow",
        desc: 'A sunken fern-choked clearing of drying hides, snare lines, and quiet cookfires tucked off the main track.',
        connectTo: ['Greywash Road', 'Hungry Pines Camp'],
        fallbackImage: '/images/adventures/greywash_bandit_crown/poachers_hollow.webp',
        choices: [
          c('Spot and spring the concealed leg-snares lining the fern path into the clearing', 'survival', 'travel', 'novice'),
          c('Speak plainly with the starving poachers to learn who forced them under the Black Crown', 'negotiation', 'social', 'novice'),
          c('Inspect the marked venison crates for merchant seals linking the camp to town buyers', 'appraise', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Sunken Supply Cache',
        desc: 'A moss-roofed root dugout beneath fallen pines storing stolen grain sacks, iron barrels, and smuggler tallies.',
        connectTo: ['Smuggler Mill Base', 'Crown Hollow'],
        fallbackImage: '/images/adventures/greywash_bandit_crown/sunken_supply_cache.webp',
        choices: [
          c('Pick the rusted padlock on the grain-tax strongbox before the next wagon arrives', 'lockpicking', 'utility', 'professional'),
          c('Cross-check the flour-sack stamps against stolen village deeds to expose the backers', 'insight', 'investigate', 'professional'),
          c('Rig the lamp-oil barrels near the dugout timbers to deny supplies to the deserters', 'crafting', 'utility', 'professional'),
        ],
      },
    ],
    secretRooms: {
      "Bandit King's Strongroom": {
        type: 'both',
        parentRoom: 'Sunken Supply Cache',
        clue: 'Dragging aside a false-bottomed grain bin reveals an iron trapdoor bolted into the bedrock.',
        danger: 'A poisoned needle-lock and spring-loaded crossbow bolted across the narrow cellar steps.',
        treasure: 'Stolen county tax purse (+5 gp), Small Gemstone, and signed smuggling IOUs.',
        desc: 'A cramped stone strongroom beneath the supply dugout, guarded by a cruel spring-bolt rig and stacked with sealed coin chests.',
        fallbackImage: '/images/adventures/greywash_bandit_crown/bandit_kings_strongroom.webp',
        choices: [
          c('Jam the spring-bolt trigger wire and neutralize the poisoned chest needle', 'trapping', 'utility', 'veteran'),
          c('Crack the triple-tumbler iron strongbox holding the stolen county tax silver', 'lockpicking', 'utility', 'veteran'),
          c('Deflect the concealed crossbow trap with a heavy shield and seize the blackmail ledger', 'blocking', 'combat', 'professional'),
        ],
      },
    },
  },

  // ── Region 2–4 Expansions (8–14 rooms total each + 1 secret room each) ──
  harvest_hill_hunger: {
    extraRooms: [
      {
        name: 'Scarecrow Orchard',
        desc: 'Gnarled apple rows lined with straw-stuffed effigies whose painted eyes turn toward the wind.',
        connectTo: ['Golden Wheat Road', 'Hill Shrine'],
        fallbackImage: '/images/adventures/harvest_hill_hunger/scarecrow_orchard.webp',
        choices: [
          c('Examine the straw effigies for woven hair, trinkets, or hidden ritual knots', 'perception', 'investigate', 'novice'),
          c('Cut down a whispering scarecrow and test its sap-stained timber for blight', 'herbalism', 'utility', 'professional'),
          c('Follow the trampled orchard furrow leading quietly toward the hilltop shrine', 'tracking', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Threshing Barn',
        desc: 'A vast timber barn smelling of sweet cider, spilled wheat, and old iron chains hanging from the loft rafters.',
        connectTo: ['Golden Wheat Road', 'Choosing Feast Hall'],
        fallbackImage: '/images/adventures/harvest_hill_hunger/threshing_barn.webp',
        choices: [
          c('Search the hayloft rafters for hidden tally boards recording past harvest choosings', 'athletics', 'travel', 'professional'),
          c('Question a trembling farmhand quietly behind the grain bins about tonight feast', 'insight', 'social', 'novice'),
          c('Inspect the iron flails and chains stacked behind the cider press', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Hollow Root Tunnel',
        desc: 'A damp earth passage braided with pale pulsing roots descending from the cellar beneath the hill.',
        connectTo: ["Elder's Root Cellar", 'Root-Heart Chamber'],
        fallbackImage: '/images/adventures/harvest_hill_hunger/hollow_root_tunnel.webp',
        choices: [
          c('Trace the warm sap-pulse through the braided roots to find where the hunger feeds', 'survival', 'travel', 'professional'),
          c('Trim back grasping root tendrils cleanly without waking the deeper chamber', 'stealth', 'stealth', 'professional'),
          c('Whisper a protective blessing to steady your nerves against the earthy murmur', 'divine_communion', 'magic', 'professional'),
        ],
      },
    ],
    secretRooms: {
      'Spore-Choked Tithe Pit': {
        type: 'danger',
        parentRoom: 'Hollow Root Tunnel',
        clue: 'A cracked root-arch off the tunnel exhales sweet rot and a faint rhythmic scraping from below.',
        danger: 'A choking spore cloud and a bloated root-crawler feeding on old harvest tithes.',
        desc: 'A sunken earth pit choked with luminous amber spores and writhing root-tendrils coiled around a hungry subterranean beast.',
        fallbackImage: '/images/adventures/harvest_hill_hunger/spore_choked_tithe_pit.webp',
        choices: [
          c('Cleave the thrashing root-crawler before its tendrils drag you into the pit', 'heavy_weapons', 'combat', 'veteran'),
          c('Ignite the spore mist safely from the arch to burn away the choking fungal cloud', 'alchemy', 'utility', 'veteran'),
          c('Hold your breath and bind the beast with a clean strike to its glowing core', 'light_weapons', 'combat', 'veteran'),
        ],
      },
    },
  },

  glass_orchard_masquerade: {
    extraRooms: [
      {
        name: 'Conservatory Terrace',
        desc: 'A moonlit marble terrace bordered by blown-glass fruit trees chiming softly in the evening breeze.',
        connectTo: ['Lantern Walk', 'Glass Orchard Ballroom'],
        fallbackImage: '/images/adventures/glass_orchard_masquerade/conservatory_terrace.webp',
        choices: [
          c('Eavesdrop on masked nobles trading hushed rumors near the glass citrus trees', 'perception', 'investigate', 'novice'),
          c('Inspect a shattered glass pear for traces of colorless alchemical sedative', 'alchemy', 'investigate', 'professional'),
          c('Blend into the terrace toast to read which guests wear matching faction ribbons', 'insight', 'social', 'professional'),
        ],
      },
      {
        name: 'Velvet Masking Gallery',
        desc: 'A candlelit hall hung with porcelain masks, silk capes, and tall silvered mirrors for arriving guests.',
        connectTo: ['Lantern Walk', 'Mirror Hedge', 'Servant Passage'],
        fallbackImage: '/images/adventures/glass_orchard_masquerade/velvet_masking_gallery.webp',
        choices: [
          c('Swap into an unclaimed velvet domino mask to slip past the inner doors unnoticed', 'deception', 'social', 'professional'),
          c('Check the guest cloak-tags and coat pockets for a dropped invitation cipher', 'thievery', 'utility', 'professional'),
          c('Notice which wall mirror swings slightly off its hinges toward the back corridor', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Sunken Wine Cellar',
        desc: 'Cool vaulted arches lined with vintage racks, candle stubs, and hurried servants decanting silver flasks.',
        connectTo: ['Servant Passage', 'Midnight Fountain'],
        fallbackImage: '/images/adventures/glass_orchard_masquerade/sunken_wine_cellar.webp',
        choices: [
          c('Test the silver decanters for bitter poison before they reach the ballroom trays', 'herbalism', 'investigate', 'professional'),
          c('Bribe or reassure a nervous cellar steward to reveal who hired the extra guards', 'negotiation', 'social', 'professional'),
          c('Slip quietly between the oak casks to follow a courier carrying sealed notes', 'stealth', 'stealth', 'professional'),
        ],
      },
      {
        name: 'Prismatic Greenhouse',
        desc: 'A domed glasshouse of hanging orchids, rainbow refractions, and warm humid air hiding whispered rendezvous.',
        connectTo: ['Mirror Hedge', 'Midnight Fountain'],
        fallbackImage: '/images/adventures/glass_orchard_masquerade/prismatic_greenhouse.webp',
        choices: [
          c('Identify rare night-blooming sedatives cultivated beside the ornamental orchids', 'herbalism', 'investigate', 'professional'),
          c('Use the refracted lantern beams to spot an assassin perched in the glass dome', 'perception', 'investigate', 'veteran'),
          c('Stage a charming diversion among the blooms to separate a target from their escort', 'performance', 'social', 'professional'),
        ],
      },
      {
        name: 'Gilded Balcony',
        desc: 'An elevated stone balustrade overlooking the swirling ballroom floor, draped with crimson banners.',
        connectTo: ['Glass Orchard Ballroom', 'Servant Passage'],
        fallbackImage: '/images/adventures/glass_orchard_masquerade/gilded_balcony.webp',
        choices: [
          c('Track the key conspirators across the ballroom floor from the high balustrade', 'insight', 'investigate', 'professional'),
          c('Vault along the gilded ledge to reach a locked box overlooking the musicians', 'acrobatics', 'travel', 'professional'),
          c('Intercept a coded signal flashed by lantern from the balcony corner', 'languages', 'investigate', 'professional'),
        ],
      },
    ],
    secretRooms: {
      "Masked Spymaster's Boudoir": {
        type: 'treasure',
        parentRoom: 'Sunken Wine Cellar',
        clue: 'Tilting a dust-free vintage bottle on the north rack clicks open a velvet-lined hidden door.',
        treasure: 'Rare Scroll, Silver Ring, and 4 gp in covert hush-money.',
        desc: 'A plush secret parlor hidden behind the cellar racks, strewn with coded letters, disguise kits, and velvet jewel boxes.',
        fallbackImage: '/images/adventures/glass_orchard_masquerade/masked_spymasters_boudoir.webp',
        choices: [
          c('Decode the spymaster ledger on the writing desk to expose every court blackmailer', 'languages', 'investigate', 'professional'),
          c('Open the velvet jewel box cleanly and pocket the unguarded silver and scrolls', 'lockpicking', 'utility', 'novice'),
          c('Leave a false cipher behind so the spymaster never suspects the room was breached', 'deception', 'stealth', 'professional'),
        ],
      },
    },
  },

  merrin_abbey_plague_bells: {
    extraRooms: [
      {
        name: 'Quarantine Courtyard',
        desc: 'A mist-shrouded cobblestone yard of blue-cloth tents, steaming herb cauldrons, and chalked quarantine lines.',
        connectTo: ['Chained Abbey Gate', 'Infirmary Cloister'],
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/quarantine_courtyard.webp',
        choices: [
          c('Inspect the steaming herb cauldrons and triage symptoms among the fevered novices', 'healing', 'utility', 'professional'),
          c('Calm frightened villagers gathered outside the iron grille before panic spreads', 'leadership', 'social', 'professional'),
          c('Trace soot and wax drippings across the cobbles toward the cloister doors', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Herbarium Crypt',
        desc: 'Cool stone shelves packed with dried feverfew, glass alembics, and pressed botanical folios under low arches.',
        connectTo: ['Infirmary Cloister', 'Reliquary Library'],
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/herbarium_crypt.webp',
        choices: [
          c('Compound a strong fever-breaking tincture from the abbey dried stores', 'herbalism', 'utility', 'professional'),
          c('Check the apothecary ledger for missing belladonna or corrupted incense', 'alchemy', 'investigate', 'professional'),
          c('Examine the cool stone walls for damp drafts leading to sealed under-chambers', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Scriptorium Loft',
        desc: 'Slanted oak desks strewn with illuminated psalters, spilled ink, and cramped marginalia on the bell ritual.',
        connectTo: ['Reliquary Library', 'Bell Tower'],
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/scriptorium_loft.webp',
        choices: [
          c('Translate the dead abbot final margin notes explaining how the bells bind grief', 'languages', 'investigate', 'professional'),
          c('Search the parchment drawers for an uncorrupted liturgy of release', 'lore', 'investigate', 'professional'),
          c('Listen from the loft shutters as the wind hums softly through the cracked bronze above', 'insight', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Subterranean Ossuary',
        desc: 'Quiet candlelit niches stacked with pale bones and faded prayer ribbons beneath the abbey choir.',
        connectTo: ['Herbarium Crypt', 'Reliquary Library'],
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/subterranean_ossuary.webp',
        choices: [
          c('Offer a solemn liturgy to ease the lingering sorrow clinging to the bone niches', 'divine_communion', 'magic', 'professional'),
          c('Read the carved dates on the plague memorials to see when the tolling first began', 'lore', 'investigate', 'novice'),
          c('Search the shadowed alcove for a dropped silver censer or abbey key', 'perception', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Belfry Landing',
        desc: 'A narrow timber stair-landing beneath the great bronze bells where frayed ropes tremble in the cold draft.',
        connectTo: ['Scriptorium Loft', 'Bell Tower'],
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/belfry_landing.webp',
        choices: [
          c('Muffle the iron clappers with waxed linen strips before the night toll strikes', 'crafting', 'utility', 'professional'),
          c('Test the rotted belfry floorboards and frayed bell-ropes before ascending', 'acrobatics', 'travel', 'professional'),
          c('Trace the hairline crack running down the bronze rim with a steady ward', 'arcane_drawing', 'magic', 'veteran'),
        ],
      },
    ],
    secretRooms: {
      'Sealed Apothecary Vault': {
        type: 'both',
        parentRoom: 'Herbarium Crypt',
        clue: 'A wax-sealed iron grille behind the tallest herb cabinet hides an older quarantine store.',
        danger: 'Concentrated plague-miasma vapor that lashes the lungs if unsealed carelessly.',
        treasure: 'Consecrated Healing Draught, Holy Water, and 3 gp in abbey alms.',
        desc: 'A bricked-off plague apothecary vault holding sealed glass draughts behind a shimmer of stale fever-mist.',
        fallbackImage: '/images/adventures/merrin_abbey_plague_bells/sealed_apothecary_vault.webp',
        choices: [
          c('Neutralize the lingering plague miasma with cleansing smoke and herbs before entering', 'alchemy', 'utility', 'veteran'),
          c('Invoke a purifying blessing to scatter the foul vapor and safeguard the draughts', 'divine_communion', 'magic', 'veteran'),
          c('Hold a damp cloth over your face and retrieve the sealed remedies swiftly', 'survival', 'utility', 'veteran'),
        ],
      },
    },
  },

  drowned_market: {
    extraRooms: [
      {
        name: 'Barnacle Wharf',
        desc: 'Slick timber pilings rising out of receding black surf, draped with kelp and rusted mooring rings.',
        connectTo: ['Empty Tide Flats', 'Ghost Bazaar Aisles'],
        fallbackImage: '/images/adventures/drowned_market/barnacle_wharf.webp',
        choices: [
          c('Read the tide-marks on the pilings to judge how many hours remain before the flood returns', 'survival', 'investigate', 'novice'),
          c('Pry a barnacle-crusted sea-chest free from the pilings without slipping into the surge', 'athletics', 'utility', 'professional'),
          c('Watch the drifting harbor fog for spectral dockhands unloading phantom cargo', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: "Lantern-Broker's Pier",
        desc: 'A crooked jetty hung with green-glass storm lanterns whose pale flames barter memories for light.',
        connectTo: ['Barnacle Wharf', 'Ghost Bazaar Aisles', 'Memory Stall'],
        fallbackImage: '/images/adventures/drowned_market/lantern_brokers_pier.webp',
        choices: [
          c('Haggle with the hooded lantern-broker using silver instead of personal memories', 'negotiation', 'social', 'professional'),
          c('Appraise the brass sea-lanterns to spot which one reveals hidden drowned doors', 'appraise', 'investigate', 'professional'),
          c('Sense the broker true intent beneath the polite harbor patter', 'insight', 'social', 'professional'),
        ],
      },
      {
        name: 'Coral Counting House',
        desc: 'A salt-crusted stone hall where coral encrusts brass scales, ledger desks, and locked tally vaults.',
        connectTo: ['Ghost Bazaar Aisles', 'Sunken Council Vault'],
        fallbackImage: '/images/adventures/drowned_market/coral_counting_house.webp',
        choices: [
          c('Decipher the salt-stained harbor manifests to trace who sold the town to the tide', 'languages', 'investigate', 'professional'),
          c('Pick the corroded brass lock on the counting-house strongbox', 'lockpicking', 'utility', 'professional'),
          c('Weigh the tarnished coin piles to separate cursed ghost-mint from true silver', 'appraise', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Tide-Clock Rotunda',
        desc: 'A circular stone pavilion housing a towering bronze tide-clock whose wet gears grind toward high water.',
        connectTo: ['Memory Stall', 'Sunken Council Vault', 'Returning Tide Gate'],
        fallbackImage: '/images/adventures/drowned_market/tide_clock_rotunda.webp',
        choices: [
          c('Wedge the bronze escapement gears to buy precious extra minutes before the tide surges', 'crafting', 'utility', 'veteran'),
          c('Study the lunar dials on the rotunda floor to learn when the vault seals open', 'lore', 'investigate', 'professional'),
          c('Listen to the resonant chime of the clock to locate hollow conduits beneath the plaza', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Sunken Drydock',
        desc: 'Ribbed hulls of half-built galleys resting in wet sand, draped with frayed rigging and sea-salt cobwebs.',
        connectTo: ['Barnacle Wharf', 'Returning Tide Gate'],
        fallbackImage: '/images/adventures/drowned_market/sunken_drydock.webp',
        choices: [
          c('Climb the slick galley ribs to salvage dry rope, tar, or a shipwright ledger', 'acrobatics', 'travel', 'professional'),
          c('Search the flooded keel trench for trapped sailors or washed-up trade crates', 'perception', 'investigate', 'novice'),
          c('Cut loose a tangled bronze anchor chain to clear a fast retreat toward the gate', 'athletics', 'utility', 'professional'),
        ],
      },
    ],
    secretRooms: {
      'Sunken Contraband Bilge': {
        type: 'treasure',
        parentRoom: 'Sunken Drydock',
        clue: 'A loose hull-plank near the flagship keel swings inward to a dry pitch-sealed smuggling compartment.',
        treasure: 'Small Gemstone, Water-Breathing Elixir, and 4 gp in untaxed trade silver.',
        desc: 'A pitch-sealed dry bilge tucked inside the wrecked galley hull, stacked with waxed smugglers chests and pearl-inlaid boxes.',
        fallbackImage: '/images/adventures/drowned_market/sunken_contraband_bilge.webp',
        choices: [
          c('Pry open the pitch-sealed smuggling chest and inventory the dry gems and elixirs', 'lockpicking', 'utility', 'novice'),
          c('Appraise the pearl-inlaid trade boxes to pick the highest-value keepsakes quickly', 'appraise', 'investigate', 'novice'),
          c('Slip out with the dry cache before the rising surf floods the keel trench', 'stealth', 'travel', 'novice'),
        ],
      },
    },
  },

  brass_plague_tinkertown: {
    extraRooms: [
      {
        name: "Clockmaker's Alley",
        desc: 'A narrow cobbled lane lined with ticking shopfronts, spilled brass springs, and shuttered upper windows.',
        connectTo: ['Ticking Market Street', 'Gearwise Workshop'],
        fallbackImage: '/images/adventures/brass_plague_tinkertown/clockmakers_alley.webp',
        choices: [
          c('Scavenge precision brass dampers and insulated pliers from an abandoned workbench', 'crafting', 'utility', 'novice'),
          c('Spot the repeating patrol rhythm of the sweeping clockwork servants down the lane', 'perception', 'investigate', 'novice'),
          c('Call up to the shuttered windows to reassure hiding townsfolk and gather leads', 'leadership', 'social', 'novice'),
        ],
      },
      {
        name: 'Steam-Pipe Underpass',
        desc: 'A cramped brick tunnel beneath the market cobbles hissing with green-tinted steam conduits and pressure valves.',
        connectTo: ['Converted Bakery', 'Servant Registry Hall', 'Central Logic Foundry'],
        fallbackImage: '/images/adventures/brass_plague_tinkertown/steam_pipe_underpass.webp',
        choices: [
          c('Bleed the green-steam pressure valves to slow the clockwork servos overhead', 'crafting', 'utility', 'professional'),
          c('Crawl quietly beneath the hot copper pipes to bypass the registry street patrols', 'stealth', 'stealth', 'professional'),
          c('Sample the green condensation to identify what alchemical reagent fuels the plague', 'alchemy', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Automaton Repair Bay',
        desc: 'Rows of hanging brass chassis, oil troughs, and clicking calibration arms suspended on iron rails.',
        connectTo: ['Gearwise Workshop', 'Central Logic Foundry'],
        fallbackImage: '/images/adventures/brass_plague_tinkertown/automaton_repair_bay.webp',
        choices: [
          c('Pull the master fuse levers to power down three half-assembled servant frames', 'crafting', 'utility', 'professional'),
          c('Inspect the brass punch-cards to trace the exact directive telling servants to replace flesh', 'lore', 'investigate', 'professional'),
          c('Smash a twitching calibration arm before it clamps onto your wrist', 'heavy_weapons', 'combat', 'professional'),
        ],
      },
      {
        name: 'Mainspring Hall',
        desc: 'A echoing gallery dominated by three colossal wound steel coils driving the town brass infrastructure.',
        connectTo: ['Servant Registry Hall', 'Central Logic Foundry'],
        fallbackImage: '/images/adventures/brass_plague_tinkertown/mainspring_hall.webp',
        choices: [
          c('Jam an iron crowbar into the secondary ratchet without triggering a snapping recoil', 'athletics', 'utility', 'veteran'),
          c('Time your sprint between the sweeping counterweight pendulums', 'acrobatics', 'travel', 'professional'),
          c('Trace the copper command wires radiating from the central mainspring hub', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Foundry Cooling Vault',
        desc: 'A dim stone chamber of quenching cisterns, hissing steam vents, and stacked brass ingots.',
        connectTo: ['Automaton Repair Bay', 'Central Logic Foundry'],
        fallbackImage: '/images/adventures/brass_plague_tinkertown/foundry_cooling_vault.webp',
        choices: [
          c('Divert cold cistern water into the logic foundry radiators to force a thermal shutdown', 'crafting', 'utility', 'veteran'),
          c('Search the foreman locker for insulated gauntlets and foundry override keys', 'lockpicking', 'utility', 'professional'),
          c('Check the stacked brass ingots for hollow canisters concealing spare components', 'perception', 'investigate', 'novice'),
        ],
      },
    ],
    secretRooms: {
      "Master Artificer's Hidden Safe": {
        type: 'treasure',
        parentRoom: 'Foundry Cooling Vault',
        clue: 'Pressing three stamped gear-marks on a brick pillar rotates a silent brass panel inward.',
        treasure: 'Clockwork Mainspring, Rare Scroll, and 4 gp in guild bullion.',
        desc: 'A spotless velvet-lined alcove behind the cooling cisterns holding masterwork brass components and untouched blueprints.',
        fallbackImage: '/images/adventures/brass_plague_tinkertown/master_artificers_hidden_safe.webp',
        choices: [
          c('Inspect the untouched guild blueprints for a clean shutdown code for the logic core', 'lore', 'investigate', 'professional'),
          c('Lift the masterwork Clockwork Mainspring and guild coin cleanly from the velvet tray', 'thievery', 'utility', 'novice'),
          c('Check the schematics for safe ways to reverse brass replacement on townsfolk', 'healing', 'investigate', 'professional'),
        ],
      },
    },
  },

  mirror_war_saint_orra: {
    extraRooms: [
      {
        name: 'Silvered Cloister',
        desc: 'A rain-washed stone walkway whose puddle-filled arches reflect slightly delayed movements of anyone passing.',
        connectTo: ['Village Green', 'Saint Orra Chapel'],
        fallbackImage: '/images/adventures/mirror_war_saint_orra/village_green.webp',
        choices: [
          c('Watch your own reflection in the cloister puddles to test whether it lags behind you', 'perception', 'investigate', 'novice'),
          c('Speak gently with a weeping villager hiding behind a pillar to learn if she is original or double', 'insight', 'social', 'professional'),
          c('Draw a salt-and-chalk ward across the puddle rim to disrupt mirrored eavesdropping', 'arcane_drawing', 'magic', 'professional'),
        ],
      },
      {
        name: 'Shattered Nave',
        desc: 'Toppled oak pews and cracked stained glass litter the chapel nave, casting fractured silver shafts across the stone.',
        connectTo: ['Saint Orra Chapel', 'Hall of Reflections'],
        fallbackImage: '/images/adventures/mirror_war_saint_orra/saint_orra_chapel.webp',
        choices: [
          c('Step quietly around the silvered glass shards so no mirror-double tracks your footing', 'stealth', 'stealth', 'professional'),
          c('Examine the torn hymnals and saint frescoes for clues to Saint Orra original judgment rite', 'lore', 'investigate', 'professional'),
          c('Settle an angry scuffle between two identical townsfolk before blood stains the nave', 'leadership', 'social', 'professional'),
        ],
      },
      {
        name: "Abbess's Solar",
        desc: 'A quiet upper study with draped mirrors, wax-sealed testimonies, and a silver hand-bell on the desk.',
        connectTo: ['Saint Orra Chapel', 'Vestry Archive'],
        fallbackImage: '/images/adventures/mirror_war_saint_orra/vestry_archive.webp',
        choices: [
          c('Read the abbess private journal comparing original villagers against their reflections', 'insight', 'investigate', 'professional'),
          c('Unlock the silvered desk drawer holding spare black cloth shrouds and chapel keys', 'lockpicking', 'utility', 'professional'),
          c('Ring the silver prayer bell softly to test which voices echo falsely in the hall', 'divine_communion', 'magic', 'professional'),
        ],
      },
      {
        name: 'Reliquary Undercroft',
        desc: 'A low stone crypt beneath the altar where shrouded mirrors lean face-to-wall beside Saint Orra marble tomb.',
        connectTo: ['Hall of Reflections', 'Vestry Archive'],
        fallbackImage: '/images/adventures/mirror_war_saint_orra/hall_of_reflections.webp',
        choices: [
          c('Keep the black velvet shrouds pinned tightly over the leaning mirrors as you pass', 'survival', 'utility', 'professional'),
          c('Translate the Latin oath carved around Saint Orra marble sarcophagus', 'languages', 'investigate', 'professional'),
          c('Search behind the tomb plinth for a concealed latch or hollow masonry seam', 'perception', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Oath-Bell Belfry',
        desc: 'A windswept stone tower overlooking the dawn horizon where the village bell awaits sunrise.',
        connectTo: ["Abbess's Solar", 'Dawn Mirror Threshold'],
        fallbackImage: '/images/adventures/mirror_war_saint_orra/dawn_mirror_threshold.webp',
        choices: [
          c('Gauge how long remains before sunrise strikes the Dawn Mirror Threshold below', 'perception', 'investigate', 'novice'),
          c('Angle the tarnished brass shutters to delay direct dawn light from reaching the mirror', 'crafting', 'utility', 'veteran'),
          c('Sound a clear warning peal to rally the villagers away from the threshold at dawn', 'leadership', 'social', 'professional'),
        ],
      },
    ],
    secretRooms: {
      'Unreflected Confessional': {
        type: 'danger',
        parentRoom: 'Reliquary Undercroft',
        clue: 'A darkened wooden booth behind the tomb casts no reflection in the polished marble floor.',
        danger: 'A hostile mirror-wraith mimicking your stance and striking from every silvered edge.',
        desc: 'A pitch-black oak confessional lined with cracked silver glass where a silent reflection steps out to claim your place.',
        fallbackImage: '/images/adventures/mirror_war_saint_orra/hall_of_reflections.webp',
        choices: [
          c('Shatter the mirror-wraith false guard with a decisive strike before it mirrors your blade', 'light_weapons', 'combat', 'veteran'),
          c('Speak your true name and invoke Saint Orra oath to unmake the usurping wraith', 'divine_communion', 'magic', 'veteran'),
          c('Feint with an unpredictable move the reflection cannot anticipate and break the glass', 'deception', 'combat', 'veteran'),
        ],
      },
    },
  },

  sunken_spire: {
    extraRooms: [
      {
        name: 'Coral-Choked Vestibule',
        desc: 'A flooded marble antechamber encrusted with luminous pink coral and sunken elven statues holding dry brass lanterns.',
        connectTo: ['Flooded Library Entrance', 'Hall of Forgotten Runes'],
        fallbackImage: '/images/adventures/sunken_spire/flooded_library_entrance.webp',
        choices: [
          c('Clear jagged coral away from the flooded archway without tearing your gear', 'athletics', 'travel', 'novice'),
          c('Inspect the elven statue plinths for waterproof bronze scroll cylinders', 'perception', 'investigate', 'novice'),
          c('Read the tidal flow across the marble tiles to spot safe air pockets ahead', 'survival', 'travel', 'professional'),
        ],
      },
      {
        name: 'Drowned Scriptorium',
        desc: 'Submerged stone reading tables where waterproof crystal tablets glint faintly beneath knee-deep seawater.',
        connectTo: ['Coral-Choked Vestibule', 'Hall of Forgotten Runes'],
        fallbackImage: '/images/adventures/sunken_spire/hall_of_forgotten_runes.webp',
        choices: [
          c('Decipher the crystal tablets for the spire original flood-gate release phrases', 'languages', 'investigate', 'professional'),
          c('Wading carefully, salvage intact silver styluses and arcane ink vials from the silt', 'perception', 'investigate', 'novice'),
          c('Trace the faint arcane pulse guiding currents through the scriptorium drains', 'arcane_drawing', 'magic', 'professional'),
        ],
      },
      {
        name: 'Pearl Astrolabe Dome',
        desc: 'A vaulted ceiling inlaid with mother-of-pearl constellations hovering above a dry brass walkways ring.',
        connectTo: ['Hall of Forgotten Runes', 'Tidal Siphon Junction'],
        fallbackImage: '/images/adventures/sunken_spire/hall_of_forgotten_runes.webp',
        choices: [
          c('Align the corroded brass star-rings to unlock the spire upper pressure seals', 'lore', 'investigate', 'veteran'),
          c('Traverse the slick curved brass catwalk without plunging into the dark pool below', 'acrobatics', 'travel', 'professional'),
          c('Harvest loose pearl lenses from the fallen astrolabe frame', 'appraise', 'utility', 'professional'),
        ],
      },
      {
        name: 'Abyssal Reading Well',
        desc: 'A vertical shaft ringed by spiraling stone bookshelves plunging into luminescent blue depths.',
        connectTo: ['Drowned Scriptorium', 'Tidal Siphon Junction'],
        fallbackImage: '/images/adventures/sunken_spire/tidal_siphon_junction.webp',
        choices: [
          c('Lower a knotted rope down the spiral shelves to retrieve a sealed elven folio', 'athletics', 'travel', 'professional'),
          c('Listen to the echoing drips in the well to detect shifting underwater predators', 'perception', 'investigate', 'professional'),
          c('Channel a steady light-ward into the abyssal shaft to illuminate submerged carvings', 'arcane_shaping', 'magic', 'professional'),
        ],
      },
      {
        name: 'Shattered Aqueduct',
        desc: 'Broken bronze conduits pouring foaming cascades across mossy flagstones toward the lower archives.',
        connectTo: ['Tidal Siphon Junction', 'Planar Archives Sanctuary'],
        fallbackImage: '/images/adventures/sunken_spire/tidal_siphon_junction.webp',
        choices: [
          c('Turn the jammed bronze sluice wheel to divert the torrent away from the inner door', 'athletics', 'utility', 'professional'),
          c('Patch a spraying conduit flange with wedge-timber and cloth to calm the surge', 'crafting', 'utility', 'professional'),
          c('Leap across the foaming channel gaps along the slick aqueduct coping', 'acrobatics', 'travel', 'veteran'),
        ],
      },
      {
        name: "Vaelin's Study",
        desc: 'A magically dry circular chamber of floating lantern-orbs, elven lexicons, and salt-free cedar shelves.',
        connectTo: ['Pearl Astrolabe Dome', 'Planar Archives Sanctuary'],
        fallbackImage: '/images/adventures/sunken_spire/planar_archives_sanctuary.webp',
        choices: [
          c('Study Archivist Vaelin private notes on the planar fracture that sank the spire', 'lore', 'investigate', 'professional'),
          c('Inspect the floating lantern-orbs for an arcane ward key to the sanctuary', 'arcane_drawing', 'magic', 'professional'),
          c('Treat the quiet study with reverence and leave a respectful elven token on the desk', 'divine_communion', 'social', 'novice'),
        ],
      },
      {
        name: 'Astral Tidewell',
        desc: 'A mirror-still circular basin reflecting starlight from no visible sky, bordered by shimmering rune pillars.',
        connectTo: ['Shattered Aqueduct', 'Planar Archives Sanctuary'],
        fallbackImage: '/images/adventures/sunken_spire/planar_archives_sanctuary.webp',
        choices: [
          c('Gaze into the starlit water to discern the safest path through the sanctuary wards', 'insight', 'investigate', 'professional'),
          c('Trace the submerged rune pillars for a hidden pressure latch beneath the rim', 'perception', 'investigate', 'professional'),
          c('Attune to the planar resonance humming over the basin without losing your footing', 'arcane_shaping', 'magic', 'veteran'),
        ],
      },
    ],
    secretRooms: {
      'Submerged Star-Vault': {
        type: 'both',
        parentRoom: 'Astral Tidewell',
        clue: 'Aligning two sunken star-glyphs beneath the Tidewell rim parts the water into a dry crystal stairwell.',
        danger: 'A failing pressure-seal flooding hazard and an animated coral ward-sentinel.',
        treasure: 'Rare Scroll, Astral Focusing Prism, and 5 gp in antique elven silver.',
        desc: 'A crystalline vault beneath the Tidewell held dry by groaning planar wards and guarded by a tall coral-and-bronze sentinel.',
        fallbackImage: '/images/adventures/sunken_spire/planar_archives_sanctuary.webp',
        choices: [
          c('Reinforce the groaning pressure-seal runes before the ocean collapses the crystal dome', 'arcane_drawing', 'magic', 'veteran'),
          c('Shatter the coral ward-sentinel core before it blocks the stairwell exit', 'heavy_weapons', 'combat', 'veteran'),
          c('Snatch the Astral Focusing Prism and Rare Scroll cleanly as you evade the guardian sweep', 'acrobatics', 'stealth', 'veteran'),
        ],
      },
    },
  },

  obsidian_vault: {
    extraRooms: [
      {
        name: 'Cinder Bridge',
        desc: 'A narrow arch of black volcanic glass spanning a glowing magma fissure swept by hot ash drafts.',
        connectTo: ['Basalt Ridge Gatehouse', 'Sulfuric Vents Chamber'],
        fallbackImage: '/images/adventures/obsidian_vault/basalt_ridge_gatehouse.webp',
        choices: [
          c('Cross the glassy arch swiftly while bracing against sudden updrafts of hot ash', 'acrobatics', 'travel', 'professional'),
          c('Test the brittle obsidian slabs with a staff or blade tip to avoid cracked spans', 'survival', 'travel', 'novice'),
          c('Spot fire-gecko ambushers clinging to the dark underside of the bridge parapet', 'perception', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Basalt Guardhouse',
        desc: 'A soot-blackened volcanic stone bunker holding melted weapon racks and scorched dwarven survey maps.',
        connectTo: ['Basalt Ridge Gatehouse', 'Cinder Bridge'],
        fallbackImage: '/images/adventures/obsidian_vault/basalt_ridge_gatehouse.webp',
        choices: [
          c('Search the scorched weapon racks for heat-tempered steel or iron wedges', 'perception', 'investigate', 'novice'),
          c('Read the dwarven tunnel survey etched onto a copper plate bolted to the wall', 'lore', 'investigate', 'professional'),
          c('Pry open a heat-warped iron supply locker using leverage and muscle', 'athletics', 'utility', 'professional'),
        ],
      },
      {
        name: 'Magma Sluiceway',
        desc: 'Stone channels guiding slow orange rivers of lava beneath iron grates and heavy counterweighted floodgates.',
        connectTo: ['Sulfuric Vents Chamber', 'Molten Lava Tube'],
        fallbackImage: '/images/adventures/obsidian_vault/sulfuric_vents_chamber.webp',
        choices: [
          c('Crank the iron floodgate winch to lower the magma level along the lower ledge', 'athletics', 'utility', 'professional'),
          c('Pack damp cloth and charcoal over your face to cross the sulfurous sluice grates', 'survival', 'travel', 'professional'),
          c('Use the rising heat currents to spot invisible thermal wards etched on the pillars', 'arcane_drawing', 'investigate', 'veteran'),
        ],
      },
      {
        name: 'Slag Crucible',
        desc: 'A domed forging cavern centered on a bubbling basalt basin where ancient smiths tempered fire-aspected arms.',
        connectTo: ['Sulfuric Vents Chamber', 'Molten Lava Tube'],
        fallbackImage: '/images/adventures/obsidian_vault/molten_lava_tube.webp',
        choices: [
          c('Inspect the basalt crucible tongs and molds for salvageable fire-tempered alloys', 'smithing', 'utility', 'professional'),
          c('Quench a glowing slag-spill with loose gravel to clear a safe lane across the floor', 'crafting', 'utility', 'professional'),
          c('Collect volatile brimstone crystals crusting the outer rim of the crucible', 'alchemy', 'utility', 'novice'),
        ],
      },
      {
        name: 'Obsidian Reliquary',
        desc: 'Mirrored black-glass alcoves displaying heat-scarred helmets, rune tablets, and sealed bronze urns.',
        connectTo: ['Molten Lava Tube', 'Altar of Ember'],
        fallbackImage: '/images/adventures/obsidian_vault/altar_of_ember.webp',
        choices: [
          c('Translate the volcanic rune tablets telling how the sleeping elemental was bound', 'languages', 'investigate', 'professional'),
          c('Examine the mirrored obsidian alcoves for a concealed seam behind the urn plinths', 'perception', 'investigate', 'professional'),
          c('Channel a cooling ward to handle a blisteringly hot bronze reliquary safely', 'arcane_shaping', 'magic', 'veteran'),
        ],
      },
      {
        name: 'Volcanic Cistern',
        desc: 'A steaming underground spring fed by snowmelt from the ridge above, filling the cavern with dense white mist.',
        connectTo: ['Slag Crucible', 'Ash-Forged Sanctum'],
        fallbackImage: '/images/adventures/obsidian_vault/sulfuric_vents_chamber.webp',
        choices: [
          c('Drench your cloak and refill waterskins from the cooler upper inflow ledge', 'survival', 'utility', 'novice'),
          c('Use the dense steam mist to slip quietly past ember-hounds prowling the shore', 'stealth', 'stealth', 'professional'),
          c('Test the mineral-rich steam pools for healing sulfur mud or alchemical salts', 'herbalism', 'utility', 'novice'),
        ],
      },
      {
        name: 'Ash-Forged Sanctum',
        desc: 'A solemn volcanic antechamber ringed with basalt braziers whose pale flames lean toward the Altar of Ember.',
        connectTo: ['Volcanic Cistern', 'Obsidian Reliquary', 'Altar of Ember'],
        fallbackImage: '/images/adventures/obsidian_vault/altar_of_ember.webp',
        choices: [
          c('Douse or tune the basalt braziers to weaken the heat-aura surrounding the inner altar', 'arcane_drawing', 'magic', 'veteran'),
          c('Offer a steady oath of respect to calm the restless ember-sparks dancing in the air', 'divine_communion', 'magic', 'professional'),
          c('Brace behind the thickest basalt pillar to scout the Altar of Ember before advancing', 'perception', 'investigate', 'novice'),
        ],
      },
    ],
    secretRooms: {
      "Cinder-King's Armaments": {
        type: 'both',
        parentRoom: 'Obsidian Reliquary',
        clue: 'Rotating a heat-scarred bronze urn in the Reliquary slides open a black-glass armory door.',
        danger: 'A pressurized magma-vent floor trap and a blazing cinder-construct sentry.',
        treasure: 'Volatile Brimstone, Small Gemstone, and 5 gp in volcanic-forged bullion.',
        desc: 'A hidden black-glass armory glowing with trapped heat vents and guarded by an awakened ember-iron construct.',
        fallbackImage: '/images/adventures/obsidian_vault/molten_lava_tube.webp',
        choices: [
          c('Jam the magma-vent pressure plates before stepping toward the obsidian weapon rack', 'trapping', 'utility', 'veteran'),
          c('Shatter the blazing cinder-construct with heavy blows before its heat overwhelms you', 'heavy_weapons', 'combat', 'veteran'),
          c('Endure the scorching blast behind your shield and strike the construct core rune', 'blocking', 'combat', 'veteran'),
        ],
      },
    },
  },

  clockwork_conservatory: {
    extraRooms: [
      {
        name: 'Pendulum Gallery',
        desc: 'A long vaulted corridor swept by gleaming brass pendulums keeping strict, deafening time.',
        connectTo: ['The Brass Rotunda', 'The Steam-Weaving Gallery'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_brass_rotunda.webp',
        choices: [
          c('Time your sprints cleanly between the sweeping razor-edged brass pendulums', 'acrobatics', 'travel', 'professional'),
          c('Wedge a bronze gear-pin into the gallery escapement to halt the nearest pendulum', 'crafting', 'utility', 'professional'),
          c('Spot the repeating chime cadence that signals when the corridor alcoves open', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Gear-Foundry Alcove',
        desc: 'An oily side-workshop littered with brass cogs, lathe shavings, and spare regulator springs.',
        connectTo: ['The Steam-Weaving Gallery', 'The Alchemical Lab'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_alchemical_lab.webp',
        choices: [
          c('Fabricate a replacement brass wrench or tension key from the spare lathe blanks', 'smithing', 'utility', 'professional'),
          c('Search the greasy parts bins for Baron von Rictor stamped gear-keys', 'perception', 'investigate', 'novice'),
          c('Grease the seized transfer chute to open a quiet shortcut toward the lab', 'crafting', 'utility', 'novice'),
        ],
      },
      {
        name: 'Glasshouse Catwalk',
        desc: 'A wrought-iron walkway suspended high above the brass flora and clicking mantis sentries below.',
        connectTo: ['The Clockwork Arboretum', 'Pendulum Gallery'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_clockwork_arboretum.webp',
        choices: [
          c('Cross the swaying iron catwalk quietly without vibrating the copper alarm wires', 'stealth', 'stealth', 'professional'),
          c('Observe the mantis sentry patrol pattern from above to time a clean drop', 'perception', 'investigate', 'novice'),
          c('Loose a shot or thrown weight to sever a tangled hanging-vine winch', 'marksmanship', 'utility', 'professional'),
        ],
      },
      {
        name: 'Automaton Menagerie',
        desc: 'Brass cages holding wind-up hounds, glass-winged owls, and clicking mechanical songbirds.',
        connectTo: ['The Clockwork Arboretum', 'The Alchemical Lab'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_clockwork_arboretum.webp',
        choices: [
          c('Soothe or wind down the agitated brass hounds before their barking summons Unit-7', 'animal_rapport', 'social', 'professional'),
          c('Pick the delicate brass latch on a songbird cage to inspect its chime cylinder', 'lockpicking', 'utility', 'novice'),
          c('Study the menagerie tuning fork to learn the acoustic frequency that calms constructs', 'performance', 'utility', 'professional'),
        ],
      },
      {
        name: "Baron's Study",
        desc: 'A mahogany-paneled office cluttered with celestial blueprints, velvet armchairs, and a stopped grandfather clock.',
        connectTo: ['The Brass Rotunda', 'The Chronos Vault'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_chronos_vault.webp',
        choices: [
          c('Decode Baron von Rictor final blueprints explaining Unit-7 maternal override', 'lore', 'investigate', 'professional'),
          c('Examine the stopped grandfather clock hands for a concealed vault release', 'perception', 'investigate', 'professional'),
          c('Unlock the mahogany writing desk to recover the Baron private correspondence', 'lockpicking', 'utility', 'professional'),
        ],
      },
      {
        name: 'Mainspring Shaft',
        desc: 'A vertical brass-lined service shaft vibrating with steam pressure descending toward the Boiler Core.',
        connectTo: ['The Steam-Weaving Gallery', 'The Boiler Core Basement'],
        fallbackImage: '/images/adventures/clockwork_conservatory/the_boiler_core_basement.webp',
        choices: [
          c('Rappel carefully down the vibrating brass ladder while dodging scalding steam vents', 'athletics', 'travel', 'professional'),
          c('Release the auxiliary pressure damper to cool the descent into the basement', 'crafting', 'utility', 'professional'),
          c('Listen along the copper speaking-tube to hear Unit-7 movements below', 'perception', 'investigate', 'novice'),
        ],
      },
    ],
    secretRooms: {
      "Baron's Prototype Vault": {
        type: 'both',
        parentRoom: "Baron's Study",
        clue: 'Setting the stopped grandfather clock to midnight clicks open a brass bookcase door.',
        danger: 'A haywire prototype brass sentinel firing spring-loaded darts across the narrow vault.',
        treasure: 'Clockwork Mainspring, Rare Scroll, and 5 gp in artificer gold.',
        desc: 'A concealed brass-lined vault housing the Baron finest prototype instruments—and a twitching unfinished brass guardian.',
        fallbackImage: '/images/adventures/clockwork_conservatory/the_chronos_vault.webp',
        choices: [
          c('Disable the prototype sentinel exposed flywheel before it looses another dart volley', 'crafting', 'combat', 'veteran'),
          c('Smash the haywire brass guardian chassis with a crushing blow', 'heavy_weapons', 'combat', 'veteran'),
          c('Deflect the spring-darts with your shield and flip the wall cutoff switch', 'blocking', 'combat', 'veteran'),
        ],
      },
    },
  },

  iron_colosseum: {
    extraRooms: [
      {
        name: 'Gladiator Armory',
        desc: 'Iron racks of scarred spathas, weighted nets, leather greaves, and chalked bout slates guarded by a surly quartermaster.',
        connectTo: ['Slave Pens', 'Training Sand'],
        fallbackImage: '/images/adventures/iron_colosseum/training_sand.webp',
        choices: [
          c('Inspect the rack blades to select the best-balanced steel before your next bout', 'appraise', 'investigate', 'novice'),
          c('Palming a spare leather thong or iron file while the quartermaster checks the slate', 'thievery', 'stealth', 'professional'),
          c('Swap stories with veteran pit-fighters to learn which arena bosses fight dirty', 'insight', 'social', 'novice'),
        ],
      },
      {
        name: "Chirurgeon's Pit",
        desc: 'A dim vaulted alcove smelling of vinegar, stitched linen, and bitter poppy-draughts beside bloodstained cots.',
        connectTo: ['Slave Pens', 'Beast Gate Underworks'],
        fallbackImage: '/images/adventures/iron_colosseum/slave_pens.webp',
        choices: [
          c('Assist the overworked pit-chirurgeon in stitching a wounded gladiator to earn trust', 'healing', 'utility', 'professional'),
          c('Bargain for clean bandages or numbing herbs from the chirurgeon locked cabinet', 'negotiation', 'social', 'professional'),
          c('Overhear guards murmuring about tonight rigged champion bout outside the curtain', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Blood-Sand Tunnel',
        desc: 'A deafening vaulted ramp leading straight up to the roaring sunlit arena floor behind iron portcullis teeth.',
        connectTo: ['Training Sand', 'Champion Dais'],
        fallbackImage: '/images/adventures/iron_colosseum/training_sand.webp',
        choices: [
          c('Steady your breathing and rally fellow fighters waiting under the roaring crowd', 'leadership', 'social', 'professional'),
          c('Check the portcullis winch chain for weak links you could jam during a breakout', 'perception', 'investigate', 'novice'),
          c('Play to the arena crowd through the grate to win patron favor before stepping out', 'performance', 'social', 'professional'),
        ],
      },
      {
        name: "Beast-Keeper's Kennels",
        desc: 'Iron-barred cages echoing with low growls, chains, and the musk of starved pit-lions and armored boars.',
        connectTo: ['Beast Gate Underworks', 'Noble Gallery'],
        fallbackImage: '/images/adventures/iron_colosseum/beast_gate_underworks.webp',
        choices: [
          c('Calm a restless pit-hound with steady voice and tossed scraps so it remembers your scent', 'animal_rapport', 'social', 'professional'),
          c('Slip the iron kennel key off a sleeping keeper belt without waking the beasts', 'thievery', 'stealth', 'veteran'),
          c('Rig a cage counterweight so the beasts charge the arena guards instead of prisoners', 'trapping', 'utility', 'veteran'),
        ],
      },
      {
        name: 'Sub-Arena Hoist Room',
        desc: 'A cavernous timber-and-iron winch chamber beneath the arena sand raising traps, pillars, and beasts to the floor.',
        connectTo: ['Beast Gate Underworks', 'Blood-Sand Tunnel'],
        fallbackImage: '/images/adventures/iron_colosseum/beast_gate_underworks.webp',
        choices: [
          c('Sabotage the trap-floor pulleys so hidden arena spikes cannot spring during the final bout', 'crafting', 'utility', 'veteran'),
          c('Sneak across the creaking catwalk beams above the sweating winch crews', 'stealth', 'stealth', 'professional'),
          c('Heave a locked counterweight lever to open an emergency escape grate under the sand', 'athletics', 'utility', 'professional'),
        ],
      },
      {
        name: "Emperor's Box Corridor",
        desc: 'A marble-tiled upper hall draped in purple silk, patrolled by gilded house guards outside the patron boxes.',
        connectTo: ['Noble Gallery', 'Champion Dais'],
        fallbackImage: '/images/adventures/iron_colosseum/noble_gallery.webp',
        choices: [
          c('Bluff past the gilded guards as a courier bearing urgent wager tallies', 'deception', 'social', 'veteran'),
          c('Listen outside the silk drapes to learn who secretly owns the slave contracts', 'perception', 'investigate', 'professional'),
          c('Confront a corrupt patron directly with proof of rigged arena bouts', 'intimidation', 'social', 'veteran'),
        ],
      },
      {
        name: 'Trophy Vault',
        desc: 'A guarded stone gallery displaying gilded laurel crowns, broken champion shields, and iron-bound wager ledgers.',
        connectTo: ['Noble Gallery', "Emperor's Box Corridor"],
        fallbackImage: '/images/adventures/iron_colosseum/champion_dais.webp',
        choices: [
          c('Inspect the wager ledgers to uncover hidden syndicate payouts and freedom deeds', 'appraise', 'investigate', 'professional'),
          c('Pick the bronze display case holding a previous champion silvered medallion', 'lockpicking', 'utility', 'professional'),
          c('Search the paneled marble wall behind the largest shield for a hidden vault seam', 'perception', 'investigate', 'professional'),
        ],
      },
    ],
    secretRooms: {
      "Patron's Wager Vault": {
        type: 'both',
        parentRoom: 'Trophy Vault',
        clue: 'Tilting the gilded champion helm on the north pedestal opens a hidden marble slide-door.',
        danger: 'An iron drop-grate trap and a venomous pit-viper coiled around the syndicate coffer.',
        treasure: 'Gladiator Vow Token, Small Gemstone, and 6 gp in syndicate betting gold.',
        desc: 'A secret marble strongroom behind the trophy wall stacked with velvet wager sacks—guarded by a spring-grate and a coiled pit-viper.',
        fallbackImage: '/images/adventures/iron_colosseum/noble_gallery.webp',
        choices: [
          c('Pin or neutralize the coiled pit-viper cleanly before it strikes', 'animal_rapport', 'combat', 'veteran'),
          c('Wedge the iron drop-grate mechanism open and disarm the coffer wire', 'trapping', 'utility', 'veteran'),
          c('Strike the viper swiftly with a light blade and claim the syndicate wager purse', 'light_weapons', 'combat', 'veteran'),
        ],
      },
    },
  },

  astral_sky: {
    extraRooms: [
      {
        name: 'Cloud-Anchor Pier',
        desc: 'A timber-and-brass sky-dock jutting into roaring cloudbanks where tethered wind-skiffs creak on iron chains.',
        connectTo: ['Windrunner Sky-Bridges', 'Floating Leyline Isles'],
        fallbackImage: '/images/adventures/astral_sky/windrunner_sky_bridges.webp',
        choices: [
          c('Check the brass mooring winches and lash a safety harness before crossing the gulf', 'crafting', 'utility', 'novice'),
          c('Read the cloud-shear patterns to time the calmest window across the sky-bridges', 'survival', 'travel', 'novice'),
          c('Search a stranded sky-skiff locker for spare tether hooks and dry supplies', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Shattered Observatory',
        desc: 'A half-collapsed marble dome floating on a drifting island, its brass telescope aimed into swirling planar static.',
        connectTo: ['Floating Leyline Isles', 'Gravity Siphon Spires'],
        fallbackImage: '/images/adventures/astral_sky/floating_leyline_isles.webp',
        choices: [
          c('Peer through the cracked brass lenses to map safe gravity lanes to the Focal Altar', 'lore', 'investigate', 'professional'),
          c('Ground a sparking copper astrolabe arc before it blasts the marble floor', 'arcane_drawing', 'magic', 'veteran'),
          c('Examine the star-carved floor tiles for a hidden seam beneath the observatory plinth', 'perception', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Wind-Chime Cloister',
        desc: 'A serene floating arcade hung with crystal wind-chimes whose notes shift pitch whenever gravity reverses.',
        connectTo: ['Cloud-Anchor Pier', 'Floating Leyline Isles'],
        fallbackImage: '/images/adventures/astral_sky/floating_leyline_isles.webp',
        choices: [
          c('Listen to the harmonic chime pitches to anticipate incoming reverse-gravity pulses', 'insight', 'investigate', 'novice'),
          c('Hum along with the crystal chimes to calm agitated sky-wisps drifting through the arches', 'performance', 'social', 'professional'),
          c('Collect fallen resonant crystal shards from the mossy cloister flagstones', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Drifting Wreckage Shoal',
        desc: 'A slow-orbiting ring of splintered sky-ship hulls and tangled sails suspended between the floating isles.',
        connectTo: ['Floating Leyline Isles', 'Gravity Siphon Spires'],
        fallbackImage: '/images/adventures/astral_sky/windrunner_sky_bridges.webp',
        choices: [
          c('Leap from splintered hull to hull using the low-gravity drift to reach a sealed cabin', 'acrobatics', 'travel', 'professional'),
          c('Salvage intact storm-sail canvas and bronze shackles from the tangled rigging', 'survival', 'utility', 'novice'),
          c('Spot circling storm-hawks nesting in the broken masts before they dive', 'perception', 'investigate', 'professional'),
        ],
      },
      {
        name: 'Starlight Causeway',
        desc: 'A luminous ribbon of translucent crystal slabs spanning the whistling abyss between the spires.',
        connectTo: ['Shattered Observatory', 'Gravity Siphon Spires'],
        fallbackImage: '/images/adventures/astral_sky/gravity_siphon_spires.webp',
        choices: [
          c('Channel steady arcane focus to solidify flickering crystal steps ahead of you', 'arcane_shaping', 'magic', 'veteran'),
          c('Sprint lightly across the resonant span before the crosswind shears your footing', 'acrobatics', 'travel', 'professional'),
          c('Anchor a climbing line to the causeway pylons to secure safe passage back', 'athletics', 'travel', 'professional'),
        ],
      },
      {
        name: 'Aether Condenser',
        desc: 'A humming brass tower of spinning glass coils drawing crackling violet arcs out of the storm clouds.',
        connectTo: ['Gravity Siphon Spires', 'Astral Focal Altar'],
        fallbackImage: '/images/adventures/astral_sky/gravity_siphon_spires.webp',
        choices: [
          c('Bleed off excess static from the spinning coils to weaken the vortex guarding the altar', 'arcane_drawing', 'magic', 'veteran'),
          c('Replace a cracked glass insulator ring to stabilize the condenser output', 'crafting', 'utility', 'veteran'),
          c('Dodge the lashing violet arcs while studying the conduit path to the altar', 'acrobatics', 'travel', 'veteran'),
        ],
      },
      {
        name: 'Storm-Bell Spire',
        desc: 'A slender sky-pinnacle crowned with an open-air silver bell that rings whenever planar storms peak.',
        connectTo: ['Gravity Siphon Spires', 'Celestial Threshold'],
        fallbackImage: '/images/adventures/astral_sky/astral_focal_altar.webp',
        choices: [
          c('Strike the silver storm-bell in counter-rhythm to part the howling cloud wall', 'performance', 'magic', 'veteran'),
          c('Climb the lightning-scarred spire steps to survey the Focal Altar from above', 'athletics', 'travel', 'professional'),
          c('Offer a sky-folk wind prayer to steady your party against the roaring altitude', 'divine_communion', 'magic', 'professional'),
        ],
      },
      {
        name: 'Celestial Threshold',
        desc: 'A wind-scoured marble ring hovering just outside the storm-wall of the Astral Focal Altar.',
        connectTo: ['Aether Condenser', 'Storm-Bell Spire', 'Astral Focal Altar'],
        fallbackImage: '/images/adventures/astral_sky/astral_focal_altar.webp',
        choices: [
          c('Read the carved sky-oaths on the threshold pillars before stepping into the vortex', 'languages', 'investigate', 'professional'),
          c('Brace your gear and weave a personal wind-ward for the final approach', 'arcane_shaping', 'magic', 'veteran'),
          c('Signal friendly sky-folk scouts below to coordinate your entry into the altar', 'leadership', 'social', 'professional'),
        ],
      },
    ],
    secretRooms: {
      'Star-Chart Sanctum': {
        type: 'both',
        parentRoom: 'Shattered Observatory',
        clue: 'Focusing the cracked brass telescope onto the northern rift lowers a floating crystal stairwell.',
        danger: 'A violent gravity-shear rift that hurls loose marble shards across the sanctum.',
        treasure: 'Astral Focusing Prism, Rare Scroll, and 5 gp in celestial silver.',
        desc: 'A hidden domed chamber beneath the observatory where glowing star-charts orbit around a crackling gravity-shear anomaly.',
        fallbackImage: '/images/adventures/astral_sky/astral_focal_altar.webp',
        choices: [
          c('Weave a binding ward around the gravity-shear rift to calm the whirling debris', 'arcane_drawing', 'magic', 'veteran'),
          c('Ride the low-gravity currents deftly to snatch the Astral Focusing Prism unscathed', 'acrobatics', 'travel', 'veteran'),
          c('Anchor yourself with rope and iron pitons to neutralize the rift keystone', 'athletics', 'utility', 'veteran'),
        ],
      },
    },
  },

  frostfire_crypt: {
    extraRooms: [
      {
        name: 'Rime-Sealed Gallery',
        desc: 'A vaulted ice-glazed hall lined with frosted bronze shields and blue-flame sconces that give off cold light.',
        connectTo: ['The Runic Vestibule', 'The Sunken Reliquary'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_runic_vestibule.webp',
        choices: [
          c('Chip clear the frosted runes beneath the bronze shields to read the crypt warnings', 'languages', 'investigate', 'professional'),
          c('Test the slick rime-coated floor for pressure slabs hidden under the ice', 'perception', 'investigate', 'novice'),
          c('Warm a stiff bronze door-latch with tinder or flame to avoid snapping the mechanism', 'survival', 'utility', 'novice'),
        ],
      },
      {
        name: 'Frozen Ossuary',
        desc: 'Alcoves of ice-encased warrior skeletons clutching frost-rimmed spears beneath hanging icicles.',
        connectTo: ['The Glyphed Catacombs', 'The Glacial Reach'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_glyphed_catacombs.webp',
        choices: [
          c('Move silently beneath the razor-sharp icicles so vibration does not bring them crashing down', 'stealth', 'stealth', 'professional'),
          c('Speak a respectful warrior blessing to keep the ice-bound dead at rest', 'divine_communion', 'magic', 'professional'),
          c('Inspect the frozen banners for the twin-flame sigil of the ancient crypt builders', 'lore', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Ember-Thaw Chamber',
        desc: 'A steaming stone hall where warm geothermal vents melt channels through thick blue ice.',
        connectTo: ['The Sunken Reliquary', 'The Glacial Reach'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_sunken_reliquary.webp',
        choices: [
          c('Warm your numbed hands by the vents and check your gear against frost-brittleness', 'survival', 'utility', 'novice'),
          c('Harvest crystalline frost-salt and ember-ash from the boundary where ice meets steam', 'alchemy', 'utility', 'professional'),
          c('Trace the warm runoff stream to find a thawed passage beneath the sealed ice wall', 'perception', 'investigate', 'novice'),
        ],
      },
      {
        name: 'Cinder-Vein Bridge',
        desc: 'A narrow basalt bridge veined with glowing orange cracks spanning a bottomless glacial crevasse.',
        connectTo: ['Ember-Thaw Chamber', 'The Glacial Reach', 'Sentinel Hall'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_glacial_reach.webp',
        choices: [
          c('Balance across the narrow steaming span while sudden cold gusts whip up from the chasm', 'acrobatics', 'travel', 'veteran'),
          c('Inspect the glowing cinder-veins to see if the bridge will hold heavy armor safely', 'survival', 'investigate', 'professional'),
          c('Shoot down a frost-stalker clinging to the far archway before crossing', 'marksmanship', 'combat', 'veteran'),
        ],
      },
      {
        name: 'Sentinel Hall',
        desc: 'A grand pillared nave flanked by six towering statues forged half of black iron and half of pale glacial ice.',
        connectTo: ['Cinder-Vein Bridge', 'The Sarcophagus Chamber'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_sarcophagus_chamber.webp',
        choices: [
          c('Study the alternating fire-and-frost poses of the six sentinels to deduce the safe path', 'lore', 'investigate', 'veteran'),
          c('Disarm a thermal-tripwire stretched between the central iron-and-ice plinths', 'trapping', 'utility', 'veteran'),
          c('Brace your shield and stand ready in case a sentinel grinds to life', 'blocking', 'combat', 'veteran'),
        ],
      },
      {
        name: 'Frost-Glass Sanctum',
        desc: 'A shimmering hexagonal chamber of translucent blue ice walls etched with dancing silver-orange frescoes.',
        connectTo: ['Sentinel Hall', 'Twin-Flame Antechamber'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_sunken_reliquary.webp',
        choices: [
          c('Inspect the silver-orange frescoes for a concealed latch or hollow wall seam', 'perception', 'investigate', 'professional'),
          c('Attune to the balanced frost-and-fire resonance humming inside the crystal walls', 'arcane_drawing', 'magic', 'veteran'),
          c('Salvage a pristine Glacial Ice Crystal from a cracked shrine sconce', 'appraise', 'utility', 'novice'),
        ],
      },
      {
        name: 'Twin-Flame Antechamber',
        desc: 'Two massive braziers—one burning blinding orange, one icy blue—flank the colossal vault door ahead.',
        connectTo: ['Frost-Glass Sanctum', 'The Sarcophagus Chamber', 'The Core Vault'],
        fallbackImage: '/images/adventures/frostfire_crypt/the_core_vault.webp',
        choices: [
          c('Balance the two opposing braziers to weaken the elemental lock on the Core Vault', 'arcane_shaping', 'magic', 'veteran'),
          c('Read the final twin-flame inscription warning what happens if either fire dies', 'languages', 'investigate', 'professional'),
          c('Prepare protective wards and check weapons before unsealing the final vault', 'survival', 'utility', 'novice'),
        ],
      },
    ],
    secretRooms: {
      'Vault of the Twin Flame': {
        type: 'both',
        parentRoom: 'Frost-Glass Sanctum',
        clue: 'Touching a warm flame and cold ice simultaneously to the frescoed sun-and-snowflake seal parts the crystal wall.',
        danger: 'A thermal-shock rune blast and a furious frostfire wraith guarding the twin reliquary.',
        treasure: 'Frost Ward Talisman, Rare Scroll, and 6 gp in ancient northern gold.',
        desc: 'A breathtaking hidden vault where blue ice and orange embers coil around a suspended reliquary—guarded by a shrieking frostfire wraith.',
        fallbackImage: '/images/adventures/frostfire_crypt/the_core_vault.webp',
        choices: [
          c('Disrupt the thermal-shock rune circle before the chamber erupts in steam and shards', 'arcane_drawing', 'magic', 'veteran'),
          c('Strike down the shrieking frostfire wraith with decisive steel', 'heavy_weapons', 'combat', 'veteran'),
          c('Invoke a cleansing blessing to banish the frostfire wraith and claim the talisman', 'divine_communion', 'magic', 'veteran'),
        ],
      },
    },
  },
};

/**
 * Merges physical room expansions & secret rooms onto a base adventure cleanly:
 * - Appends new room names to `settings`
 * - Adds `settingDescriptions`, `settingChoices`, and `settingImages`
 * - Wires every new room bidirectionally into `settingConnections`
 * - Attaches `secretRooms` metadata for hidden-until-discovered map & reward logic
 */
export function applyAdventureExpansion(adventure) {
  const exp = ADVENTURE_EXPANSIONS[adventure.id];
  if (!exp) return adventure;

  const settings = [...(adventure.settings || [])];
  const settingDescriptions = { ...(adventure.settingDescriptions || {}) };
  const settingChoices = { ...(adventure.settingChoices || {}) };
  const settingImages = { ...(adventure.settingImages || {}) };
  const settingConnections = {};
  for (const [room, neighbors] of Object.entries(adventure.settingConnections || {})) {
    settingConnections[room] = [...neighbors];
  }

  const addLink = (a, b) => {
    if (!a || !b || a === b) return;
    if (!settingConnections[a]) settingConnections[a] = [];
    if (!settingConnections[b]) settingConnections[b] = [];
    if (!settingConnections[a].includes(b)) settingConnections[a].push(b);
    if (!settingConnections[b].includes(a)) settingConnections[b].push(a);
  };

  for (const room of exp.extraRooms || []) {
    if (!settings.includes(room.name)) settings.push(room.name);
    settingDescriptions[room.name] = room.desc;
    settingChoices[room.name] = room.choices;
    settingImages[room.name] = room.fallbackImage;
    for (const neighbor of room.connectTo || []) {
      addLink(room.name, neighbor);
    }
  }

  const secretRooms = {};
  for (const [roomName, cfg] of Object.entries(exp.secretRooms || {})) {
    if (!settings.includes(roomName)) settings.push(roomName);
    settingDescriptions[roomName] = cfg.desc;
    settingChoices[roomName] = cfg.choices;
    settingImages[roomName] = cfg.fallbackImage;
    addLink(roomName, cfg.parentRoom);
    secretRooms[roomName] = {
      hiddenFromMap: true,
      type: cfg.type,
      parentRoom: cfg.parentRoom,
      clue: cfg.clue,
      ...(cfg.danger ? { danger: cfg.danger } : {}),
      ...(cfg.treasure ? { treasure: cfg.treasure } : {}),
    };
  }

  return {
    ...adventure,
    settings,
    settingDescriptions,
    settingChoices,
    settingImages,
    settingConnections,
    secretRooms,
  };
}
