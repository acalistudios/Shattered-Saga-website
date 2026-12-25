// What the GM reads back of its own replies, and what it copies from them.
//
// The engine adds notes to each stored reply ("[Combat: Enemy is attacking! ...]").
// Sent back as the GM's own words, they taught it to write the note instead of the
// real tag: in the 2026-12-25 playtest a foe "attacked" twice and nothing happened.

const NOTE = '(?:Quest Added|Quest Completed|Item Added|Item Removed|Gold Gained|Gold Lost|Currency Adjusted|Objective Recorded|Ending Recorded|Combat|Elemental Ability Unlocked|Elemental Ability Used|Supply Depot|Pack Dropped|Pack Recovered)';
const NOTE_RE = new RegExp(`\\s*\\[${NOTE}\\s*:[^\\]]*\\]`, 'gi');
const ATTACK_NOTE_RE = /\s*\[Combat:\s*Enemy is attacking[^\]]*\]/gi;
const ATTACK_TAG_RE = /\[enemy_attack:\s*([^|\]]+)\|[^\]]*\]/gi;
// "[<another alphabet>: action | skill | difficulty]": the GM once wrote the word "suggest" in Hindi.
const FOREIGN_SUGGEST_RE = /\[[^\][:|]*[^ -~\s][^\][:|]*:\s*([^|\][]+\|[^|\][]+\|\s*(?:novice|professional|veteran|legendary|mythic)\s*)\]/gi;
const DEFENSE_RE = /^\*You brace yourself|^\*.+ thrashes against the net/;

/**
 * The history as the GM should see it: its replies hold its own prose and the
 * attack tags it really wrote; engine notes and dice results move to the next
 * player message, where the other engine notes already are.
 */
export function historyForGm(history) {
  const out = [];
  let notes = [];
  for (const { role, content, attackTags } of history || []) {
    const text = String(content || '');
    if (role !== 'model') {
      out.push({ role, content: [...notes, text].join('\n\n') });
      notes = [];
      continue;
    }
    if (DEFENSE_RE.test(text)) { notes.push(text); continue; }
    let own = attackTags?.length ? text.replace(ATTACK_NOTE_RE, () => `\n\n${attackTags.join('\n')}`) : text.replace(ATTACK_NOTE_RE, '');
    own = own.replace(FOREIGN_SUGGEST_RE, ''); // or it copies its own slip
    own = own.replace(NOTE_RE, (note) => { notes.push(note.trim()); return ''; }).trim();
    if (own) out.push({ role, content: own });
  }
  // Notes after the last player message have no later message to sit in.
  if (notes.length) out.push({ role: 'user', content: notes.join('\n\n') });
  return out;
}

/**
 * The actions the GM suggested in its latest reply. They are kept with the reply,
 * so a reload does not swap them for the room's stock choices, which can name
 * things the player has not met yet.
 */
export function latestSuggestions(history) {
  for (let i = (history || []).length - 1; i >= 0; i--) {
    if (history[i].role === 'user') return [];
    if (history[i].suggestions) return history[i].suggestions;
  }
  return [];
}

/**
 * A reminder for the GM when a fight has gone two replies with nobody attacking.
 * A bout won by showmanship ended in the story, but the GM forgot [combat_end]
 * and the player stayed locked in a fight with a friend (2026-12-25 playtest).
 * The GM still decides; the engine only asks.
 */
export function quietFightNote(history, foe) {
  if (!foe?.name || !(foe.hp > 0)) return '';
  let quiet = 0;
  for (let i = (history || []).length - 1; i >= 0; i--) {
    const { role, content, attackTags } = history[i];
    const text = String(content || '');
    if (role === 'model' ? attackTags?.length || DEFENSE_RE.test(text) : /\[Combat Action:/.test(text)) break;
    if (role === 'model') quiet++;
  }
  if (quiet < 2) return '';
  return ` NOTE: nobody has attacked for ${quiet} replies, yet the engine still has the player locked in a fight with ${foe.name}. If that fight or bout is over (won, yielded, called off, or made peace), emit [combat_end] in this reply. If it is not, have ${foe.name} act.`;
}

const sameName = (a, b) => String(a || '').trim().toLowerCase().replace(/^the\s+/, '') === String(b || '').trim().toLowerCase().replace(/^the\s+/, '');

/**
 * Clean a raw GM reply before its tags are read. A copied engine note is carried
 * out as the tag it stands for, then removed. `slain` is a foe the player's action
 * just killed: tags that would have it attack or start a fight again are dropped.
 * Returns { text, attackTags }.
 */
export function tidyGmReply(raw, { history = [], foe = null, slain = null } = {}) {
  let text = String(raw || '').replace(FOREIGN_SUGGEST_RE, '[suggest: $1]');
  const extra = [];
  const has = (re) => text.search(re) !== -1;
  if (foe?.hp > 0 && !slain && has(/\[Combat:\s*Enemy is attacking/i) && !has(/\[enemy_attack:/i)) {
    const earlier = history.flatMap((m) => m.attackTags || []).filter((t) => sameName(t.match(/\[enemy_attack:\s*([^|\]]+)/i)?.[1], foe.name));
    extra.push(earlier.at(-1) || `[enemy_attack: ${foe.name} | 2d6 | vs Dodge or Block | dmg 1d6 | blunt]`);
  }
  const carryOut = (label, tag) => {
    if (has(new RegExp(`\\[${tag}:`, 'i'))) return;
    for (const m of text.matchAll(new RegExp(`\\[${label}:\\s*([^\\]]+)\\]`, 'gi'))) {
      for (const value of m[1].split(',')) if (value.trim()) extra.push(`[${tag}: ${value.trim()}]`);
    }
  };
  carryOut('Item Removed', 'remove_item');
  carryOut('Objective Recorded', 'objective_complete');
  carryOut('Ending Recorded', 'ending_selected');
  text = text.replace(NOTE_RE, '');
  if (extra.length) text = `${text.trim()}\n\n${extra.join('\n')}`;
  if (slain) {
    text = text.replace(ATTACK_TAG_RE, (tag, name) => (sameName(name, slain) ? '' : tag))
      .replace(/\[combat_start(?::\s*([^\]]*))?\]/gi, (tag, name) => (!name?.trim() || sameName(name, slain) ? '' : tag));
  }
  return { text: text.trim(), attackTags: text.match(ATTACK_TAG_RE) || [] };
}
