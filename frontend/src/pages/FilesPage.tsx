import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload,
  FolderPlus,
  Folder,
  LayoutList,
  LayoutGrid,
  ChevronRight,
  Trash2,
  Pencil,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FileListView } from '../components/files/FileListView';
import { UploadModal } from '../components/files/UploadModal';
import { FilePreviewModal } from '../components/files/FilePreviewModal';
import { ShareModal } from '../components/files/ShareModal';
import { FolderModal, MoveFileModal, RenameFileModal } from '../components/files/FileModals';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { FileItem, FolderItem } from '../types';

const TYPE_FILTERS = [
  { value: 'all', label: 'All types' },
  { value: 'documents', label: 'Documents' },
  { value: 'spreadsheets', label: 'Spreadsheets' },
  { value: 'presentations', label: 'Presentations' },
  { value: 'images', label: 'Images' },
  { value: 'videos', label: 'Videos' },
  { value: 'archives', label: 'Archives' },
  { value: 'text', label: 'Text' },
];

export function FilesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sort, setSort] = useState<'date' | 'name' | 'size'>('date');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [uploadOpen, setUploadOpen] = useState(searchParams.get('upload') === '1');
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [renameFolderTarget, setRenameFolderTarget] = useState<FolderItem | null>(null);

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [shareFile, setShareFile] = useState<FileItem | null>(null);
  const [renameFile, setRenameFile] = useState<FileItem | null>(null);
  const [moveFile, setMoveFile] = useState<FileItem | null>(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
    if (searchParams.get('upload') === '1') {
      setUploadOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('upload');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const searchingOrFiltering = Boolean(search.trim()) || typeFilter !== 'all';
      const [foldersRes, filesRes] = await Promise.all([
        api.listFolders('all'),
        api.listFiles({
          search: search.trim() || undefined,
          type: typeFilter,
          folderId: searchingOrFiltering ? 'all' : currentFolderId,
          sort,
          order,
        }),
      ]);
      setFolders(foldersRes.folders);
      setFiles(filesRes.files);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load files', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentFolderId, order, search, showToast, sort, typeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadWorkspace(), 180);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const childFolders = useMemo(() => {
    if (search.trim() || typeFilter !== 'all') return [];
    return folders.filter((f) => f.parentFolderId === currentFolderId);
  }, [folders, currentFolderId, search, typeFilter]);

  const breadcrumbs = useMemo(() => {
    const map = new Map(folders.map((f) => [f.id, f]));
    const chain: FolderItem[] = [];
    let cursor = currentFolderId;
    const seen = new Set<number>();
    while (cursor !== null && !seen.has(cursor)) {
      seen.add(cursor);
      const item = map.get(cursor);
      if (!item) break;
      chain.unshift(item);
      cursor = item.parentFolderId;
    }
    return chain;
  }, [folders, currentFolderId]);

  const handlePreview = async (file: FileItem) => {
    setPreviewFile(file);
    setPreviewUrl(null);
    setPreviewLoading(true);
    try {
      const res = await api.getDownloadUrl(file.id, 'preview');
      setPreviewUrl(res.downloadUrl);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to preview file', 'error');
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

  const handleTrashFile = async (file: FileItem) => {
    try {
      await api.deleteFile(file.id, false);
      showToast(`Moved "${file.filename}" to Trash`, 'success');
      void loadWorkspace();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to move file to Trash', 'error');
    }
  };

  const handleDeleteFolder = async (folder: FolderItem) => {
    if (!window.confirm(`Delete folder "${folder.folderName}"? Files inside will move to My Files.`)) {
      return;
    }
    try {
      await api.deleteFolder(folder.id);
      if (currentFolderId === folder.id) setCurrentFolderId(folder.parentFolderId);
      showToast(`Deleted folder "${folder.folderName}"`, 'success');
      void loadWorkspace();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete folder', 'error');
    }
  };

  return (
    <AppShell title="My Files" onQuickUpload={() => setUploadOpen(true)}>
      <div className="space-y-5">
        {/* Header & breadcrumbs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <nav className="flex items-center flex-wrap gap-1 text-sm" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(null);
                  setSearch('');
                }}
                className="font-semibold hover:underline cursor-pointer"
                style={{
                  color: breadcrumbs.length === 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                My Files
              </button>
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.id} className="inline-flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(crumb.id)}
                    className="hover:underline truncate max-w-[180px] cursor-pointer"
                    style={{
                      fontWeight: idx === breadcrumbs.length - 1 ? 600 : 500,
                      color:
                        idx === breadcrumbs.length - 1
                          ? 'var(--text-primary)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {crumb.folderName}
                  </button>
                </span>
              ))}
            </nav>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {search.trim() || typeFilter !== 'all'
                ? `Showing ${files.length} matching file${files.length === 1 ? '' : 's'} across all folders`
                : `${childFolders.length} folder${childFolders.length === 1 ? '' : 's'} · ${files.length} file${files.length === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setCreateFolderOpen(true)}>
              <FolderPlus className="h-3.5 w-3.5" />
              New folder
            </Button>
            <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              Upload
            </Button>
          </div>
        </div>

        {/* Filter & sort toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by filename..."
              className="h-8 w-48 sm:w-56 rounded-md px-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by file type"
              className="h-8 rounded-md px-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            >
              {TYPE_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={`${sort}-${order}`}
              onChange={(e) => {
                const [s, o] = e.target.value.split('-') as ['date' | 'name' | 'size', 'asc' | 'desc'];
                setSort(s);
                setOrder(o);
              }}
              aria-label="Sort files"
              className="h-8 rounded-md px-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="name-asc">Name (A–Z)</option>
              <option value="name-desc">Name (Z–A)</option>
              <option value="size-desc">Largest first</option>
              <option value="size-asc">Smallest first</option>
            </select>
          </div>

          <div
            className="inline-flex rounded-md p-0.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className="h-7 w-7 rounded flex items-center justify-center cursor-pointer"
              style={
                viewMode === 'list'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <LayoutList className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className="h-7 w-7 rounded flex items-center justify-center cursor-pointer"
              style={
                viewMode === 'grid'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="surface rounded-lg py-20 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Folders section */}
            {childFolders.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Folders
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {childFolders.map((folder) => (
                    <div
                      key={folder.id}
                      onClick={() => setCurrentFolderId(folder.id)}
                      className="surface rounded-lg px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:border-[var(--border-strong)] group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Folder
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--accent)' }}
                          strokeWidth={1.9}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-sm font-medium truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {folder.folderName}
                          </p>
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {folder.fileCount} file{folder.fileCount === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100">
                        <button
                          type="button"
                          title="Rename folder"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenameFolderTarget(folder);
                          }}
                          className="p-1 rounded hover:opacity-70 cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete folder"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteFolder(folder);
                          }}
                          className="p-1 rounded hover:opacity-70 cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Files section */}
            {files.length === 0 && childFolders.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title={search.trim() || typeFilter !== 'all' ? 'No matching files' : 'This folder is empty'}
                description={
                  search.trim() || typeFilter !== 'all'
                    ? 'Try adjusting your search query or file type filter.'
                    : 'Upload files or create a folder to start organizing your cloud storage.'
                }
                action={
                  !search.trim() && typeFilter === 'all' ? (
                    <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
                      <Upload className="h-3.5 w-3.5" />
                      Upload file
                    </Button>
                  ) : undefined
                }
              />
            ) : files.length > 0 ? (
              <div className="space-y-2.5">
                {childFolders.length > 0 && (
                  <h2
                    className="text-xs font-medium uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Files
                  </h2>
                )}
                <FileListView
                  files={files}
                  viewMode={viewMode}
                  onPreview={(f) => void handlePreview(f)}
                  onDownload={(f) => void handleDownload(f)}
                  onShare={(f) => setShareFile(f)}
                  onRename={(f) => setRenameFile(f)}
                  onMove={(f) => setMoveFile(f)}
                  onDelete={(f) => void handleTrashFile(f)}
                />
              </div>
            ) : null}
          </div>
        )}
      </div>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        folders={folders}
        defaultFolderId={currentFolderId}
        onUploaded={() => {
          showToast('Upload complete', 'success');
          void loadWorkspace();
        }}
      />

      <FolderModal
        open={createFolderOpen}
        onClose={() => setCreateFolderOpen(false)}
        title="Create new folder"
        onSubmit={async (name) => {
          await api.createFolder({ folderName: name, parentFolderId: currentFolderId });
          showToast(`Created folder "${name}"`, 'success');
          await loadWorkspace();
        }}
      />

      <FolderModal
        open={Boolean(renameFolderTarget)}
        onClose={() => setRenameFolderTarget(null)}
        title="Rename folder"
        initialName={renameFolderTarget?.folderName || ''}
        onSubmit={async (name) => {
          if (!renameFolderTarget) return;
          await api.updateFolder(renameFolderTarget.id, { folderName: name });
          showToast('Folder renamed', 'success');
          await loadWorkspace();
        }}
      />

      <RenameFileModal
        open={Boolean(renameFile)}
        onClose={() => setRenameFile(null)}
        file={renameFile}
        onSubmit={async (filename) => {
          if (!renameFile) return;
          await api.updateFile(renameFile.id, { filename });
          showToast('File renamed', 'success');
          await loadWorkspace();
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
          await loadWorkspace();
        }}
      />

      <ShareModal
        open={Boolean(shareFile)}
        onClose={() => setShareFile(null)}
        file={shareFile}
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
