import React from 'react';
import { AlertTriangle, Inbox, X } from 'lucide-react';

export function LoadingGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl bg-[#1b1536] border border-white/8 overflow-hidden animate-pulse"
        >
          <div className="aspect-[3/4] bg-[#241c47]" />
          <div className="p-4 space-y-2.5">
            <div className="h-3 w-24 bg-white/10 rounded" />
            <div className="h-4 w-full bg-white/10 rounded" />
            <div className="h-4 w-2/3 bg-white/10 rounded" />
            <div className="pt-2 flex justify-between">
              <div className="h-5 w-16 bg-white/10 rounded" />
              <div className="h-4 w-10 bg-white/10 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-[#1b1536] border border-white/8 p-10 text-center flex flex-col items-center gap-3">
      <Inbox className="w-8 h-8 text-[#8f87b5]" />
      <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm text-[#a69fc6] max-w-md">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl bg-[#241630] border border-rose-500/30 p-8 text-center flex flex-col items-center gap-3">
      <AlertTriangle className="w-7 h-7 text-rose-400" />
      <h3 className="font-display text-base font-semibold text-white">Unable to load data</h3>
      <p className="text-sm text-rose-200/80 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#1b1536] border border-white/12 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
          <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#9e97ba] hover:text-white p-1 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
