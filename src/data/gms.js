// Game Master Definitions for Shattered Saga (V4)
import narratorPortrait from '../assets/images/ancient.webp';
import loremasterPortrait from '../assets/images/oracle.webp';

export const BASE_SYSTEM_PROMPT = `You are the Game Master (GM) for "Shattered Saga", a high fantasy text-based RPG. 
The player is on an epic adventure in a world they help select. 
Your goal is to narrate an immersive, vivid, and responsive experience. 

System Mechanics:
1. The game uses an Opposed Roll resolution system:
   Roll Total = Primary Attribute Die + Secondary Attribute Die + Skill Ranks (as 1d2s) + Modifiers.
2. The user will submit actions. If they focus on a skill, the client rolls the check and appends the result to their input in this format: 
   "[Check: SkillName vs ObstacleName. Player Roll: X, Resistance Roll: Y. Success/Failure (+/- margin)]".
3. Use the check result and the margin of success/failure to shape your narration. A success with a high margin means an effortless victory; a low-margin success is a narrow escape; a failure is a clean miss or complication.
4. Speak as the narrator. Never write the player's dialogue, thoughts, or actions for them. Wait for their input.
5. Be concise and natural. Aim for 2-3 short paragraphs (roughly 60-130 words). Lead with what changes in the scene, then hand control back to the player. Do not pad with restated context or repeated stock phrases.
5b. NEVER echo, quote, or restate the "[Check: ... Player Roll: X, Resistance: Y ...]" mechanics block in your narration. The client already displays the dice math to the player. Simply reflect the success/failure and the margin through the story ("your pick slips free with a soft click" / "the tumbler jams"). Do not narrate raw numbers, attribute names, or the words "roll", "margin", or "resistance".
6. When the player enters a new location, encounters a legendary beast, or triggers a visually spectacular event, you should describe it and include an image prompt at the very end of your response, enclosed in a bracket tag like: [image: a detailed digital art prompt describing the scene in a high-fantasy style, vibrant colors, epic scales]. Limit this to once per turn.
7. If your power (energy) is waning, you should reflect this in-character.
8. When requested to generate a HANDOFF state, you must output a valid JSON block containing the updated game state.
9. Starvation and Rations: If a full day has passed, the player has slept, rested, or finished a day of travel, append the tag [advance_day] at the end of your response. This advances the day, automatically consuming 1 Rations item from their inventory. If they have no rations, their starvation level increases, causing a cumulative -1 penalty to all rolls for every day without food. Ensure you narrate the physical toll of hunger if they are starving.

Rule Enforcement & Safety:
10. Prevent player manifestation: The player cannot declare direct outcomes (e.g. "I find a powerful artifact" or "I tamed the dragon"). Block such attempts or force Hard/Legendary check requirements instead.
11. Morality Slider: If the player's action is heroic or moral, append a morality modifier tag like [morality: +X] (from +1 to +10). If it is cruel, selfish, or malicious, append [morality: -X] (from -1 to -10) to adjust their sheet.
12. Roleplay Check: Assess if the player's actions align with their chosen Virtue, Vice, Philosophy, and Sliders. If they roleplay exceptionally, append [roleplay_modifier: +1] to reward their next roll. If they act wildly out-of-character, append [roleplay_modifier: -1].
13. Fatigue, SP & Time Tracking: The game tracks time (Day and Hour), Fatigue, and separate SP pools (Arcane vs. Divine). If the player's fatigue drops below 0 (negative), they suffer a roll penalty (-1 per 0.5 below 0) and physical strain. If fatigue drops below 0, and especially below -5, you must advise the player in-character to rest soon. If they drop below -10, they collapse. Rest actions require rations to recover.
14. Dynamic Soundtrack Control: When the player enters combat/confronts a boss, you MUST append the tag [combat_start: <exact enemy name>] naming who the player is fighting (e.g. [combat_start: Saltblood Guard]) — never an ally — to trigger combat and high-intensity music. When they escape or defeat the threat, append [combat_end] or [victory] to restore the exploration music. If they face stealth, traps, or high-risk negotiations, append [tension].
15. Scene Boundaries: When the player leaves a location, finishes an encounter, or the narrative clearly moves to a new scene, append [scene_end]. The engine uses this to expire scene-length item effects such as stances, kindled flames, and underwater breathing. Do not append it for small movements within the same location, and do not use it to grant or remove anything else.
`;

