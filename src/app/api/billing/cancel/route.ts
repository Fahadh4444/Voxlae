import { ok } from '@/lib/api-response';
import { billingRoute } from '@/domains/billing/route';
import { cancelSubscription, getBillingStatus } from '@/domains/billing/service';
/** POST /api/billing/cancel: stops renewal; access continues until the paid period ends. */
export async function POST(request: Request) { return billingRoute(request, async claims => {
  await cancelSubscription(claims.userId);
  return ok(await getBillingStatus(claims.userId, claims.email));
}); }
