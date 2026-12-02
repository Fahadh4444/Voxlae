import { requireAdmin } from '@/lib/auth';
import { authErrorResponse } from '@/lib/auth-errors';
import { fail, ok } from '@/lib/api-response';
import { activationReport } from '@/domains/activation/service';
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const period = new URL(request.url).searchParams.get('days') ?? '30';
    if (!['7','30','90'].includes(period)) return fail('validation_error','Choose 7, 30 or 90 days.',400);
    return ok(await activationReport(Number(period)));
  } catch (error) { return authErrorResponse(error); }
}
