// import { useEffect, useState } from "react";
// import { Download, Loader2, ExternalLink } from "lucide-react";
// import { Modal } from "../ui/Modal";
// import { Button } from "../ui/Button";
// import { FileTypeIcon } from "../ui/FileTypeIcon";
// import { formatBytes } from "../../lib/format";
// import type { FileItem } from "../../types";
// import { OfficePreview } from "./OfficePreview";

// interface FilePreviewModalProps {
//   open: boolean;
//   onClose: () => void;
//   file: FileItem | null;
//   previewUrl: string | null;
//   loading?: boolean;
//   onDownload: () => void;
// }

// export function FilePreviewModal({
//   open,
//   onClose,
//   file,
//   previewUrl,
//   loading = false,
//   onDownload,
// }: FilePreviewModalProps) {
//   const [textContent, setTextContent] = useState<string | null>(null);
//   const [textError, setTextError] = useState(false);

//   const ext = file?.fileType.toLowerCase() || "";
//   const isImage = ext === "jpg" || ext === "jpeg" || ext === "png";
//   const isPdf = ext === "pdf";
//   const isVideo = ext === "mp4";
//   const isText = ext === "txt";

//   useEffect(() => {
//     if (!open || !isText || !previewUrl) {
//       setTextContent(null);
//       setTextError(false);
//       return;
//     }

//     let cancelled = false;
//     fetch(previewUrl)
//       .then((res) =>
//         res.ok ? res.text() : Promise.reject(new Error("Failed")),
//       )
//       .then((txt) => {
//         if (!cancelled) setTextContent(txt.slice(0, 50000));
//       })
//       .catch(() => {
//         if (!cancelled) setTextError(true);
//       });

//     return () => {
//       cancelled = true;
//     };
//   }, [open, isText, previewUrl]);

//   if (!file) return null;

//   return (
//     <Modal
//       open={open}
//       onClose={onClose}
//       title={file.filename}
//       description={`${file.fileType.toUpperCase()} · ${formatBytes(file.fileSize)}`}
//       maxWidth="2xl"
//     >
//       <div className="space-y-4">
//         <div
//           className="rounded-md overflow-hidden flex items-center justify-center min-h-75"
//           style={{
//             backgroundColor: "var(--bg-canvas)",
//             border: "1px solid var(--border)",
//           }}
//         >
//           {loading ? (
//             <div
//               className="flex flex-col items-center gap-2 py-16"
//               style={{ color: "var(--text-muted)" }}
//             >
//               <Loader2 className="h-5 w-5 animate-spin" />
//               <span className="text-xs">Generating secure preview link...</span>
//             </div>
//           ) : !previewUrl ? (
//             <div className="text-center py-12 px-4">
//               <FileTypeIcon
//                 fileType={file.fileType}
//                 size="lg"
//                 className="mx-auto mb-3"
//               />
//               <p
//                 className="text-sm font-medium"
//                 style={{ color: "var(--text-primary)" }}
//               >
//                 Preview unavailable
//               </p>
//               <p
//                 className="text-xs mt-1"
//                 style={{ color: "var(--text-muted)" }}
//               >
//                 Download the file to open it on your device.
//               </p>
//             </div>
//           ) : isImage ? (
//             <img
//               src={previewUrl}
//               alt={file.filename}
//               className="max-h-[60vh] w-auto object-contain"
//             />
//           ) : isPdf ? (
//             <iframe
//               src={previewUrl}
//               title={file.filename}
//               className="w-full h-[60vh] border-0 bg-white"
//             />
//           ) : isVideo ? (
//             <video
//               src={previewUrl}
//               controls
//               className="w-full max-h-[60vh] bg-black"
//             />
//           ) : isText ? (
//             <div className="w-full h-[50vh] overflow-auto p-4 self-start">
//               {textError ? (
//                 <p className="text-xs" style={{ color: "var(--text-muted)" }}>
//                   Could not load text preview. Click download to view the file.
//                 </p>
//               ) : textContent === null ? (
//                 <Loader2
//                   className="h-4 w-4 animate-spin mx-auto mt-10"
//                   style={{ color: "var(--text-muted)" }}
//                 />
//               ) : (
//                 <pre
//                   className="text-xs font-mono whitespace-pre-wrap wrap-break leading-relaxed"
//                   style={{ color: "var(--text-primary)" }}
//                 >
//                   {textContent || "(Empty file)"}
//                 </pre>
//               )}
//             </div>
//           ) : (
//             <div className="text-center py-14 px-4">
//               <FileTypeIcon
//                 fileType={file.fileType}
//                 size="lg"
//                 className="mx-auto mb-3"
//               />
//               <p
//                 className="text-sm font-medium"
//                 style={{ color: "var(--text-primary)" }}
//               >
//                 No inline preview for .{file.fileType} files
//               </p>
//               <p
//                 className="text-xs mt-1"
//                 style={{ color: "var(--text-muted)" }}
//               >
//                 Use the download button below to open it locally.
//               </p>
//             </div>
//           )}
//         </div>

