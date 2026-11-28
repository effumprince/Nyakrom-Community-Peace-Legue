import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Field, Input, Select } from '@/components/common/Input';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/errors';
import { formatKickoff, formatMatchDate } from '@/lib/format';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchAllCompetitions } from '@/services/competitions';
import {
  cancelFixture,
  createFixture,
  fetchAllFixturesAdmin,
  postponeFixture,
  updateFixture,
} from '@/services/fixtures';
import { assignMatchOfficial, fetchProfiles } from '@/services/profiles';
import { fetchTeams } from '@/services/teams';
import type { FixtureWithTeams } from '@/types/database';

const emptyForm = {
  competition_id: '',
  home_team_id: '',
  away_team_id: '',
  match_date: '',
  kickoff_time: '',
  venue: '',
  round_name: '',
};

export function FixturesAdminPage() {
  const { isAdmin } = useAuth();
  const fixtures = useAsync(() => (isSupabaseConfigured ? fetchAllFixturesAdmin() : Promise.resolve([])), []);
  const teams = useAsync(() => (isSupabaseConfigured ? fetchTeams(true) : Promise.resolve([])), []);
  const competitions = useAsync(() => (isSupabaseConfigured ? fetchAllCompetitions() : Promise.resolve([])), []);
  const profiles = useAsync(() => (isSupabaseConfigured ? fetchProfiles() : Promise.resolve([])), []);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<FixtureWithTeams | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingCancel, setPendingCancel] = useState<FixtureWithTeams | null>(null);
  const [officialFixture, setOfficialFixture] = useState<string>('');
  const [officialId, setOfficialId] = useState('');

  function startEdit(fixture: FixtureWithTeams) {
    setEditing(fixture);
    setForm({
      competition_id: fixture.competition_id,
      home_team_id: fixture.home_team_id,
      away_team_id: fixture.away_team_id,
      match_date: fixture.match_date,
      kickoff_time: fixture.kickoff_time?.slice(0, 5) ?? '',
      venue: fixture.venue ?? '',
      round_name: fixture.round_name ?? '',
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        competition_id: form.competition_id,
        home_team_id: form.home_team_id,
        away_team_id: form.away_team_id,
        match_date: form.match_date,
        kickoff_time: form.kickoff_time || null,
        venue: form.venue || null,
        round_name: form.round_name || null,
      };
      if (editing) {
        await updateFixture(editing.id, payload, {
          reschedule: payload.match_date !== editing.match_date || payload.kickoff_time !== editing.kickoff_time,
        });
      } else {
        await createFixture(payload);
      }
      setForm(emptyForm);
      setEditing(null);
      await fixtures.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl uppercase">Fixture management</h1>
      {isAdmin ? (
        <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2">
          <Field label="Competition">
            <Select
              required
              value={form.competition_id}
              onChange={(e) => setForm({ ...form, competition_id: e.target.value })}
            >
              <option value="">Select competition</option>
              {competitions.data?.map((competition) => (
                <option key={competition.id} value={competition.id}>
                  {competition.name} ({competition.season})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Round">
            <Input value={form.round_name} onChange={(e) => setForm({ ...form, round_name: e.target.value })} />
          </Field>
          <Field label="Home team">
            <Select required value={form.home_team_id} onChange={(e) => setForm({ ...form, home_team_id: e.target.value })}>
              <option value="">Select home</option>
              {teams.data?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Away team">
            <Select required value={form.away_team_id} onChange={(e) => setForm({ ...form, away_team_id: e.target.value })}>
              <option value="">Select away</option>
              {teams.data?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Match date">
            <Input type="date" required value={form.match_date} onChange={(e) => setForm({ ...form, match_date: e.target.value })} />
          </Field>
          <Field label="Kickoff">
            <Input type="time" value={form.kickoff_time} onChange={(e) => setForm({ ...form, kickoff_time: e.target.value })} />
          </Field>
          <Field label="Venue">
            <Input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
          </Field>
          {error ? <p className="md:col-span-2 text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2 md:col-span-2">
            <Button disabled={busy} type="submit">
              {editing ? 'Save fixture' : 'Create fixture'}
            </Button>
            {editing ? (
              <Button variant="secondary" type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}

      {fixtures.loading ? <LoadingState /> : null}
      {fixtures.error ? <ErrorState message={fixtures.error} onRetry={fixtures.reload} /> : null}
      {(fixtures.data?.length ?? 0) === 0 && !fixtures.loading ? (
        <EmptyState title="No fixtures" description="Create a scheduled match to unlock live control." />
      ) : (
        <div className="table-scroll rounded-2xl border border-line">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-3 text-left">Match</th>
                <th className="px-3 py-3 text-left">When</th>
                <th className="px-3 py-3 text-left">Status</th>
                <th className="px-3 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fixtures.data?.map((fixture) => (
                <tr key={fixture.id} className="border-t border-line">
                  <td className="px-3 py-3">
                    {fixture.home_team?.name} vs {fixture.away_team?.name}
                  </td>
                  <td className="px-3 py-3 text-slate-400">
                    {formatMatchDate(fixture.match_date)} {formatKickoff(fixture.kickoff_time)}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={fixture.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/admin/matches/${fixture.id}`} className="rounded-lg bg-live px-3 py-2 text-xs font-semibold text-ink-950">
                        Control
                      </Link>
                      {isAdmin ? (
                        <>
                          <Button variant="secondary" type="button" onClick={() => startEdit(fixture)}>
                            Edit
                          </Button>
                          <Button variant="ghost" type="button" onClick={() => void postponeFixture(fixture.id).then(() => fixtures.reload())}>
                            Postpone
                          </Button>
                          <Button variant="danger" type="button" onClick={() => setPendingCancel(fixture)}>
                            Cancel
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isAdmin ? (
        <form
          className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!officialFixture || !officialId) return;
            void assignMatchOfficial(officialFixture, officialId)
              .then(() => {
                setOfficialFixture('');
                setOfficialId('');
              })
              .catch((err) => setError(getErrorMessage(err)));
          }}
        >
          <Field label="Assign official to fixture">
            <Select value={officialFixture} onChange={(e) => setOfficialFixture(e.target.value)}>
              <option value="">Select fixture</option>
              {fixtures.data?.map((fixture) => (
                <option key={fixture.id} value={fixture.id}>
                  {fixture.home_team?.name} vs {fixture.away_team?.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Match official">
            <Select value={officialId} onChange={(e) => setOfficialId(e.target.value)}>
              <option value="">Select user</option>
              {profiles.data
                ?.filter((profile) => profile.role === 'MATCH_OFFICIAL' && profile.is_active)
                .map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.full_name || profile.email}
                  </option>
                ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="submit">Assign</Button>
          </div>
        </form>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title="Cancel fixture"
        message="This marks the fixture as cancelled. It cannot be used for live match control afterwards."
        confirmLabel="Cancel fixture"
        danger
        onClose={() => setPendingCancel(null)}
        onConfirm={() => {
          if (!pendingCancel) return;
          void cancelFixture(pendingCancel.id).then(() => {
            setPendingCancel(null);
            void fixtures.reload();
          });
        }}
      />
    </div>
  );
}
