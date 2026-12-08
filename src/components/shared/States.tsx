import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '../ui/Button';

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="grid min-h-[38px] place-items-center rounded-control border border-dashed border-control bg-surface px-4 py-3 text-center text-[13px] text-muted">
      {message}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface px-4 py-3 text-[13px]">
      <AlertCircle size={16} className="shrink-0 text-negative" aria-hidden="true" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <Button variant="quiet" className="h-8" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-9 rounded-control bg-raised" />
      ))}
    </div>
  );
}

export function CardMessage({ children }: { children: ReactNode }) {
  return <div className="px-1 py-6 text-[14px] text-muted">{children}</div>;
}
