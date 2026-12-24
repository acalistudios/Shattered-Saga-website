import { useState } from 'react';
import { deleteAccount } from '../utils/authApi';
import storage from '../utils/storage';

/** Permanent account deletion. Typing the email is the confirmation. */
export default function DeleteAccount({ email, hasSubscription }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const matches = typed.trim().toLowerCase() === String(email || '').toLowerCase();

  const submit = async (e) => {
    e.preventDefault();
    if (!matches || busy) return;
    setBusy(true);
    setError('');
    try {
      await deleteAccount(typed.trim());
    } catch (err) {
      setError(err.message || 'Your account was not deleted. Please try again.');
      setBusy(false);
      return;
    }
    // Let pending writes finish, clear, then restart without a React update, so
    // nothing still in memory is written back for the next player to find.
    await storage.settle(); // a write still in flight would land after the clear
    storage.clearAll();
    window.location.replace('/?account_deleted=1');
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="mt-3 w-full py-2 text-3xs text-slate-400 hover:text-rose-300 underline cursor-pointer">
        Delete account
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="mt-4 p-4 rounded border border-rose-500/40 bg-rose-950/20 text-left space-y-3" aria-label="Delete account">
      <p className="text-xs font-bold text-rose-300">Delete your account for good?</p>
      <p className="text-xs text-slate-300 leading-relaxed">
        This erases your characters, cloud saves, turns, gems and sign-ins, and clears this device. It cannot be undone.
        {hasSubscription && ' If your subscription renews, cancel the renewal first. Any paid time left is lost.'}
      </p>
      <label className="block text-xs text-slate-300">
        Type {email} to confirm
        <input type="email" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" disabled={busy}
          className="mt-1 w-full px-3 py-2 rounded bg-slate-950 border border-slate-700 text-slate-100 text-sm" />
      </label>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => { setOpen(false); setTyped(''); setError(''); }}
          className="px-3 py-2 rounded border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer">Keep my account</button>
        <button type="submit" disabled={!matches || busy}
          className="px-3 py-2 rounded bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
          {busy ? 'Deleting...' : 'Delete forever'}
        </button>
      </div>
    </form>
  );
}
