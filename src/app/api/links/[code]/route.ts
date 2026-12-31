import { fail, ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { ownerLinkRoute } from '@/domains/links/route';
import { deleteLink, updateLink } from '@/domains/links/service';
import { normalizeCode, updateLinkSchema } from '@/domains/links/validation';

type Context = { params: Promise<{ code: string }> };
const missing = () => fail('link_not_found', 'We couldn’t find that link.', 404);

export async function PATCH(request: Request, { params }: Context) { return ownerLinkRoute(request, async userId => {
  const code = normalizeCode((await params).code); if (!code) return missing();
  const { data, error } = await parseBody(request, updateLinkSchema); if (error) return error;
  return ok(await updateLink(userId, code, data));
}); }
export async function DELETE(request: Request, { params }: Context) { return ownerLinkRoute(request, async userId => {
  const code = normalizeCode((await params).code); if (!code) return missing();
  await deleteLink(userId, code);
  return ok(null);
}); }
