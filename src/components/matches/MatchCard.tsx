import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatKickoff, formatMatchDate, teamLabel } from '@/lib/format';
import type { FixtureWithTeams } from '@/types/database';
import { LIVE_STATUSES } from '@/types/database';

function Crest({ name, logo }: { name: string; logo: string | null | undefined }) {
  if (logo) {
    return <img src={logo} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-line" />;
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-700 text-xs font-bold text-accent">
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function MatchCard({ fixture }: { fixture: FixtureWithTeams }) {
  const live = LIVE_STATUSES.includes(fixture.status);
  const showScore = live || fixture.status === 'COMPLETED';
  const home = fixture.home_team?.name ?? 'Home';
  const away = fixture.away_team?.name ?? 'Away';

  return (
    <Link
      to={`/matches/${fixture.id}`}
      className="block rounded-2xl border border-line bg-ink-800 p-4 transition hover:border-accent/40 hover:bg-ink-700"
    >
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-400">
        <span>
          {formatMatchDate(fixture.match_date)} · {formatKickoff(fixture.kickoff_time)}
        </span>
        <StatusBadge status={fixture.status} />
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center gap-2">
          <Crest name={home} logo={fixture.home_team?.logo_url} />
          <span className="text-sm font-semibold">{teamLabel(home, fixture.home_team?.short_name)}</span>
        </div>
        <div className="min-w-16 text-center font-display text-2xl tracking-wide">
          {showScore ? (
            <span>
              {fixture.home_score}
              <span className="px-1 text-slate-500">-</span>
              {fixture.away_score}
            </span>
          ) : (
            <span className="text-sm text-slate-500">vs</span>
          )}
          {live ? <div className="text-[10px] font-sans font-bold text-live">{fixture.current_minute}&apos;</div> : null}
        </div>
        <div className="flex items-center justify-end gap-2">
          <span className="text-right text-sm font-semibold">{teamLabel(away, fixture.away_team?.short_name)}</span>
          <Crest name={away} logo={fixture.away_team?.logo_url} />
        </div>
      </div>
      <div className="mt-3 flex justify-between text-[11px] uppercase tracking-wide text-slate-500">
        <span>{fixture.competition?.name}</span>
        <span>{fixture.venue || fixture.round_name || 'Community Peace League'}</span>
      </div>
    </Link>
  );
}
