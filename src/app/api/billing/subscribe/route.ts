import { z } from 'zod';
import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { billingRoute } from '@/domains/billing/route';
import { startSubscription } from '@/domains/billing/service';
const schema = z.object({ plan: z.enum(['monthly', 'yearly']) });
/** POST /api/billing/subscribe {plan}: returns what Razorpay Checkout needs to open. */
export async function POST(request: Request) { return billingRoute(request, async claims => {
  const { data, error } = await parseBody(request, schema); if (error) return error;
  return ok(await startSubscription(claims.userId, data.plan));
}); }
