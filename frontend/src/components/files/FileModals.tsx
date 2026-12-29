import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { FileItem, FolderItem } from '../../types';

interface FolderModalProps {
  open: boolean;
  onClose: () => void;
  initialName?: string;
  title?: string;
  onSubmit: (folderName: string) => Promise<void>;
}

export function FolderModal({
  open,
  onClose,
  initialName = '',
  title = 'New folder',
  onSubmit,
}: FolderModalProps) {
  const [name, setName] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError(null);
    }
  }, [open, initialName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a folder name');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(name.trim());
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Folder name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Semester Assignments"
          autoFocus
          error={error || undefined}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface RenameFileModalProps {
  open: boolean;
  onClose: () => void;
  file: FileItem | null;
  onSubmit: (filename: string) => Promise<void>;
}

export function RenameFileModal({ open, onClose, file, onSubmit }: RenameFileModalProps) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && file) {
      setName(file.filename);
      setError(null);
    }
  }, [open, file]);

  if (!file) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Filename cannot be empty');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(name.trim());
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Rename failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Rename file"
      description={`Original format (.${file.fileType}) is preserved automatically.`}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New filename"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          error={error || undefined}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Rename
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface MoveFileModalProps {
  open: boolean;
  onClose: () => void;
  file: FileItem | null;
  folders: FolderItem[];
  onSubmit: (folderId: number | null) => Promise<void>;
}

export function MoveFileModal({ open, onClose, file, folders, onSubmit }: MoveFileModalProps) {
  const [targetId, setTargetId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && file) {
      setTargetId(file.folderId ? String(file.folderId) : '');
    }
  }, [open, file]);

  if (!file) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(targetId ? Number(targetId) : null);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Move file"
      description={file.filename}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Select destination
          </label>
          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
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
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Move here
          </Button>
        </div>
      </form>
    </Modal>
  );
}
