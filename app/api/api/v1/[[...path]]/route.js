import { handleMuapiV1 } from '@/lib/gateway/muapi';

// /api/api/v1/* — what the studio calls in the browser (its BASE_URL is /api).
// Every call is checked for a signed-in user and billed in credits.
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path = [] } = await params;
  return handleMuapiV1(request, path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
