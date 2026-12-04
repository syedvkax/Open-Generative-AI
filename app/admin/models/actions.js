'use server';

import { requireAdminAction, logAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRawModel, refreshModelSettings } from '@/lib/catalog';
import { done } from '@/lib/adminActions';

export async function saveModelSetting(formData) {
  const { user } = await requireAdminAction(['owner', 'support']);
  const modelId = String(formData.get('modelId') || '');
  const back = String(formData.get('back') || '/admin/models');
  const page = back.startsWith('/admin/models') ? back : '/admin/models';
  if (!getRawModel(modelId)) done(page, 'Unknown model.');

  const markup = Number(formData.get('markup') || 1);
  const sortRaw = String(formData.get('sort') || '').trim();
  const sort = sortRaw === '' ? null : Number.parseInt(sortRaw, 10);
  if (!Number.isFinite(markup) || markup < 0.5 || markup > 10) done(page, 'Markup must be between 0.5 and 10 (1 = normal price).');

  const row = {
    model_id: modelId,
    enabled: formData.get('enabled') === 'on',
    featured: formData.get('featured') === 'on',
    is_new: formData.get('is_new') === 'on',
    markup: Math.round(markup * 1000) / 1000,
    sort: Number.isFinite(sort) ? sort : null,
    updated_by: user.email,
    updated_at: new Date().toISOString(),
  };
  const { error } = await createAdminClient().from('model_settings').upsert(row);
  if (error) done(page, `Could not save: ${error.message}`);
  refreshModelSettings();
  await logAdmin(user.email, 'model.update', modelId, row);
  done(page, `Saved ${modelId}.`);
}
