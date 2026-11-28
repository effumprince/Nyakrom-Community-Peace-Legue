import { useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Field, Input, Select, TextArea } from '@/components/common/Input';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  fetchAllCompetitions,
  fetchCompetitionTeams,
  setCompetitionTeams,
  upsertCompetition,
} from '@/services/competitions';
import { fetchTeams } from '@/services/teams';
import type { Competition, CompetitionStatus } from '@/types/database';

const emptyForm = {
  name: '',
  description: '',
  season: '',
  start_date: '',
  end_date: '',
  points_win: '3',
  points_draw: '1',
  points_loss: '0',
  status: 'DRAFT' as CompetitionStatus,
  is_published: false,
};

export function CompetitionsAdminPage() {
  const competitions = useAsync(() => (isSupabaseConfigured ? fetchAllCompetitions() : Promise.resolve([])), []);
  const teams = useAsync(() => (isSupabaseConfigured ? fetchTeams(true) : Promise.resolve([])), []);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Competition | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function startEdit(competition: Competition) {
    setEditing(competition);
    setForm({
      name: competition.name,
      description: competition.description ?? '',
      season: competition.season,
      start_date: competition.start_date ?? '',
      end_date: competition.end_date ?? '',
      points_win: String(competition.points_win),
      points_draw: String(competition.points_draw),
      points_loss: String(competition.points_loss),
      status: competition.status,
      is_published: competition.is_published,
    });
    const assigned = await fetchCompetitionTeams(competition.id);
    setSelectedTeams(assigned.map((team) => team.id));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = await upsertCompetition(
        {
          name: form.name.trim(),
          description: form.description || null,
          season: form.season.trim(),
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          points_win: Number(form.points_win),
          points_draw: Number(form.points_draw),
          points_loss: Number(form.points_loss),
          status: form.status,
          is_published: form.is_published,
          format: 'LEAGUE',
        },
        editing?.id,
      );
      await setCompetitionTeams(saved.id, selectedTeams);
      setEditing(null);
      setForm(emptyForm);
      setSelectedTeams([]);
      await competitions.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl uppercase">Competition management</h1>
        <p className="text-sm text-slate-400">
          This version uses a standard league with automatic standings. The format column can later support groups and knockouts.
        </p>
      </div>
      <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2">
        <Field label="Name">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Season">
          <Input value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} required />
        </Field>
        <Field label="Start date">
          <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
        </Field>
        <Field label="End date">
          <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        </Field>
        <Field label="Points for win">
          <Input value={form.points_win} onChange={(e) => setForm({ ...form, points_win: e.target.value })} />
        </Field>
        <Field label="Points for draw">
          <Input value={form.points_draw} onChange={(e) => setForm({ ...form, points_draw: e.target.value })} />
        </Field>
        <Field label="Status">
          <Select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as CompetitionStatus })}
          >
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
          />
          Published on the public site
        </label>
        <div className="md:col-span-2">
          <Field label="Description">
            <TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Participating teams</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {teams.data?.map((team) => (
              <label key={team.id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedTeams.includes(team.id)}
                  onChange={(e) => {
                    setSelectedTeams((current) =>
                      e.target.checked ? [...current, team.id] : current.filter((id) => id !== team.id),
                    );
                  }}
                />
                {team.name}
              </label>
            ))}
          </div>
        </div>
        {error ? <p className="md:col-span-2 text-sm text-danger">{error}</p> : null}
        <div className="flex gap-2 md:col-span-2">
          <Button disabled={busy} type="submit">
            {editing ? 'Save competition' : 'Create competition'}
          </Button>
          {editing ? (
            <Button variant="secondary" type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
      {competitions.loading ? <LoadingState /> : null}
      {competitions.error ? <ErrorState message={competitions.error} onRetry={competitions.reload} /> : null}
      {(competitions.data?.length ?? 0) === 0 && !competitions.loading ? (
        <EmptyState title="No competitions" description="Create a league season to generate standings." />
      ) : (
        <div className="divide-y divide-line rounded-2xl border border-line">
          {competitions.data?.map((competition) => (
            <button
              key={competition.id}
              type="button"
              className="flex w-full items-center justify-between px-4 py-3 text-left"
              onClick={() => void startEdit(competition)}
            >
              <span>
                <span className="font-semibold">{competition.name}</span>
                <span className="ml-2 text-xs text-slate-400">{competition.season}</span>
              </span>
              <span className="text-xs uppercase text-slate-400">{competition.status}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
