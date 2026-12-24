import { useState, useRef, useEffect } from 'react';
import banner from '../assets/images/banner.png';
import { validateCharacter, decompressCharacter } from '../utils/secureHash';
import storage from '../utils/storage';
import AccountStatusPills from '../components/AccountStatusPills';
import { isBackendConfigured, requestPasswordReset, resetPassword, sendVerificationEmail } from '../utils/authApi';
import { ADVENTURES_LIST } from '../data/adventures';

const FEATURED_ADVENTURE_IDS = ['ashveil_keep', 'saltblood_mines', 'sunken_spire', 'frostfire_crypt'];

// A password-reset email links back here with ?token=... or ?error=...
const readResetParams = () => {
  if (typeof window === 'undefined') return { token: null, error: null };
  const params = new URLSearchParams(window.location.search);
  return { token: params.get('token'), error: params.get('error') };
};
const clearResetParams = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete('token');
  url.searchParams.delete('error');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
};

const scanQrOnline = async (blobOrFile) => {
  const formData = new FormData();
  formData.append('file', blobOrFile);
  
  const response = await fetch('https://api.qrserver.com/v1/read-qr-code/', {
    method: 'POST',
    body: formData
  });
  
  if (!response.ok) {
    throw new Error(`QR server reader returned status ${response.status}`);
  }
  
  const results = await response.json();
  if (results && results[0] && results[0].symbol && results[0].symbol[0]) {
    const sym = results[0].symbol[0];
    if (sym.data) {
      return sym.data;
    }
    if (sym.error) {
      throw new Error(sym.error);
    }
  }
  return null;
};