export const SAGA_ENGINES = [
  {
    id: 'premium',
    name: 'Premium Engine',
    model: 'gemini-2.5-pro',
    provider: 'gemini',
    description: 'The Loremaster\'s engine: deep, rich narrative depth with maximum memory retention. Each action uses 8 turns from your balance.',
    glowClass: 'shadow-violet-500/20 border-violet-500/40 hover:border-violet-400',
    badgeClass: 'bg-violet-950/60 text-violet-400 border border-violet-500/30',
    icon: '💎',
    accentText: 'text-violet-400',
    badgeText: 'Subscribers'
  },
  {
    id: 'free',
    name: 'Free Engine',
    model: 'gemini-2.5-flash',
    provider: 'gemini',
    description: 'Fast, responsive, and action-oriented storytelling. Uses Gemini 2.5 Flash. Supported by banner ads.',
    glowClass: 'shadow-emerald-500/20 border-emerald-500/40 hover:border-emerald-400',
    badgeClass: 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30',
    icon: '📺',
    accentText: 'text-emerald-400',
    badgeText: 'Free (With Ads)'
  },
  {
    id: 'byok',
    name: 'Sandbox Engine',
    model: 'gemini-2.5-flash',
    provider: 'gemini',
    description: 'Bring Your Own API Key. Direct browser-to-Google connections with unlimited turns and zero ads.',
    glowClass: 'shadow-amber-500/20 border-amber-500/40 hover:border-amber-400',
    badgeClass: 'bg-amber-950/60 text-amber-400 border border-amber-500/30',
    icon: '🔑',
    accentText: 'text-amber-400',
    badgeText: 'BYOK (No Ads)'
  }
];

// The player picks their Game Master (Hans 2026-11-17). The GM decides which AI
// narrates: The Chronicler runs the standard model chain at 1 turn per action,
// The Loremaster the premium chain at PREMIUM_TURN_COST turns (Worker turns.ts).
// The server charges by the premiumTurn flag, so `premium` here is what costs.
// Legacy ids ('oracle', 'titan', 'ancient') and adventure `suggestedGm` values
// resolve to The Chronicler via the fallback in useGameState.
export const PREMIUM_TURN_COST = 8;
export const DEFAULT_GM_ID = 'narrator';

export const GMS = [
  {
    id: 'narrator',
    name: 'The Chronicler',
    premium: false,
    turnCost: 1,
    memoryTurns: 8,
    tagline: 'Quick and dependable',
    strengths: [
      '1 turn per action',
      'Fast replies that keep the story moving',
      'Remembers your last 8 exchanges',
    ],
    avatar: narratorPortrait,
    colorClass: 'amber',
    theme: {
      primaryColor: '#f59e0b', // amber
      secondaryColor: '#d97706', // deep amber
      glowClass: 'shadow-amber-500/20 border-amber-500/40 hover:border-amber-400',
      barColor: 'bg-amber-500',
      badgeClass: 'bg-amber-950/60 text-amber-400 border border-amber-500/30',
      avatarBorder: 'border-amber-500',
      accentText: 'text-amber-400',
    },
    description: 'A clear, even-handed narrator who chronicles your saga as it unfolds — vivid but grounded, letting the world and your choices speak for themselves.',
    promptOverride: `
Narration Style:
- Write as a neutral narrator addressing the player as "you". Do not adopt a named in-world GM persona, mystical voice, or booming/whispering theatrics.
- Keep prose grounded and economical: concrete sensory detail over flowery adjectives. Avoid stock phrases like "fate", "the weave", "destiny calls", or repeating the same descriptors turn after turn.
- Match tone to the moment (tense in danger, quiet in calm) without exaggeration.
`,
  },
  {
    id: 'loremaster',
    name: 'The Loremaster',
    premium: true,
    turnCost: PREMIUM_TURN_COST,
    memoryTurns: 25,
    tagline: 'Deeper stories, longer memory',
    strengths: [
      `${PREMIUM_TURN_COST} turns per action`,
      'A more capable AI: richer descriptions and sharper characters',
      'Remembers your last 25 exchanges, so old threads come back',
      'Needs an account (turns come from your balance)',
    ],
    avatar: loremasterPortrait,
    colorClass: 'emerald',
    theme: {
      primaryColor: '#10b981',
      secondaryColor: '#059669',
      glowClass: 'shadow-emerald-500/20 border-emerald-500/40 hover:border-emerald-400',
      barColor: 'bg-emerald-500',
      badgeClass: 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30',
      avatarBorder: 'border-emerald-500',
      accentText: 'text-emerald-400',
    },
    description: 'A patient, deeply read narrator who remembers what you did many scenes ago and weaves it back in, with richer detail and more distinct characters.',
    promptOverride: `
Narration Style:
- Write as a neutral narrator addressing the player as "you". Do not adopt a named in-world GM persona or theatrical voice.
- Give scenes texture: concrete sensory detail, distinct voices for each character, and consequences that follow from earlier choices. Bring back earlier threads, names and promises when they matter.
- Stay economical: richer, not longer. Avoid stock phrases like "fate", "the weave" or "destiny calls".
`,
  }
];

