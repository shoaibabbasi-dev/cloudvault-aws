import type { FileCategory } from '../types';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 100 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(iso);
}

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  documents: 'Documents',
  spreadsheets: 'Spreadsheets',
  presentations: 'Presentations',
  images: 'Images',
  videos: 'Videos',
  archives: 'Archives',
  text: 'Text',
};

export const ACTION_LABELS: Record<string, string> = {
  ACCOUNT_CREATED: 'Account created',
  LOGIN: 'Signed in',
  PROFILE_UPDATED: 'Profile updated',
  PASSWORD_CHANGED: 'Password changed',
  PASSWORD_RESET: 'Password reset',
  FILE_UPLOADED: 'Uploaded',
  FILE_DOWNLOADED: 'Downloaded',
  FILE_RENAMED: 'Renamed',
  FILE_MOVED: 'Moved',
  FILE_TRASHED: 'Moved to Trash',
  FILE_RESTORED: 'Restored',
  FILE_DELETED: 'Deleted',
  FOLDER_CREATED: 'Folder created',
  FOLDER_RENAMED: 'Folder renamed',
  FOLDER_MOVED: 'Folder moved',
  FOLDER_DELETED: 'Folder deleted',
  SHARE_CREATED: 'Shared',
  SHARE_REVOKED: 'Share revoked',
  SHARE_ACCESSED: 'Share viewed',
};

export const ACCEPTED_UPLOAD_EXTENSIONS =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.mp4,.zip,.txt';
