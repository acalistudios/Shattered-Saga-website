// Fatigue and spell points on walking into a place. Starting an adventure
// refills them. Going back to a finished place does not (Hans 2026-12-26): the
// hero has to rest there, or inns and camps would be pointless.
export function arrivalResources(stats, max, isFreeRoam) {
  const at = (key, top) => (isFreeRoam ? Math.min(stats?.[key] ?? top, top) : top);
  return {
    fatigue: at('fatigue', max.fatigue), maxFatigue: max.fatigue,
    arcaneSP: at('arcaneSP', max.arcane), maxArcaneSP: max.arcane,
    divineSP: at('divineSP', max.divine), maxDivineSP: max.divine,
  };
}
