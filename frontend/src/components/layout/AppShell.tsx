import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderOpen,
  Clock,
  Share2,
  Trash2,
  Settings,
  LogOut,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  Upload,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { Logo } from '../Logo';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatBytes } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  onQuickUpload?: () => void;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/files', label: 'My Files', icon: FolderOpen },
  { to: '/recent', label: 'Recent', icon: Clock },
  { to: '/shared', label: 'Shared', icon: Share2 },
  { to: '/trash', label: 'Trash', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children, title, onQuickUpload }: AppShellProps) {
  const { user, system, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const usedPct =
    user && user.storageQuota > 0
      ? Math.min(100, (user.storageUsed / user.storageQuota) * 100)
      : 0;

  const isS3 = system?.storageProvider === 's3';

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/files?q=${encodeURIComponent(q)}` : '/files');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div
        className="flex h-14 items-center justify-between px-4 shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)}>
          <Logo size="sm" />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1.5"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 pt-4 pb-2">
        <Button
          variant="primary"
          className="w-full justify-center"
          onClick={() => {
            setMobileOpen(false);
            if (onQuickUpload) {
              onQuickUpload();
            } else {
              navigate('/files?upload=1');
            }
          }}
        >
          <Upload className="h-4 w-4" />
          Upload file
        </Button>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto" aria-label="Primary">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                isActive ? '' : 'hover:opacity-90',
              )
            }
            style={({ isActive }) =>
              isActive
                ? {
                    backgroundColor: 'var(--accent-subtle)',
                    color: 'var(--accent)',
                  }
                : {
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.85} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div
        className="px-3 py-3 space-y-3 shrink-0"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        {/* Honest storage backend indicator */}
        <div
          className="rounded-md px-2.5 py-2 flex items-center gap-2 text-xs"
          style={{
            backgroundColor: isS3 ? 'var(--success-bg)' : 'var(--warning-bg)',
            border: `1px solid ${isS3 ? 'var(--success-border)' : 'var(--warning-border)'}`,
            color: isS3 ? 'var(--success)' : 'var(--warning)',
          }}
          title={system?.bucketLabel || ''}
        >
          {isS3 ? (
            <Cloud className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <HardDrive className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate font-medium">
            {isS3 ? 'AWS S3 Connected' : 'Local Dev Storage'}
          </span>
        </div>

        {/* Storage meter */}
        {user && (
          <div className="px-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--text-secondary)' }} className="font-medium">
                Storage
              </span>
              <span className="tabular-nums font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {usedPct.toFixed(0)}%
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.max(usedPct, user.storageUsed > 0 ? 2 : 0)}%`,
                  backgroundColor: usedPct >= 90 ? 'var(--danger)' : 'var(--accent)',
                }}
              />
            </div>
            <p className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {formatBytes(user.storageUsed)} of {formatBytes(user.storageQuota)} used
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer hover:opacity-80"
          style={{ color: 'var(--text-secondary)' }}
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex w-60 shrink-0 flex-col sticky top-0 h-screen"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 w-64 max-w-[80vw] h-full flex flex-col"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRight: '1px solid var(--border)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="sticky top-0 z-30 h-14 flex items-center justify-between gap-3 px-4 lg:px-6 shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-1.5"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form
              onSubmit={handleGlobalSearch}
              className="relative w-full max-w-md"
              role="search"
            >
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files by name..."
                className="w-full h-9 rounded-md pl-9 pr-3 text-sm"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid transparent',
                }}
              />
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-md flex items-center justify-center transition-colors cursor-pointer"
              style={{
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--bg-surface)',
              }}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <NavLink
              to="/settings"
              className="flex items-center gap-2 rounded-md px-2 py-1 transition-colors"
              style={{ border: '1px solid transparent' }}
              title={user?.email}
            >
              <div
                className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={{
                  backgroundColor: 'var(--accent-subtle)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                {initials}
              </div>
              <span
                className="hidden sm:block text-sm font-medium max-w-[130px] truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.name}
              </span>
            </NavLink>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 py-6 lg:px-8">
          {title && (
            <h1 className="sr-only">{title}</h1>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
