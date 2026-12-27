import { useState } from 'react';
import { changeLocalProfile } from '../utils/localProfile';
import { isBackendConfigured } from '../utils/authApi';

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  setSandboxMode,
  userProfile,
  onOpenAccount,
  onLogout,
}) {
  const [localSandbox, setLocalSandbox] = useState(settings.sandboxMode);

  if (!isOpen) return null;

  // Pretend purchases, for work without a server.
  const addTurns = (turns) => changeLocalProfile((p) => ({ energy_balance: p.energy_balance + turns }));

  const handleSignOut = async () => {
    // The app's sign-out uploads pending progress and clears this device's slots,
    // so the next player to sign in cannot claim them.
    await onLogout();
    if (!isBackendConfigured) onClose();
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-lg border border-amber-500/30 bg-slate-900 p-6 shadow-2xl shadow-amber-500/10 relative text-left">
        
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-violet-500 via-amber-500 to-emerald-500 rounded-t-lg" />
        
        <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-2">
          <h2 className="text-2xl font-bold text-amber-400 font-serif tracking-wide">
            Settings & Account
          </h2>
          <button 
            aria-label="Close"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* --- SECTION 1: SECURE ACCOUNT / DATABASE MODE --- */}
        {onOpenAccount && <button type="button" className="quest-quick-launch"
          onClick={() => onOpenAccount({ section: 'subscriptions' })}>Account / Subscription Plans →</button>}
        <div className="mb-6">
          <h3 className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-3">
            Secure Serverless Account
          </h3>

          {userProfile ? (
            /* Logged In Info */
            <div className="p-4 rounded-lg bg-slate-950 border border-slate-850/80 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest block font-bold">Email Address</span>
                  <span className="text-sm font-semibold text-slate-200">{userProfile.email}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-4xs font-extrabold uppercase bg-emerald-500/10 text-emerald-450 border border-emerald-500/20">
                  Secure Sync
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-3">
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest block font-bold">Turn Balance</span>
                  <span className="text-lg font-extrabold text-amber-450">{userProfile.energy_balance} Turns</span>
                </div>
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest block font-bold">Subscription Tier</span>
                  <span className="text-sm font-bold text-slate-350 capitalize">
                    {userProfile.subscription_tier} 
                    {userProfile.subscription_status === 'active' && ' (Active)'}
                  </span>
                </div>
              </div>

              {!isBackendConfigured && (
                <div className="border-t border-dashed border-slate-900 pt-3 space-y-2">
                  <p className="text-4xs text-slate-500 uppercase tracking-widest font-bold">Simulation Controls</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => addTurns(200)}
                      className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-3xs font-semibold cursor-pointer border border-slate-800"
                    >
                      Buy 200 Turns ($1)
                    </button>
                    <button
                      onClick={() => addTurns(1500)}
                      className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-3xs font-semibold cursor-pointer border border-slate-800"
                    >
                      Buy 1500 Turns ($5)
                    </button>
                    <button
                      onClick={() => changeLocalProfile((p) => ({ subscription_tier: 'adventurer', subscription_status: 'active', energy_balance: p.energy_balance + 1500 }))}
                      className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-3xs font-semibold cursor-pointer border border-amber-500/20"
                    >
                      Subscribe Adventurer ($4.99/mo)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 gap-4">
                {isBackendConfigured && onOpenAccount && (
                  <button
                    type="button"
                    onClick={() => onOpenAccount({ section: 'overview' })}
                    className="text-xs text-slate-400 hover:text-rose-300 underline cursor-pointer"
                  >
                    Delete account
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded bg-rose-950/20 border border-rose-500/20 hover:bg-rose-950/50 hover:border-rose-500 text-rose-455 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-all"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            /* Cloud Sync Help Notice */
            <div className="p-4 rounded-lg bg-slate-950 border border-slate-850/80 space-y-3 text-center animate-fadeIn">
              <p className="text-xs text-slate-350 leading-relaxed">
                Sign in, choose a subscription, or manage your account without leaving your character.
              </p>
              <button
                type="button"
                onClick={() => onOpenAccount({ section: 'subscriptions' })}
                className="w-full py-1.5 rounded bg-slate-900 border border-slate-850/80 text-slate-300 font-bold text-3xs uppercase tracking-wider hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
              >
                Sign In / Choose a Plan
              </button>
            </div>
          )}
        </div>

        {/* --- SECTION 2: SANDBOX PLAYGROUND TOGGLE --- */}
        <div className="mb-6 p-4 rounded-lg bg-slate-950 border border-slate-850/80 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-amber-300 text-xs">Sandbox Playground Mode</h3>
            <p className="text-3xs text-slate-500 mt-1">Play instantly with keyless local mock narratives, bypassing the proxy and balance checks.</p>
          </div>
          <button
            onClick={() => {
              const val = !localSandbox;
              setLocalSandbox(val);
              setSandboxMode(val);
            }}
            className={`w-14 h-7 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
              localSandbox ? 'bg-amber-500' : 'bg-slate-700'
            }`}
          >
            <div className={`w-5 h-5 rounded-full bg-slate-950 shadow-md transform transition-transform duration-200 ${
              localSandbox ? 'translate-x-7' : 'translate-x-0'
            }`} />
          </button>
        </div>

        {/* --- SECTION 3: SYSTEM LOGO --- */}
        <div className="border-t border-slate-850 pt-4 mb-4 text-center">
          <span className="text-5xs text-slate-655 uppercase tracking-widest font-semibold font-serif">Shattered Saga Web Engine v1.0.0</span>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-slate-800 rounded text-slate-300 hover:text-white uppercase tracking-wider transition-all cursor-pointer active:scale-95"
          >
            Close Settings
          </button>
        </div>
      </div>
    </div>
  );
}
