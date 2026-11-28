import { cn } from '@/lib/cn';
import { statusLabel } from '@/lib/format';
import type { FixtureStatus } from '@/types/database';
import { LIVE_STATUSES } from '@/types/database';

export function StatusBadge({ status }: { status: FixtureStatus }) {
  const live = LIVE_STATUSES.includes(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide',
        live && 'bg-live/15 text-live',
        status === 'COMPLETED' && 'bg-slate-500/20 text-slate-200',
        status === 'SCHEDULED' && 'bg-accent/15 text-accent',
        status === 'POSTPONED' && 'bg-warn/15 text-warn',
        status === 'CANCELLED' && 'bg-danger/15 text-danger',
      )}
    >
      {live ? <span className="live-pulse h-1.5 w-1.5 rounded-full bg-live" /> : null}
      {statusLabel(status)}
    </span>
  );
}