export default function Splash({ 
  onImportCharacter,
  onImportSaveFile,
  onExportSaveFile,
  onEmailPasswordAuth,
  username,
  isLoggedIn,
  gems,
  userProfile,
  onSocialLogin,
  onLogout,
  onLoadSlot,
  onCreateInSlot,
  onWipeSlot,
  onUnlockSlot,
  layoutMode = 'auto',
  onOpenAccount
}) {
  const fileInputRef = useRef(null);
  const [importingSlot, setImportingSlot] = useState(null);
  const [importErrorSlotIdx, setImportErrorSlotIdx] = useState(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [importError, setImportError] = useState(null);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState(null);
  const [slotRevision, setSlotRevision] = useState(0);

  const [resetLink] = useState(readResetParams);
  const [resetToken, setResetToken] = useState(resetLink.token);
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordRepeat, setNewPasswordRepeat] = useState('');
  const [resetStatus, setResetStatus] = useState(null);
  const [linkExpired, setLinkExpired] = useState(resetLink.error === 'INVALID_TOKEN');

  useEffect(() => {
    if (resetLink.error) clearResetParams();
  }, [resetLink.error]);

  // The verification email links back with ?email_verified=1.
  const [emailVerifiedNotice] = useState(() => new URLSearchParams(window.location.search).get('email_verified') === '1');
  const [verifySendState, setVerifySendState] = useState(null);
  useEffect(() => {
    if (!emailVerifiedNotice) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('email_verified');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }, [emailVerifiedNotice]);

  const handleResendVerification = async () => {
    if (!userProfile?.email) return;
    setVerifySendState('sending');
    try {
      await sendVerificationEmail(userProfile.email);
      setVerifySendState('sent');
    } catch {
      setVerifySendState(null);
      alert('Could not send the verification email. Please try again in a minute.');
    }
  };

  const handleForgotPassword = async () => {
    const email = emailInput.trim();
    if (!email) {
      setAuthStatus({ type: 'error', message: 'Enter your email address above, then click "Forgot password?" again.' });
      return;
    }
    setIsAuthLoading(true);
    setAuthStatus(null);
    try {
      await requestPasswordReset(email);
      // Same message whether or not the account exists, so emails can't be probed.
      setAuthStatus({ type: 'success', message: `If ${email} has an account, a reset link is on its way. Check your inbox and spam folder.` });
    } catch (err) {
      setAuthStatus({ type: 'error', message: `✕ Could not send the reset email: ${err.message}` });
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setResetStatus({ type: 'error', message: 'Use at least 8 characters.' });
      return;
    }
    if (newPassword !== newPasswordRepeat) {
      setResetStatus({ type: 'error', message: 'The two passwords do not match.' });
      return;
    }
    setIsAuthLoading(true);
    setResetStatus(null);
    try {
      await resetPassword(resetToken, newPassword);
      clearResetParams();
      setResetToken(null);
      setNewPassword('');
      setNewPasswordRepeat('');
      setIsSignUpMode(false);
      setAuthStatus({ type: 'success', message: 'Password updated. Sign in with your new password.' });
    } catch (err) {
      const expired = /invalid.*token|expired/i.test(err.message);
      setResetStatus({
        type: 'error',
        message: expired
          ? '✕ This reset link has expired or was already used. Cancel, then use "Forgot password?" to get a new one.'
          : `✕ ${err.message}`,
      });
    } finally {
      setIsAuthLoading(false);
    }
  };

  useEffect(() => {
    const refreshSlots = () => setSlotRevision((rev) => rev + 1);
    window.addEventListener('shattered_slot_unlock', refreshSlots);
    return () => window.removeEventListener('shattered_slot_unlock', refreshSlots);
  }, []);

  const handleEmailPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!emailInput || !passwordInput) return;
    
    setIsAuthLoading(true);
    setAuthStatus(null);
    
    try {
      const res = await onEmailPasswordAuth(emailInput, passwordInput, isSignUpMode);
      if (res && res.message) {
        setAuthStatus({
          type: 'success',
          message: res.message
        });
      }
    } catch (err) {
      setAuthStatus({
        type: 'error',
        message: `✕ Error: ${err.message}`
      });
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSocialLogin = (profileName) => {
    onSocialLogin(profileName);
  };

  const handleLogout = () => {
    onLogout();
  };

  const triggerImportForSlot = (slotIdx) => {
    setImportingSlot(slotIdx);
    setImportError(null);
    setImportErrorSlotIdx(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0] && importingSlot !== null) {
      const file = e.target.files[0];
      await processSelectedFile(file, importingSlot);
    }
  };

  const loadPdfJs = () => {
    return new Promise((resolve, reject) => {
      if (window.pdfjsLib) {
        resolve(window.pdfjsLib);
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
      script.onload = () => {
        const pdfjsLib = window['pdfjs-dist/build/pdf'];
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        window.pdfjsLib = pdfjsLib;
        resolve(pdfjsLib);
      };
      script.onerror = () => reject(new Error('Failed to load PDF parsing library. Check your network.'));
      document.body.appendChild(script);
    });
  };

  const loadJsQr = () => {
    return new Promise((resolve, reject) => {
      if (window.jsQR) {
        resolve(window.jsQR);
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
      script.onload = () => {
        resolve(window.jsQR);
      };
      script.onerror = () => reject(new Error('Failed to load QR scanning library. Check your network.'));
      document.body.appendChild(script);
    });
  };

  const getCanvasFromPdfPage = async (page) => {
    const viewport = page.getViewport({ scale: 4.0 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    await page.render({
      canvasContext: context,
      viewport: viewport
    }).promise;
    
    return canvas;
  };

  const getCanvasFromImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          resolve(canvas);
        };
        img.onerror = () => reject(new Error('Failed to load image file.'));
        img.src = event.target.result;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const scanCanvasForQr = (canvas, jsQR) => {
    const context = canvas.getContext('2d');
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert",
    });
    return code ? code.data : null;
  };

  const scanCanvasRegionsForQr = (canvas, jsQR) => {
    // 1. Try full canvas
    let data = scanCanvasForQr(canvas, jsQR);
    if (data) return data;
    
    console.log("Full canvas scan failed. Trying cropped regions...");
    const w = canvas.width;
    const h = canvas.height;
    const regions = [
      // Top-Right Quadrant (where the QR code card is typically printed)
      { x: Math.floor(w * 0.5), y: Math.floor(h * 0.1), width: Math.floor(w * 0.45), height: Math.floor(h * 0.45), name: "Top-Right Quadrant" },
      // Tight QR Area
      { x: Math.floor(w * 0.55), y: Math.floor(h * 0.22), width: Math.floor(w * 0.4), height: Math.floor(h * 0.26), name: "Tight QR Area" },
      // Right Half of the page
      { x: Math.floor(w * 0.5), y: 0, width: Math.floor(w * 0.5), height: h, name: "Right Half" }
    ];

    for (const reg of regions) {
      try {
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = reg.width;
        cropCanvas.height = reg.height;
        const cropCtx = cropCanvas.getContext('2d');
        
        cropCtx.drawImage(
          canvas, 
          reg.x, reg.y, reg.width, reg.height, 
          0, 0, reg.width, reg.height
        );
        
        const cropData = scanCanvasForQr(cropCanvas, jsQR);
        if (cropData) {
          console.log(`Scan succeeded in cropped region: ${reg.name}`);
          return cropData;
        }
      } catch (err) {
        console.warn(`Cropped region ${reg.name} scan failed:`, err);
      }
    }
    return null;
  };

  const processSelectedFile = async (file, slotIdx) => {
    if (!file || slotIdx === null) return;

    setIsDecoding(true);
    setImportError(null);
    setImportErrorSlotIdx(null);

    try {
      const fileNameLower = file.name.toLowerCase();
      const fileType = file.type || '';

      // Helper to process, validate, and import character JSON
      const processAndImportCharacter = (characterJson) => {
        let parsed = JSON.parse(characterJson);
        // Decompress if compressed format
        if (parsed.n !== undefined && parsed.name === undefined) {
          parsed = decompressCharacter(parsed);
        }
        if (validateCharacter(parsed)) {
          if (!isLoggedIn) {
            handleSocialLogin(parsed.name || 'Imported_Hero');
          }
          onImportCharacter(parsed, slotIdx);
          return true;
        } else {
          throw new Error('Validation failed: Tampered or invalid checksum signature.');
        }
      };

      // 1. Direct JSON File Import
      const isJson = fileNameLower.endsWith('.json') || fileType === 'application/json';
      if (isJson) {
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => resolve(event.target.result);
          reader.onerror = (err) => reject(err);
          reader.readAsText(file);
        });
        
        const parsed = JSON.parse(text.trim());
        if (parsed.shatteredsaga_save_file === true) {
          if (onImportSaveFile) {
            onImportSaveFile(parsed.data, slotIdx);
          }
          return;
        }

        processAndImportCharacter(text.trim());
        return;
      }

      // 2. Direct Image File Import (QR Code scan)
      const isImage = fileType.startsWith('image/') || fileNameLower.endsWith('.png') || fileNameLower.endsWith('.jpg') || fileNameLower.endsWith('.jpeg');
      if (isImage) {
        let qrData = null;
        
        // Try online scan first
        try {
          console.log('Attempting online QR scan for image...');
          qrData = await scanQrOnline(file);
        } catch (err) {
          console.warn('Online QR scan failed, falling back to local scan:', err);
        }
        
        // Fall back to local scan
        if (!qrData) {
          const jsQR = await loadJsQr();
          const canvas = await getCanvasFromImage(file);
          qrData = scanCanvasRegionsForQr(canvas, jsQR);
        }
        
        if (!qrData) {
          throw new Error('No QR code detected in the image. Please upload a clear photo or screenshot of the printed sheet showing the verified QR code.');
        }

        const characterJson = decodeURIComponent(escape(atob(qrData.trim())));
        processAndImportCharacter(characterJson);
        return;
      }

      // 3. Direct PDF File Import (Visual QR code scan with Text Layer Fallback)
      const isPdf = fileType === 'application/pdf' || fileNameLower.endsWith('.pdf');
      if (isPdf) {
        const pdfjsLib = await loadPdfJs();
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);

        // Try visual QR code scanning first
        let qrData = null;
        try {
          const canvas = await getCanvasFromPdfPage(page);
          
          // Try online scan via blob
          try {
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
            if (blob) {
              console.log('Attempting online QR scan of PDF canvas blob...');
              qrData = await scanQrOnline(blob);
            }
          } catch (err) {
            console.warn('Online PDF canvas scan failed, falling back to local scan:', err);
          }
          
          // Fall back to local scan with regions
          if (!qrData) {
            const jsQR = await loadJsQr();
            qrData = scanCanvasRegionsForQr(canvas, jsQR);
          }
        } catch (qrErr) {
          console.warn('QR visual scan failed:', qrErr);
        }

        let base64Payload = null;
        if (qrData) {
          console.log('Successfully scanned QR code from PDF page pixels.');
          base64Payload = qrData.trim();
        } else {
          // Fall back to text layer extraction
          console.log('No QR code detected in PDF pixels. Falling back to text layer extraction...');
          const textContent = await page.getTextContent();
          const text = textContent.items.map(item => item.str).join('');
          const match = text.match(/DATA_START:(.+?):DATA_END/);
          if (!match) {
            throw new Error('This character sheet PDF does not contain a scanable QR code or embedded character metadata. If it was generated in an older version, please export a new sheet.');
          }
          base64Payload = match[1].trim();
        }

        const characterJson = decodeURIComponent(escape(atob(base64Payload)));
        processAndImportCharacter(characterJson);
        return;
      }

      throw new Error('Unsupported file format. Please upload the exported PDF character sheet, a screenshot/image, or a .json backup file.');
    } catch (err) {
      console.error('Import Error:', err);
      setImportError(err.message || 'Failed to parse character sheet.');
      setImportErrorSlotIdx(slotIdx);
    } finally {
      setIsDecoding(false);
      setImportingSlot(null);
    }
  };

  const getLockoutTimer = (expiry) => {
    const diff = new Date(expiry).getTime() - Date.now();
    if (diff <= 0) return '';
    const hours = Math.ceil(diff / (1000 * 60 * 60));
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return `${days}d ${remainingHours}h`;
    }
    return `${hours}h`;
  };

  const renderSlotsList = () => {
    void slotRevision;
    return [1, 2, 3].map((slotIdx) => {
      const activeSlotIndex = Number(storage.get('active_slot_index') || storage.get('shatteredsaga_active_slot_index') || 1);
      const unlockedSlots = isLoggedIn && Array.isArray(userProfile?.unlocked_slots)
        ? userProfile.unlocked_slots
        : (storage.get(`shattered_unlocked_slots_${username}`) || [1, 2]);
      const numericUnlockedSlots = unlockedSlots.map((slot) => Number(slot));
      const isUnlocked = numericUnlockedSlots.includes(slotIdx);
      const isActive = activeSlotIndex === slotIdx;
      
      // Read character details for this slot
      const char = storage.get(`slot_${slotIdx}_character`, null) || storage.get(`shatteredsaga_slot_${slotIdx}_character`, null);
      const hasCharacter = char && char.name;

      if (!isUnlocked) {
        return (
          <div 
            key={slotIdx}
            className="flex justify-between items-center p-3 rounded-lg border border-slate-905 bg-slate-950/20 opacity-60 transition-all text-left"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-slate-500 text-sm">🔒</span>
              <div>
                <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider block">Character Slot {slotIdx}</span>
                <span className="text-4xs text-slate-655">Requires 5 Gems to unlock</span>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (gems < 5) {
                  const shouldOpenStore = window.confirm(
                    `Character Slot ${slotIdx} costs 5 Gems to unlock. You have ${gems || 0}.\n\nOpen the Store to buy Chronicle Gems?`
                  );
                  if (shouldOpenStore && onOpenAccount) {
                    onOpenAccount({ section: 'store', reason: 'insufficient_gems' });
                  }
                  return;
                }
                if (window.confirm(`Unlock Character Slot ${slotIdx} for 5 Gems?`)) {
                  const ok = await onUnlockSlot(slotIdx, 5);
                  if (!ok && onOpenAccount) {
                    onOpenAccount({ section: 'store', reason: 'insufficient_gems' });
                  }
                }
              }}
              className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 text-4xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Unlock 💎5
            </button>
          </div>
        );
      }

      if (!hasCharacter) {
        const isThisDecoding = isDecoding && importingSlot === slotIdx;
        const hasErrorThisSlot = importError && importErrorSlotIdx === slotIdx;

        return (
          <div 
            key={slotIdx}
            className={`flex flex-col gap-2.5 p-3 rounded-lg border border-dashed transition-all text-left ${
              isActive 
                ? 'border-amber-500/40 bg-amber-500/5' 
                : 'border-slate-800 bg-slate-950/10 hover:border-slate-700'
            }`}
          >
            <div className="flex justify-between items-center w-full">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full border border-dashed border-slate-800 flex items-center justify-center text-slate-600 text-3xs font-serif bg-slate-950">
                  +
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-400 block font-serif">Empty Slot {slotIdx}</span>
                  <span className="text-4xs text-slate-550">
                    {isThisDecoding ? 'Decoding character sheet...' : 'Ready for a new saga'}
                  </span>
                </div>
              </div>
              
              {!isThisDecoding && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerImportForSlot(slotIdx);
                    }}
                    className="px-3 py-1.5 rounded bg-slate-950 border border-slate-850 hover:border-amber-500/40 text-slate-350 hover:text-amber-300 text-4xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Import
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateInSlot(slotIdx);
                    }}
                    className="px-3 py-1.5 rounded bg-slate-900 border border-slate-850 hover:border-amber-500/40 text-amber-450 hover:text-amber-400 text-4xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    New Hero
                  </button>
                </div>
              )}

              {isThisDecoding && (
                <div className="flex items-center gap-2 text-amber-400 text-4xs font-bold uppercase tracking-wider">
                  <span className="animate-pulse">🌀</span> Decoding...
                </div>
              )}
            </div>

            {hasErrorThisSlot && (
              <div className="mt-0.5 text-5xs text-red-400 bg-red-950/20 border border-red-500/10 p-2 rounded leading-relaxed">
                ⚠️ {importError}
              </div>
            )}
          </div>
        );
      }

      const safety = storage.get(`slot_${slotIdx}_safety_state`, null) || storage.get(`shatteredsaga_slot_${slotIdx}_safety_state`, null);
      const isLocked = safety && safety.lockoutExpiryTimestamp && 
                       new Date(safety.lockoutExpiryTimestamp).getTime() > Date.now();

      const handleSelectSlot = () => {
        if (isLocked) return;
        storage.set('active_slot_index', slotIdx);
        storage.set('shatteredsaga_active_slot_index', slotIdx);
        setSlotRevision((rev) => rev + 1);
      };

      return (
        <div 
          key={slotIdx}
          role="button"
          tabIndex={isLocked ? -1 : 0}
          aria-pressed={isActive}
          onClick={handleSelectSlot}
          onKeyDown={(e) => {
            if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleSelectSlot();
            }
          }}
          className={`flex justify-between items-center p-3 rounded-lg border transition-all text-left ${
            isLocked
              ? 'border-red-955/45 bg-red-950/5 opacity-80 cursor-not-allowed'
              : isActive 
                ? 'border-amber-500 bg-amber-500/10 shadow-md shadow-amber-500/10 cursor-pointer' 
                : 'border-slate-800 bg-slate-950/20 hover:border-amber-500/40 cursor-pointer'
          }`}
          title={isLocked ? 'Slot locked' : isActive ? 'Selected slot — click Play to enter' : 'Click to select this character slot'}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {char.portraitUrl ? (
              <div className="w-10 h-10 rounded border border-slate-805 overflow-hidden bg-slate-950 shrink-0">
                <img src={char.portraitUrl} alt={char.name} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded border border-dashed border-slate-850 flex items-center justify-center text-slate-600 text-4xs font-serif bg-slate-950 shrink-0">
                ?
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold truncate font-serif ${isLocked ? 'text-red-400 line-through' : 'text-slate-200'}`}>{char.name}</span>
                {isActive && !isLocked && (
                  <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 text-5xs font-extrabold uppercase tracking-widest leading-normal shrink-0">
                    Active
                  </span>
                )}
                {isLocked && (
                  <span className="px-1.5 py-0.2 rounded bg-red-950 border border-red-500/30 text-red-400 text-5xs font-extrabold uppercase tracking-widest leading-normal shrink-0">
                    Locked
                  </span>
                )}
              </div>
              <span className="text-4xs text-slate-450 leading-normal block">
                {isLocked 
                  ? `🔒 Cooldown: ${getLockoutTimer(safety.lockoutExpiryTimestamp)}`
                  : `Lvl ${char.stats.level} • ${char.element.toUpperCase()}-KIN`
                }
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 ml-4 shrink-0">
            <button
              type="button"
              disabled={isLocked}
              onClick={(e) => {
                e.stopPropagation();
                onLoadSlot(slotIdx);
              }}
              className={`px-3 py-1.5 rounded text-slate-950 text-4xs font-extrabold uppercase tracking-wider transition-all ${
                isLocked
                  ? 'bg-slate-900 border border-slate-950 text-slate-600 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 cursor-pointer'
              }`}
            >
              {isLocked ? 'Locked' : 'Play'}
            </button>
            {!isLocked && onExportSaveFile && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onExportSaveFile(slotIdx);
                }}
                className="p-1.5 rounded bg-slate-950 border border-slate-900 hover:border-amber-500/50 text-amber-500 hover:text-amber-450 cursor-pointer transition-all flex items-center justify-center"
                title="Download JSON Save File"
              >
                📥
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Are you sure you want to permanently delete ${char.name} and all progress in Slot ${slotIdx}?`)) {
                  onWipeSlot(slotIdx);
                }
              }}
              className="p-1.5 rounded bg-slate-950 border border-slate-900 hover:border-rose-900/50 text-rose-500 hover:text-rose-450 cursor-pointer transition-all"
              title="Wipe Character Slot"
            >
              🗑️
            </button>
          </div>
        </div>
      );
    });
  };

  return (
    <div className={`flex-1 flex flex-col items-center p-6 mx-auto w-full text-center overflow-y-auto custom-scrollbar ${
      layoutMode === 'desktop' ? 'max-w-4xl' : 'max-w-lg'
    }`}>
      
      {/* A password-reset email lands here with ?token=: always show the form on top. */}
      {!resetToken && linkExpired && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Reset link expired">
          <div className="w-full max-w-sm bg-slate-950 border border-amber-900/40 rounded-xl p-5 shadow-2xl space-y-3 text-left">
            <p className="text-2xs font-bold text-amber-400">Reset link expired</p>
            <p className="text-3xs text-slate-300 leading-relaxed">
              That password-reset link has expired or was already used. Links work once, for one hour.
              {isLoggedIn ? ' You are signed in, so you can carry on playing.' : ' Use "Forgot password?" on the sign-in form to get a new one.'}
            </p>
            <button
              type="button"
              onClick={() => setLinkExpired(false)}
              className="w-full py-2 rounded bg-amber-500 hover:bg-amber-600 text-slate-955 text-3xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
      {resetToken && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Choose a new password">
          <div className="w-full max-w-sm bg-slate-950 border border-amber-900/40 rounded-xl p-5 shadow-2xl">
                  <form onSubmit={handleResetSubmit} className="space-y-3">
                    <p className="text-2xs font-bold text-amber-400 text-left">Choose a new password</p>
                    <div className="space-y-2">
                      {[['New password', newPassword, setNewPassword], ['Repeat new password', newPasswordRepeat, setNewPasswordRepeat]].map(([label, value, setValue]) => (
                        <div key={label} className="flex flex-col gap-1 text-left">
                          <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{label}</label>
                          <input
                            type="password"
                            required
                            minLength={8}
                            autoComplete="new-password"
                            placeholder="At least 8 characters"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-850 hover:border-slate-750 focus:border-amber-500/50 rounded px-3 py-2 text-2xs text-slate-200 placeholder-slate-650 focus:outline-none transition-colors"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className="w-full py-2.5 rounded bg-amber-500 hover:bg-amber-600 disabled:bg-slate-900 disabled:text-slate-600 text-slate-955 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-all active:scale-99 flex items-center justify-center gap-1.5"
                    >
                      {isAuthLoading ? <>🌀 Processing...</> : <>🔑 Save New Password</>}
                    </button>
                    {resetStatus && (
                      <p className="text-4xs font-bold leading-normal mt-1 text-left text-rose-450">{resetStatus.message}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => { clearResetParams(); setResetToken(null); setResetStatus(null); }}
                      className="w-full text-4xs text-slate-500 hover:text-slate-300 underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
          </div>
        </div>
      )}

      {/* Inner centering block with my-auto prevents centering scroll clip bug */}
      <div className="w-full flex flex-col items-center justify-start py-4 my-auto">
        
        {/* Branding Header Banner */}
        <div className={`w-full mb-6 ${layoutMode === 'desktop' ? 'max-w-2xl' : 'max-w-lg'}`}>
          <div className="relative inline-block w-full rounded-xl overflow-hidden shadow-lg border border-amber-500/20 bg-slate-950/45 p-1 group">
            <div className="absolute inset-0 bg-amber-500/5 blur-xl group-hover:bg-amber-500/10 transition-all duration-700 pulse-glow-effect"></div>
            <img 
              src={banner} 
              alt="Shattered Saga Banner Logo" 
              className="relative w-full h-auto object-contain rounded-lg drop-shadow-[0_0_15px_rgba(245,158,11,0.15)] hover:scale-101 transition-transform duration-500"
            />
          </div>
        </div>

        {/* Main Panel */}
        <div className={`w-full ${layoutMode === 'desktop' ? 'max-w-2xl' : 'max-w-lg'} flex flex-col items-center`}>
          <div className="w-full fantasy-panel-gold rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden text-left">
            {/* Subtle decorative corners */}
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-amber-500/40"></div>
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-amber-500/40"></div>
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-amber-500/40"></div>
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-amber-500/40"></div>

            {!isLoggedIn ? (
              /* Simulated Social Login Stack */
              <div className="space-y-4 text-left">
                <div>
                  <h2 className="text-md md:text-lg font-bold text-amber-300 font-serif border-b border-amber-500/20 pb-2 mb-4">
                    Sign In to Shattered Saga
                  </h2>
                  <p className="text-4xs text-slate-400 leading-relaxed mb-4">
                    Connect your profile to synchronize campaign progress, unlock strongholds, and access special items.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {/* Google Button */}
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('google')}
                    className="w-full py-2.5 rounded border border-purple-500/30 hover:border-purple-400/60 bg-purple-950/30 hover:bg-purple-900/45 text-purple-200 hover:text-purple-100 text-3xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-99"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-6.887 4.114-4.693 0-8.503-3.81-8.503-8.503 0-4.692 3.81-8.503 8.503-8.503 2.222 0 4.113.848 5.603 2.298l3.238-3.238C18.664 1.896 15.7 1 12.24 1 6.03 1 1 6.03 1 12.24s5.03 11.24 11.24 11.24c6.304 0 10.742-4.407 10.742-10.94 0-.665-.08-1.285-.24-1.755H12.24z"/>
                    </svg>
                    Sign In with Google
                  </button>

                  {/* Facebook Button */}
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('facebook')}
                    className="w-full py-2.5 rounded border border-blue-600/20 hover:border-blue-500/50 bg-blue-950/20 hover:bg-blue-950/45 text-blue-300 hover:text-blue-200 text-3xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-99"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                    </svg>
                    Sign In with Facebook
                  </button>

                  <div className="relative my-4 flex items-center justify-center">
                    <hr className="w-full border-slate-900" />
                    <span className="absolute bg-slate-950 px-3 text-5xs text-slate-500 font-bold uppercase tracking-widest">Or Use Email</span>
                  </div>

                  <form onSubmit={handleEmailPasswordSubmit} className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex flex-col gap-1 text-left">
                        <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Email Address</label>
                        <input
                          type="email"
                          required
                          placeholder="Enter your email address"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-850 hover:border-slate-750 focus:border-amber-500/50 rounded px-3 py-2 text-2xs text-slate-200 placeholder-slate-650 focus:outline-none transition-colors"
                        />
                      </div>
                      <div className="flex flex-col gap-1 text-left">
                        <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Password</label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          placeholder="••••••••"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-850 hover:border-slate-750 focus:border-amber-500/50 rounded px-3 py-2 text-2xs text-slate-200 placeholder-slate-650 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className="w-full py-2.5 rounded bg-amber-500 hover:bg-amber-600 disabled:bg-slate-900 disabled:text-slate-600 text-slate-955 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-all active:scale-99 flex items-center justify-center gap-1.5"
                    >
                      {isAuthLoading ? (
                        <>🌀 Processing...</>
                      ) : isSignUpMode ? (
                        <>✨ Create Account</>
                      ) : (
                        <>🔑 Sign In with Password</>
                      )}
                    </button>
                    {!isSignUpMode && isBackendConfigured && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={isAuthLoading}
                        className="w-full text-right text-4xs text-slate-400 hover:text-amber-400 underline cursor-pointer disabled:opacity-50"
                      >
                        Forgot password?
                      </button>
                    )}
                    {authStatus && (
                      <p className={`text-4xs font-bold leading-normal mt-1 text-left ${
                        authStatus.type === 'success' ? 'text-emerald-400' : 'text-rose-450'
                      }`}>
                        {authStatus.message}
                      </p>
                    )}
                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsSignUpMode(!isSignUpMode);
                          setAuthStatus(null);
                        }}
                        className="w-full py-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-3xs font-extrabold uppercase tracking-wider cursor-pointer transition-all active:scale-99 flex items-center justify-center gap-1.5"
                      >
                        {isSignUpMode
                          ? <>🔑 Back to Sign In</>
                          : <>✉️ Create Account (Email)</>
                        }
                      </button>
                    </div>
                  </form>
                </div>
                
                <div className="border-t border-slate-850/60 pt-4 mt-2 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('Guest_Adventurer')}
                    className="fantasy-button w-full py-2.5 rounded bg-slate-950 border border-slate-850 hover:border-amber-500/40 text-amber-450 hover:text-amber-400 text-3xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                  >
                    Guest Play (Sandbox)
                  </button>
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={onOpenAccount}
                      className="text-4xs text-slate-500 hover:text-amber-450 uppercase tracking-widest font-extrabold transition-colors cursor-pointer"
                    >
                      🔑 API Key & Subscription Settings
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Logged In Game Selection */
              <div className="space-y-5">
                <div className="flex justify-between items-center bg-slate-950/50 border border-slate-850 px-4 py-2 rounded-lg">
                  <div className="text-left">
                    <span className="text-4xs text-slate-500 uppercase tracking-widest block font-semibold">Active Session</span>
                    <span className="text-xs font-bold text-amber-400 font-serif">{username.replace('_', ' ')}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <AccountStatusPills
                      gems={gems}
                      userProfile={userProfile}
                      onOpenAccount={onOpenAccount}
                      compact
                    />
                    <button
                      onClick={onOpenAccount}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-850 hover:border-amber-500/45 text-4xs font-bold text-slate-400 hover:text-amber-400 transition-all cursor-pointer"
                    >
                      Account
                    </button>
                    <button
                      onClick={handleLogout}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-850 hover:border-sky-500/45 text-4xs font-bold text-slate-400 hover:text-sky-300 transition-all cursor-pointer"
                      title="Log out so another player can sign in on this computer."
                    >
                      Switch / Logout
                    </button>
                  </div>
                </div>

                {emailVerifiedNotice && (
                  <p className="text-3xs font-bold text-emerald-400 bg-emerald-950/30 border border-emerald-800/40 rounded px-3 py-2 text-left">
                    ✓ Email verified. Your 65 bonus turns have been added.
                  </p>
                )}
                {userProfile?.email_verified === false && !emailVerifiedNotice && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-amber-950/30 border border-amber-800/40 rounded px-3 py-2 text-left">
                    <p className="text-3xs text-amber-200 flex-1">
                      Verify your email to unlock <strong>65 more free turns</strong> (75 total). Check your inbox for the link from Shattered Saga.
                    </p>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={verifySendState === 'sending' || verifySendState === 'sent'}
                      className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-955 text-4xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0"
                    >
                      {verifySendState === 'sent' ? 'Sent ✓' : verifySendState === 'sending' ? 'Sending…' : 'Resend link'}
                    </button>
                  </div>
                )}

                <div className="space-y-3 pt-2 text-left">
                  <h3 className="text-3xs uppercase tracking-widest text-slate-500 font-bold mb-1">
                    Chronicle Character Slots
                  </h3>
                  {renderSlotsList()}
                </div>
              </div>
            )}
          </div>

          {/* Rendered Editorial Showcase (visible to visitors & search/AdSense crawlers below the fold) */}
          <section className="w-full mt-10 pt-8 border-t border-amber-500/20 text-left space-y-6">
            <div className="space-y-2">
              <h1 className="text-lg md:text-xl font-serif font-bold text-amber-300 tracking-wide">
                Shattered Saga — Dark Fantasy AI Tabletop RPG
              </h1>
              <p className="text-3xs md:text-xs text-slate-300 leading-relaxed">
                Shattered Saga is a dark fantasy role-playing game set across four elemental regions fractured by the Shattering.
                Create a custom hero, choose an elemental affinity, and explore 18 hand-authored multi-ending adventures narrated by
                an AI Game Master—while a transparent Step-Die tabletop rules engine resolves every skill check, weapon strike,
                armor soak, wound, companion assist, and lasting world consequence.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800/80 space-y-1">
                <h2 className="text-xs font-serif font-bold text-amber-300">Deterministic Dice Engine</h2>
                <p className="text-4xs text-slate-400 leading-relaxed">
                  Every attack, parry, lockpick, and spell runs on real Step-Die math with weapon traits, shields, bleeding tiers, fatigue, and encumbrance.
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800/80 space-y-1">
                <h2 className="text-xs font-serif font-bold text-amber-300">18 Hand-Authored Modules</h2>
                <p className="text-4xs text-slate-400 leading-relaxed">
                  Explore 8 to 14 interconnected rooms per adventure, ordered quest steps, locked chambers, optional side quests, and hidden secret rooms.
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800/80 space-y-1">
                <h2 className="text-xs font-serif font-bold text-amber-300">Living World &amp; Allies</h2>
                <p className="text-4xs text-slate-400 leading-relaxed">
                  Recruit companions with campfire duties and parting boons, trade in town markets, buy safe houses, and restore the five Keystone Shards.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-serif font-bold text-amber-300">Featured Adventures</h2>
                <a href="/adventures/" className="text-4xs font-bold text-amber-400 hover:text-amber-300 hover:underline">
                  Browse all 18 adventures →
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FEATURED_ADVENTURE_IDS.map((id) => {
                  const adv = ADVENTURES_LIST.find((a) => a.id === id);
                  if (!adv) return null;
                  return (
                    <a
                      key={adv.id}
                      href={`/adventures/${adv.id}/`}
                      className="group block rounded-lg overflow-hidden bg-slate-900/65 border border-slate-800 hover:border-amber-500/40 transition-colors"
                    >
                      {adv.artwork && (
                        <img
                          src={adv.artwork}
                          alt={adv.name}
                          loading="lazy"
                          className="w-full h-28 object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                        />
                      )}
                      <div className="p-3 space-y-1">
                        <h3 className="text-xs font-serif font-bold text-amber-200 group-hover:text-amber-300">{adv.name}</h3>
                        <p className="text-4xs text-slate-400 leading-relaxed line-clamp-2">{adv.desc}</p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>

            <nav aria-label="Explore Shattered Saga" className="flex flex-wrap gap-2 pt-1">
              {[
                ['/adventures/', '🗺️ All 18 Adventures'],
                ['/world/', '🌍 World & Keystone Shards'],
                ['/peoples/', '🧝 Peoples of the Realm'],
                ['/companions/', '🤝 Companions & Allies'],
                ['/rules/', '📖 Complete Game Manual'],
                ['/about/', '⚔️ About ACALI Studios'],
                ['/contact/', '✉️ Contact & Support'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="px-3 py-1.5 rounded bg-slate-900/70 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 text-4xs font-semibold text-slate-300 hover:text-amber-300 transition-colors"
                >
                  {label}
                </a>
              ))}
            </nav>
          </section>

          {/* Trust & Legal Footer */}
          <footer className="mt-8 pb-4 text-5xs text-slate-500 flex flex-wrap justify-center gap-x-3 gap-y-1.5 select-none">
            <span>© {new Date().getFullYear()} ACALI Studios</span>
            <span>•</span>
            <a href="/about/" className="text-slate-400 hover:text-amber-400 transition-colors hover:underline">About</a>
            <span>•</span>
            <a href="/contact/" className="text-slate-400 hover:text-amber-400 transition-colors hover:underline">Contact</a>
            <span>•</span>
            <a href="/rules/" className="text-slate-400 hover:text-amber-400 transition-colors hover:underline">Game Manual</a>
            <span>•</span>
            <a href="/privacy.html" className="text-slate-400 hover:text-amber-400 transition-colors hover:underline">Privacy Policy</a>
            <span>•</span>
            <a href="/terms.html" className="text-slate-400 hover:text-amber-400 transition-colors hover:underline">Terms of Service</a>
          </footer>
        </div>

      </div>

      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept="image/*,application/pdf,.json"
        onChange={handleFileChange}
      />
    </div>
  );
}
