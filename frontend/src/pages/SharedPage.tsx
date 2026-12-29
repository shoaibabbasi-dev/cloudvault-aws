import { useCallback, useEffect, useState } from 'react';
import { Share2, Download, Ban, Loader2, Users } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { FileTypeIcon } from '../components/ui/FileTypeIcon';
import { api } from '../lib/api';
import { formatBytes, formatDateTime } from '../lib/format';
import { useToast } from '../context/ToastContext';
import type { SharedByMeItem, SharedWithMeItem } from '../types';

export function SharedPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'by-me' | 'with-me'>('by-me');
  const [sharedByMe, setSharedByMe] = useState<SharedByMeItem[]>([]);
  const [sharedWithMe, setSharedWithMe] = useState<SharedWithMeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.listShares();
      setSharedByMe(res.sharedByMe);
      setSharedWithMe(res.sharedWithMe);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load shared files', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRevoke = async (item: SharedByMeItem) => {
    if (!window.confirm(`Revoke sharing link for "${item.filename}"?`)) return;
    try {
      await api.revokeShare(item.id);
      showToast('Sharing link revoked', 'success');
      void load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to revoke link', 'error');
    }
  };

  const handleDownloadReceived = async (item: SharedWithMeItem) => {
    try {
      const res = await api.accessSharedWithMe(item.id, 'download');
      const a = document.createElement('a');
      a.href = res.downloadUrl;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to download shared file', 'error');
    }
  };

  return (
    <AppShell title="Shared Files">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Shared files
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Manage expiring read-only links and files shared with your email.
            </p>
          </div>

          <div
            className="inline-flex rounded-md p-0.5 self-start sm:self-auto"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
            }}
          >
            <button
              type="button"
              onClick={() => setTab('by-me')}
              className="px-3 h-8 rounded text-xs font-medium cursor-pointer"
              style={
                tab === 'by-me'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Shared by me ({sharedByMe.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('with-me')}
              className="px-3 h-8 rounded text-xs font-medium cursor-pointer"
              style={
                tab === 'with-me'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Shared with me ({sharedWithMe.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="surface rounded-lg py-20 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : tab === 'by-me' ? (
          sharedByMe.length === 0 ? (
            <EmptyState
              icon={Share2}
              title="No sharing links created"
              description="Open My Files and click the share icon on any file to create a temporary read-only link."
            />
          ) : (
            <div className="surface rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="text-[11px] uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-muted)',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <th className="py-2.5 pl-4 pr-3 font-medium">File</th>
                      <th className="py-2.5 px-3 font-medium hidden md:table-cell">Recipient</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium hidden sm:table-cell">Views</th>
                      <th className="py-2.5 px-3 font-medium hidden lg:table-cell">Expires</th>
                      <th className="py-2.5 pl-3 pr-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sharedByMe.map((item, idx) => {
                      const statusVariant = !item.isActive
                        ? 'neutral'
                        : item.isExpired
                          ? 'warning'
                          : 'success';
                      const statusLabel = !item.isActive
                        ? 'Revoked'
                        : item.isExpired
                          ? 'Expired'
                          : 'Active';

                      return (
                        <tr
                          key={item.id}
                          style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
                        >
                          <td className="py-3 pl-4 pr-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <FileTypeIcon fileType={item.fileType} size="sm" />
                              <div className="min-w-0">
                                <p
                                  className="text-sm font-medium truncate max-w-[240px]"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {item.filename}
                                </p>
                                <p
                                  className="text-[11px] font-mono"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  Token: {item.tokenPrefix}… · {formatBytes(item.fileSize)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td
                            className="py-3 px-3 text-xs hidden md:table-cell"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.recipientEmail || 'Anyone with link'}
                          </td>
                          <td className="py-3 px-3">
                            <Badge variant={statusVariant}>{statusLabel}</Badge>
                          </td>
                          <td
                            className="py-3 px-3 text-xs font-mono tabular-nums hidden sm:table-cell"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.accessCount}
                          </td>
                          <td
                            className="py-3 px-3 text-xs tabular-nums hidden lg:table-cell whitespace-nowrap"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatDateTime(item.expiresAt)}
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right">
                            {item.isActive && !item.isExpired && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void handleRevoke(item)}
                                style={{ color: 'var(--danger)' }}
                              >
                                <Ban className="h-3.5 w-3.5" />
                                Revoke
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : sharedWithMe.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nothing shared with you yet"
            description="When another CloudVault user shares a file with your email address, it will appear here."
          />
        ) : (
          <div className="surface rounded-lg divide-y" style={{ borderColor: 'var(--border)' }}>
            {sharedWithMe.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileTypeIcon fileType={item.fileType} size="sm" />
                  <div className="min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.filename}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      From {item.ownerName} ({item.ownerEmail}) · {formatBytes(item.fileSize)} ·
                      Expires {formatDateTime(item.expiresAt)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleDownloadReceived(item)}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
