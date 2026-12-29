export interface AllowedTypeConfig {
  ext: string;
  mimeTypes: string[];
  category: 'documents' | 'spreadsheets' | 'presentations' | 'images' | 'videos' | 'archives' | 'text';
  previewable: boolean;
}

export const ALLOWED_FILE_TYPES: AllowedTypeConfig[] = [
  { ext: 'pdf', mimeTypes: ['application/pdf'], category: 'documents', previewable: true },
  { ext: 'doc', mimeTypes: ['application/msword'], category: 'documents', previewable: false },
  {
    ext: 'docx',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    category: 'documents',
    previewable: false,
  },
  { ext: 'xls', mimeTypes: ['application/vnd.ms-excel'], category: 'spreadsheets', previewable: false },
  {
    ext: 'xlsx',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    category: 'spreadsheets',
    previewable: false,
  },
  { ext: 'ppt', mimeTypes: ['application/vnd.ms-powerpoint'], category: 'presentations', previewable: false },
  {
    ext: 'pptx',
    mimeTypes: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    category: 'presentations',
    previewable: false,
  },
  { ext: 'jpg', mimeTypes: ['image/jpeg'], category: 'images', previewable: true },
  { ext: 'jpeg', mimeTypes: ['image/jpeg'], category: 'images', previewable: true },
  { ext: 'png', mimeTypes: ['image/png'], category: 'images', previewable: true },
  { ext: 'mp4', mimeTypes: ['video/mp4'], category: 'videos', previewable: true },
  { ext: 'zip', mimeTypes: ['application/zip', 'application/x-zip-compressed'], category: 'archives', previewable: false },
  { ext: 'txt', mimeTypes: ['text/plain'], category: 'text', previewable: true },
];

export const ALLOWED_EXTENSIONS = ALLOWED_FILE_TYPES.map((t) => t.ext);

export const EXT_TO_CONFIG = new Map<string, AllowedTypeConfig>(
  ALLOWED_FILE_TYPES.map((cfg) => [cfg.ext, cfg]),
);

export const FILE_CATEGORY_BY_EXT: Record<string, string> = Object.fromEntries(
  ALLOWED_FILE_TYPES.map((cfg) => [cfg.ext, cfg.category]),
);
