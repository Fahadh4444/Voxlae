import { fail, ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { adminLinkRoute } from '@/domains/links/route';
import { moderateLink } from '@/domains/links/service';
import { moderateLinkSchema, normalizeCode } from '@/domains/links/validation';

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) { return adminLinkRoute(request, async () => {
  const code = normalizeCode((await params).code); if (!code) return fail('link_not_found', 'We couldn’t find that link.', 404);
  const { data, error } = await parseBody(request, moderateLinkSchema); if (error) return error;
  await moderateLink(code, data.action);
  return ok(null);
}); }
