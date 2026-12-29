// import { useEffect, useState } from 'react';
// import { Link, useParams } from 'react-router-dom';
// import { Download, Loader2, ShieldAlert, Lock } from 'lucide-react';
// import { Logo } from '../components/Logo';
// import { Button } from '../components/ui/Button';
// import { Badge } from '../components/ui/Badge';
// import { FileTypeIcon } from '../components/ui/FileTypeIcon';
// import { api } from '../lib/api';
// import { formatBytes, formatDateTime } from '../lib/format';
// import { OfficePreview } from "../components/files/OfficePreview";

// export function SharedPublicPage() {
//   const { token = '' } = useParams();
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [data, setData] = useState<Awaited<ReturnType<typeof api.accessPublicShare>> | null>(null);

//   useEffect(() => {
//     let active = true;
//     setLoading(true);
//     setError(null);
//     api
//       .accessPublicShare(token, 'preview')
//       .then((res) => {
//         if (active) setData(res);
//       })
//       .catch((err: unknown) => {
//         if (active) setError(err instanceof Error ? err.message : 'Unable to access shared file');
//       })
//       .finally(() => {
//         if (active) setLoading(false);
//       });
//     return () => {
//       active = false;
//     };
//   }, [token]);

//   const ext = data?.fileType.toLowerCase() || '';
//   const isImage = ext === 'jpg' || ext === 'jpeg' || ext === 'png';
//   const isPdf = ext === 'pdf';
//   const isVideo = ext === 'mp4';

//   return (
//     <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
//       <header
//         className="h-14 flex items-center px-5"
//         style={{
//           backgroundColor: 'var(--bg-surface)',
//           borderBottom: '1px solid var(--border)',
//         }}
//       >
//         <div className="w-full max-w-[960px] mx-auto flex items-center justify-between">
//           <Link to="/">
//             <Logo size="sm" />
//           </Link>
//           <Badge variant="neutral">
//             <Lock className="h-3 w-3" />
//             Read-only link
//           </Badge>
//         </div>
//       </header>

//       <main className="flex-1 w-full max-w-[960px] mx-auto px-5 py-10">
//         {loading ? (
//           <div className="surface rounded-lg py-20 flex flex-col items-center gap-3">
//             <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
//             <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
//               Verifying share link...
//             </p>
//           </div>
//         ) : error || !data ? (
//           <div className="surface rounded-lg p-10 text-center max-w-md mx-auto space-y-3">
//             <div
//               className="mx-auto h-11 w-11 rounded-lg flex items-center justify-center"
//               style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
//             >
//               <ShieldAlert className="h-5 w-5" />
//             </div>
//             <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
//               Link unavailable
//             </h1>
//             <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
//               {error || 'This sharing link is invalid, expired, or has been revoked.'}
//             </p>
//             <div className="pt-2">
//               <Link to="/">
//                 <Button variant="secondary" size="sm">
//                   Go to CloudVault
//                 </Button>
//               </Link>
//             </div>
//           </div>
//         ) : (
//           <div className="surface rounded-lg overflow-hidden">
//             <div
//               className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
//               style={{ borderBottom: '1px solid var(--border)' }}
//             >
//               <div className="flex items-center gap-3 min-w-0">
//                 <FileTypeIcon fileType={data.fileType} size="md" />
//                 <div className="min-w-0">
//                   <h1
//                     className="text-base font-semibold truncate"
//                     style={{ color: 'var(--text-primary)' }}
//                   >
//                     {data.filename}
//                   </h1>
//                   <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
//                     Shared by {data.ownerName} · {formatBytes(data.fileSize)} · Expires{' '}
//                     {formatDateTime(data.expiresAt)}
//                   </p>
//                 </div>
//               </div>
//               <a href={data.downloadUrl} download={data.filename}>
//                 <Button variant="primary">
//                   <Download className="h-4 w-4" />
//                   Download
//                 </Button>
//               </a>
//             </div>

//             {data.label && (
//               <div
//                 className="px-5 py-2.5 text-xs"
//                 style={{
//                   backgroundColor: 'var(--bg-canvas)',
//                   borderBottom: '1px solid var(--border)',
//                   color: 'var(--text-secondary)',
//                 }}
//               >
//                 Note: {data.label}
//               </div>
//             )}

