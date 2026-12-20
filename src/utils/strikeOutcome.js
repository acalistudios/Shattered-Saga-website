// Only called with engine-generated notices, never player or model text.
export function strikeLeftFoeAlive(notice) {
  const last = [...notice.matchAll(/Enemy HP is now (\d+)\//gi)].at(-1);
  return Number(last?.[1]) > 0 && !notice.includes('[combat_end]');
}
