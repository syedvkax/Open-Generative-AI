import { handleMuapiV1 } from '@/lib/gateway/muapi';

// /api/v1/* — same gateway as /api/api/v1/*. Replaces the old middleware
// rewrite that sent these calls straight to MuAPI without any checks.
// (get_upload_url, upload-binary and creative-agent keep their own routes.)
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path = [] } = await params;
  return handleMuapiV1(request, path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
