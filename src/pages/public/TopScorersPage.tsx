import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchTopScorers } from '@/services/players';

export function TopScorersPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchTopScorers(50) : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Top scorers</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="No scorers yet" description="Goals are counted from recorded match events only." />
      ) : (
        <div className="table-scroll rounded-2xl border border-line">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-3 py-3 text-left">#</th>
                <th className="px-3 py-3 text-left">Player</th>
                <th className="px-3 py-3 text-left">Team</th>
                <th className="px-3 py-3 text-left">Goals</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.map((row, index) => (
                <tr key={row.player_id} className="border-t border-line">
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3">
                    <Link to={`/players/${row.player_id}`} className="font-semibold">
                      {row.full_name}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-400">{row.team_name}</td>
                  <td className="px-3 py-3 font-display text-lg text-live">{row.goals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
