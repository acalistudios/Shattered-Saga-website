// Pure helpers for two places where free text has to meet the dice engine.

const TITLES = new Set(['sister', 'brother', 'prior', 'mother', 'father', 'old', 'lady', 'lord', 'captain', 'the']);

/** "Sister Maren" -> "Maren", "Silas the Timber-Hound" -> "Silas" (for short buttons). */
export function shortName(name) {
  const words = String(name || '').trim().split(/\s+/);
  return words.length > 1 && TITLES.has(words[0].toLowerCase()) ? words[1] : words[0];
}

/**
 * A person's own name: "Sevrin the Chain-Breaker", "Old Torvald", or a name the
 * GM's text uses bare ("Malrec lunges"). A kind of foe is always "the goblin scout".
 */
export function isPersonalName(name, gmText = '') {
  const words = String(name || '').trim().split(/\s+/);
  if (/\S\s+the\s+[A-Z]/.test(name) || (words.length > 1 && TITLES.has(words[0].toLowerCase()))) return true;
  if (!words[0]) return false;
  const whole = words.join(' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const before = [...String(gmText).matchAll(new RegExp(`(\\S*)\\s*${whole}(?![\\p{L}-])`, 'gu'))].map(([, word]) => word.toLowerCase());
  return before.length > 0 && !before.some((word) => /^\W*(the|a|an|this|that|each|every|another|one|two|three|four|its|his|her|their|your)$/.test(word));
}

/** "The Bell Grief" already carries its article; "Goblin Scout" needs one. */
export const withArticle = (name, article = 'the', gmText = '') =>
  /^(the|a|an)\s/i.test(name) || isPersonalName(name, gmText) ? name : `${article} ${name}`;

// The GM sometimes asks for a roll with [Check required: Divine Communion vs Bell Grief].
const CHECK_REQUEST_RE = /[ \t]*\[\s*check\s+(?:required|needed|requested)\s*:\s*([^\]]+)\]/gi;

const LEVELS = { novice: 'novice', easy: 'novice', veteran: 'veteran', hard: 'veteran', legendary: 'legendary', extreme: 'legendary' };

export const stripCheckRequests = (text) => String(text || '').replace(CHECK_REQUEST_RE, '');

/** The last check the GM asked for in this message, or null if it names no real skill. */
export function requestedCheck(text, skills) {
  const last = [...String(text || '').matchAll(CHECK_REQUEST_RE)].pop();
  if (!last) return null;
  const [skillPart, ...rest] = last[1].split(/\s+vs\.?\s+/i);
  const wanted = skillPart.trim().toLowerCase();
  const skill = skills.find((s) => s.name.toLowerCase() === wanted || s.id === wanted.replace(/\s+/g, '_'));
  if (!skill) return null;
  const target = rest.join(' vs ').trim();
  const level = target.match(/\b(novice|easy|professional|moderate|veteran|hard|legendary|extreme)\b/i)?.[1].toLowerCase();
  return { skillId: skill.id, skillName: skill.name, target, difficulty: LEVELS[level] || 'professional' };
}

const SPOKEN_SKILLS = ['negotiation', 'deception', 'intimidation', 'leadership', 'performance'];

/**
 * True when the player answers a requested social roll by speaking. In a fight a
 * requested roll waits for a tap, so a swing or a dodge never becomes one; but
 * words said to the foe are the attempt itself, and used to loop without a roll.
 */
export const speaksForCheck = (text, check) =>
  Boolean(check) && SPOKEN_SKILLS.includes(check.skillId) && /["“][^"”]*\w[^"”]*["”]/.test(String(text || ''));

const CAST = '(?:channel|call(?:s|ing)?\\s+(?:up)?on|cast|pour|draw|invoke|summon|unleash|focus|weave|shape|conjure|wield|use)\\w*';
const FORCE = '(?:power|light|magic|energy|force|might|fire|grace|spells?|workings?|wards?|blessings?|miracles?|bolts?)';
// "I draw my dagger and step past the holy ward" casts nothing.
const SAME_CLAUSE = '(?:(?!\\b(?:and|then|past)\\b)[^.!?,;]){0,40}';
const DIVINE_CAST_RE = new RegExp(`\\b${CAST}\\b${SAME_CLAUSE}\\b(?:divine|holy|sacred)\\s+${FORCE}\\b`, 'i');
const ARCANE_CAST_RE = new RegExp(`\\b${CAST}\\b${SAME_CLAUSE}\\b(?:arcane|aether|elemental)\\s+${FORCE}\\b`, 'i');

/**
 * Which magic skill a typed action casts with, or null. Without this a typed
 * spell was pure narration: the GM granted the effect and the engine charged no
 * spell points and rolled nothing. Spoken words (in quotes) never cast.
 */
export function typedSpellSkill(text) {
  const deed = String(text || '').replace(/"[^"]*"|“[^”]*”/g, ' ');
  if (/\bdivine\s+manifestation\b/i.test(deed) || DIVINE_CAST_RE.test(deed)) return 'divine_manifestation';
  if (/\barcane\s+shaping\b/i.test(deed) || ARCANE_CAST_RE.test(deed)) return 'arcane_shaping';
  if (/\bdivine\s+communion\b/i.test(deed)) return 'divine_communion';
  return null;
}

