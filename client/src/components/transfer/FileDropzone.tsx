import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MAX_FILE_SIZE_BYTES } from '@pushpull/shared';
import type { ActiveUpload } from '../../hooks/useFileTransfer';
import { formatBytes } from '../../utils/format';

interface FileDropzoneProps {
  disabled?: boolean;
  uploads: ActiveUpload[];
  onFilesSelected: (files: FileList | File[]) => void;
  onDismissUpload: (id: string) => void;
}

export function FileDropzone({
  disabled = false,
  uploads,
  onFilesSelected,
  onDismissUpload,
}: FileDropzoneProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const maxMb = Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024));

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    if (event.dataTransfer.files?.length) {
      onFilesSelected(event.dataTransfer.files);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      onFilesSelected(event.target.files);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/30'
            : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500 dark:hover:bg-slate-800/60'
        } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          className="hidden"
          aria-label={t('transfer.dropTitle')}
        />
        <UploadCloud className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
        <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-100">
          {t('transfer.dropTitle')}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t('transfer.dropSubtitle', { maxMb })}
        </p>
      </div>

      {uploads.length > 0 && (
        <ul className="space-y-2">
          {uploads.map((upload) => (
            <li
              key={upload.id}
              className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                  {upload.fileName}{' '}
                  <span className="font-normal text-slate-400">
                    ({formatBytes(upload.fileSize)})
                  </span>
                </span>
                {upload.error ? (
                  <button
                    type="button"
                    onClick={() => onDismissUpload(upload.id)}
                    aria-label="Dismiss"
                    className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="shrink-0 font-mono text-indigo-600 dark:text-indigo-400">
                    {upload.progress}%
                  </span>
                )}
              </div>

              {upload.error ? (
                <p role="alert" className="mt-1.5 text-rose-600 dark:text-rose-400">
                  {upload.error}
                </p>
              ) : (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-400"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
