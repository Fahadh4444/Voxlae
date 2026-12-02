export const ACTIVATION_EVENTS = ['account_verified', 'setup_completed', 'store_created', 'store_published', 'store_link_copied', 'instagram_connected', 'automation_enabled'] as const;
export type ActivationEvent = typeof ACTIVATION_EVENTS[number];
export type ActivationReport = {
  days: number;
  trackingSince: string;
  cohortSince: string;
  measuredAt: string;
  counts: { accounts: number } & Record<ActivationEvent, number>;
};
