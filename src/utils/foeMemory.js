// The engine owns enemy HP. When the GM ends a fight while the foe is still
// standing (it fled, or the GM closed the scene too soon), its wounds are kept
// here, so the same foe returns as hurt as it left instead of at full HP.
export const WOUND_HOURS = 8; // long enough to matter, short enough for a rest to heal

const norm = (s) => String(s || '').toLowerCase().trim();

export function rememberFoe(progression, { adventureId, foe, hours }) {
  if (!adventureId || !foe?.name || foe.isPlaceholder || !(foe.hp > 0)) return progression;
  const rest = (progression?.woundedFoes || []).filter(f => f.adventureId === adventureId && norm(f.name) !== norm(foe.name));
  return {
    ...progression,
    woundedFoes: [...rest, { adventureId, name: foe.name, hp: foe.hp, maxHp: foe.maxHp, hours }].slice(-12),
  };
}

export function forgetFoe(progression, { adventureId, name }) {
  const foes = progression?.woundedFoes || [];
  const left = foes.filter(f => !(f.adventureId === adventureId && norm(f.name) === norm(name)));
  return left.length === foes.length ? progression : { ...progression, woundedFoes: left };
}

/** HP the named foe should return with, never more than its current maximum. */
export function returningHp(progression, { adventureId, name, maxHp, hours }) {
  const foe = (progression?.woundedFoes || []).find(f => f.adventureId === adventureId && norm(f.name) === norm(name));
  if (!foe || hours - foe.hours >= WOUND_HOURS || hours < foe.hours) return maxHp;
  // Difficulty scaling may have moved the maximum; keep the damage dealt.
  return Math.max(1, Math.min(maxHp, maxHp - (foe.maxHp - foe.hp)));
}
