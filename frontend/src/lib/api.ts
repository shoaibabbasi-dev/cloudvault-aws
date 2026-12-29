import type {
  ActivityItem,
  CreatedShareResponse,
  DashboardStats,
  FileItem,
  FolderItem,
  SharedByMeItem,
  SharedWithMeItem,
  SystemInfo,
  User,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'cloudvault_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    const errObj = data.error as { message?: string; code?: string } | undefined;
    throw new ApiError(
      response.status,
      errObj?.message || `Request failed (${response.status})`,
      errObj?.code || 'REQUEST_FAILED',
    );
  }

  return data as T;
}

export const api = {
  // Auth
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ user: User; system: SystemInfo }>('/auth/me'),

  updateProfile: (payload: { name: string }) =>
    request<{ user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  forgotPassword: (payload: { email: string }) =>
    request<{ message: string; devResetUrl?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload: { token: string; newPassword: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteAccount: (payload: { password: string }) =>
    request<{ message: string }>('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    }),

  // Dashboard & Activity
  dashboardStats: () => request<DashboardStats>('/dashboard/stats'),
  activities: (limit = 40) => request<{ activities: ActivityItem[] }>(`/activity?limit=${limit}`),

  // Files
  listFiles: (params?: {
    search?: string;
    type?: string;
    folderId?: string | number | null;
    sort?: 'name' | 'size' | 'date';
    order?: 'asc' | 'desc';
    trashed?: boolean;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.type && params.type !== 'all') q.set('type', params.type);
    if (params?.folderId !== undefined) {
      q.set('folderId', params.folderId === null ? 'root' : String(params.folderId));
    }
    if (params?.sort) q.set('sort', params.sort);
    if (params?.order) q.set('order', params.order);
    if (params?.trashed) q.set('trashed', 'true');
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ files: FileItem[] }>(`/files${qs ? `?${qs}` : ''}`);
  },

  requestUploadUrl: (payload: {
    filename: string;
    mimeType: string;
    fileSize: number;
    folderId?: number | null;
  }) =>
    request<{
      fileId: number;
      s3Key: string;
      uploadUrl: string;
      method: 'PUT';
      headers: Record<string, string>;
      expiresInSeconds: number;
      provider: 's3' | 'local';
      bucketLabel: string;
    }>('/files/upload-url', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmUpload: (fileId: number) =>
    request<{ file: FileItem }>('/files/confirm-upload', {
      method: 'POST',
      body: JSON.stringify({ fileId }),
    }),

  getDownloadUrl: (fileId: number, mode: 'download' | 'preview' = 'download') =>
    request<{
      file: FileItem;
      downloadUrl: string;
      expiresInSeconds: number;
      provider: 's3' | 'local';
    }>(`/files/${fileId}/download-url?mode=${mode}`),

  updateFile: (fileId: number, payload: { filename?: string; folderId?: number | null }) =>
    request<{ file: FileItem }>(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteFile: (fileId: number, permanent = false) =>
    request<{ deleted: boolean; permanent: boolean }>(`/files/${fileId}${permanent ? '?permanent=true' : ''}`, {
      method: 'DELETE',
    }),

  restoreFile: (fileId: number) =>
    request<{ file: FileItem }>(`/files/${fileId}/restore`, {
      method: 'POST',
    }),

  emptyTrash: () => request<{ deletedCount: number }>('/files/trash/empty', { method: 'DELETE' }),

  // Folders
  listFolders: (parentFolderId?: string | number | null) => {
    const q = new URLSearchParams();
    if (parentFolderId !== undefined) {
      q.set('parentFolderId', parentFolderId === null ? 'root' : String(parentFolderId));
    }
    const qs = q.toString();
    return request<{ folders: FolderItem[] }>(`/folders${qs ? `?${qs}` : ''}`);
  },

  createFolder: (payload: { folderName: string; parentFolderId?: number | null }) =>
    request<{ folder: FolderItem }>('/folders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFolder: (
    folderId: number,
    payload: { folderName?: string; parentFolderId?: number | null },
  ) =>
    request<{ folder: FolderItem }>(`/folders/${folderId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteFolder: (folderId: number) =>
    request<{ deleted: boolean }>(`/folders/${folderId}`, { method: 'DELETE' }),

  // Shares
  listShares: () =>
    request<{ sharedByMe: SharedByMeItem[]; sharedWithMe: SharedWithMeItem[] }>('/shares'),

  createShare: (payload: {
    fileId: number;
    expiresInHours: number;
    recipientEmail?: string;
    label?: string;
  }) =>
    request<{ share: CreatedShareResponse }>('/shares', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  revokeShare: (shareId: number) =>
    request<{ revoked: boolean }>(`/shares/${shareId}`, { method: 'DELETE' }),

  accessSharedWithMe: (shareId: number, mode: 'download' | 'preview' = 'download') =>
    request<{
      filename: string;
      fileType: string;
      mimeType: string;
      fileSize: number;
      downloadUrl: string;
      provider: 's3' | 'local';
    }>(`/shares/received/${shareId}/access?mode=${mode}`),

  accessPublicShare: (token: string, mode: 'preview' | 'download' = 'preview') =>
    request<{
      filename: string;
      fileType: string;
      mimeType: string;
      fileSize: number;
      previewable: boolean;
      ownerName: string;
      label: string | null;
      expiresAt: string;
      readOnly: boolean;
      previewUrl: string;
      downloadUrl: string;
      provider: 's3' | 'local';
    }>(`/shares/${encodeURIComponent(token)}?mode=${mode}`),
};

export function uploadWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url, true);

    Object.entries(headers).forEach(([k, v]) => {
      xhr.setRequestHeader(k, v);
    });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (HTTP ${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading to storage'));
    xhr.send(file);
  });
}
