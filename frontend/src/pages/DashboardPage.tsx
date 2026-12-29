import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HardDrive,
  FileText,
  Folder,
  Share2,
  Upload,
  ArrowRight,
  Loader2,
  Activity,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { FileTypeIcon } from '../components/ui/FileTypeIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { UploadModal } from '../components/files/UploadModal';
import { FilePreviewModal } from '../components/files/FilePreviewModal';
import { api } from '../lib/api';
import { ACTION_LABELS, CATEGORY_LABELS, formatBytes, formatRelativeTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { DashboardStats, FileItem, FolderItem } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, foldersRes] = await Promise.all([
        api.dashboardStats(),
        api.listFolders('all'),
      ]);
      setStats(statsRes);
      setFolders(foldersRes.folders);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePreview = async (file: FileItem) => {
    setPreviewFile(file);
    setPreviewUrl(null);
    setPreviewLoading(true);
    try {
      const res = await api.getDownloadUrl(file.id, 'preview');
      setPreviewUrl(res.downloadUrl);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Preview unavailable', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async (file: FileItem) => {
    try {
      const res = await api.getDownloadUrl(file.id, 'download');
      const a = document.createElement('a');
      a.href = res.downloadUrl;
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Download failed', 'error');
    }
  };

  const firstName = user?.name.split(' ')[0] || 'there';
  const nonEmptyCategories = (stats?.categories || []).filter((c) => c.count > 0);

  return (
    <AppShell title="Dashboard" onQuickUpload={() => setUploadOpen(true)}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Welcome back, {firstName}
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Overview of your cloud storage, recent uploads, and account activity.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/files">
              <Button variant="secondary" size="md">
                Browse files
              </Button>
            </Link>
            <Button variant="primary" size="md" onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" />
              Upload
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="surface rounded-lg py-20 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : stats ? (
          <>
            {/* Top metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  label: 'Storage used',
                  value: formatBytes(stats.storage.used),
                  sub: `${stats.storage.usagePercent}% of ${formatBytes(stats.storage.quota)}`,
                  icon: HardDrive,
                },
                {
                  label: 'Available space',
                  value: formatBytes(stats.storage.available),
                  sub: `Max ${stats.storage.maxUploadSizeMb} MB per upload`,
                  icon: FileText,
                },
                {
                  label: 'Total files',
                  value: String(stats.counts.files),
                  sub: `${stats.counts.folders} folder${stats.counts.folders === 1 ? '' : 's'}`,
                  icon: Folder,
                },
                {
                  label: 'Active shares',
                  value: String(stats.counts.activeShares),
                  sub: `${stats.counts.trashed} in Trash`,
                  icon: Share2,
                },
              ].map(({ label, value, sub, icon: Icon }) => (
                <div key={label} className="surface rounded-lg p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {label}
                    </span>
                    <Icon className="h-4 w-4" style={{ color: 'var(--text-muted)' }} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p
                      className="text-xl font-semibold tracking-tight tabular-nums"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {value}
                    </p>
                    <p className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Storage bar + Category breakdown */}
            <div className="surface rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Storage utilization
                  </h2>
                  <p className="text-xs mt-0.5 font-mono" style={{ color: 'var(--text-muted)' }}>
                    {stats.storage.bucketLabel}
                  </p>
                </div>
                <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {formatBytes(stats.storage.used)} / {formatBytes(stats.storage.quota)}
                </span>
              </div>

              <div
                className="h-2.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(stats.storage.usagePercent, stats.storage.used > 0 ? 1.5 : 0)}%`,
                    backgroundColor:
                      stats.storage.usagePercent >= 90 ? 'var(--danger)' : 'var(--accent)',
                  }}
                />
              </div>

              {nonEmptyCategories.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {nonEmptyCategories.map((c) => (
                    <span
                      key={c.category}
                      className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {CATEGORY_LABELS[c.category]}
                      </span>
                      <span className="tabular-nums font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {c.count} · {formatBytes(c.bytes)}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Two-column body: Recent files & Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Recent files
                  </h2>
                  <Link
                    to="/files"
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    View all
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {stats.recentFiles.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="No files uploaded yet"
                    description="Upload your first PDF, document, image, or archive to store it securely."
                    action={
                      <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
                        <Upload className="h-3.5 w-3.5" />
                        Upload file
                      </Button>
                    }
                  />
                ) : (
                  <div className="surface rounded-lg divide-y" style={{ borderColor: 'var(--border)' }}>
                    {stats.recentFiles.map((file) => (
                      <div
                        key={file.id}
                        onClick={() => void handlePreview(file)}
                        className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-(--bg-hover)"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileTypeIcon fileType={file.fileType} size="sm" />
                          <div className="min-w-0">
                            <p
                              className="text-sm font-medium truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {file.filename}
                            </p>
                            <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                              {file.folderName || 'My Files'} · {formatRelativeTime(file.uploadedAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className="text-xs font-mono tabular-nums shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatBytes(file.fileSize)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Recent activity
                </h2>

                {stats.recentActivity.length === 0 ? (
                  <EmptyState
                    icon={Activity}
                    title="No activity yet"
                    description="Uploads, downloads, folder changes, and shares will appear here."
                  />
                ) : (
                  <div className="surface rounded-lg divide-y" style={{ borderColor: 'var(--border)' }}>
                    {stats.recentActivity.map((item) => (
                      <div key={item.id} className="px-4 py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className="text-xs font-medium"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {ACTION_LABELS[item.action] || item.action}
                          </p>
                          <p
                            className="text-xs truncate mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {item.description}
                          </p>
                        </div>
                        <span
                          className="text-[11px] tabular-nums shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        folders={folders}
        onUploaded={() => {
          showToast('File upload complete', 'success');
          void loadData();
        }}
      />

      <FilePreviewModal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        file={previewFile}
        previewUrl={previewUrl}
        loading={previewLoading}
        onDownload={() => previewFile && void handleDownload(previewFile)}
      />
    </AppShell>
  );
}
