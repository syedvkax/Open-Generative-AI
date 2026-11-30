import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { MUAPI_BASE, forwardToMuapi, handleSharedProxy, unauthorized } from '@/lib/gateway/muapi';

// /api/app/* → MuAPI /app/*.
// The upload-URL call is needed by every studio, so it is always on (for
// signed-in users). Everything else under /app (app interest lists, etc.)
// goes through the shared-studio switch.
export const dynamic = 'force-dynamic';

const UPLOAD_PATHS = new Set(['get_file_upload_url', 'get_upload_file']);

async function handle(request, { params }) {
  const { path = [] } = await params;
  const joined = path.join('/');

  if (!(request.method === 'GET' && UPLOAD_PATHS.has(joined))) {
    return handleSharedProxy(request, 'app', path);
  }

  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { search } = new URL(request.url);
  try {
    const response = await forwardToMuapi(`${MUAPI_BASE}/app/get_file_upload_url${search}`, {
      method: 'GET',
      headers: request.headers,
    });
    const data = await response.json();

    // Send the browser's upload through our checked binary proxy instead of
    // straight to S3 (keeps the original target in a form field).
    if (data?.url) {
      const originalS3Url = data.url;
      data.url = '/api/upload-binary';
      data.fields = { ...data.fields, 'x-proxy-target-url': originalS3Url };
    }
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json({ error: 'Could not prepare the upload.' }, { status: 502 });
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
