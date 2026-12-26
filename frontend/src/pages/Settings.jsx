import { useEffect, useState, useRef } from 'react';
import { Save, Shield, Upload, DatabaseBackup, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://client-management-system-api.onrender.com/api').replace(/\/api\/?$/, '');

export default function Settings() {
  const toast = useToast();
  const { user } = useAuth();
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(!!user?.two_factor_enabled);
  const [togglingTwoFactor, setTogglingTwoFactor] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const logoInput = useRef(null);

  useEffect(() => {
    api.get('/settings').then(({ data }) => setSettings(data.data)).finally(() => setLoading(false));
    api.get('/settings/public').then(({ data }) => setLogoPreview(data.data.company_logo)).catch(() => {});
  }, []);

  const handleToggleTwoFactor = async () => {
    setTogglingTwoFactor(true);
    const next = !twoFactorEnabled;
    try {
      await api.put('/auth/2fa', { enabled: next });
      setTwoFactorEnabled(next);
      toast.success(next ? 'Two-factor login enabled. You\'ll get a code by email next time you sign in.' : 'Two-factor login disabled.');
    } catch {
      toast.error('Failed to update two-factor setting.');
    } finally {
      setTogglingTwoFactor(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    setUploadingLogo(true);
    try {
      const { data } = await api.post('/settings/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setLogoPreview(data.logoPath);
      toast.success('Company logo updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const { data } = await api.get('/settings/backup', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([data], { type: 'application/sql' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `crm-backup-${new Date().toISOString().slice(0, 10)}.sql`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Database backup downloaded.');
    } catch {
      toast.error('Backup failed. Is mysqldump available on the server (see MYSQLDUMP_PATH in .env)?');
    } finally {
      setBackingUp(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/settings', settings);
      toast.success('Settings saved successfully.');
    } catch { toast.error('Failed to save settings.'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', pwForm);
      toast.success('Password changed successfully.');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to change password.'); }
  };

  if (loading) return <div className="skeleton h-64" />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form onSubmit={handleSaveSettings} className="card space-y-4">
        <h3 className="font-semibold">Company & System Settings</h3>
        <div><label className="label">Company Name</label><input className="input" value={settings.company_name || ''} onChange={(e) => setSettings({ ...settings, company_name: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Currency</label><input className="input" value={settings.currency || ''} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} /></div>
          <div><label className="label">Currency Symbol</label><input className="input" value={settings.currency_symbol || ''} onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Timezone</label><input className="input" value={settings.timezone || ''} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} /></div>
          <div>
            <label className="label">Date Format</label>
            <select className="input" value={settings.date_format || ''} onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}>
              <option value="DD-MM-YYYY">DD-MM-YYYY</option>
              <option value="MM-DD-YYYY">MM-DD-YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="label">Company Logo</label>
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
              {logoPreview ? <img src={`${API_ORIGIN}${logoPreview}`} alt="Company logo" className="w-full h-full object-cover" /> : <Upload size={18} className="text-slate-400" />}
            </div>
            <div>
              <button type="button" onClick={() => logoInput.current?.click()} disabled={uploadingLogo} className="btn-secondary text-xs py-1.5">
                {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              </button>
              <input ref={logoInput} type="file" accept=".jpg,.jpeg,.png" className="hidden" onChange={handleLogoUpload} />
              <p className="text-xs text-slate-400 mt-1">JPG or PNG. Shown on the login page.</p>
            </div>
          </div>
        </div>
        <button className="btn-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}</button>
      </form>

      <div className="space-y-4">
        <form onSubmit={handleChangePassword} className="card space-y-4">
          <h3 className="font-semibold">Change Password</h3>
          <div><label className="label">Current Password</label><input type="password" required className="input" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} /></div>
          <div><label className="label">New Password</label><input type="password" required className="input" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} /></div>
          <button className="btn-primary">Change Password</button>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-medium text-sm mb-2">Your Profile</h4>
            <p className="text-sm text-slate-500">Name: {user?.name}</p>
            <p className="text-sm text-slate-500">Email: {user?.email}</p>
            <p className="text-sm text-slate-500">Role: {user?.role_name}</p>
          </div>
        </form>

        <div className="card space-y-4">
          <h3 className="font-semibold flex items-center gap-2"><Shield size={17} /> Security & Data</h3>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Two-Factor Login (Email OTP)</p>
              <p className="text-xs text-slate-400 mt-0.5">Require a 6-digit email code at every sign-in.</p>
            </div>
            <button
              onClick={handleToggleTwoFactor}
              disabled={togglingTwoFactor}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${twoFactorEnabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <span className="inline-block h-4.5 w-4.5 transform rounded-full bg-white transition-transform" style={{ height: 18, width: 18, transform: twoFactorEnabled ? 'translateX(22px)' : 'translateX(3px)' }} />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Export & Backup</p>
              <p className="text-xs text-slate-400 mt-0.5">Download a full .sql dump of the database.</p>
            </div>
            <button onClick={handleBackup} disabled={backingUp} className="btn-secondary text-xs py-1.5 shrink-0">
              {backingUp ? <Loader2 size={14} className="animate-spin" /> : <DatabaseBackup size={14} />} {backingUp ? 'Preparing...' : 'Download Backup'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

