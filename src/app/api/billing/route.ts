import { ok } from '@/lib/api-response';
import { billingRoute } from '@/domains/billing/route';
import { getBillingStatus } from '@/domains/billing/service';
/** GET /api/billing: trial, plan, access and payment history for the signed-in creator. */
export async function GET(request: Request) { return billingRoute(request, async claims => ok(await getBillingStatus(claims.userId, claims.email))); }
