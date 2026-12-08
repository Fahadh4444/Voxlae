'use client';

import { useState, useSyncExternalStore } from 'react';
import { ANALYTICS_OPTOUT_KEY } from '@/lib/public-analytics';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('vx-analytics-opt-out', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('vx-analytics-opt-out', callback);
  };
}
function getSnapshot() {
  try { return localStorage.getItem(ANALYTICS_OPTOUT_KEY) === 'true'; } catch { return true; }
}

export default function AnalyticsPreference() {
  const storedDisabled = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const [disabledHere, setDisabledHere] = useState(false);
  const [persistenceFailed, setPersistenceFailed] = useState(false);
  const disabled = storedDisabled || disabledHere;
  return <p>
    <button type="button" disabled={disabled} onClick={() => {
      window.dispatchEvent(new Event('vx-analytics-opt-out'));
      setDisabledHere(true);
      try {
        localStorage.setItem(ANALYTICS_OPTOUT_KEY, 'true');
        window.dispatchEvent(new Event('storage'));
      } catch { setPersistenceFailed(true); }
    }}>{disabled ? 'Optional analytics disabled in this browser' : 'Disable optional analytics in this browser'}</button>
    {persistenceFailed && <span role="status"> Analytics stopped for this page. Browser storage is unavailable; use browser tracking controls to keep it disabled on future visits.</span>}
  </p>;
}
