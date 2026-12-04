import { z } from 'zod';
import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { billingRoute } from '@/domains/billing/route';
import { confirmCheckout, getBillingStatus } from '@/domains/billing/service';
const id = z.string().min(4).max(40).regex(/^[A-Za-z0-9_]+$/);
const schema = z.object({ paymentId: id, subscriptionId: id, signature: z.string().regex(/^[a-f0-9]{64}$/) });
/** POST /api/billing/confirm: verifies Razorpay Checkout's signature and returns the new status. */
export async function POST(request: Request) { return billingRoute(request, async claims => {
  const { data, error } = await parseBody(request, schema); if (error) return error;
  await confirmCheckout(claims.userId, data);
  return ok(await getBillingStatus(claims.userId, claims.email));
}); }
