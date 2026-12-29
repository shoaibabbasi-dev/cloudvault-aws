import { Eye, Download, Share2, Pencil, FolderInput, Trash2 } from 'lucide-react';
import { FileTypeIcon } from '../ui/FileTypeIcon';
import { formatBytes, formatDate } from '../../lib/format';
import type { FileItem } from '../../types';

interface FileActionsProps {
  file: FileItem;
  onPreview: (f: FileItem) => void;
  onDownload: (f: FileItem) => void;
  onShare: (f: FileItem) => void;
  onRename: (f: FileItem) => void;
  onMove: (f: FileItem) => void;
  onDelete: (f: FileItem) => void;
}

interface FileListViewProps extends Omit<FileActionsProps, 'file'> {
  files: FileItem[];
  viewMode: 'list' | 'grid';
}

function ActionButton({
  title,
  onClick,
  danger = false,
  children,
}: {
  title: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="h-7 w-7 rounded flex items-center justify-center transition-colors cursor-pointer hover:opacity-100 opacity-80"
      style={{
        color: danger ? 'var(--danger)' : 'var(--text-secondary)',
      }}
    >
      {children}
    </button>
  );
}

export function FileListView({
  files,
  viewMode,
  onPreview,
  onDownload,
  onShare,
  onRename,
  onMove,
  onDelete,
}: FileListViewProps) {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {files.map((file) => (
          <div
            key={file.id}
            onClick={() => onPreview(file)}
            className="surface rounded-lg p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition-colors hover:border-(--border-strong)]"
          >
            <div className="flex items-start justify-between gap-2">
              <FileTypeIcon fileType={file.fileType} size="md" />
              <span
                className="text-[11px] font-mono uppercase px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                {file.fileType}
              </span>
            </div>

            <div className="min-w-0">
              <p
                className="text-sm font-medium truncate"
                style={{ color: 'var(--text-primary)' }}
                title={file.filename}
              >
                {file.filename}
              </p>
              <p
                className="text-xs mt-0.5 tabular-nums truncate"
                style={{ color: 'var(--text-muted)' }}
              >
                {formatBytes(file.fileSize)} · {formatDate(file.uploadedAt)}
              </p>
            </div>

            <div
              className="flex items-center justify-between pt-2"
              style={{ borderTop: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-0.5">
                <ActionButton title="Preview" onClick={() => onPreview(file)}>
                  <Eye className="h-3.5 w-3.5" />
                </ActionButton>
                <ActionButton title="Download" onClick={() => onDownload(file)}>
                  <Download className="h-3.5 w-3.5" />
                </ActionButton>
                <ActionButton title="Share" onClick={() => onShare(file)}>
                  <Share2 className="h-3.5 w-3.5" />
                </ActionButton>
              </div>
              <div className="flex items-center gap-0.5">
                <ActionButton title="Rename" onClick={() => onRename(file)}>
                  <Pencil className="h-3.5 w-3.5" />
                </ActionButton>
                <ActionButton title="Move" onClick={() => onMove(file)}>
                  <FolderInput className="h-3.5 w-3.5" />
                </ActionButton>
                <ActionButton title="Move to Trash" danger onClick={() => onDelete(file)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </ActionButton>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="surface rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className="text-[11px] font-medium uppercase tracking-wider"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-muted)',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <th className="py-2.5 pl-4 pr-3 font-medium">Name</th>
              <th className="py-2.5 px-3 font-medium hidden md:table-cell">Folder</th>
              <th className="py-2.5 px-3 font-medium hidden sm:table-cell">Type</th>
              <th className="py-2.5 px-3 font-medium">Size</th>
              <th className="py-2.5 px-3 font-medium hidden lg:table-cell">Uploaded</th>
              <th className="py-2.5 pl-3 pr-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file, idx) => (
              <tr
                key={file.id}
                onClick={() => onPreview(file)}
                className="cursor-pointer transition-colors hover:bg-(--bg-hover)]"
                style={{
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border)',
                }}
              >
                <td className="py-2.5 pl-4 pr-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileTypeIcon fileType={file.fileType} size="sm" />
                    <span
                      className="text-sm font-medium truncate max-w-60 sm:max-w-85"
                      style={{ color: 'var(--text-primary)' }}
                      title={file.filename}
                    >
                      {file.filename}
                    </span>
                  </div>
                </td>
                <td
                  className="py-2.5 px-3 text-xs hidden md:table-cell whitespace-nowrap"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {file.folderName || 'My Files'}
                </td>
                <td className="py-2.5 px-3 hidden sm:table-cell">
                  <span
                    className="text-[11px] font-mono uppercase px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {file.fileType}
                  </span>
                </td>
                <td
                  className="py-2.5 px-3 text-xs font-mono tabular-nums whitespace-nowrap"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {formatBytes(file.fileSize)}
                </td>
                <td
                  className="py-2.5 px-3 text-xs tabular-nums hidden lg:table-cell whitespace-nowrap"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatDate(file.uploadedAt)}
                </td>
                <td className="py-2.5 pl-3 pr-4">
                  <div className="flex items-center justify-end gap-0.5">
                    <ActionButton title="Preview" onClick={() => onPreview(file)}>
                      <Eye className="h-3.5 w-3.5" />
                    </ActionButton>
                    <ActionButton title="Download" onClick={() => onDownload(file)}>
                      <Download className="h-3.5 w-3.5" />
                    </ActionButton>
                    <ActionButton title="Share" onClick={() => onShare(file)}>
                      <Share2 className="h-3.5 w-3.5" />
                    </ActionButton>
                    <ActionButton title="Rename" onClick={() => onRename(file)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </ActionButton>
                    <ActionButton title="Move" onClick={() => onMove(file)}>
                      <FolderInput className="h-3.5 w-3.5" />
                    </ActionButton>
                    <ActionButton title="Move to Trash" danger onClick={() => onDelete(file)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </ActionButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
