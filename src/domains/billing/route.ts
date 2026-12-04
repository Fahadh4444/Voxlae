import type { NextResponse } from 'next/server';
import { requireRole, toAuthErrorResponse } from '@/lib/auth';
import { fail } from '@/lib/api-response';
import type { AccessTokenClaims } from '@/domains/identity/jwt';
import { BillingError } from './service';
import { RazorpayError } from './razorpay';

/** Authenticated creator route with billing errors turned into API responses. */
export async function billingRoute(request: Request, action: (claims: AccessTokenClaims) => Promise<NextResponse>) {
  try { return await action(await requireRole(request, 'INFLUENCER')); }
  catch (error) { return billingErrorResponse(error); }
}
/** Maps auth, billing and Razorpay errors; anything else is logged and becomes a generic 500. */
export function billingErrorResponse(error: unknown) {
  const auth = toAuthErrorResponse(error); if (auth) return auth;
  if (error instanceof BillingError) return fail(error.code, error.message, error.status);
  if (error instanceof RazorpayError) {
    console.error('[billing] Razorpay request failed', error.status);
    return fail('payment_provider_error', 'Our payment partner didn’t respond. Please try again in a minute.', 502);
  }
  console.error('[billing] request failed', error instanceof Error ? error.name : 'UnknownError');
  return fail('billing_error', 'We couldn’t complete this billing request. Please try again.', 500);
}