//         <div className="flex items-center justify-between gap-2 pt-1">
//           <div
//             className="text-[11px] font-mono truncate max-w-[60%]"
//             style={{ color: "var(--text-muted)" }}
//             title={file.s3Key}
//           >
//             Key: {file.s3Key}
//           </div>
//           <div className="flex items-center gap-2 shrink-0">
//             {previewUrl && (isPdf || isImage) && (
//               <Button
//                 variant="secondary"
//                 size="sm"
//                 onClick={() =>
//                   window.open(previewUrl, "_blank", "noopener,noreferrer")
//                 }
//               >
//                 <ExternalLink className="h-3.5 w-3.5" />
//                 Open tab
//               </Button>
//             )}
//             <Button variant="primary" size="sm" onClick={onDownload}>
//               <Download className="h-3.5 w-3.5" />
//               Download
//             </Button>
//           </div>
//         </div>
//       </div>
//     </Modal>
//   );
// }

import { useEffect, useState } from "react";
import { Download, Loader2, ExternalLink } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { FileTypeIcon } from "../ui/FileTypeIcon";
import { formatBytes } from "../../lib/format";
import type { FileItem } from "../../types";
import { OfficePreview } from "./OfficePreview";

interface FilePreviewModalProps {
  open: boolean;
  onClose: () => void;
  file: FileItem | null;
  previewUrl: string | null;
  loading?: boolean;
  onDownload: () => void;
}

export function FilePreviewModal({
  open,
  onClose,
  file,
  previewUrl,
  loading = false,
  onDownload,
}: FilePreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textError, setTextError] = useState(false);

  const ext = file?.fileType.toLowerCase() || "";
  const isImage = ext === "jpg" || ext === "jpeg" || ext === "png";
  const isPdf = ext === "pdf";
  const isVideo = ext === "mp4";
  const isText = ext === "txt";
  const isOffice = ext === "docx" || ext === "pptx";

  useEffect(() => {
    if (!open || !isText || !previewUrl) {
      setTextContent(null);
      setTextError(false);
      return;
    }

    let cancelled = false;
    fetch(previewUrl)
      .then((res) =>
        res.ok ? res.text() : Promise.reject(new Error("Failed")),
      )
      .then((txt) => {
        if (!cancelled) setTextContent(txt.slice(0, 50000));
      })
      .catch(() => {
        if (!cancelled) setTextError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [open, isText, previewUrl]);

  if (!file) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={file.filename}
      description={`${file.fileType.toUpperCase()} · ${formatBytes(file.fileSize)}`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        <div
          className="rounded-md overflow-hidden flex items-center justify-center min-h-75"
          style={{
            backgroundColor: "var(--bg-canvas)",
            border: "1px solid var(--border)",
          }}
        >
          {loading ? (
            <div
              className="flex flex-col items-center gap-2 py-16"
              style={{ color: "var(--text-muted)" }}
            >
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-xs">Generating secure preview link...</span>
            </div>
          ) : !previewUrl ? (
            <div className="text-center py-12 px-4">
              <FileTypeIcon
                fileType={file.fileType}
                size="lg"
                className="mx-auto mb-3"
              />
              <p
                className="text-sm font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                Preview unavailable
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: "var(--text-muted)" }}
              >
                Download the file to open it on your device.
              </p>
            </div>
          ) : isImage ? (
            <img
              src={previewUrl}
              alt={file.filename}
              className="max-h-[60vh] w-auto object-contain"
            />
          ) : isPdf ? (
            <iframe
              src={previewUrl}
              title={file.filename}
              className="w-full h-[60vh] border-0 bg-white"
            />
          ) : isVideo ? (
            <video
              src={previewUrl}
              controls
              className="w-full max-h-[60vh] bg-black"
            />
          ) : isText ? (
            <div className="w-full h-[50vh] overflow-auto p-4 self-start">
              {textError ? (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Could not load text preview. Click download to view the file.
                </p>
              ) : textContent === null ? (
                <Loader2
                  className="h-4 w-4 animate-spin mx-auto mt-10"
                  style={{ color: "var(--text-muted)" }}
                />
              ) : (
                <pre
                  className="text-xs font-mono whitespace-pre-wrap wrap-break leading-relaxed"
                  style={{ color: "var(--text-primary)" }}
                >
                  {textContent || "(Empty file)"}
                </pre>
              )}
            </div>
          ) : isOffice ? (
            <div className="w-full h-[60vh] overflow-auto bg-white">
              <OfficePreview url={previewUrl} fileName={file.filename} />
            </div>
          ) : (
            <div className="text-center py-14 px-4">
              <FileTypeIcon
                fileType={file.fileType}
                size="lg"
                className="mx-auto mb-3"
              />
              <p
                className="text-sm font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                No inline preview for .{file.fileType} files
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: "var(--text-muted)" }}
              >
                Use the download button below to open it locally.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div
            className="text-[11px] font-mono truncate max-w-[60%]"
            style={{ color: "var(--text-muted)" }}
            title={file.s3Key}
          >
            Key: {file.s3Key}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {previewUrl && (isPdf || isImage) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  window.open(previewUrl, "_blank", "noopener,noreferrer")
                }
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open tab
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={onDownload}>
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
