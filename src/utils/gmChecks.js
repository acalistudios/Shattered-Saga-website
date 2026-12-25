// Pure helpers for two places where free text has to meet the dice engine.

const TITLES = new Set(['sister', 'brother', 'prior', 'mother', 'father', 'old', 'lady', 'lord', 'captain', 'the']);

/** "Sister Maren" -> "Maren", "Silas the Timber-Hound" -> "Silas" (for short buttons). */
export function shortName(name) {
  const words = String(name || '').trim().split(/\s+/);
  return words.length > 1 && TITLES.has(words[0].toLowerCase()) ? words[1] : words[0];
}

/** "The Bell Grief" already carries its article; "Goblin Scout" needs one. */
export const withArticle = (name, article = 'the') =>
  /^(the|a|an)\s/i.test(name) ? name : `${article} ${name}`;

// The GM sometimes asks for a roll with [Check required: Divine Communion vs Bell Grief].
const CHECK_REQUEST_RE = /[ \t]*\[\s*check\s+(?:required|needed|requested)\s*:\s*([^\]]+)\]/gi;

export const stripCheckRequests = (text) => String(text || '').replace(CHECK_REQUEST_RE, '');

/** The last check the GM asked for in this message, or null if it names no real skill. */
export function requestedCheck(text, skills) {
  const last = [...String(text || '').matchAll(CHECK_REQUEST_RE)].pop();
  if (!last) return null;
  const [skillPart, ...rest] = last[1].split(/\s+vs\.?\s+/i);
  const wanted = skillPart.trim().toLowerCase();
  const skill = skills.find((s) => s.name.toLowerCase() === wanted || s.id === wanted.replace(/\s+/g, '_'));
  return skill ? { skillId: skill.id, skillName: skill.name, target: rest.join(' vs ').trim() } : null;
}

const CAST = '(?:channel|call(?:s|ing)?\\s+(?:up)?on|cast|pour|draw|invoke|summon|unleash|focus|weave|shape|conjure|wield|use)\\w*';
const FORCE = '(?:power|light|magic|energy|force|might|fire|grace|spells?)';
const DIVINE_CAST_RE = new RegExp(`\\b${CAST}\\b[^.!?]{0,40}\\b(?:divine|holy|sacred)\\s+${FORCE}\\b`, 'i');
const ARCANE_CAST_RE = new RegExp(`\\b${CAST}\\b[^.!?]{0,40}\\b(?:arcane|aether|elemental)\\s+${FORCE}\\b`, 'i');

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
