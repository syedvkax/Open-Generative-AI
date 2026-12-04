import AdminShell, { btnPrimary, input, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { SETTING_FIELDS, getSettings } from '@/lib/settings';
import { saveSettings } from './actions';

export const metadata = { title: 'Site settings (admin)' };
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/settings'), '/admin/settings');
  const params = (await searchParams) || {};
  const settings = await getSettings();

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/settings" title="Site settings"
      subtitle="Changes go live within about a minute. Every change is recorded in the action log." message={params.msg}>
      <form action={saveSettings} className={`${card} space-y-5 max-w-3xl`}>
        {SETTING_FIELDS.map((field) => {
          const value = settings[field.key];
          if (field.type === 'bool') {
            return (
              <label key={field.key} className="flex items-center gap-3 text-sm">
                <input type="checkbox" name={field.key} defaultChecked={Boolean(value)} className="h-4 w-4" />
                {field.label}
              </label>
            );
          }
          return (
            <label key={field.key} className="block text-sm space-y-1">
              <span className="text-white/70">{field.label}</span>
              <input name={field.key} defaultValue={Array.isArray(value) ? value.join(', ') : value ?? ''} className={`${input} w-full`} />
            </label>
          );
        })}
        <label className="flex items-center gap-3 text-sm text-white/60">
          <input type="checkbox" name="reset_cover_spend" className="h-4 w-4" />
          Reset the cover spending counter (now ${Number(settings.cover_spent_usd || 0).toFixed(2)})
        </label>
        <button className={btnPrimary}>Save settings</button>
      </form>
    </AdminShell>
  );
}
