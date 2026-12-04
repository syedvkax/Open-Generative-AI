import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

// Ends an admin server action: refresh the page and show a message.
export function done(path, message) {
  revalidatePath(path);
  redirect(`${path}${path.includes('?') ? '&' : '?'}msg=${encodeURIComponent(message)}`);
}
