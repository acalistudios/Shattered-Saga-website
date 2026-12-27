// Shown in place of a screen whose file is still on its way (utils/lazyScreen.jsx).
export const Notice = ({ children }) => (
  <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-300 text-sm font-bold">{children}</div>
);

// Shown when the file will not come: the connection dropped, or a newer
// version replaced it. Progress is already saved, and a reload fetches the rest.
export const LoadFailed = ({ isOpen }) => (isOpen === false ? null : (
  <Notice>
    <p>This part of the game did not finish downloading.</p>
    <button type="button" onClick={() => window.location.reload()} className="px-4 py-2 rounded bg-amber-600 text-slate-950 cursor-pointer">Reload</button>
  </Notice>
));
