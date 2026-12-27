/**
 * Where the story panel should rest after new text arrives. Normally the end;
 * but when the newest reply is taller than what fits, its first line, so the
 * player never has to scroll back up to read it (on phones that was every turn).
 */
export const storyScrollTop = ({ panelHeight, contentHeight, replyTop }) => {
  const end = Math.max(0, contentHeight - panelHeight);
  return replyTop == null ? end : Math.max(0, Math.min(end, replyTop - 12));
};

/**
 * Index of the message to start reading from: the first reply added since the
 * last look, or the latest message when a saved story is opened. Null while the
 * player's own message is the newest.
 */
export const firstUnread = (history, seenCount) => {
  const last = history.length - 1;
  if (last < 0 || history[last].role === 'user') return null;
  if (seenCount === null || seenCount > last) return last;
  const fresh = history.findIndex((m, i) => i >= seenCount && m.role !== 'user');
  return fresh === -1 ? last : fresh;
};
