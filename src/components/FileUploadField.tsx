import { useId, useState } from 'react';
import { HardDrive, Trash2, Upload } from 'lucide-react';
import { api } from '../services/api';
import type { UploadedFileMeta } from '../types/scholarship';
import { validateUploadFile } from '../utils/scholarshipLogic';
import { DriveFileLink, DriveImage } from './DriveMedia';

interface FileUploadFieldProps {
  label: string;
  helperText: string;
  files: UploadedFileMeta[];
  onChange: (nextFiles: UploadedFileMeta[]) => void;
  maxSizeMB?: number;
  allowPdf: boolean;
  multiple?: boolean;
  minCount?: number;
  studentId?: string;
}

export function FileUploadField({
  label,
  helperText,
  files,
  onChange,
  maxSizeMB = 3,
  allowPdf,
  multiple = true,
  minCount,
  studentId,
}: FileUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const effectiveMaxMB = Math.min(maxSizeMB, 3);

  const accept = allowPdf
    ? '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp'
    : '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    setError(null);
    for (const file of selected) {
      const check = validateUploadFile(
        { name: file.name, size: file.size, type: file.type },
        { maxSizeMB: effectiveMaxMB, allowPdf }
      );
      if (!check.valid) {
        setError(check.error || 'ไฟล์ไม่ผ่านเงื่อนไข');
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: UploadedFileMeta[] = [];
      for (const file of selected) {
        const meta = await api.uploadFile(file, studentId);
        uploaded.push(meta);
      }
      if (!multiple) {
        onChange(uploaded.slice(0, 1));
      } else {
        onChange([...files, ...uploaded]);
      }
    } catch (err) {
      setError((err as Error).message || 'ไม่สามารถอัปโหลดไฟล์ลง Google Drive ได้');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (file: UploadedFileMeta) => {
    onChange(files.filter((f) => f.id !== file.id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {label}
        </label>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          แนบแล้ว {files.length} ไฟล์
          {minCount ? ` · ขั้นต่ำ ${minCount} ไฟล์` : ''}
          {` · สูงสุด ${effectiveMaxMB} MB/ไฟล์`}
        </span>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>

      <div className="flex flex-wrap items-center gap-2.5">
        <label
          htmlFor={inputId}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 dark:border-sky-800 bg-sky-50 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-blue-800 dark:text-sky-300 transition-colors hover:bg-sky-100 dark:hover:bg-slate-700 ${
            uploading ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{uploading ? 'กำลังอัปโหลดลง Google Drive...' : 'เลือกไฟล์อัปโหลดลง Google Drive'}</span>
        </label>
        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleSelectFiles}
          className="sr-only"
        />

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>จัดเก็บใน Google Drive · กดที่รูปเพื่อขยายเต็มจอ</span>
        </span>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {files.map((file) => {
            const isPdf =
              file.mimeType === 'application/pdf' ||
              file.name.toLowerCase().endsWith('.pdf');
            return (
              <div
                key={file.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5"
              >
                {isPdf ? (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300">
                    <HardDrive className="h-5 w-5" aria-hidden="true" />
                  </div>
                ) : (
                  <DriveImage
                    src={file.url}
                    driveFileId={file.driveFileId}
                    alt={file.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 object-cover bg-slate-50 dark:bg-slate-800"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <DriveFileLink
                    file={file}
                    className="flex items-center gap-1 truncate text-xs font-medium text-slate-800 dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 underline-offset-2 hover:underline"
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums block">
                    {file.size > 0 ? `${(file.size / 1024).toFixed(0)} KB · ` : ''}Google Drive
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(file)}
                  aria-label={`ลบไฟล์ ${file.name}`}
                  className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-300 transition-colors shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
