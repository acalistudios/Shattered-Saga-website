import { useEffect, useState } from 'react';

/** Shown under the waiting message once a Game Master reply takes unusually long. */
export default function SlowNotice({ afterMs = 20000 }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), afterMs);
    return () => clearTimeout(timer);
  }, [afterMs]);
  if (!slow) return null;
  return (
    <p role="status" className="text-xs text-amber-200">
      This is taking longer than usual. Your connection may be slow. Please keep this page open.
    </p>
  );
}
