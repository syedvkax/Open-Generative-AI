'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { createUploadTarget, saveUploadedCover, checkPendingCovers } from './actions';

export function CoverUploader({ coverKey }) {
  const router = useRouter();
  const input = useRef(null);
  const [state, setState] = useState('');

  async function onFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setState('Uploading…');
    try {
      const target = await createUploadTarget(coverKey, file.name, file.type, file.size);
      if (target.error) throw new Error(target.error);
      const { error } = await createClient().storage.from('covers').uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
      if (error) throw error;
      const saved = await saveUploadedCover(coverKey, target.path, file.type);
      if (saved.error) throw new Error(saved.error);
      setState('Saved');
      router.refresh();
    } catch (error) {
      setState(error.message || 'Upload failed');
    } finally {
      if (input.current) input.current.value = '';
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <label className="inline-flex items-center justify-center h-9 rounded-md px-3 text-sm font-semibold bg-white/10 hover:bg-white/15 cursor-pointer">
        Upload
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm" className="hidden" onChange={onFile} />
      </label>
      {state && <span className="text-xs text-white/50">{state}</span>}
    </span>
  );
}

// While covers are generating, check every 8 seconds and refresh the page.
export function PendingWatcher({ count }) {
  const router = useRouter();
  const [left, setLeft] = useState(count);
  useEffect(() => {
    if (!count) return undefined;
    let stop = false;
    const tick = async () => {
      try {
        const result = await checkPendingCovers();
        if (stop) return;
        setLeft(result.pending);
        if (result.finished) router.refresh();
        if (result.pending > 0) setTimeout(tick, 8000);
      } catch {
        if (!stop) setTimeout(tick, 15000);
      }
    };
    const timer = setTimeout(tick, 4000);
    return () => { stop = true; clearTimeout(timer); };
  }, [count, router]);
  if (!count) return null;
  return <p className="text-sm text-amber-300">Generating {left} cover{left === 1 ? '' : 's'}… this page updates by itself.</p>;
}
