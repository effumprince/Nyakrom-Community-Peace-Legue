import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Field, Input, TextArea } from '@/components/common/Input';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { uploadPublicFile } from '@/services/storage';
import { deleteTeamSafe, fetchTeams, setTeamActive, upsertTeam } from '@/services/teams';
import type { Team } from '@/types/database';

const emptyForm = {
  name: '',
  short_name: '',
  description: '',
  coach_name: '',
  coach_contact: '',
  manager_name: '',
  manager_contact: '',
  home_venue: '',
  founded_year: '',
};

export function TeamsAdminPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchTeams(true) : Promise.resolve([])), []);
  const [form, setForm] = useState(emptyForm);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Team | null>(null);
  const [busy, setBusy] = useState(false);

  function startEdit(team: Team) {
    setEditing(team);
    setForm({
      name: team.name,
      short_name: team.short_name ?? '',
      description: team.description ?? '',
      coach_name: team.coach_name ?? '',
      coach_contact: team.coach_contact ?? '',
      manager_name: team.manager_name ?? '',
      manager_contact: team.manager_contact ?? '',
      home_venue: team.home_venue ?? '',
      founded_year: team.founded_year?.toString() ?? '',
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const logo_url = logoFile ? await uploadPublicFile('team-logos', logoFile) : editing?.logo_url ?? null;
      await upsertTeam(
        {
          name: form.name.trim(),
          short_name: form.short_name || null,
          description: form.description || null,
          coach_name: form.coach_name || null,
          coach_contact: form.coach_contact || null,
          manager_name: form.manager_name || null,
          manager_contact: form.manager_contact || null,
          home_venue: form.home_venue || null,
          founded_year: form.founded_year ? Number(form.founded_year) : null,
          logo_url,
        },
        editing?.id,
      );
      setForm(emptyForm);
      setEditing(null);
      setLogoFile(null);
      await query.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    setError(null);
    try {
      const result = await deleteTeamSafe(pendingDelete.id);
      if (!result.deleted) {
        setError(result.message || 'This team still has players or fixtures.');
      }
      setPendingDelete(null);
      await query.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl uppercase">Team management</h1>
      <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2">
        <Field label="Team name">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Short name">
          <Input value={form.short_name} onChange={(e) => setForm({ ...form, short_name: e.target.value })} />
        </Field>
        <Field label="Coach">
          <Input value={form.coach_name} onChange={(e) => setForm({ ...form, coach_name: e.target.value })} />
        </Field>
        <Field label="Coach contact">
          <Input value={form.coach_contact} onChange={(e) => setForm({ ...form, coach_contact: e.target.value })} />
        </Field>
        <Field label="Manager">
          <Input value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} />
        </Field>
        <Field label="Manager contact">
          <Input value={form.manager_contact} onChange={(e) => setForm({ ...form, manager_contact: e.target.value })} />
        </Field>
        <Field label="Home venue">
          <Input value={form.home_venue} onChange={(e) => setForm({ ...form, home_venue: e.target.value })} />
        </Field>
        <Field label="Founded year">
          <Input value={form.founded_year} onChange={(e) => setForm({ ...form, founded_year: e.target.value })} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Description">
            <TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
        <Field label="Logo">
          <Input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
        </Field>
        {error ? <p className="md:col-span-2 text-sm text-danger">{error}</p> : null}
        <div className="md:col-span-2 flex gap-2">
          <Button disabled={busy} type="submit">
            {editing ? 'Save team' : 'Add team'}
          </Button>
          {editing ? (
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setEditing(null);
                setForm(emptyForm);
              }}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>

      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {(query.data?.length ?? 0) === 0 && !query.loading ? (
        <EmptyState title="No teams" description="Add the first club to begin the competition." />
      ) : (
        <div className="table-scroll rounded-2xl border border-line">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-3 text-left">Team</th>
                <th className="px-3 py-3 text-left">Coach</th>
                <th className="px-3 py-3 text-left">Status</th>
                <th className="px-3 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.map((team) => (
                <tr key={team.id} className="border-t border-line">
                  <td className="px-3 py-3">
                    <Link to={`/teams/${team.id}`} className="font-semibold">
                      {team.name}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-400">{team.coach_name || '—'}</td>
                  <td className="px-3 py-3">{team.is_active ? 'Active' : 'Inactive'}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" type="button" onClick={() => startEdit(team)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={() => void setTeamActive(team.id, !team.is_active).then(() => query.reload())}
                      >
                        {team.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button variant="danger" type="button" onClick={() => setPendingDelete(team)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete team"
        message="This only succeeds if the team has no players or fixtures. Otherwise deactivate it instead."
        confirmLabel="Delete"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
