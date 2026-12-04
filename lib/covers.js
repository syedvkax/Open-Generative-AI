import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';

// Website pictures/clips for models and studios, managed in /admin/covers.
// Keys: 'model:<model id>' or 'studio:<studio id>'.

async function loadCovers() {
  try {
    const { data, error } = await createAdminClient()
      .from('media_covers')
      .select('key, url, kind')
      .eq('status', 'ready')
      .not('url', 'is', null);
    if (error) return {};
    return Object.fromEntries((data || []).map((row) => [row.key, { url: row.url, kind: row.kind }]));
  } catch {
    return {};
  }
}

const cached = unstable_cache(loadCovers, ['media-covers'], { tags: ['covers'], revalidate: 300 });

export async function getCovers() {
  return cached();
}

export function refreshCovers() {
  revalidateTag('covers');
}

export const COVER_BUCKET = 'covers';

// Saves a file we fetched (e.g. a generated output) into our own storage,
// so pictures don't depend on someone else's CDN. Returns the public URL.
export async function storeCoverFromUrl(key, sourceUrl) {
  const response = await fetch(sourceUrl, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not download the result (${response.status})`);
  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 50 * 1024 * 1024) throw new Error('The result is larger than 50 MB.');
  const kind = contentType.startsWith('video/') || /\.(mp4|webm|mov)(\?|$)/i.test(sourceUrl) ? 'video' : 'image';
  const ext = kind === 'video' ? 'mp4' : (contentType.split('/')[1] || 'png').replace('jpeg', 'jpg').split(';')[0];
  const path = `${key.replace(/[^a-z0-9:_-]/gi, '_').replace(':', '/')}-${Date.now()}.${ext}`;

  const storage = createAdminClient().storage.from(COVER_BUCKET);
  const { error } = await storage.upload(path, bytes, { contentType, upsert: true, cacheControl: '31536000' });
  if (error) throw error;
  const { data } = storage.getPublicUrl(path);
  return { url: data.publicUrl, kind };
}

export function coverPath(key, fileName) {
  const ext = String(fileName || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  return `${key.replace(/[^a-z0-9:_-]/gi, '_').replace(':', '/')}-${Date.now()}.${ext}`;
}
