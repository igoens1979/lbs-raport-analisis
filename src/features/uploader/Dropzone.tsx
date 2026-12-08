import { useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';

interface DropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
  fileName?: string | null;
}

export function Dropzone({ onFile, disabled = false, fileName }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Pilih atau jatuhkan file Excel"
        onClick={openPicker}
        onKeyDown={onKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'grid place-items-center rounded-card border border-dashed px-6 py-12 text-center transition-colors',
          dragging ? 'border-ink bg-raised' : 'border-control bg-surface',
          disabled && 'opacity-60',
        )}
      >
        <UploadCloud size={26} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
        <p className="mt-4 text-[15px] font-medium">
          {fileName ? fileName : 'Jatuhkan file Excel di sini'}
        </p>
        <p className="mt-1 text-[13px] text-muted">
          Format .xlsx, .xls, atau .csv — maksimal 20 MB
        </p>
        <Button variant="secondary" className="mt-5" disabled={disabled}>
          {fileName ? 'Ganti file' : 'Pilih file'}
        </Button>
      </div>
    </div>
  );
}
