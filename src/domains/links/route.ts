import type { NextResponse } from 'next/server';
import { requireAdmin, requireRole, toAuthErrorResponse } from '@/lib/auth';
import { fail } from '@/lib/api-response';
import { LinkError } from './service';

/** Shared error handling. There is no plan check: changeable links are free, including after a trial ends. */
export async function linkRoute(action: () => Promise<NextResponse>): Promise<NextResponse> {
  try { return await action(); }
  catch (error) {
    const auth = toAuthErrorResponse(error); if (auth) return auth;
    if (error instanceof LinkError) return fail(error.code, error.message, error.status);
    console.error('[links] request failed', error instanceof Error ? error.name : 'UnknownError');
    return fail('link_error', 'We couldn’t complete that. Please try again.', 500);
  }
}
export const ownerLinkRoute = (request: Request, action: (userId: number) => Promise<NextResponse>) =>
  linkRoute(async () => action((await requireRole(request, 'INFLUENCER')).userId));
export const adminLinkRoute = (request: Request, action: () => Promise<NextResponse>) =>
  linkRoute(async () => { await requireAdmin(request); return action(); });
