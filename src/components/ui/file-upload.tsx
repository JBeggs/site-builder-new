'use client';

import { useCallback, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AppImage } from '@/components/ui/app-image';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  label?: string;
  preview?: string | null;
  onRemove?: () => void;
  error?: string;
  className?: string;
  disabled?: boolean;
}

export function FileUpload({
  onFileSelect,
  accept = 'image/*',
  maxSize = 5 * 1024 * 1024,
  label = 'Upload file',
  preview,
  onRemove,
  error,
  className,
  disabled,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (disabled) return;
      setLocalError(null);
      if (maxSize && file.size > maxSize) {
        setLocalError(`File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`);
        return;
      }
      onFileSelect(file);
    },
    [disabled, maxSize, onFileSelect]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const displayError = error || localError;

  if (preview) {
    return (
      <div className={cn('relative', className)}>
        {label && <label className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">{label}</label>}
        <div className="relative h-48 overflow-hidden rounded-lg border border-[var(--border)]">
          <AppImage src={preview} alt="Preview" fill className="object-cover" />
          {onRemove && !disabled && (
            <button
              type="button"
              onClick={onRemove}
              className="absolute right-2 top-2 rounded-full bg-[var(--surface)]/90 p-1.5 text-[var(--foreground)] shadow-sm hover:bg-[var(--surface)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {label && <label className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">{label}</label>}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors',
          isDragging ? 'border-blue-500 bg-blue-50' : 'border-[var(--border)] bg-[var(--accent-soft)]',
          displayError && 'border-red-300 bg-red-50'
        )}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={cn(
              'mb-3 flex h-12 w-12 items-center justify-center rounded-full',
              isDragging ? 'bg-blue-100' : 'bg-[var(--accent-soft)]'
            )}
          >
            {accept.includes('image') ? (
              <ImageIcon className={cn('h-6 w-6', isDragging ? 'text-blue-600' : 'text-[var(--muted)]')} />
            ) : (
              <Upload className={cn('h-6 w-6', isDragging ? 'text-blue-600' : 'text-[var(--muted)]')} />
            )}
          </div>
          <p className="mb-1 text-sm font-medium text-[var(--foreground)]">
            Drag and drop or{' '}
            <label className="cursor-pointer text-blue-600 hover:text-blue-700">
              browse
              <input
                type="file"
                accept={accept}
                onChange={handleChange}
                className="sr-only"
              />
            </label>
          </p>
          <p className="text-xs text-[var(--muted)]">
            {accept.includes('image') ? 'PNG, JPG, GIF' : 'Any file'} up to {Math.round(maxSize / 1024 / 1024)}MB
          </p>
        </div>
      </div>
      {displayError && <p className="mt-1 text-sm text-red-600">{displayError}</p>}
    </div>
  );
}
