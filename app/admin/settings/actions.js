'use server';

import { requireAdminAction, logAdmin } from '@/lib/admin';
import { SETTING_FIELDS, getSettings, parseSettingValue, saveSetting } from '@/lib/settings';
import { done } from '@/lib/adminActions';

export async function saveSettings(formData) {
  const { user } = await requireAdminAction(['owner']);
  const current = await getSettings();
  const changed = {};
  try {
    for (const field of SETTING_FIELDS) {
      // Unchecked checkboxes send nothing: that means false.
      const raw = field.type === 'bool' ? formData.get(field.key) : formData.get(field.key) ?? '';
      const value = parseSettingValue(field, raw);
      if (JSON.stringify(value) !== JSON.stringify(current[field.key])) {
        await saveSetting(field.key, value, user.email);
        changed[field.key] = value;
      }
    }
  } catch (error) {
    done('/admin/settings', error.message);
  }
  if (formData.get('reset_cover_spend') === 'on') {
    await saveSetting('cover_spent_usd', 0, user.email);
    changed.cover_spent_usd = 0;
  }
  if (Object.keys(changed).length) await logAdmin(user.email, 'settings.update', null, changed);
  done('/admin/settings', Object.keys(changed).length ? `Saved: ${Object.keys(changed).join(', ')}. Live within a minute.` : 'Nothing changed.');
}
