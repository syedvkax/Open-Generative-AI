import { handleSharedProxy } from '@/lib/gateway/muapi';

// /api/v1/creative-agent/* (Design Agent). Off by default, like workflows
// and agents, because it runs in the MuAPI account all users share.
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path = [] } = await params;
  return handleSharedProxy(request, 'api/v1/creative-agent', path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
