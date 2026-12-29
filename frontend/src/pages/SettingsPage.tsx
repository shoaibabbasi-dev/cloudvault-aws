import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cloud, HardDrive, ShieldAlert } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api, setStoredToken } from '../lib/api';
import { formatBytes, formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export function SettingsPage() {
  const { user, system, setUser, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({ name });
      setUser(res.user);
      showToast('Profile updated', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password changed successfully', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to change password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !window.confirm(
        'This will permanently delete your account, all folders, and all files stored in S3/storage. Continue?',
      )
    ) {
      return;
    }
    setDeletingAccount(true);
    try {
      await api.deleteAccount({ password: deletePassword });
      setStoredToken(null);
      setUser(null);
      await refreshUser();
      showToast('Account permanently deleted', 'success');
      navigate('/');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not delete account', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  const isS3 = system?.storageProvider === 's3';

  return (
    <AppShell title="Settings">
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Profile &amp; Settings
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Manage your account information, security, and appearance preferences.
          </p>
        </div>

        {/* Profile */}
        <form onSubmit={handleSaveProfile} className="surface rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Account profile
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Member since {user ? formatDate(user.createdAt) : '—'}
              </p>
            </div>
            <Badge variant={isS3 ? 'success' : 'warning'}>
              {isS3 ? <Cloud className="h-3 w-3" /> : <HardDrive className="h-3 w-3" />}
              {isS3 ? 'AWS S3' : 'Local Dev Mode'}
            </Badge>
          </div>

          <Input
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input label="Email address" value={user?.email || ''} disabled />

          <div
            className="rounded-md px-3.5 py-2.5 flex items-center justify-between text-xs"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>Storage used</span>
            <span className="font-mono tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
              {user ? `${formatBytes(user.storageUsed)} / ${formatBytes(user.storageQuota)}` : '—'}
            </span>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" loading={savingProfile}>
              Save profile
            </Button>
          </div>
        </form>

        {/* Appearance */}
        <div className="surface rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Appearance
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Choose between crisp light mode and slate dark mode.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 max-w-xs">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className="h-9 rounded-md text-xs font-medium capitalize cursor-pointer"
                style={
                  theme === mode
                    ? {
                        backgroundColor: 'var(--accent-subtle)',
                        color: 'var(--accent)',
                        border: '1px solid var(--accent-border)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-strong)',
                      }
                }
              >
                {mode} mode
              </button>
            ))}
          </div>
        </div>

        {/* Password */}
        <form onSubmit={handleChangePassword} className="surface rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Change password
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Passwords are hashed with bcrypt before being stored in PostgreSQL.
            </p>
          </div>
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            required
          />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" loading={savingPassword}>
              Update password
            </Button>
          </div>
        </form>

        {/* Danger Zone */}
        <form
          onSubmit={handleDeleteAccount}
          className="rounded-lg p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--danger-border)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--danger)' }} />
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--danger)' }}>
                Delete account
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Permanently deletes your profile, folders, share links, activity logs, and every
                file stored under your account prefix in cloud storage.
              </p>
            </div>
          </div>

          <Input
            label="Confirm your password"
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Enter password to permanently delete"
            required
          />

          <div className="flex justify-end">
            <Button type="submit" variant="danger" size="sm" loading={deletingAccount}>
              Delete my account
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
