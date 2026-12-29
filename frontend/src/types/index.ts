export type StorageProvider = 's3' | 'local';

export interface User {
  id: number;
  name: string;
  email: string;
  storageUsed: number;
  storageQuota: number;
  createdAt: string;
}

export interface SystemInfo {
  storageProvider: StorageProvider;
  bucketLabel: string;
  maxUploadSizeMb: number;
}

export type FileCategory =
  | 'documents'
  | 'spreadsheets'
  | 'presentations'
  | 'images'
  | 'videos'
  | 'archives'
  | 'text';

export interface FileItem {
  id: number;
  filename: string;
  s3Key: string;
  fileType: string;
  category: FileCategory;
  mimeType: string;
  fileSize: number;
  folderId: number | null;
  folderName: string | null;
  previewable: boolean;
  deletedAt: string | null;
  uploadedAt: string;
  updatedAt: string;
}

export interface FolderItem {
  id: number;
  folderName: string;
  parentFolderId: number | null;
  fileCount: number;
  subfolderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SharedByMeItem {
  id: number;
  fileId: number;
  filename: string;
  fileType: string;
  fileSize: number;
  fileDeleted: boolean;
  tokenPrefix: string;
  recipientEmail: string | null;
  label: string | null;
  expiresAt: string;
  isActive: boolean;
  isExpired: boolean;
  accessCount: number;
  lastAccessedAt: string | null;
  createdAt: string;
}

export interface SharedWithMeItem {
  id: number;
  fileId: number;
  filename: string;
  fileType: string;
  fileSize: number;
  mimeType: string;
  previewable: boolean;
  ownerName: string;
  ownerEmail: string;
  label: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface CreatedShareResponse {
  id: number;
  token: string;
  tokenPrefix: string;
  shareUrl: string;
  fileId: number;
  filename: string;
  fileType: string;
  fileSize: number;
  recipientEmail: string | null;
  label: string | null;
  expiresAt: string;
  isActive: boolean;
  accessCount: number;
  createdAt: string;
}

export interface ActivityItem {
  id: number;
  action: string;
  description: string;
  fileId: number | null;
  file: {
    id: number;
    filename: string;
    fileType: string;
  } | null;
  createdAt: string;
}

export interface DashboardStats {
  storage: {
    used: number;
    quota: number;
    available: number;
    usagePercent: number;
    provider: StorageProvider;
    bucketLabel: string;
    maxUploadSizeMb: number;
  };
  counts: {
    files: number;
    folders: number;
    trashed: number;
    activeShares: number;
  };
  categories: Array<{
    category: FileCategory;
    count: number;
    bytes: number;
  }>;
  recentFiles: FileItem[];
  recentActivity: ActivityItem[];
}
