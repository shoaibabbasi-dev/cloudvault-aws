import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Film,
  FileArchive,
  FileCode2,
  File as FileIcon,
} from 'lucide-react';
import { cn } from '../../lib/cn';

interface FileTypeIconProps {
  fileType: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Restrained, high-legibility file type icons matching muted neutral/document hues.
 */
export function FileTypeIcon({ fileType, size = 'md', className }: FileTypeIconProps) {
  const ext = fileType.toLowerCase();

  let Icon = FileIcon;
  let fg = '#475569';
  let bg = '#f1f5f9';

  if (ext === 'pdf') {
    Icon = FileText;
    fg = '#b91c1c';
    bg = 'rgba(185, 28, 28, 0.08)';
  } else if (ext === 'doc' || ext === 'docx') {
    Icon = FileText;
    fg = '#1d4ed8';
    bg = 'rgba(29, 78, 216, 0.09)';
  } else if (ext === 'xls' || ext === 'xlsx') {
    Icon = FileSpreadsheet;
    fg = '#15803d';
    bg = 'rgba(21, 128, 61, 0.09)';
  } else if (ext === 'ppt' || ext === 'pptx') {
    Icon = Presentation;
    fg = '#b45309';
    bg = 'rgba(180, 83, 9, 0.09)';
  } else if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
    Icon = ImageIcon;
    fg = '#0f766e';
    bg = 'rgba(15, 118, 110, 0.09)';
  } else if (ext === 'mp4') {
    Icon = Film;
    fg = '#4338ca';
    bg = 'rgba(67, 56, 202, 0.09)';
  } else if (ext === 'zip') {
    Icon = FileArchive;
    fg = '#52525b';
    bg = 'rgba(82, 82, 91, 0.1)';
  } else if (ext === 'txt') {
    Icon = FileCode2;
    fg = '#334155';
    bg = 'rgba(51, 65, 85, 0.09)';
  }

  const boxClass = size === 'sm' ? 'h-8 w-8 rounded-md' : size === 'lg' ? 'h-12 w-12 rounded-lg' : 'h-9 w-9 rounded-md';
  const iconClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';

  return (
    <div
      className={cn(boxClass, 'flex items-center justify-center shrink-0', className)}
      style={{ backgroundColor: bg, color: fg }}
      aria-hidden="true"
    >
      <Icon className={iconClass} strokeWidth={1.8} />
    </div>
  );
}
