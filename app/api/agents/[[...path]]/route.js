import { handleSharedProxy } from '@/lib/gateway/muapi';

// /api/agents/* → MuAPI /agents/*. Off by default: these features live in the
// MuAPI account that all users share (see handleSharedProxy).
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path = [] } = await params;
  return handleSharedProxy(request, 'agents', path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
