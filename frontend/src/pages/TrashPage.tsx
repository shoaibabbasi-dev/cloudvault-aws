import { useCallback, useEffect, useState } from 'react';
import { Trash2, RotateCcw, Loader2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FileTypeIcon } from '../components/ui/FileTypeIcon';
import { api } from '../lib/api';
import { formatBytes, formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { FileItem } from '../types';

export function TrashPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [emptying, setEmptying] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.listFiles({ trashed: true, sort: 'date', order: 'desc' });
      setFiles(res.files);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load Trash', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRestore = async (file: FileItem) => {
    try {
      await api.restoreFile(file.id);
      showToast(`Restored "${file.filename}"`, 'success');
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Restore failed', 'error');
    }
  };

  const handleDeleteForever = async (file: FileItem) => {
    if (!window.confirm(`Permanently delete "${file.filename}" from storage? This cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteFile(file.id, true);
      showToast(`Permanently deleted "${file.filename}"`, 'success');
      await Promise.all([load(), refreshUser()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleEmptyTrash = async () => {
    if (!window.confirm(`Permanently delete all ${files.length} files in Trash?`)) return;
    setEmptying(true);
    try {
      const res = await api.emptyTrash();
      showToast(`Removed ${res.deletedCount} file${res.deletedCount === 1 ? '' : 's'}`, 'success');
      await Promise.all([load(), refreshUser()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to empty Trash', 'error');
    } finally {
      setEmptying(false);
    }
  };

  return (
    <AppShell title="Trash">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Trash
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Restore deleted files or permanently remove them from cloud storage to free quota.
            </p>
          </div>
          {files.length > 0 && (
            <Button
              variant="danger"
              size="sm"
              loading={emptying}
              onClick={() => void handleEmptyTrash()}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Empty Trash
            </Button>
          )}
        </div>

        {loading ? (
          <div className="surface rounded-lg py-20 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : files.length === 0 ? (
          <EmptyState
            icon={Trash2}
            title="Trash is empty"
            description="Deleted files stay here until you restore them or permanently delete them."
          />
        ) : (
          <div className="surface rounded-lg divide-y" style={{ borderColor: 'var(--border)' }}>
            {files.map((file) => (
              <div
                key={file.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                    <p className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(file.fileSize)} · Trashed{' '}
                      {file.deletedAt ? formatDate(file.deletedAt) : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => void handleRestore(file)}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleDeleteForever(file)}
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete forever
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
