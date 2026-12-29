import { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import { init as initPptxPreview } from 'pptx-preview';

interface OfficePreviewProps {
  url: string;
  fileName: string;
}

export function OfficePreview({ url, fileName }: OfficePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lower = fileName.toLowerCase();
  const isDocx = lower.endsWith('.docx');
  const isPptx = lower.endsWith('.pptx');

  useEffect(() => {
    if ((!isDocx && !isPptx) || !url || !containerRef.current) return;

    let cancelled = false;
    const container = containerRef.current;
    container.innerHTML = '';
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const arrayBuffer = await res.arrayBuffer();
        if (cancelled) return;

        if (isDocx) {
          await renderAsync(arrayBuffer, container, undefined, {
            className: 'docx-wrapper',
            inWrapper: true,
            ignoreLastRenderedPageBreak: false,
          });
        } else if (isPptx) {
          const width = Math.min(container.clientWidth || 900, 960);
          const height = Math.round((width * 9) / 16);
          const previewer = initPptxPreview(container, { width, height });
          await previewer.preview(arrayBuffer);
        }
      } catch {
        if (!cancelled) {
          setError('Could not render preview for this file. Please use the Download button.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url, isDocx, isPptx]);

  if (!isDocx && !isPptx) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-gray-500">
        Preview is not supported for this file format. Please download to view.
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-auto bg-white rounded-md p-2">
      {loading && (
        <div className="flex items-center justify-center py-12 text-sm text-gray-500">
          Loading document preview...
        </div>
      )}
      {error && (
        <div className="flex items-center justify-center py-12 text-sm text-red-500">
          {error}
        </div>
      )}
      <div ref={containerRef} className="w-full `min-h-125" />
    </div>
  );
}