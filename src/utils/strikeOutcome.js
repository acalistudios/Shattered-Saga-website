// Only called with engine-generated notices, never player or model text.
// True when the player struck at the foe, hit or miss, and it is still up. The
// GM cannot turn that into a victory: the engine owns enemy HP.
export function strikeLeftFoeAlive(notice) {
  if (notice.includes('[combat_end]')) return false;
  return /Enemy HP is now [1-9]|vs (?:Defense|Block|Dodge) Roll: /i.test(notice);
}
