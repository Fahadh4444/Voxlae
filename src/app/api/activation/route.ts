import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { authErrorResponse } from '@/lib/auth-errors';
import { fail, ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { getOwnStore } from '@/domains/store/service';
import { recordActivation } from '@/domains/activation/service';
import { sql } from 'drizzle-orm';
import { db } from '@/db';

// Server milestones cannot be submitted from the browser.
const schema = z.object({event:z.literal('store_link_copied')}).strict();
export async function GET(request: Request) {
  try {
    const claims = await requireRole(request,'INFLUENCER');
    const rows = await db.execute<{ [key:string]:unknown; event:string }>(sql`SELECT event FROM creator_activation_events WHERE user_id=${claims.userId}`);
    return ok(rows.map(row=>row.event));
  } catch (error) { return authErrorResponse(error); }
}
export async function POST(request: Request) {
  try {
    const claims = await requireRole(request,'INFLUENCER');
    const {data,error} = await parseBody(request,schema);
    if (error) return error;
    const store = await getOwnStore(claims.userId);
    if (!store?.published) return fail('store_not_published','Publish your store before sharing its link.',409);
    await recordActivation(claims.userId,data.event);
    return ok(null);
  } catch (error) { return authErrorResponse(error); }
}
