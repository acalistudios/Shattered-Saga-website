import { describe, it, expect } from 'vitest';
import { storyScrollTop, firstUnread } from './storyScroll';

const said = (...roles) => roles.map((role) => ({ role }));
describe('reading the newest reply', () => {
  it('rests at the end when the reply fits, at its first line when it does not', () => {
    expect(storyScrollTop({ panelHeight: 384, contentHeight: 1000, replyTop: 700 })).toBe(616);
    expect(storyScrollTop({ panelHeight: 384, contentHeight: 1000, replyTop: 300 })).toBe(288);
    expect(storyScrollTop({ panelHeight: 384, contentHeight: 1000, replyTop: null })).toBe(616);
    expect(storyScrollTop({ panelHeight: 384, contentHeight: 200, replyTop: 5 })).toBe(0);
  });
  it('starts from the first new reply, not a note added after it', () => {
    expect(firstUnread(said('model', 'user', 'model', 'model'), 1)).toBe(2);
    expect(firstUnread(said('model', 'user', 'model', 'model'), 3)).toBe(3);
  });
  it('opens a saved story at its last message and stays at the end for the player\'s own', () => {
    expect(firstUnread(said('model', 'user', 'model'), null)).toBe(2);
    expect(firstUnread(said('model', 'user'), 1)).toBeNull();
    expect(firstUnread([], null)).toBeNull();
  });
});
