// Better Auth backend client (Cloudflare Worker). Uses direct fetch + a stored
// bearer session token — no cross-origin cookies needed.
//
// Gated by VITE_API_URL: when unset, `isBackendConfigured` is false and the app
// keeps its existing (simulation/mock) auth so the deployed site is unaffected
// until the worker is live.
import storage from './storage';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isBackendConfigured = !!API_URL;

const TOKEN_KEY = 'sa_session_token';

export const getToken = () => storage.get(TOKEN_KEY) || null;
export const setToken = (t) => (t ? storage.set(TOKEN_KEY, t) : storage.remove(TOKEN_KEY));
export const clearToken = () => storage.remove(TOKEN_KEY);

export const SESSION_EXPIRED_EVENT = 'ss:auth-expired';
export const SESSION_EXPIRED_MESSAGE = 'Your session expired. Sign back in to continue right where you left off — your progress is safely saved locally.';

export function notifySessionExpired(source = 'api') {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { source } }));
  } catch {
    /* non-browser or restricted test env */
  }
}

function currentAppUrl(params = {}) {
  const url = new URL(window.location.href);
  url.search = '';
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) url.searchParams.set(key, value);
  });
  return url.toString();
}

async function post(path, body, useAuth = false) {
  const headers = { 'Content-Type': 'application/json' };
  const t = useAuth ? getToken() : null;
  if (useAuth && t) {
    headers['Authorization'] = `Bearer ${t}`;
  }
  let res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(body || {}),
  });
  // A stale bearer token must not hide a valid OAuth cookie session.
  if (useAuth && res.status === 401 && t) {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body || {}),
    });
    if (res.ok) clearToken();
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (useAuth && res.status === 401) {
      notifySessionExpired(path);
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

// The verification email's link returns here with ?email_verified=1.
const verifiedCallbackURL = () => `${window.location.origin}/?email_verified=1`;

export async function signUpEmail(email, password, name) {
  const data = await post('/api/auth/sign-up/email', {
    email,
    password,
    name: name || email.split('@')[0],
    callbackURL: verifiedCallbackURL(),
  });
  if (data.token) setToken(data.token);
  return data;
}

export async function signInEmail(email, password) {
  const data = await post('/api/auth/sign-in/email', { email, password });
  if (data.token) setToken(data.token);
  return data;
}

// Verifying the email unlocks the rest of the free sign-up turns.
export async function sendVerificationEmail(email) {
  return post('/api/auth/send-verification-email', { email, callbackURL: verifiedCallbackURL() }, true);
}

// Password reset. The emailed link goes through the Worker and lands back on
// this site with ?token=... (or ?error=INVALID_TOKEN when it has expired).
export async function requestPasswordReset(email) {
  return post('/api/auth/request-password-reset', {
    email,
    redirectTo: `${window.location.origin}/`,
  });
}

export async function resetPassword(token, newPassword) {
  return post('/api/auth/reset-password', { token, newPassword });
}

export async function signOut() {
  try {
    await post('/api/auth/sign-out', {}, true);
  } catch {
    /* ignore — clear the local token regardless */
  }
  clearToken();
}

// Social login. Better Auth's sign-in/social is a POST endpoint that RETURNS the
// provider authorization URL — navigating the browser straight at it produces a
// 404. So: POST first, then redirect to the url it hands back.
export async function socialLoginRedirect(provider, { clearExistingSession = true } = {}) {
  if (clearExistingSession) {
    await signOut();
  }
  const callbackURL = currentAppUrl({ auth_success: provider });
  const errorCallbackURL = currentAppUrl({ auth_provider: provider });
  const data = await post('/api/auth/sign-in/social', { provider, callbackURL, errorCallbackURL });
  if (!data?.url) {
    throw new Error(`Could not start ${provider} sign-in. Please try again.`);
  }
  window.location.href = data.url;
}

// Explicitly link a provider to the current signed-in account.
export async function linkSocialRedirect(provider) {
  const callbackURL = currentAppUrl({ auth_linked: provider });
  const errorCallbackURL = currentAppUrl({ auth_provider: provider, auth_flow: 'link' });
  const data = await post('/api/auth/link-social', { provider, callbackURL, errorCallbackURL }, true);
  if (!data?.url) {
    throw new Error(`Could not start ${provider} linking. Please try again.`);
  }
  window.location.href = data.url;
}

export async function reportAuthIssue({ error, email, message }) {
  return post('/api/support/auth-issue', {
    error,
    email,
    message,
    path: window.location.pathname,
    userAgent: navigator.userAgent,
  }, true);
}

// Metered completion via the Worker (Free/Premium tiers). BYOK does NOT use this.
// Returns the same shape as ai.js generateCompletion: { text, totalTokens, error }.
export async function generateViaBackend({ systemPrompt, history, premiumTurn = false, model, onChunk, adventureId }) {
  try {
    const data = await post('/api/complete', { systemPrompt, history, premiumTurn, model, adventureId }, true);
    if (onChunk && data.text) onChunk(data.text);
    return { text: data.text || '', totalTokens: data.totalTokens || 0, error: null, energy_remaining: data.energy_remaining };
  } catch (e) {
    return { text: '', totalTokens: 0, error: e.message || 'Backend completion failed.' };
  }
}

// Free "story so far" summary (Hans, 2026-11-27). The Worker writes it with its
// own fixed prompt and only when one is due (every few charged turns), so it
// never costs a turn; skipped=true means not due yet, keep the old summary.
export async function summarizeViaBackend({ history, adventureId }) {
  try {
    const data = await post('/api/summarize', { history, adventureId }, true);
    return { text: data.text || '', skipped: !!data.skipped, error: null };
  } catch (e) {
    return { text: '', skipped: false, error: e.message || 'Summary failed.' };
  }
}

// --- billing ---------------------------------------------------------------

/** Whether real payments are configured server-side (so the UI can hide buttons). */
export async function fetchBillingStatus() {
  if (!isBackendConfigured) return { enabled: false };
  try {
    const res = await fetch(`${API_URL}/api/billing/status`);
    if (!res.ok) return { enabled: false };
    return await res.json();
  } catch {
    return { enabled: false };
  }
}

/**
 * Start a Stripe Checkout session and send the browser to it. We pass the plan
 * or pack NAME only — the server resolves the actual price, so the amount can't
 * be tampered with here.
 */
export async function startCheckout({ plan, cycle, pack }) {
  const data = await post('/api/billing/checkout', { plan, cycle, pack }, true);
  if (!data?.url) throw new Error('Could not start checkout. Please try again.');
  window.location.href = data.url;
}

export async function cancelSubscription() {
  return post('/api/billing/cancel', {}, true);
}

/** Permanently delete the signed-in account. The Worker checks the typed email again. */
export async function deleteAccount(email) {
  return post('/api/account/delete', { email }, true);
}

// Current user's tier + energy (replaces the Supabase profile fetch).
export async function fetchMe() {
  const t = getToken();
  const headers = {};
  if (t) headers.Authorization = `Bearer ${t}`;
  let res = await fetch(`${API_URL}/api/me`, {
    headers,
    credentials: 'include',
  });
  // A stale password token must not hide a valid OAuth cookie session.
  if (res.status === 401 && t) {
    res = await fetch(`${API_URL}/api/me`, { credentials: 'include', headers: {} });
    if (res.ok) clearToken();
  }
  if (res.status === 401) {
    notifySessionExpired('me');
    return null;
  }
  if (!res.ok) throw new Error('Unable to verify your account right now. Please retry.');
  return res.json();
}

// Claim a rewarded-ad reward (+3 turns; the Worker sets the amount).
export async function claimAdReward() {
  return post('/api/ads/claim', {}, true);
}
