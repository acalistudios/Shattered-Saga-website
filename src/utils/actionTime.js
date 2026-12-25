// How long a rolled action takes on the game clock (Hans, 2026-12-25). Time used
// to follow the skill alone, so pulling one lever with Crafting took 30 minutes
// in the middle of an escape. Now the deed decides, and the engine, not the GM,
// reads it. Hours throughout.
export const TEN_SECONDS = 0.0028;
export const ONE_MINUTE = 0.0166;
export const FIVE_MINUTES = 0.0833;
export const TEN_MINUTES = 0.1667;

const LONG_RE = /\b(?:forg(?:e|es|ing)|smith(?:s|ing)?|craft(?:s|ing)?|build(?:s|ing)?|rebuild(?:s|ing)?|repair(?:s|ing)?|mend(?:s|ing)?|brew(?:s|ing)?|sew(?:s|ing)?|carv(?:e|es|ing)|assembl(?:e|es|ing)|construct(?:s|ing)?|reforg(?:e|es|ing)|restor(?:e|es|ing)|weld(?:s|ing)?|temper(?:s|ing)?)\b/i;
const CAREFUL_RE = /\b(?:search(?:es|ing)?|examin(?:e|es|ing)|inspect(?:s|ing)?|stud(?:y|ies|ying)|read(?:s|ing)?|decipher(?:s|ing)?|translat(?:e|es|ing)|pick(?:s|ing)?(?: \w+){0,3} locks?|disarm(?:s|ing)?|track(?:s|ing)?|forag(?:e|es|ing)|treat(?:s|ing)?|bandag(?:e|es|ing)|climb(?:s|ing)?|swim(?:s|ming)?|dig(?:s|ging)?|haul(?:s|ing)?|rig(?:s|ging)?|set(?:s|ting)?(?: \w+){0,3} traps?|perform(?:s|ing)?|sing(?:s|ing)?|play(?:s|ing)?)\b/i;
const QUICK_RE = /\b(?:pull|push|press|flip|throw|turn|twist|yank|slam|kick|grab|snatch|catch|cut|snap|jam|wedge|wrench|knock|shove|jump|leap|dive|duck|dodge|roll|drop|trip|hit|strike|smash|break|lever|switch|valve|crank|button|handle)(?:e?s|(?:[a-z]?ing))?\b/i;

const deed = (text) => String(text || '').replace(/"[^"]*"|“[^”]*”/g, ' ').replace(/\[[^\]]*\]/g, ' ');

/**
 * Hours for a check. `table` is the skill's normal cost, and is never exceeded.
 * `requested`: the GM called for this roll mid-scene, so it must stay short.
 */
export function actionTime(text, table, { requested = false, urgent = false } = {}) {
  const said = deed(text);
  let time;
  if (LONG_RE.test(said)) time = requested ? TEN_MINUTES : table; // real work the player chose keeps its full time
  else if (CAREFUL_RE.test(said)) time = requested ? FIVE_MINUTES : TEN_MINUTES;
  else if (QUICK_RE.test(said)) time = TEN_SECONDS;
  else time = requested ? ONE_MINUTE : TEN_MINUTES;
  if (urgent) time = Math.min(time, ONE_MINUTE);
  return Math.min(time, table);
}
