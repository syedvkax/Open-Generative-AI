import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { MUAPI_BASE, forwardToMuapi, unauthorized } from '@/lib/gateway/muapi';

// Signed-in users get a pre-signed upload URL; the MuAPI key stays on the server.
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { search } = new URL(request.url);
  try {
    const response = await forwardToMuapi(`${MUAPI_BASE}/app/get_file_upload_url${search}`, {
      method: 'GET',
      headers: request.headers,
    });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json({ error: 'Could not prepare the upload.' }, { status: 502 });
  }
}
