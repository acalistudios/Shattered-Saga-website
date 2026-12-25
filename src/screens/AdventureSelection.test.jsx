import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AdventureSelection from './AdventureSelection';

// An adventure ends on this map, so a reward the player must choose has to be
// offered here and not only on the hero sheet of some later adventure.
describe('a story reward waiting for a choice', () => {
  const render = (attributes, choices) => renderToStaticMarkup(<AdventureSelection character={{
    name: 'Map QA', element: 'fire', stats: { level: 1, hp: 20, maxHp: 20, fatigue: 10, maxFatigue: 15 },
    inventory: [], attributes, skills: {}, progression: { pendingRewardChoices: choices },
  }} />);
  const choice = { adventureId: 'a', rewardId: 'saintly_conviction', name: 'Saintly Conviction', attributeOptions: ['charisma', 'willpower'], itemOptions: ['Old Bell'], cap: 5 };

  it('is offered on the map', () => {
    const html = render({ charisma: 2, willpower: 2 }, [choice]);
    for (const text of ['Saintly Conviction', '+1 charisma', '+1 willpower', 'Claim Old Bell']) expect(html).toContain(text);
  });
  it('shows an attribute already at its limit', () => {
    expect(render({ charisma: 5, willpower: 2 }, [choice])).toContain('charisma at maximum');
  });
  it('shows nothing when there is none', () => {
    expect(render({}, [])).not.toContain('Pending Story Rewards');
  });
});

describe('exhausted map recovery access', () => {
  it.each([{ hp: 1, fatigue: 10 }, { hp: 20, fatigue: -3 }])('keeps unlocked region accessible at %j', stats => {
    const html = renderToStaticMarkup(<AdventureSelection character={{
      name: 'Map QA', element: 'fire', stats: { level: 1, maxHp: 20, maxFatigue: 15, ...stats },
      inventory: [], attributes: {}, skills: {},
    }} />);
    expect(html).toContain('Enter Region Map');
    expect(html).not.toContain('Rest Required');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Road Patrol/);
  });
});
