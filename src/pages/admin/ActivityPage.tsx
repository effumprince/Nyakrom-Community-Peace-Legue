import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { actionLabel, formatDateTime } from '@/lib/format';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchRecentActivity } from '@/services/activity';

export function ActivityPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchRecentActivity(50) : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Activity logs</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {(query.data?.length ?? 0) === 0 && !query.loading ? (
        <EmptyState title="No activity" description="Team, player, fixture and match actions are recorded here." />
      ) : (
        <div className="divide-y divide-line rounded-2xl border border-line">
          {query.data?.map((item) => (
            <div key={item.id} className="px-4 py-3">
              <p className="font-semibold">{actionLabel(item.action)}</p>
              <p className="text-xs text-slate-400">
                {item.entity_type}
                {item.entity_id ? ` · ${item.entity_id}` : ''} · {formatDateTime(item.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
