export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-ink-800/60 px-6 py-12 text-center">
      <h3 className="font-display text-xl uppercase tracking-wide text-white">{title}</h3>
      <p className="mt-2 text-sm text-slate-400">{description}</p>
    </div>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
      <span className="h-2 w-2 animate-pulse rounded-full bg-live" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-danger/30 bg-danger/10 px-6 py-8 text-center">
      <p className="text-sm text-danger">{message}</p>
      {onRetry ? (
        <button className="mt-3 text-sm font-semibold text-white underline" onClick={onRetry} type="button">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function ConfigBanner() {
  return (
    <div className="border-b border-warn/30 bg-warn/10 px-4 py-3 text-center text-sm text-warn">
      Supabase credentials are not configured. Public screens will show empty states until environment variables
      are added.
    </div>
  );
}
