// The pretend account used only when the app is built without an API address
// (VITE_API_URL), so the game can be worked on with no server. The live site
// never reads it: there, accounts and balances belong to the Worker.
import storage from './storage';

const NEW_PROFILE = { energy_balance: 100, subscription_tier: 'free', subscription_status: 'none' };
const keyFor = (email) => `local_profile_${email}`;
const announce = () => window.dispatchEvent(new Event('shattered_auth_update'));

/** Remembers who is playing on this device. A guest on the live site uses this too; it grants nothing. */
export function signInLocally(email, username) {
  storage.set('shattered_email', email);
  storage.set('shattered_username', username);
  announce();
}

/** The pretend account of whoever is signed in locally, or null. */
export function localProfile() {
  const email = storage.get('shattered_email');
  return email ? { ...NEW_PROFILE, ...storage.get(keyFor(email), {}), email } : null;
}

export function changeLocalProfile(change) {
  const profile = localProfile();
  if (!profile) return;
  storage.set(keyFor(profile.email), { ...profile, ...change(profile) });
  announce();
}
