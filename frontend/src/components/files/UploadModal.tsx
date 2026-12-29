import React, { useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, X, Cloud, HardDrive } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api, uploadWithProgress } from '../../lib/api';
import { ACCEPTED_UPLOAD_EXTENSIONS, formatBytes } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import type { FileItem, FolderItem } from '../../types';

interface UploadEntry {
  id: string;
  file: File;
  progress: number;
  status: 'queued' | 'uploading' | 'done' | 'error';
  error?: string;
}

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  folders: FolderItem[];
  defaultFolderId?: number | null;
  onUploaded: (files: FileItem[]) => void;
}

export function UploadModal({
  open,
  onClose,
  folders,
  defaultFolderId = null,
  onUploaded,
}: UploadModalProps) {
  const { system, refreshUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(
    defaultFolderId ? String(defaultFolderId) : '',
  );
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  React.useEffect(() => {
    if (open) {
      setSelectedFolderId(defaultFolderId ? String(defaultFolderId) : '');
    }
  }, [open, defaultFolderId]);

  const maxSizeMb = system?.maxUploadSizeMb ?? 50;
  const isS3 = system?.storageProvider === 's3';

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const next: UploadEntry[] = Array.from(fileList).map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      progress: 0,
      status: 'queued',
    }));
    setEntries((prev) => [...prev, ...next]);
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleClose = () => {
    if (uploading) return;
    setEntries([]);
    onClose();
  };

  const startUpload = async () => {
    const queue = entries.filter((e) => e.status === 'queued' || e.status === 'error');
    if (queue.length === 0) return;

    setUploading(true);
    const completed: FileItem[] = [];
    const folderId = selectedFolderId ? Number(selectedFolderId) : null;

    for (const entry of queue) {
      setEntries((prev) =>
        prev.map((e) => (e.id === entry.id ? { ...e, status: 'uploading', error: undefined, progress: 0 } : e)),
      );

      try {
        // Step 1: Request short-lived presigned upload URL from backend
        const presigned = await api.requestUploadUrl({
          filename: entry.file.name,
          mimeType: entry.file.type || 'application/octet-stream',
          fileSize: entry.file.size,
          folderId,
        });

        // Step 2: Upload directly to S3 (or signed local dev endpoint)
        await uploadWithProgress(presigned.uploadUrl, entry.file, presigned.headers, (percent) => {
          setEntries((prev) =>
            prev.map((e) => (e.id === entry.id ? { ...e, progress: percent } : e)),
          );
        });

        // Step 3: Confirm upload & persist metadata in PostgreSQL
        const confirmed = await api.confirmUpload(presigned.fileId);
        completed.push(confirmed.file);

        setEntries((prev) =>
          prev.map((e) => (e.id === entry.id ? { ...e, status: 'done', progress: 100 } : e)),
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Upload failed';
        setEntries((prev) =>
          prev.map((e) => (e.id === entry.id ? { ...e, status: 'error', error: message } : e)),
        );
      }
    }

    setUploading(false);
    if (completed.length > 0) {
      await refreshUser();
      onUploaded(completed);
    }
  };

  const pendingCount = entries.filter((e) => e.status === 'queued' || e.status === 'error').length;
  const allDone = entries.length > 0 && pendingCount === 0 && !uploading;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Upload files"
      description={`Direct presigned upload · Max ${maxSizeMb} MB per file`}
      maxWidth="lg"
    >
      <div className="space-y-4">
        <div
          className="flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs"
          style={{
            backgroundColor: isS3 ? 'var(--success-bg)' : 'var(--warning-bg)',
            border: `1px solid ${isS3 ? 'var(--success-border)' : 'var(--warning-border)'}`,
            color: isS3 ? 'var(--success)' : 'var(--warning)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isS3 ? <Cloud className="h-3.5 w-3.5" /> : <HardDrive className="h-3.5 w-3.5" />}
            Target: {isS3 ? system?.bucketLabel : 'Local dev storage (not AWS S3 yet)'}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Destination folder
          </label>
          <select
            value={selectedFolderId}
            onChange={(e) => setSelectedFolderId(e.target.value)}
            disabled={uploading}
            className="w-full h-9 rounded-md px-3 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <option value="">My Files (Root)</option>
            {folders.map((folder) => (
              <option key={folder.id} value={String(folder.id)}>
                {folder.folderName}
              </option>
            ))}
          </select>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg px-5 py-8 text-center cursor-pointer transition-colors"
          style={{
            backgroundColor: dragging ? 'var(--accent-subtle)' : 'var(--bg-canvas)',
            border: `1.5px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
          }}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_UPLOAD_EXTENSIONS}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <div
            className="mx-auto mb-2.5 h-10 w-10 rounded-md flex items-center justify-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              color: 'var(--accent)',
            }}
          >
            <Upload className="h-4 w-4" />
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Drop files here or click to browse
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, JPG, PNG, MP4, ZIP, TXT
          </p>
        </div>

        {entries.length > 0 && (
          <div
            className="rounded-md divide-y max-h-56 overflow-y-auto"
            style={{ border: '1px solid var(--border)' }}
          >
            {entries.map((entry) => (
              <div key={entry.id} className="px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-xs font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {entry.file.name}
                    </p>
                    <p className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(entry.file.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {entry.status === 'done' && (
                      <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--success)' }} />
                    )}
                    {entry.status === 'error' && (
                      <AlertCircle className="h-4 w-4" style={{ color: 'var(--danger)' }} />
                    )}
                    {entry.status === 'uploading' && (
                      <span
                        className="text-[11px] font-mono tabular-nums"
                        style={{ color: 'var(--accent)' }}
                      >
                        {entry.progress}%
                      </span>
                    )}
                    {!uploading && entry.status !== 'done' && (
                      <button
                        type="button"
                        onClick={() => removeEntry(entry.id)}
                        className="p-0.5 rounded hover:opacity-70 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Remove file"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {(entry.status === 'uploading' || entry.status === 'done') && (
                  <div
                    className="h-1 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${entry.progress}%`,
                        backgroundColor:
                          entry.status === 'done' ? 'var(--success)' : 'var(--accent)',
                      }}
                    />
                  </div>
                )}
                {entry.error && (
                  <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                    {entry.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={uploading}>
            {allDone ? 'Done' : 'Cancel'}
          </Button>
          {!allDone && (
            <Button
              variant="primary"
              onClick={startUpload}
              loading={uploading}
              disabled={pendingCount === 0}
            >
              Upload {pendingCount > 0 ? `(${pendingCount})` : ''}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