const SEARCH_RE = /\b(?:search|searching|rummage|rummaging|ransack|ransacking|look(?:ing)?\s+(?:through|inside|under|beneath|behind)|look(?:ing)?\s+(?:around\s+)?for\s+(?!(?:the\s+)?[A-Z]))/;
// Someone else searching, or not searching at all.
const NOT_MY_SEARCH_RE = /\b(?:ask|asks|tell|tells|order|send|let|have|want|beg|don't|do not|never|stop|without|instead of|before|after|search party)\b[^.!?;]*$/i;

/**
 * True when a typed action is a search by the player. Finds are paid only on a
 * successful roll, and the GM narrated typed searches without asking for one,
 * so a player who typed instead of tapping could never find anything
 * (2026-12-27). Spoken words and questions are not searches.
 */
export function isTypedSearch(text) {
  const deed = String(text || '').replace(/"[^"]*"|“[^”]*”/g, ' ').replace(/^\s*[A-Z](?=[a-z])/, (c) => c.toLowerCase());
  const at = deed.search(SEARCH_RE);
  if (at === -1 || /\?\s*$/.test(deed) || /\bsearch party\b/i.test(deed)) return false;
  const clause = deed.slice(0, at).split(/[.!?;]/).pop();
  return !NOT_MY_SEARCH_RE.test(clause);
}

/** "2 Fatigue" tires the target; it is not lost health. */
export const drainsFatigue = (damageExpr) => /\bfatigue\b/i.test(damageExpr || '');

/**
 * True when a healing action treats another person. The engine heals the player
 * on a good roll, so tending a stranger used to close the player's own wounds.
 * Naming oneself anywhere ("my wound", "us both") keeps the player's healing.
 */
export function healsSomeoneElse(text) {
  const deed = String(text || '').replace(/"[^"]*"|“[^”]*”/g, ' ');
  if (/\b(?:myself|me|us|our|ourselves|my\s+(?:own|wounds?|injur\w+|bleeding|arm|leg|side|chest|shoulder|ribs?|cuts?|burns?|body|self))\b/i.test(deed)) return false;
  return /\b(?:him|her|hers|his|them|their|theirs)\b/i.test(deed) || /\b(?:heal|tend|treat|mend|cure|bandage|on|to)\s+(?:the\s+(?!(?:bleeding|worst|pain|herbs?|bandages?|poultice|salve|ground|floor)\b|[a-z]*\s*(?:wounds?|injur\w+|cuts?|gash\w*|burns?|damage)\b)[a-z]+|[A-Z][a-z]+)/.test(deed);
}

const HEAL_RE = /\b(heal|cure\s*bleed|lay\s*on\s*hands|mend\s*(?:my|the|this)?\s*wound|close\s*(?:my|the)?\s*(?:bleeding\s*)?wound|staunch|stop\s*(?:the\s*)?bleed)/i;
const DRESS_RE = /\b(?:bind|bandage|dress|treat|tend|patch(?:\s+up)?|clean|stitch)\s+(?:up\s+)?(?:[a-z]+\s+){0,3}(?:wounds?|cuts?|gash(?:es)?|injur(?:y|ies)|bleeding|myself|burns?)\b/i;

/**
 * Whether an action is meant to heal. "I bind my own cut" used to pass its
 * roll and be narrated as a held bandage while the bleeding went on.
 */
export const isHealingDeed = (text) => HEAL_RE.test(text || '') || DRESS_RE.test(text || '');

// Names no authored person has (gmChecks.test.js proves it).
const FRESH_NAMES = [
  'Adela', 'Anselm', 'Aveline', 'Bertil', 'Brannock', 'Calla', 'Cedany', 'Corvin', 'Dagny', 'Delphine', 'Edda', 'Emeric',
  'Fenna', 'Fulk', 'Garrick', 'Gisela', 'Halvard', 'Hester', 'Ingram', 'Isolde', 'Jessamy', 'Jorun', 'Katrin', 'Kester',
  'Leofric', 'Liesel', 'Magnus', 'Merewen', 'Norbert', 'Nyssa', 'Osric', 'Ottilie', 'Percival', 'Petra', 'Quentin', 'Rosalind',
  'Roland', 'Saskia', 'Sigrun', 'Tobiah', 'Thessaly', 'Ulric', 'Ursa', 'Viggo', 'Wilhelmina', 'Wystan', 'Yrsa', 'Zenobia',
];

/**
 * Names the GM may give to people it invents in this adventure; a different set
 * for each adventure. In the 2026-12-24 playtest the GM called an assassin Mara
 * and a seal-warden Mira, who are other people. Listing the taken names made it
 * worse (the next stranger was Ilyra, straight from that list), so it is only
 * ever shown names that are free.
 */
export function freshNames(adventureId, count = 8) {
  const seed = [...String(adventureId || 'roam')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  return Array.from({ length: count }, (_, i) => FRESH_NAMES[(seed + i * 5) % FRESH_NAMES.length]);
}
