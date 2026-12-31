import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { ownerLinkRoute } from '@/domains/links/route';
import { createLink, listLinks } from '@/domains/links/service';
import { createLinkSchema } from '@/domains/links/validation';

export async function GET(request: Request) { return ownerLinkRoute(request, async userId => ok(await listLinks(userId))); }
export async function POST(request: Request) { return ownerLinkRoute(request, async userId => {
  const { data, error } = await parseBody(request, createLinkSchema); if (error) return error;
  return ok(await createLink(userId, data.destination, data.label));
}); }
