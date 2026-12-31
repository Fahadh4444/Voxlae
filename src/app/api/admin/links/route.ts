import { fail, ok } from '@/lib/api-response';
import { adminLinkRoute } from '@/domains/links/route';
import { listLinksForReview } from '@/domains/links/service';
import { codeFromInput } from '@/domains/links/validation';

export async function GET(request: Request) { return adminLinkRoute(request, async () => {
  const search = new URL(request.url).searchParams.get('link')?.trim();
  const code = search ? codeFromInput(search) : null;
  if (search && !code) return fail('validation_error', 'Enter the link or its 6-character code.', 400);
  return ok(await listLinksForReview(code));
}); }
