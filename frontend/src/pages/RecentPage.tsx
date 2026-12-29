import { useCallback, useEffect, useState } from 'react';
import { Clock, Loader2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { FileListView } from '../components/files/FileListView';
import { FilePreviewModal } from '../components/files/FilePreviewModal';
import { ShareModal } from '../components/files/ShareModal';
import { MoveFileModal, RenameFileModal } from '../components/files/FileModals';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import type { FileItem, FolderItem } from '../types';

export function RecentPage() {
  const { showToast } = useToast();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [shareFile, setShareFile] = useState<FileItem | null>(null);
  const [renameFile, setRenameFile] = useState<FileItem | null>(null);
  const [moveFile, setMoveFile] = useState<FileItem | null>(null);

  const load = useCallback(async () => {
    try {
      const [filesRes, foldersRes] = await Promise.all([
        api.listFiles({ sort: 'date', order: 'desc', limit: 25 }),
        api.listFolders('all'),
      ]);
      setFiles(filesRes.files);
      setFolders(foldersRes.folders);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load recent files', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <AppShell title="Recent Files">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Recent files
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Your latest 25 uploaded files across all folders.
          </p>
        </div>

        {loading ? (
          <div className="surface rounded-lg py-20 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : files.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No recent files"
            description="Files you upload will appear here sorted from newest to oldest."
          />
        ) : (
          <FileListView
            files={files}
            viewMode="list"
            onPreview={(f) => void handlePreview(f)}
            onDownload={(f) => void handleDownload(f)}
            onShare={(f) => setShareFile(f)}
            onRename={(f) => setRenameFile(f)}
            onMove={(f) => setMoveFile(f)}
            onDelete={async (f) => {
              await api.deleteFile(f.id, false);
              showToast(`Moved "${f.filename}" to Trash`, 'success');
              void load();
            }}
          />
        )}
      </div>

      <FilePreviewModal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        file={previewFile}
        previewUrl={previewUrl}
        loading={previewLoading}
        onDownload={() => previewFile && void handleDownload(previewFile)}
      />

      <ShareModal open={Boolean(shareFile)} onClose={() => setShareFile(null)} file={shareFile} />

      <RenameFileModal
        open={Boolean(renameFile)}
        onClose={() => setRenameFile(null)}
        file={renameFile}
        onSubmit={async (filename) => {
          if (!renameFile) return;
          await api.updateFile(renameFile.id, { filename });
          showToast('File renamed', 'success');
          await load();
        }}
      />

      <MoveFileModal
        open={Boolean(moveFile)}
        onClose={() => setMoveFile(null)}
        file={moveFile}
        folders={folders}
        onSubmit={async (folderId) => {
          if (!moveFile) return;
          await api.updateFile(moveFile.id, { folderId });
          showToast('File moved', 'success');
          await load();
        }}
      />
    </AppShell>
  );
}
