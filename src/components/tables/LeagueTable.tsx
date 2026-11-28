import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import type { LeagueStanding } from '@/types/database';

export function LeagueTable({ rows }: { rows: LeagueStanding[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No standings yet"
        description="Standings appear after completed league matches are recorded."
      />
    );
  }

  return (
    <div className="table-scroll rounded-2xl border border-line">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-ink-800 text-[11px] uppercase tracking-wide text-slate-400">
          <tr>
            {['Pos', 'Team', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((col) => (
              <th key={col} className="px-3 py-3 font-semibold">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.team_id} className="border-t border-line/80 hover:bg-ink-800/80">
              <td className="px-3 py-3 text-slate-400">{index + 1}</td>
              <td className="px-3 py-3">
                <Link to={`/teams/${row.team_id}`} className="flex items-center gap-2 font-semibold">
                  {row.logo_url ? (
                    <img src={row.logo_url} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : null}
                  {row.team_name}
                </Link>
              </td>
              <td className="px-3 py-3">{row.played}</td>
              <td className="px-3 py-3">{row.won}</td>
              <td className="px-3 py-3">{row.drawn}</td>
              <td className="px-3 py-3">{row.lost}</td>
              <td className="px-3 py-3">{row.goals_for}</td>
              <td className="px-3 py-3">{row.goals_against}</td>
              <td className="px-3 py-3">{row.goal_difference}</td>
              <td className="px-3 py-3 font-bold text-live">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
