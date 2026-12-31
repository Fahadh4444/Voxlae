/** Links one account can have at the same time. Deleted links don't count. */
export const MAX_LINKS_PER_ACCOUNT = 10;
export const REPORT_REASONS = ['scam', 'harmful', 'adult', 'other'] as const;
export type ReportReason = typeof REPORT_REASONS[number];
export type LinkStatus = 'active' | 'paused' | 'blocked';
export type ChangeableLink = { code: string; label: string; destination: string; status: LinkStatus; scans: number; createdAt: string; updatedAt: string };
export type AdminLink = ChangeableLink & { ownerEmail: string | null; openReports: number; reports: { reason: ReportReason; details: string; createdAt: string }[] };