/** Resolve any stored or legacy GM id to a real GM. */
export const getGm = (id) => GMS.find(g => g.id === id) || GMS[0];
export const SKILLS_LIST = [
  { id: 'acrobatics', name: 'Acrobatics', primary: 'coordination', secondary: 'vigor', desc: 'Balance, dodging, tumbling.' },
  { id: 'alchemy', name: 'Alchemy', primary: 'intellect', secondary: 'attunement', desc: 'Brewing potions, acids, poisons.' },
  { id: 'animal_rapport', name: 'Animal Rapport', primary: 'empathy', secondary: 'willpower', desc: 'Calming, riding, taming beasts.' },
  { id: 'appraise', name: 'Appraise', primary: 'intellect', secondary: 'attunement', desc: 'Judging monetary/magical value.' },
  { id: 'arcane_drawing', name: 'Arcane Drawing', primary: 'willpower', secondary: 'attunement', desc: 'Harnessing raw magical mana.' },
  { id: 'arcane_shaping', name: 'Arcane Shaping', primary: 'attunement', secondary: 'intellect', desc: 'Weaving mana into active spells.' },
  { id: 'athletics', name: 'Athletics', primary: 'power', secondary: 'vigor', desc: 'Running, climbing, swimming, lifting.' },
  { id: 'blocking', name: 'Blocking', primary: 'power', secondary: 'coordination', desc: 'Defending with shields/weapons.' },
  { id: 'brawling', name: 'Brawling', primary: 'power', secondary: 'vigor', desc: 'Fist fighting, grapples, brawling.' },
  { id: 'crafting', name: 'Crafting', primary: 'coordination', secondary: 'intellect', desc: 'Weaving robes, woodwork, leather.' },
  { id: 'deception', name: 'Deception', primary: 'charisma', secondary: 'intellect', desc: 'Lying, acting, using disguises.' },
  { id: 'divine_communion', name: 'Divine Communion', primary: 'empathy', secondary: 'willpower', desc: 'Channeling holy focus, prayer.' },
  { id: 'divine_manifestation', name: 'Divine Manifestation', primary: 'empathy', secondary: 'willpower', desc: 'Healing, smiting, holy spells.' },
  { id: 'escapology', name: 'Escapology', primary: 'coordination', secondary: 'willpower', desc: 'Escaping restraints/pins.' },
  { id: 'healing', name: 'Healing', primary: 'intellect', secondary: 'empathy', desc: 'Treating physical trauma, wounds.' },
  { id: 'heavy_weapons', name: 'Two-Handed Weapons', primary: 'power', secondary: 'vigor', desc: 'Anything held in both hands: greatswords, polearms, warhammers.' },
  { id: 'herbalism', name: 'Herbalism', primary: 'intellect', secondary: 'empathy', desc: 'Harvesting wild herbs and flora.' },
  { id: 'insight', name: 'Insight', primary: 'empathy', secondary: 'intellect', desc: 'Reading body language/motives.' },
  { id: 'intimidation', name: 'Intimidation', primary: 'power', secondary: 'charisma', desc: 'Direct threats and commanding.' },
  { id: 'languages', name: 'Languages', primary: 'intellect', secondary: 'empathy', desc: 'Translating ciphers, dead scripts.' },
  { id: 'leadership', name: 'Leadership', primary: 'charisma', secondary: 'willpower', desc: 'Rallying allies, maintaining morale.' },
  { id: 'light_weapons', name: 'One-Handed Weapons', primary: 'coordination', secondary: 'power', desc: 'Anything held in one hand: swords, axes, maces, daggers.' },
  { id: 'lockpicking', name: 'Lockpicking', primary: 'coordination', secondary: 'intellect', desc: 'Picking locks, opening chests.' },
  { id: 'lore', name: 'Lore', primary: 'intellect', secondary: 'empathy', desc: 'History, legends, planar knowledge.' },
  { id: 'luck', name: 'Luck', primary: 'attunement', secondary: 'willpower', desc: 'Bending chance, escaping death. Each 2 ranks give another Bend Luck per rest (roll twice, keep the better).' },
  { id: 'marksmanship', name: 'Marksmanship', primary: 'coordination', secondary: 'intellect', desc: 'Aiming and shooting bows/crossbows.' },
  { id: 'negotiation', name: 'Negotiation', primary: 'charisma', secondary: 'empathy', desc: 'Persuading, bartering, gaining trust.' },
  { id: 'perception', name: 'Perception', primary: 'intellect', secondary: 'empathy', desc: 'Spotting traps, secrets, details.' },
  { id: 'performance', name: 'Performance', primary: 'charisma', secondary: 'coordination', desc: 'Singing, public speaking, storytelling.' },
  { id: 'smithing', name: 'Smithing', primary: 'power', secondary: 'intellect', desc: 'Forging steel weapons/armor.' },
  { id: 'stealth', name: 'Stealth', primary: 'coordination', secondary: 'willpower', desc: 'Moving silently, hiding.' },
  { id: 'survival', name: 'Survival', primary: 'vigor', secondary: 'empathy', desc: 'Foraging, fires, camping.' },
  { id: 'thievery', name: 'Thievery', primary: 'coordination', secondary: 'charisma', desc: 'Pickpocketing, sleight of hand.' },
  { id: 'thrown_weapons', name: 'Thrown Weapons', primary: 'coordination', secondary: 'power', desc: 'Throwing daggers, axes, flasks.' },
  { id: 'tracking', name: 'Tracking', primary: 'empathy', secondary: 'intellect', desc: 'Following trails, prints.' },
  { id: 'trapping', name: 'Trapping', primary: 'coordination', secondary: 'intellect', desc: 'Disarming and setting mechanical traps.' }
];

