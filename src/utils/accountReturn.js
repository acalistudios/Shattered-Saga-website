import storage from './storage';

// Where the Account screen returns to after an OAuth or Stripe redirect.
// App.handleOpenAccount writes these just before the player can leave the
// page; they are read exactly once here, so a later sign-in from Splash can't
// "Back" into an old play screen or reopen an old section (grok-bot L1).
export function consumeAccountReturn() {
  const screen = storage.get('account_return_screen');
  const section = storage.get('account_return_section');
  storage.remove('account_return_screen');
  storage.remove('account_return_section');
  return { screen, section };
}

// A Google or Facebook sign-in that did not finish, in the player's words. The
// Worker's sign-in state lasts five minutes, so a slow password or two-step
// code ends in state_mismatch (seen on a real phone, 2026-12-30).
export function socialSignInProblem(error, provider, flow) {
  const name = { google: 'Google', facebook: 'Facebook' }[provider];
  const what = name ? `${name} ${flow === 'link' ? 'linking' : 'sign-in'}` : 'Sign-in';
  if (['state_mismatch', 'state_not_found', 'please_restart_the_process'].includes(error)) {
    return { message: `${what} took too long or was interrupted, so it was stopped to keep your account safe. Please try again.`, canRetry: true };
  }
  if (error === 'access_denied') return { message: `${what} was canceled. You can try again.`, canRetry: true };
  return { message: `${what} failed. Use Login Help to report this if retrying does not work. Error: ${error}.`, canRetry: false };
}

// Back from Account must never open a screen whose data isn't loaded: after
// an account switch the local slots are wiped, and PlayScreen dereferences
// character.stats (grok-bot S2).
export function safeBackScreen(prevScreen, character, activeAdventureId) {
  const hasCharacter = !!(character?.name && character?.stats);
  if (prevScreen === 'play') {
    if (hasCharacter && activeAdventureId) return 'play';
    return hasCharacter ? 'adventure_selection' : 'splash';
  }
  if (prevScreen === 'adventure_selection' && !hasCharacter) return 'splash';
  return prevScreen || 'splash';
}
