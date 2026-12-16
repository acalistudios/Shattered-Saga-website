// Parse dynamic mystery-safe suggested actions emitted by the GM:
//   [suggest: Short observable action | skill_id | novice|professional|veteran]
// Pure helper so both useGameState.js and unit tests share exact parsing logic.

const SUGGEST_TAG_RE = /\[\s*suggest(?:ions?)?\s*:\s*([^\]]+)\]/gi;
const VALID_DIFFICULTIES = new Set(['novice', 'professional', 'veteran', 'legendary']);

/**
 * Extract [suggest: ...] tags from GM text and return both the cleaned text
 * and validated suggestion objects (capped at 3).
 */
export function extractSuggestedActions(text, validSkillIds = null) {
  if (typeof text !== 'string' || !text) {
    return { cleanedText: text || '', suggestions: [] };
  }
  const suggestions = [];
  const seen = new Set();
  const cleanedText = text.replace(SUGGEST_TAG_RE, (_full, inner) => {
    const parts = String(inner).split('|').map((p) => p.trim()).filter(Boolean);
    const label = parts[0];
    if (!label || suggestions.length >= 3) return '';
    const key = label.toLowerCase();
    if (seen.has(key)) return '';
    seen.add(key);

    const rawSkill = (parts[1] || '').toLowerCase().replace(/\s+/g, '_');
    const skill = rawSkill && (!validSkillIds || validSkillIds.has(rawSkill)) ? rawSkill : null;
    const rawDiff = (parts[2] || 'professional').toLowerCase();
    const difficulty = VALID_DIFFICULTIES.has(rawDiff) ? rawDiff : 'professional';

    suggestions.push({
      id: `gm_suggest_${suggestions.length}_${key.slice(0, 24)}`,
      text: label,
      skill,
      difficulty,
      fromGm: true,
    });
    return '';
  }).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

  return { cleanedText, suggestions };
}