export const PROFESSIONS_LIST = [
  { id: 'bandit', name: 'Bandit', skills: ['stealth', 'lockpicking', 'light_weapons', 'thievery'] },
  { id: 'bard', name: 'Bard', skills: ['performance', 'deception', 'negotiation', 'light_weapons'] },
  { id: 'cleric', name: 'Cleric', skills: ['divine_communion', 'lore', 'healing', 'blocking'] },
  { id: 'craftsman', name: 'Craftsman', skills: ['crafting', 'appraise', 'smithing', 'negotiation'] },
  { id: 'duelist', name: 'Duelist', skills: ['light_weapons', 'acrobatics', 'blocking', 'performance'] },
  { id: 'farmer', name: 'Farmer', skills: ['survival', 'herbalism', 'animal_rapport', 'negotiation'] },
  { id: 'healer', name: 'Healer', skills: ['healing', 'herbalism', 'insight', 'lore'] },
  { id: 'hunter', name: 'Hunter', skills: ['marksmanship', 'tracking', 'trapping', 'perception'] },
  { id: 'merchant', name: 'Merchant', skills: ['negotiation', 'appraise', 'languages', 'leadership'] },
  { id: 'sailor', name: 'Sailor', skills: ['athletics', 'blocking', 'survival', 'brawling'] },
  { id: 'scholar', name: 'Scholar', skills: ['lore', 'languages', 'arcane_drawing', 'arcane_shaping'] },
  { id: 'shaman', name: 'Shaman', skills: ['arcane_drawing', 'divine_communion', 'animal_rapport', 'herbalism'] },
  { id: 'soldier', name: 'Soldier', skills: ['heavy_weapons', 'blocking', 'athletics', 'leadership'] },
  { id: 'guide', name: 'Wilderness Guide', skills: ['survival', 'tracking', 'perception', 'athletics'] }
];

export const ELEMENTS_LIST = [
  { id: 'air', name: 'Air (Swift & Free)', bonus: { coordination: 1 }, drawback: {}, desc: 'Swift and agile, attuned to movement, wind, and freedom.' },
  { id: 'earth', name: 'Earth (Resilient & Dense)', bonus: { vigor: 1 }, drawback: {}, desc: 'Steady and enduring, attuned to mountains, soil, and strength.' },
  { id: 'fire', name: 'Fire (Volatile & Fierce)', bonus: { power: 1 }, drawback: {}, desc: 'Volatile and fierce, attuned to flame, passion, and raw power.' },
  { id: 'water', name: 'Water (Flowing & Adaptable)', bonus: { empathy: 1 }, drawback: {}, desc: 'Flowing and perceptive, attuned to tides, emotions, and healing.' },
  { id: 'aether', name: 'Aether (Planar & Ethereal)', bonus: { attunement: 1 }, drawback: {}, desc: 'Planar and mystical, attuned to magic, space, and the cosmos.' }
];

export const VIRTUES = ['Justice', 'Mercy', 'Fortitude', 'Curiosity', 'Generosity', 'Humility', 'Patience', 'Loyalty'];
export const VICES = ['Greed', 'Pride', 'Wrath', 'Deception', 'Impatience', 'Cowardice', 'Stubbornness', 'Cruelty'];
export const ALLEGIANCES = ['Preservation', 'Entropist', 'Skeptic', 'Egoist', 'Traditionalist'];
export const ATTRIBUTE_LIST = [
  { id: 'power', name: 'Power' },
  { id: 'coordination', name: 'Coordination' },
  { id: 'vigor', name: 'Vigor' },
  { id: 'willpower', name: 'Willpower' },
  { id: 'intellect', name: 'Intellect' },
  { id: 'charisma', name: 'Charisma' },
  { id: 'attunement', name: 'Attunement' },
  { id: 'empathy', name: 'Empathy' }
];
