import { useState, useEffect, useRef } from 'react';
import AccountSignIn from '../components/AccountSignIn';
import DeleteAccount from '../components/DeleteAccount';
import { GEM_STORE_ITEMS } from '../data/gemStore';
import { rewardedAdsEnabled, showRewardedAd } from '../utils/ads';
import { BYOK_MODELS, DEFAULT_BYOK_MODELS, currentModel } from '../utils/ai';
import {
  startCheckout,
  cancelSubscription,
  fetchBillingStatus,
  isBackendConfigured,
  linkSocialRedirect,
  reportAuthIssue,
  claimAdReward,
} from '../utils/authApi';

export default function AccountScreen({
  onBack,
  onEmailPasswordAuth,
  onSocialLogin,
  profileStatus = 'guest',
  initialSection = 'overview',
  notice = null,
  onClearNotice,
  settings,
  setByokProvider,
  setByokModel,
  setByokKey,
  clearByokKeys,
  setEngineTier,
  setSandboxMode,
  onLogout,
  userProfile,
  fetchUserProfile,
  gems,
  initialAuthError = '',
  onBuyStoreItem,
  activeCharacterName = '',
}) {
  const [storeBusy, setStoreBusy] = useState(null);
  const [storeMessage, setStoreMessage] = useState(null);
  const handleBuyStoreItem = async (entry) => {
    if (!onBuyStoreItem) return;
    if (!window.confirm(`Buy ${entry.item} for ${entry.gems} gems? It goes into ${activeCharacterName || 'your character'}'s pack.`)) return;
    setStoreBusy(entry.id);
    setStoreMessage(await onBuyStoreItem(entry.id));
    setStoreBusy(null);
  };
  const [billingCycle, setBillingCycle] = useState('monthly');
  
  // BYOK States
  const [selectedProvider, setSelectedProvider] = useState(settings.byokProvider || 'gemini');
  const [selectedModel, setSelectedModel] = useState(currentModel(settings.byokModel) || DEFAULT_BYOK_MODELS.gemini);
  const [localKeys, setLocalKeys] = useState({
    gemini: settings.byokKeys?.gemini || '',
    openai: settings.byokKeys?.openai || '',
    anthropic: settings.byokKeys?.anthropic || '',
  });

  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState(null);
  
  const [purchaseLoading, setPurchaseLoading] = useState(null);
  const [purchaseSuccess, setPurchaseSuccess] = useState(null);
  // Whether Stripe is configured server-side. Purchase buttons stay visible but
  // explain themselves rather than silently doing nothing when it's off.
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [activeSection, setActiveSection] = useState(initialSection || 'overview');
  const [checkoutError, setCheckoutError] = useState('');
  const [authReportEmail, setAuthReportEmail] = useState(userProfile?.email || '');
  const [authReportMessage, setAuthReportMessage] = useState('');
  const [authReportError, setAuthReportError] = useState('');
  const [authReportStatus, setAuthReportStatus] = useState(null);
  const [linkingProvider, setLinkingProvider] = useState(null);

  useEffect(() => {
    setActiveSection(initialSection || 'overview');
  }, [initialSection]);

  // A new hero is sent here to pick a plan. On a phone the plans start below
  // the fold, so begin there; "Choose Free" is then on the first screen.
  const plansRef = useRef(null);
  useEffect(() => {
    if (initialSection === 'subscriptions' && window.innerWidth < 768) plansRef.current?.scrollIntoView({ block: 'start' });
  }, [initialSection]);

  useEffect(() => {
    if (initialAuthError) setAuthReportError(initialAuthError);
  }, [initialAuthError]);

  useEffect(() => {
    let cancelled = false;
    fetchBillingStatus().then((s) => {
      if (!cancelled) setBillingEnabled(!!s.enabled);
    });
    return () => { cancelled = true; };
  }, []);

  // Stripe redirects back with ?billing=success|cancelled. The entitlement is
  // granted by the webhook, not here — this only refreshes the displayed profile
  // (with a short retry, since the webhook may land a moment after the redirect).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get('billing');
    if (!outcome) return;
    window.history.replaceState(null, '', window.location.pathname);
    if (outcome === 'success') {
      setPurchaseSuccess('Payment received — applying it to your account…');
      let tries = 0;
      const poll = setInterval(() => {
        tries += 1;
        fetchUserProfile();
        if (tries >= 5) {
          clearInterval(poll);
          setPurchaseSuccess('Purchase complete. If your balance looks unchanged, refresh in a moment.');
          setTimeout(() => setPurchaseSuccess(null), 6000);
        }
      }, 2000);
      return () => clearInterval(poll);
    }
    if (outcome === 'cancelled') {
      setPurchaseSuccess(null);
    }
  }, [fetchUserProfile]);
  
  // Rewarded ad (Google Ad Manager, utils/ads.js). The Worker pays AD_REWARD_TURNS.
  const AD_REWARD_TURNS = 3;
  const [rewardedAdBusy, setRewardedAdBusy] = useState(false);

  const isSimulationMode = !isBackendConfigured;

  // Track key values in state when settings update
  useEffect(() => {
    if (settings.byokKeys) {
      setLocalKeys({
        gemini: settings.byokKeys.gemini || '',
        openai: settings.byokKeys.openai || '',
        anthropic: settings.byokKeys.anthropic || '',
      });
    }
    if (settings.byokProvider) setSelectedProvider(settings.byokProvider);
    if (settings.byokModel) setSelectedModel(settings.byokModel);
  }, [settings]);

  // Handle Provider-specific model defaults
  const handleProviderChange = (provider) => {
    setSelectedProvider(provider);
    setSelectedModel(DEFAULT_BYOK_MODELS[provider] || '');
  };

  const handleKeySave = () => {
    const keyVal = localKeys[selectedProvider]?.trim() || '';
    setByokProvider(selectedProvider);
    setByokModel(selectedModel);
    setByokKey(selectedProvider, keyVal);

    // Saving a key also ACTIVATES live BYOK play: switch the engine to BYOK and turn
    // off the offline Sandbox demo. Without this, the key is stored but never used.
    if (keyVal) {
      if (setEngineTier) setEngineTier('byok');
      if (setSandboxMode) setSandboxMode(false);
      setTestResult({ success: true, message: `${selectedProvider.toUpperCase()} key saved and activated. You are now playing LIVE with ${selectedModel} — Sandbox demo is off.` });
    } else {
      setTestResult({ success: false, message: `Enter an API key to play live. No key was saved for ${selectedProvider.toUpperCase()}.` });
    }
    setTimeout(() => setTestResult(null), 5000);
  };

  const handleClearByokKeys = () => {
    if (!window.confirm('Clear all BYOK API keys saved in this browser? This does not affect your Shattered Saga account.')) {
      return;
    }
    setLocalKeys({ gemini: '', openai: '', anthropic: '' });
    if (clearByokKeys) clearByokKeys();
    setTestResult({ success: true, message: 'Saved BYOK keys cleared from this browser.' });
    setTimeout(() => setTestResult(null), 5000);
  };

  // Enter offline Sandbox (demo) mode — no API calls, canned narration.
  const handleEnterSandbox = () => {
    if (setSandboxMode) setSandboxMode(true);
    setTestResult({ success: true, message: 'Sandbox (offline demo) mode is ON. Turn it off by saving a valid API key above.' });
    setTimeout(() => setTestResult(null), 5000);
  };

  // Resume live BYOK play using a previously-saved key (without re-entering it).
  const handleGoLive = () => {
    const activeProv = settings?.byokProvider || selectedProvider;
    const savedKey = (settings?.byokKeys?.[activeProv] || '').trim();
    if (!savedKey) {
      setTestResult({ success: false, message: 'No saved API key found. Enter a key above and press Save Settings to play live.' });
      setTimeout(() => setTestResult(null), 5000);
      return;
    }
    if (setEngineTier) setEngineTier('byok');
    if (setSandboxMode) setSandboxMode(false);
    setTestResult({ success: true, message: `Live play resumed with your saved ${activeProv.toUpperCase()} key. Sandbox demo is off.` });
    setTimeout(() => setTestResult(null), 5000);
  };

  // Current engine mode for display.
  const engineMode = settings?.sandboxMode
    ? 'sandbox'
    : (settings?.engineTier === 'byok' ? 'byok' : (settings?.engineTier || 'free'));

  const handleTestKey = async () => {
    const keyToTest = localKeys[selectedProvider]?.trim();
    if (!keyToTest) {
      setTestResult({ success: false, message: 'Please enter a key for the active provider first.' });
      return;
    }
    setTestingKey(true);
    setTestResult(null);
    try {
      let response;
      if (selectedProvider === 'gemini') {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_BYOK_MODELS.gemini}:generateContent?key=${keyToTest}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Hello' }] }]
            })
          }
        );
      } else if (selectedProvider === 'openai') {
        response = await fetch(
          'https://api.openai.com/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${keyToTest}`
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [{ role: 'user', content: 'Hello' }],
              max_tokens: 5
            })
          }
        );
      } else if (selectedProvider === 'anthropic') {
        response = await fetch(
          'https://api.anthropic.com/v1/messages',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': keyToTest,
              'anthropic-version': '2023-06-01',
              'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
              model: selectedModel || 'claude-haiku-5-5',
              messages: [{ role: 'user', content: 'Hello' }],
              max_tokens: 5
            })
          }
        );
      }
      
      if (response && response.ok) {
        setTestResult({ success: true, message: `API Key is valid! Direct connection to ${selectedProvider.toUpperCase()} successful.` });
      } else {
        const err = await response.json().catch(() => ({}));
        setTestResult({
          success: false,
          message: err.error?.message || `Failed with status code ${response ? response.status : 'unknown'}`
        });
      }
    } catch {
      setTestResult({ success: false, message: `Network error connecting to ${selectedProvider.toUpperCase()} API.` });
    } finally {
      setTestingKey(false);
    }
  };

  // Real Stripe Checkout. This used to be a setTimeout writing a localStorage
  // mock profile — which since the Better Auth migration granted nothing at all,
  // because the tier is read from D1. Entitlements are now applied server-side
  // from Stripe's signed webhook after payment actually succeeds.
  const handleUpgradeSubscription = async (tier) => {
    if (!billingEnabled) {
      alert('Payments are not available yet. Please check back soon.');
      return;
    }
    setPurchaseLoading(`sub_${tier}`);
    setPurchaseSuccess(null);
    setCheckoutError('');
    try {
      // Cookie OAuth and password sessions use the same fresh server profile.
      const profile = await fetchUserProfile();
      if (!profile) {
        setCheckoutError('Verify your account using Refresh Account or sign in below. Your selected plan is still here.');
        setPurchaseLoading(null);
        return;
      }
      // Redirects to Stripe; nothing after this runs on success.
      await startCheckout({ plan: tier, cycle: billingCycle });
    } catch (err) {
      setPurchaseLoading(null);
      setCheckoutError(err.message || 'Could not start checkout. Please try again.');
    }
  };

  // One-off packs (turn refills, gem bundles).
  const handleBuyPack = async (pack) => {
    if (!billingEnabled) {
      alert('Payments are not available yet. Please check back soon.');
      return;
    }
    setPurchaseLoading(pack);
    setPurchaseSuccess(null);
    setCheckoutError('');
    try {
      const profile = await fetchUserProfile();
      if (!profile) {
        setCheckoutError('Verify your account using Refresh Account or sign in below. Your purchase is still available here.');
        setPurchaseLoading(null);
        return;
      }
      await startCheckout({ pack });
    } catch (err) {
      setPurchaseLoading(null);
      setCheckoutError(err.message || 'Could not start checkout. Please try again.');
    }
  };

  // Video Ad Timer Effect
  const handleWatchRewardedAd = async () => {
    if (rewardedAdBusy) return;
    setRewardedAdBusy(true);
    try {
      const outcome = await showRewardedAd();
      if (outcome === 'closed') {
        alert('Watch the ad to the end to earn the reward.');
        return;
      }
      if (outcome !== 'granted') {
        alert('No ad is available right now. Please try again later.');
        return;
      }
      await claimAdReward();
      setPurchaseSuccess(`Thanks for watching! +${AD_REWARD_TURNS} turns added.`);
      fetchUserProfile();
      setTimeout(() => setPurchaseSuccess(null), 4000);
    } catch (err) {
      alert(err.message || 'Could not claim the ad reward. Please try again.');
    } finally {
      setRewardedAdBusy(false);
    }
  };

  const currentTier = userProfile?.subscription_tier || 'free';
  const currentTurns = userProfile?.energy_balance || 0;
  const showOverview = activeSection === 'overview';
  const showStore = activeSection === 'store';
  const showSubscriptions = activeSection === 'subscriptions';
  const showByok = activeSection === 'byok';
  const showSupport = activeSection === 'support';
  const linkedProviders = new Set(userProfile?.linked_providers || []);

  const switchSection = (section) => {
    setActiveSection(section);
    if (onClearNotice) onClearNotice();
  };

  const sectionButtonClass = (section) => (
    `flex-1 min-w-fit px-3.5 py-2 rounded border text-4xs font-extrabold uppercase tracking-wider whitespace-nowrap text-center transition-colors cursor-pointer ${
      activeSection === section
        ? 'bg-amber-500 text-slate-950 border-amber-400'
        : 'bg-slate-950 text-slate-400 border-slate-850 hover:text-slate-200 hover:border-amber-500/30'
    }`
  );

  const handleLinkProvider = async (provider) => {
    if (!userProfile) {
      setAuthReportStatus({ success: false, message: 'Sign in before linking Google or Facebook to this account.' });
      setActiveSection('support');
      return;
    }
    setLinkingProvider(provider);
    try {
      await linkSocialRedirect(provider);
    } catch (err) {
      setLinkingProvider(null);
      setAuthReportStatus({ success: false, message: err.message || `Could not link ${provider}.` });
    }
  };

  const handleSubmitAuthIssue = async (event) => {
    event.preventDefault();
    setAuthReportStatus(null);
    try {
      const data = await reportAuthIssue({
        error: authReportError || 'user_reported_login_issue',
        email: authReportEmail || userProfile?.email || '',
        message: authReportMessage,
      });
      setAuthReportStatus({
        success: true,
        message: `Login issue submitted. Reference ID: ${data.issueId}`,
      });
      setAuthReportMessage('');
    } catch (err) {
      setAuthReportStatus({
        success: false,
        message: err.message || 'Could not submit the login issue. Please try again.',
      });
    }
  };

  async function handleCancelRenewal() {
    if (!window.confirm('Cancel renewal? Any current paid access continues until the end of its billing period.')) return;
    setPurchaseLoading('cancel');
    try {
      await cancelSubscription();
      alert('Renewal canceled. Any current paid access continues through its billing period.');
      await fetchUserProfile?.();
    } catch (error) {
      alert(error.message || 'Cancellation failed. Please try again.');
    } finally { setPurchaseLoading(null); }
  }

  return (
    <div className="flex-1 flex flex-col justify-start p-6 max-w-5xl mx-auto w-full overflow-y-auto custom-scrollbar">
      
      {/* Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-4xs font-bold text-slate-400 hover:text-amber-400 cursor-pointer transition-colors"
          >
            ← Return
          </button>
          <div>
            <h1 className="font-extrabold text-amber-400 text-3xl font-serif tracking-wide">CHRONICLE ACCOUNT</h1>
            <p className="text-slate-400 mt-0.5 uppercase tracking-widest font-semibold text-3xs">
              Manage Credits, Subscriptions, and API Connections
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-3 py-1.5 rounded bg-slate-950 border border-slate-850 flex items-center gap-1.5 text-xs font-semibold">
            <span className="text-amber-450">💎 {gems}</span>
            <span className="text-slate-400 uppercase text-3xs font-bold">Gems</span>
          </div>
          {userProfile && (
            <div className="px-3 py-1.5 rounded bg-slate-950 border border-slate-850 flex items-center gap-1.5 text-xs font-semibold">
              <span className="text-emerald-450">⚡ {userProfile.energy_balance || 0}</span>
              <span className="text-slate-400 uppercase text-3xs font-bold">Turns</span>
            </div>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <button type="button" disabled={profileStatus === 'checking'} onClick={() => fetchUserProfile()}
          className="px-3 py-2 border border-slate-700 rounded text-amber-300 cursor-pointer disabled:opacity-50">
          {profileStatus === 'checking' ? 'Checking Account...' : 'Refresh Account'}
        </button>
        {checkoutError && <p role="alert" className="text-rose-300">{checkoutError}</p>}
        {profileStatus === 'error' && userProfile && <p role="alert" className="text-amber-300">Account refresh failed. Showing your last verified profile; refresh before making a purchase.</p>}
      </div>

      {notice && (
        <div className="mb-4 p-3 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold flex items-start justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={onClearNotice}
            className="text-amber-200/70 hover:text-amber-100 text-4xs font-black uppercase tracking-wider cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => switchSection('overview')} className={sectionButtonClass('overview')}>
          Overview
        </button>
        <button type="button" onClick={() => switchSection('store')} className={sectionButtonClass('store')}>
          Store
        </button>
        <button type="button" onClick={() => switchSection('subscriptions')} className={sectionButtonClass('subscriptions')}>
          Subscription
        </button>
        <button type="button" onClick={() => switchSection('byok')} className={sectionButtonClass('byok')}>
          BYOK
        </button>
        <button type="button" onClick={() => switchSection('support')} className={sectionButtonClass('support')}>
          Login Help
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Profile Card & API Config */}
        {/* On a phone the columns stack. The section the player asked for comes
            first; the profile card used to push it two screens down. */}
        <div className={`md:col-span-1 flex flex-col gap-6 ${showStore || showSubscriptions ? 'order-last md:order-none' : ''}`}>
          
          {/* Profile Overview Card */}
          <div className={`${showOverview ? '' : 'order-last md:order-none'} rounded-lg bg-slate-900 border border-slate-800/80 p-5 relative shadow-xl shadow-black/20 text-left`}>
            <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-violet-500 to-amber-500 rounded-t-lg" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Account Profile</h3>
            
            {userProfile ? (
              <div className="space-y-4">
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest font-bold block">User Email</span>
                  <span className="text-sm font-semibold text-slate-200">{userProfile.email}</span>
                </div>
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest font-bold block">Sync Status</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-4xs font-extrabold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-1">
                    🟢 {isSimulationMode ? 'Local Simulation' : 'Cloud Sync'}
                  </span>
                </div>
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest font-bold block">Account Status</span>
                  <span className="text-xs text-slate-350 capitalize font-medium">{currentTier} Tier</span>
                </div>
                <div>
                  <span className="text-4xs text-slate-500 uppercase tracking-widest font-bold block">Linked Sign-Ins</span>
                  <span className="text-xs text-slate-350 font-medium">
                    {(userProfile.linked_providers || []).map(p => ({ credential: 'Email and password', google: 'Google', facebook: 'Facebook' }[p] || p)).join(', ') || 'None linked'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400 mb-4">{profileStatus === 'checking' ? 'Checking your account...' : profileStatus === 'error' ? 'Your account could not be verified. Refresh to retry; this does not mean you have been signed out.' : 'You are using a local character without a verified online account.'}</p>
                {onEmailPasswordAuth && <AccountSignIn onEmailPasswordAuth={onEmailPasswordAuth} onSocialLogin={onSocialLogin} />}
              </div>
            )}

            {userProfile && onLogout && (
              <button
                onClick={() => {
                  if (window.confirm('Log out of this account? Synced characters stay in your account, and this device\'s copy is cleared.')) {
                    onLogout();
                    if (onBack) onBack();
                  }
                }}
                className="mt-4 w-full py-2 rounded bg-slate-950 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 font-bold text-3xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                ⎋ Log Out
              </button>
            )}
            {userProfile && isBackendConfigured && (
              <DeleteAccount email={userProfile.email} hasSubscription={userProfile.subscription_tier !== 'free'} />
            )}
          </div>

          {showSupport && (
          <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-5 relative shadow-xl shadow-black/20 text-left">
            <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-sky-500 to-amber-500 rounded-t-lg" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Sign-In Recovery</h3>
            <p className="text-4xs text-slate-500 leading-relaxed mb-4">
              Shared computers are supported. Use Log Out before another player signs in. Use the buttons below only when you want to attach Google or Facebook to the current account.
            </p>

            <div className="space-y-2">
              {['google', 'facebook'].map((provider) => {
                const linked = linkedProviders.has(provider);
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => handleLinkProvider(provider)}
                    disabled={!userProfile || linked || linkingProvider !== null}
                    className={`w-full py-2 rounded border text-4xs font-extrabold uppercase tracking-wider transition-colors ${
                      linked
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-350 cursor-default'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-amber-300 hover:border-amber-500/35 cursor-pointer'
                    }`}
                  >
                    {linked ? `${provider} linked` : linkingProvider === provider ? `Linking ${provider}...` : `Link ${provider}`}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {showByok && (
          <>
          {/* Multi-Provider BYOK Settings Card */}
          <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-5 relative shadow-xl shadow-black/20 text-left">
            <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-amber-500 to-emerald-500 rounded-t-lg" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">BYOK Connection</h3>
            <p className="text-4xs text-slate-500 leading-relaxed mb-4">
              Bring your own API keys. Keys are saved only in this browser, never synced to your Shattered Saga account, and erased when you sign out.
            </p>

            <div className="space-y-4">
              {/* Provider Selection */}
              <div>
                <label className="block text-5xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Select Provider
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['gemini', 'openai', 'anthropic'].map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => handleProviderChange(prov)}
                      className={`py-1 rounded text-5xs font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                        selectedProvider === prov
                          ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-extrabold'
                          : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-350'
                      }`}
                    >
                      {prov}
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Selection */}
              <div>
                <label className="block text-5xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Active Model
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-850 text-slate-200 text-4xs font-bold focus:outline-none focus:border-amber-500/50 cursor-pointer"
                >
                  {(BYOK_MODELS[selectedProvider] || []).map(m => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>

              {/* API Key Input */}
              <div>
                <label className="block text-5xs font-bold text-amber-400 uppercase tracking-wider mb-1.5">
                  {selectedProvider.toUpperCase()} API Key
                </label>
                <input
                  type="password"
                  value={localKeys[selectedProvider] || ''}
                  onChange={(e) => setLocalKeys({ ...localKeys, [selectedProvider]: e.target.value })}
                  placeholder={
                    selectedProvider === 'gemini' ? 'AIzaSy...' :
                    selectedProvider === 'openai' ? 'sk-proj-...' : 'sk-ant-...'
                  }
                  className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-850 text-slate-100 placeholder-slate-700 focus:outline-none focus:border-amber-500/60 text-xs font-mono"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleKeySave}
                  className="flex-1 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-3xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Save settings
                </button>
                <button
                  onClick={handleTestKey}
                  disabled={testingKey}
                  className="flex-1 py-1.5 rounded bg-slate-950 hover:bg-slate-850 text-slate-300 font-bold text-3xs uppercase border border-slate-800 tracking-wider transition-colors cursor-pointer disabled:opacity-40"
                >
                  {testingKey ? 'Testing...' : 'Test API'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleClearByokKeys}
                className="w-full py-1.5 rounded bg-slate-950 hover:bg-rose-950/35 text-slate-400 hover:text-rose-300 font-bold text-3xs uppercase border border-slate-800 hover:border-rose-500/35 tracking-wider transition-colors cursor-pointer"
              >
                Clear saved BYOK keys on this device
              </button>

              <div className="p-2.5 rounded bg-slate-950 border border-slate-850 text-5xs text-slate-450 leading-relaxed">
                Local-only storage protects other account users and avoids server-side retention of provider secrets. Enter the key again on each new device.
              </div>

              {selectedProvider === 'gemini' && (
                <div className="pt-0.5">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-5xs text-slate-400 hover:text-amber-400 font-bold uppercase tracking-wider transition-colors"
                  >
                    Get free Gemini Key ↗
                  </a>
                </div>
              )}

              {testResult && (
                <div className={`p-2.5 rounded text-4xs font-medium border leading-relaxed ${
                  testResult.success
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/5 border-rose-500/20 text-rose-450'
                }`}>
                  {testResult.message}
                </div>
              )}
            </div>
          </div>

          {/* Engine Mode Card — shows/controls whether the game plays LIVE or in the offline Sandbox demo */}
          <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-5 relative shadow-xl shadow-black/20 text-left">
            <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-emerald-500 to-violet-500 rounded-t-lg" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Engine Mode</h3>

            <div className="flex items-center justify-between mb-3">
              <span className="text-4xs text-slate-500 uppercase tracking-widest font-bold">Currently</span>
              {engineMode === 'sandbox' ? (
                <span className="px-2 py-0.5 rounded text-4xs font-extrabold uppercase bg-orange-500/10 text-orange-400 border border-orange-500/25">
                  🟠 Sandbox · Offline Demo
                </span>
              ) : engineMode === 'byok' ? (
                <span className="px-2 py-0.5 rounded text-4xs font-extrabold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  🟢 Live · BYOK
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-4xs font-extrabold uppercase bg-violet-500/10 text-violet-300 border border-violet-500/25">
                  🟣 {engineMode}
                </span>
              )}
            </div>

            <p className="text-4xs text-slate-500 leading-relaxed mb-4">
              {engineMode === 'sandbox'
                ? 'Sandbox uses canned offline narration and never calls an API. Save a valid API key above to play for real.'
                : 'Live play sends your turns to your configured provider. Switch to Sandbox any time to test offline.'}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleGoLive}
                disabled={engineMode === 'byok'}
                className="py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-3xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                ▶ Play Live
              </button>
              <button
                onClick={handleEnterSandbox}
                disabled={engineMode === 'sandbox'}
                className="py-1.5 rounded bg-slate-950 hover:bg-slate-850 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 font-bold text-3xs uppercase border border-slate-800 tracking-wider transition-colors cursor-pointer"
              >
                ◼ Sandbox
              </button>
            </div>
          </div>
          </>
          )}

        </div>

        {/* Right Columns: Subscription Tiers & Store */}
        <div className="md:col-span-2 space-y-6 text-left">
          {(showOverview || showStore) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-900 border border-amber-500/25 p-4">
                <span className="block text-5xs text-slate-500 uppercase tracking-widest font-bold">Chronicle Gems</span>
                <span className="block mt-1 text-2xl text-amber-400 font-black">{gems || 0}</span>
                <span className="block mt-1 text-5xs text-slate-450 uppercase tracking-wider">Character slots and special unlocks</span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-emerald-500/20 p-4">
                <span className="block text-5xs text-slate-500 uppercase tracking-widest font-bold">Turns</span>
                <span className="block mt-1 text-2xl text-emerald-400 font-black">{currentTurns}</span>
                <span className="block mt-1 text-5xs text-slate-450 uppercase tracking-wider">Chronicler 1 · Loremaster 8 per action</span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-violet-500/20 p-4">
                <span className="block text-5xs text-slate-500 uppercase tracking-widest font-bold">Current Plan</span>
                <span className="block mt-2 text-sm text-violet-300 font-black capitalize">{currentTier}</span>
                <span className="block mt-2 text-5xs text-slate-450 uppercase tracking-wider">Subscription entitlement</span>
              </div>
            </div>
          )}
          
          {purchaseSuccess && (
            <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold animate-pulse">
              🎉 {purchaseSuccess}
            </div>
          )}

          {showOverview && (
            <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-5 text-left">
              <h2 className="text-sm font-bold text-slate-300 uppercase tracking-widest mb-2">Account summary</h2>
              <p className="text-xs text-slate-450 leading-relaxed">
                Gems are stored on your account and are used for persistent unlocks like extra character slots.
                Turns pay for your Game Master: The Chronicler uses 1 per action, The Loremaster 8. Use the Store tab when you need more of either balance.
              </p>
            </div>
          )}

          {showSupport && (
            <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-5 text-left">
              <h2 className="text-sm font-bold text-slate-300 uppercase tracking-widest mb-2">Report a login issue</h2>
              <p className="text-xs text-slate-450 leading-relaxed mb-4">
                Submit the error code and a short description. This creates a support record with account-safe diagnostics only.
              </p>
              <form onSubmit={handleSubmitAuthIssue} className="space-y-3">
                <div>
                  <label className="block text-5xs font-bold text-slate-400 uppercase tracking-wider mb-1">Contact email</label>
                  <input
                    type="email"
                    value={authReportEmail}
                    onChange={(e) => setAuthReportEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-5xs font-bold text-slate-400 uppercase tracking-wider mb-1">Error code</label>
                  <input
                    value={authReportError}
                    onChange={(e) => setAuthReportError(e.target.value)}
                    placeholder="account_not_linked"
                    className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-5xs font-bold text-slate-400 uppercase tracking-wider mb-1">What happened?</label>
                  <textarea
                    value={authReportMessage}
                    onChange={(e) => setAuthReportMessage(e.target.value)}
                    placeholder="Example: I tried Google sign-in on a shared computer and expected to switch accounts."
                    rows={4}
                    className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50 resize-none"
                  />
                </div>
                {authReportStatus && (
                  <div className={`p-3 rounded border text-xs font-semibold ${
                    authReportStatus.success
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-350'
                      : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  }`}>
                    {authReportStatus.message}
                  </div>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-4xs uppercase tracking-widest cursor-pointer"
                >
                  Submit Issue
                </button>
              </form>
            </div>
          )}

          {/* Subscriptions section */}
          {showSubscriptions && (
          <div ref={plansRef}>
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Subscription plans</h2>
            {['supporter', 'adventurer', 'legend'].includes(currentTier) && (
              <button type="button" className="quest-quick-launch" onClick={() => {
                setEngineTier(currentTier === 'supporter' ? 'byok' : 'premium');
                setSandboxMode(false);
                if (currentTier === 'supporter' && !Object.values(settings.byokKeys || {}).some(Boolean)) {
                  setActiveSection('byok');
                } else {
                  onBack();
                }
              }}>Continue with {currentTier} plan →</button>
            )}
            {currentTier === 'free' && (
              <button onClick={handleCancelRenewal} disabled={purchaseLoading !== null} className="text-xs text-slate-400 underline mb-4">
                Cancel renewal of an existing subscription
              </button>
            )}
            
            {/* Billing cycle toggle */}
            <div className="flex items-center justify-between mb-4 bg-slate-900 border border-slate-800/80 p-3 rounded-lg">
              <div>
                <span className="text-xs font-bold text-slate-200 block uppercase tracking-wide">Billing frequency</span>
                <span className="text-5xs text-slate-450 block uppercase mt-0.5">Commit yearly to save up to 33% on credits</span>
              </div>
              <div className="flex bg-slate-950 p-0.5 rounded border border-slate-850">
                <button
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3 py-1 rounded text-5xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-3 py-1 rounded text-5xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    billingCycle === 'yearly'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Yearly (Save)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Tier 1: Free */}
              <div className={`rounded-lg p-4 border flex flex-col justify-between ${
                currentTier === 'free'
                  ? 'bg-slate-900 border-slate-700 shadow shadow-slate-900'
                  : 'bg-slate-905/30 border-slate-900/60 opacity-60 hover:opacity-100'
              }`}>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Free Tier</h4>
                    <span className="text-4xs font-extrabold uppercase bg-slate-950 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                      $0
                    </span>
                  </div>
                  <p className="text-4xs text-slate-450 leading-relaxed mb-3">
                    Play with either Game Master using your turn balance. Supported by banner ads on the side panels.
                  </p>
                  <ul className="text-5xs text-slate-400 space-y-1 mb-4">
                    <li>• The Chronicler: 1 turn per action · The Loremaster: 8</li>
                    <li>• Top up anytime with turn packs from the Store</li>
                    <li>• 10 turns at sign-up, +65 once your email is verified (75 total)</li>
                    {rewardedAdsEnabled && <li>• Rewarded ad refills (+3 turns each, up to 10 a day)</li>}
                  </ul>
                </div>
                {currentTier === 'free' ? (
                  <button type="button" className="quest-quick-launch" onClick={async () => {
                    if (isBackendConfigured && !await fetchUserProfile()) {
                      setCheckoutError('Sign in here to use Free play, or refresh your account if you have already signed in.');
                      return;
                    }
                    setEngineTier('free');
                    setSandboxMode(false);
                    onBack();
                  }}>Choose Free & Continue</button>
                ) : (
                  <button 
                    onClick={handleCancelRenewal}
                    disabled={purchaseLoading !== null}
                    className="w-full py-1 rounded bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-800 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Cancel Renewal
                  </button>
                )}
              </div>

              {/* Tier 2: Supporter BYOK */}
              <div className={`rounded-lg p-4 border flex flex-col justify-between relative overflow-hidden ${
                currentTier === 'supporter'
                  ? 'bg-slate-900 border-amber-500/50 shadow shadow-amber-500/10'
                  : 'bg-slate-905/30 border-slate-900/60 opacity-85 hover:opacity-100 hover:border-slate-800/80'
              }`}>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-serif">BYOK Supporter</h4>
                    <span className="text-4xs font-extrabold uppercase bg-amber-950/40 border border-amber-500/25 text-amber-450 px-1.5 py-0.5 rounded animate-pulse">
                      {billingCycle === 'monthly' ? '$1.00/mo' : '$9.99/yr'}
                    </span>
                  </div>
                  <p className="text-4xs text-slate-450 leading-relaxed mb-3">
                    Unlock the <strong>BYOK Sandbox Connection</strong>. Bring your own API keys for unlimited plays with zero side-panel ads.
                  </p>
                  <ul className="text-5xs text-slate-400 space-y-1 mb-4">
                    <li>• Configure Gemini, OpenAI, or Anthropic custom models</li>
                    <li>• Expanded 25-turn narrative history buffer</li>
                    <li>• 100% ad-free exploration gameplay</li>
                  </ul>
                </div>
                {currentTier === 'supporter' ? (
                  <div className="w-full text-center py-1 bg-amber-500/10 rounded border border-amber-500/20 text-4xs font-bold text-amber-400 uppercase tracking-wider">
                    Your Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgradeSubscription('supporter', billingCycle === 'monthly' ? 1 : 9.99)}
                    disabled={purchaseLoading !== null}
                    className="w-full py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-all hover:scale-101"
                  >
                    {purchaseLoading === 'sub_supporter' ? 'Upgrading...' : `Subscribe (${billingCycle === 'monthly' ? '$1.00/mo' : '$9.99/yr'})`}
                  </button>
                )}
              </div>

              {/* Tier 3: Heroic Adventurer */}
              <div className={`rounded-lg p-4 border flex flex-col justify-between ${
                currentTier === 'adventurer'
                  ? 'bg-slate-900 border-violet-500/50 shadow shadow-violet-500/10'
                  : 'bg-slate-905/30 border-slate-900/60 opacity-60 hover:opacity-100 hover:border-slate-800/80'
              }`}>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-violet-400 font-serif">Heroic Adventurer</h4>
                    <span className="text-4xs font-extrabold uppercase bg-violet-950/40 border border-violet-500/25 text-violet-450 px-1.5 py-0.5 rounded">
                      {billingCycle === 'monthly' ? '$4.99/mo' : '$39.99/yr'}
                    </span>
                  </div>
                  <p className="text-4xs text-slate-450 leading-relaxed mb-3">
                    A monthly bundle of turns for The Loremaster, plus ad-free play with The Chronicler.
                  </p>
                  <ul className="text-5xs text-slate-400 space-y-1 mb-4">
                    <li>• <strong>{billingCycle === 'monthly' ? 'Up to 2,600 Chronicler turns/mo' : '19,200 rollover turns + 1,000/mo Chronicler'}</strong></li>
                    <li>• <strong>{billingCycle === 'monthly' ? '1,600' : '19,200'} rollover turns</strong> added to your balance ({billingCycle === 'monthly' ? '200' : '2,400'} Loremaster actions at 8 turns each — never expire)</li>
                    <li>• Plus up to <strong>1,000 bonus Chronicler turns/mo</strong> used first before touching your balance (fair use, resets monthly)</li>
                    <li>• No ads</li>
                  </ul>
                </div>
                {currentTier === 'adventurer' ? (
                  <div className="w-full text-center py-1 bg-violet-500/10 rounded border border-violet-500/20 text-4xs font-bold text-violet-400 uppercase tracking-wider">
                    Your Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgradeSubscription('adventurer', billingCycle === 'monthly' ? 4.99 : 39.99)}
                    disabled={purchaseLoading !== null}
                    className="w-full py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white font-bold text-4xs uppercase tracking-wider cursor-pointer transition-all hover:scale-101"
                  >
                    {purchaseLoading === 'sub_adventurer' ? 'Upgrading...' : `Subscribe (${billingCycle === 'monthly' ? '$4.99/mo' : '$39.99/yr'})`}
                  </button>
                )}
              </div>

              {/* Tier 4: Legendary Hero */}
              <div className={`rounded-lg p-4 border flex flex-col justify-between ${
                currentTier === 'legend'
                  ? 'bg-slate-900 border-emerald-500/50 shadow shadow-emerald-500/10'
                  : 'bg-slate-905/30 border-slate-900/60 opacity-60 hover:opacity-100 hover:border-slate-800/80'
              }`}>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-450 font-serif">Legendary Hero</h4>
                    <span className="text-4xs font-extrabold uppercase bg-emerald-950/40 border border-emerald-500/25 text-emerald-450 px-1.5 py-0.5 rounded">
                      {billingCycle === 'monthly' ? '$15.00/mo' : '$119.99/yr'}
                    </span>
                  </div>
                  <p className="text-4xs text-slate-450 leading-relaxed mb-3">
                    The biggest monthly bundle, for players who want The Loremaster most of the time.
                  </p>
                  <ul className="text-5xs text-slate-400 space-y-1 mb-4">
                    <li>• <strong>{billingCycle === 'monthly' ? 'Up to 8,200 Chronicler turns/mo' : '62,400 rollover turns + 3,000/mo Chronicler'}</strong></li>
                    <li>• <strong>{billingCycle === 'monthly' ? '5,200' : '62,400'} rollover turns</strong> added to your balance ({billingCycle === 'monthly' ? '650' : '7,800'} Loremaster actions at 8 turns each — never expire)</li>
                    <li>• Plus up to <strong>3,000 bonus Chronicler turns/mo</strong> used first before touching your balance (fair use, resets monthly)</li>
                    <li>• No ads</li>
                  </ul>
                </div>
                {currentTier === 'legend' ? (
                  <div className="w-full text-center py-1 bg-emerald-500/10 rounded border border-emerald-500/20 text-4xs font-bold text-emerald-400 uppercase tracking-wider">
                    Your Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgradeSubscription('legend', billingCycle === 'monthly' ? 15.00 : 119.99)}
                    disabled={purchaseLoading !== null}
                    className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-4xs uppercase tracking-wider cursor-pointer transition-all hover:scale-101"
                  >
                    {purchaseLoading === 'sub_legend' ? 'Upgrading...' : `Subscribe (${billingCycle === 'monthly' ? '$15.00/mo' : '$119.99/yr'})`}
                  </button>
                )}
              </div>

            </div>
          </div>
          )}

          {/* Credits Store */}
          {showStore && (
          <div>
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Energy, Gems & Ad-Refills</h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Rewarded ad refill (FREE turns), only when Google Ad Manager is configured */}
              {rewardedAdsEnabled && (
              <div className="rounded-lg p-4 bg-gradient-to-br from-slate-900 to-amber-950/20 border border-amber-500/30 flex flex-col justify-between shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-slate-950 font-black text-5xs uppercase tracking-widest rounded-bl">
                  FREE ENERGY
                </div>
                <div>
                  <span className="text-xl">📺</span>
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mt-2">Rewarded Ad Refill</h4>
                  <p className="text-5xs text-slate-450 mt-1 mb-3">
                    Watch a short ad to the end for <strong>+{AD_REWARD_TURNS} turns</strong>, up to 10 times a day. Ads help pay for the AI storytellers.
                  </p>
                </div>
                <button
                  onClick={handleWatchRewardedAd}
                  disabled={purchaseLoading !== null || rewardedAdBusy}
                  className="w-full py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-4xs uppercase tracking-wider cursor-pointer transition-all hover:scale-101"
                >
                  {rewardedAdBusy ? 'Loading ad...' : 'Watch an Ad'}
                </button>
              </div>
              )}

              {/* Turn Energy Package */}
              <div className="rounded-lg p-4 bg-slate-900 border border-slate-800/80 flex flex-col justify-between">
                <div>
                  <span className="text-xl">⚡</span>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mt-2">200 Turns</h4>
                  <p className="text-5xs text-slate-500 mt-1 mb-3">200 actions with The Chronicler, or 25 with The Loremaster. Never expire.</p>
                </div>
                <button
                  onClick={() => handleBuyPack('turns_200')}
                  disabled={purchaseLoading !== null}
                  className="w-full py-1.5 rounded bg-slate-950 hover:bg-slate-850 text-amber-450 border border-slate-800 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  {purchaseLoading === 'turns_200' ? 'Refilling...' : 'Buy for $1.00'}
                </button>
              </div>

              {/* Large Turn Refill */}
              <div className="rounded-lg p-4 bg-slate-900 border border-slate-800/80 flex flex-col justify-between">
                <div>
                  <span className="text-xl">⚡⚡</span>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mt-2">1,500 Turns</h4>
                  <p className="text-5xs text-slate-500 mt-1 mb-3">1,500 actions with The Chronicler, or 187 with The Loremaster. A third cheaper than the small pack. Never expire.</p>
                </div>
                <button
                  onClick={() => handleBuyPack('turns_1500')}
                  disabled={purchaseLoading !== null}
                  className="w-full py-1.5 rounded bg-slate-950 hover:bg-slate-850 text-amber-450 border border-slate-800 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  {purchaseLoading === 'turns_1500' ? 'Refilling...' : 'Buy for $5.00'}
                </button>
              </div>

              {/* Gems Package */}
              <div className="rounded-lg p-4 bg-slate-900 border border-slate-800/80 flex flex-col justify-between">
                <div>
                  <span className="text-xl">💎</span>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mt-2">15 Chronicle Gems</h4>
                  <p className="text-5xs text-slate-500 mt-1 mb-3">Add 15 gems to unlock Character Slot 3 or buy Divine Intervention &amp; Resurrection relics in the Gem Store.</p>
                </div>
                <button
                  onClick={() => handleBuyPack('gems_15')}
                  disabled={purchaseLoading !== null}
                  className="w-full py-1.5 rounded bg-slate-950 hover:bg-slate-850 text-amber-450 border border-slate-800 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  {purchaseLoading === 'gems_15' ? 'Adding...' : 'Buy for $3.00'}
                </button>
              </div>

            </div>

            {/* A4: rites and relics, bought with gems (server-priced) */}
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-8 mb-1">Rites & Relics</h2>
            <p className="text-5xs text-slate-500 mb-4">
              {activeCharacterName
                ? `Bought with gems. Goes into ${activeCharacterName}'s pack.`
                : "Load or create a character first: these go into a character's pack."}
            </p>
            {storeMessage && (
              <p className={`mb-3 text-3xs ${storeMessage.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{storeMessage.message}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {GEM_STORE_ITEMS.map(entry => (
                <div key={entry.id} className="rounded-lg p-4 bg-slate-900 border border-slate-800/80 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">{entry.item}</h4>
                    <p className="text-5xs text-slate-500 mt-1 mb-3">{entry.blurb}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBuyStoreItem(entry)}
                    disabled={!activeCharacterName || storeBusy !== null}
                    className="w-full py-1.5 rounded bg-slate-950 hover:bg-slate-850 text-amber-450 border border-slate-800 font-bold text-4xs uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {storeBusy === entry.id ? 'Buying...' : `💎 ${entry.gems} gems`}
                  </button>
                </div>
              ))}
            </div>
          </div>
          )}

        </div>

      </div>

    </div>
  );
}