//             <div
//               className="p-6 flex items-center justify-center min-h-[340px]"
//               style={{ backgroundColor: 'var(--bg-canvas)' }}
//             >
//               {isImage ? (
//                 <img
//                   src={data.previewUrl}
//                   alt={data.filename}
//                   className="max-h-[65vh] w-auto rounded border object-contain"
//                 />
//               ) : isPdf ? (
//                 <iframe
//                   src={data.previewUrl}
//                   title={data.filename}
//                   className="w-full h-[65vh] rounded border bg-white"
//                 />
//               ) : isVideo ? (
//                 <video src={data.previewUrl} controls className="w-full max-h-[65vh] rounded bg-black" />
//               ) : (
//                 <div className="text-center space-y-2 py-10">
//                   <FileTypeIcon fileType={data.fileType} size="lg" className="mx-auto" />
//                   <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
//                     Preview not available for .{data.fileType} files
//                   </p>
//                   <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
//                     Click Download above to view this file safely.
//                   </p>
//                 </div>
//               )}
//             </div>
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Loader2, ShieldAlert, Lock } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { FileTypeIcon } from '../components/ui/FileTypeIcon';
import { api } from '../lib/api';
import { formatBytes, formatDateTime } from '../lib/format';
import { OfficePreview } from "../components/files/OfficePreview";

export function SharedPublicPage() {
  const { token = '' } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Awaited<ReturnType<typeof api.accessPublicShare>> | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .accessPublicShare(token, 'preview')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to access shared file');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const ext = data?.fileType.toLowerCase() || '';
  const isImage = ext === 'jpg' || ext === 'jpeg' || ext === 'png';
  const isPdf = ext === 'pdf';
  const isVideo = ext === 'mp4';
  const isOffice = ext === 'docx' || ext === 'pptx';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <header
        className="h-14 flex items-center px-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="w-full max-w-240 mx-auto flex items-center justify-between">
          <Link to="/">
            <Logo size="sm" />
          </Link>
          <Badge variant="neutral">
            <Lock className="h-3 w-3" />
            Read-only link
          </Badge>
        </div>
      </header>

      <main className="flex-1 w-full max-w-240 mx-auto px-5 py-10">
        {loading ? (
          <div className="surface rounded-lg py-20 flex flex-col items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Verifying share link...
            </p>
          </div>
        ) : error || !data ? (
          <div className="surface rounded-lg p-10 text-center max-w-md mx-auto space-y-3">
            <div
              className="mx-auto h-11 w-11 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
            >
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Link unavailable
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {error || 'This sharing link is invalid, expired, or has been revoked.'}
            </p>
            <div className="pt-2">
              <Link to="/">
                <Button variant="secondary" size="sm">
                  Go to CloudVault
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="surface rounded-lg overflow-hidden">
            <div
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileTypeIcon fileType={data.fileType} size="md" />
                <div className="min-w-0">
                  <h1
                    className="text-base font-semibold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {data.filename}
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Shared by {data.ownerName} · {formatBytes(data.fileSize)} · Expires{' '}
                    {formatDateTime(data.expiresAt)}
                  </p>
                </div>
              </div>
              <a href={data.downloadUrl} download={data.filename}>
                <Button variant="primary">
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </a>
            </div>

            {data.label && (
              <div
                className="px-5 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderBottom: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                Note: {data.label}
              </div>
            )}

            <div
              className="p-6 flex items-center justify-centermin-h-85"
              style={{ backgroundColor: 'var(--bg-canvas)' }}
            >
              {isImage ? (
                <img
                  src={data.previewUrl}
                  alt={data.filename}
                  className="max-h-[65vh] w-auto rounded border object-contain"
                />
              ) : isPdf ? (
                <iframe
                  src={data.previewUrl}
                  title={data.filename}
                  className="w-full h-[65vh] rounded border bg-white"
                />
              ) : isVideo ? (
                <video src={data.previewUrl} controls className="w-full max-h-[65vh] rounded bg-black" />
              ) : isOffice ? (
                <div className="w-full h-[65vh] overflow-auto rounded border bg-white">
                  <OfficePreview url={data.previewUrl} fileName={data.filename} />
                </div>
              ) : (
                <div className="text-center space-y-2 py-10">
                  <FileTypeIcon fileType={data.fileType} size="lg" className="mx-auto" />
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Preview not available for .{data.fileType} files
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Click Download above to view this file safely.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}