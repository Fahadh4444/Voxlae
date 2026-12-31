import { fail, ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { linkRoute } from '@/domains/links/route';
import { reportLink } from '@/domains/links/service';
import { codeFromInput, reportLinkSchema } from '@/domains/links/validation';

/** Public: whoever scanned a link can report it without an account. */
export async function POST(request: Request) { return linkRoute(async () => {
  const { data, error } = await parseBody(request, reportLinkSchema); if (error) return error;
  const code = codeFromInput(data.link);
  if (!code) return fail('validation_error', 'Enter the link or its 6-character code.', 400);
  await reportLink(request, code, data.reason, data.details);
  return ok(null);
}); }
