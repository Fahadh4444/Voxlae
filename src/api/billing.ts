import api from './api';
import type { BillingPlan, BillingStatus } from '@/domains/billing/plans';
export type CheckoutStart = { keyId: string; subscriptionId: string; plan: BillingPlan; amount: number; firstChargeAt: string | null };
export const getBilling = () => api.get<BillingStatus>('/billing');
export const startSubscription = (plan: BillingPlan) => api.post<CheckoutStart>('/billing/subscribe', { plan });
export const confirmSubscription = (input: { paymentId: string; subscriptionId: string; signature: string }) => api.post<BillingStatus>('/billing/confirm', input);
export const cancelSubscription = () => api.post<BillingStatus>('/billing/cancel', {});
