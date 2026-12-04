'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getBilling } from '@/api/billing';
import type { BillingStatus } from '@/domains/billing/plans';

type Value = { status: BillingStatus | null; failed: boolean; refresh: () => Promise<void>; setStatus: (status: BillingStatus) => void };
const BillingContext = createContext<Value | null>(null);

/** Loads the creator's trial/plan once for the workspace. A failed load never locks anything. */
export function BillingProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const refresh = useCallback(async () => {
    try { setStatus(await getBilling()); setFailed(false); } catch { setFailed(true); }
  }, []);
  useEffect(() => { if (enabled) void refresh(); }, [enabled, refresh]);
  return <BillingContext.Provider value={{ status, failed, refresh, setStatus }}>{children}</BillingContext.Provider>;
}
export function useBilling() {
  const value = useContext(BillingContext);
  if (!value) throw new Error('useBilling must be used inside BillingProvider');
  return value;
}
/** Whole days left until `iso`, at least 0. */
export const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
export const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
