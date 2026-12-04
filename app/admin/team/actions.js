'use server';

import { requireAdminAction, logAdmin, ROLES } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { isValidEmail } from '@/lib/security';
import { done } from '@/lib/adminActions';

export async function addAdmin(formData) {
  const { user } = await requireAdminAction(['owner']);
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const role = String(formData.get('role') || '');
  if (!isValidEmail(email) || !ROLES.includes(role)) done('/admin/team', 'Enter an email and pick a role.');
  const { error } = await createAdminClient().from('admin_users').upsert({ email, role, added_by: user.email });
  if (error) done('/admin/team', `Could not save: ${error.message}`);
  await logAdmin(user.email, 'team.add', email, { role });
  done('/admin/team', `${email} is now ${role}. They sign in with this email and open /admin.`);
}

export async function removeAdmin(formData) {
  const { user } = await requireAdminAction(['owner']);
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (email === user.email.toLowerCase()) done('/admin/team', 'You cannot remove yourself.');
  await createAdminClient().from('admin_users').delete().eq('email', email);
  await logAdmin(user.email, 'team.remove', email);
  done('/admin/team', `${email} removed from admins.`);
}
