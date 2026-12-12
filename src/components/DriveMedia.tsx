import { useEffect, useState } from 'react';
import { ExternalLink, FileText, HardDrive } from 'lucide-react';
import { useImageLightbox } from '../contexts/ImageLightboxContext';
import { buildDriveImagePreviewUrl } from '../services/googleSheetsDb';
import type { UploadedFileMeta } from '../types/scholarship';

interface DriveImageProps {
  src: string;
  driveFileId?: string;
  alt: string;
  className?: string;
  zoomable?: boolean;
}

export function DriveImage({
  src,
  driveFileId,
  alt,
  className = '',
  zoomable = true,
}: DriveImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(() => buildDriveImagePreviewUrl(src, driveFileId));
  const [failed, setFailed] = useState(false);
  const { openImage } = useImageLightbox();

  useEffect(() => {
    setFailed(false);
    setImgSrc(buildDriveImagePreviewUrl(src, driveFileId));
  }, [src, driveFileId]);

  if (!imgSrc || failed) {
    return (
      <div
        title={`${alt} (จัดเก็บบน Google Drive)`}
        className={`flex items-center justify-center bg-sky-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300 ${className}`}
      >
        <HardDrive className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      title={zoomable ? `คลิกเพื่อขยายรูป: ${alt}` : alt}
      onClick={
        zoomable
          ? (e) => {
              e.stopPropagation();
              openImage({
                src: imgSrc,
                originalUrl: src,
                alt,
                driveFileId,
              });
            }
          : undefined
      }
      onError={() => {
        if (src && imgSrc !== src) {
          setImgSrc(src);
        } else {
          setFailed(true);
        }
      }}
      className={`${zoomable ? 'cursor-zoom-in transition-transform duration-150 hover:scale-[1.02]' : ''} ${className}`}
    />
  );
}

interface DriveFileLinkProps {
  file: UploadedFileMeta;
  className?: string;
}

export function DriveFileLink({ file, className = '' }: DriveFileLinkProps) {
  const targetHref = file.driveWebViewLink || file.url;

  return (
    <a
      href={targetHref}
      target="_blank"
      rel="noreferrer"
      className={
        className ||
        'inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-sky-300 hover:underline'
      }
    >
      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{file.name}</span>
      {file.storageProvider === 'google_drive' && (
        <ExternalLink className="h-3 w-3 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
      )}
    </a>
  );
}
