import { useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Field, Input, Select, TextArea } from '@/components/common/Input';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchPlayers, setPlayerActive, transferPlayer, upsertPlayer } from '@/services/players';
import { uploadPublicFile } from '@/services/storage';
import { fetchTeams } from '@/services/teams';
import { PLAYING_POSITIONS, type PlayerWithTeam } from '@/types/database';

const emptyForm = {
  full_name: '',
  team_id: '',
  jersey_number: '',
  position: '',
  date_of_birth: '',
  nationality: '',
  biography: '',
};

export function PlayersAdminPage() {
  const players = useAsync(() => (isSupabaseConfigured ? fetchPlayers(true) : Promise.resolve([])), []);
  const teams = useAsync(() => (isSupabaseConfigured ? fetchTeams(true) : Promise.resolve([])), []);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<PlayerWithTeam | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [transfer, setTransfer] = useState<PlayerWithTeam | null>(null);
  const [transferTeam, setTransferTeam] = useState('');
  const [transferNumber, setTransferNumber] = useState('');

  function startEdit(player: PlayerWithTeam) {
    setEditing(player);
    setForm({
      full_name: player.full_name,
      team_id: player.team_id ?? '',
      jersey_number: player.jersey_number?.toString() ?? '',
      position: player.position ?? '',
      date_of_birth: player.date_of_birth ?? '',
      nationality: player.nationality ?? '',
      biography: player.biography ?? '',
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const photo_url = photo ? await uploadPublicFile('player-photos', photo) : editing?.photo_url ?? null;
      await upsertPlayer(
        {
          full_name: form.full_name.trim(),
          team_id: form.team_id || null,
          jersey_number: form.jersey_number ? Number(form.jersey_number) : null,
          position: form.position || null,
          date_of_birth: form.date_of_birth || null,
          nationality: form.nationality || null,
          biography: form.biography || null,
          photo_url,
        },
        editing?.id,
      );
      setForm(emptyForm);
      setEditing(null);
      setPhoto(null);
      await players.reload();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save player. Jersey numbers must be unique within a team.'));
    } finally {
      setBusy(false);
    }
  }

  async function confirmTransfer() {
    if (!transfer || !transferTeam) return;
    setBusy(true);
    setError(null);
    try {
      await transferPlayer(transfer.id, transferTeam, transferNumber ? Number(transferNumber) : null);
      setTransfer(null);
      await players.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl uppercase">Player management</h1>
      <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2">
        <Field label="Full name">
          <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
        </Field>
        <Field label="Team">
          <Select value={form.team_id} onChange={(e) => setForm({ ...form, team_id: e.target.value })}>
            <option value="">Unassigned</option>
            {teams.data?.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jersey number">
          <Input
            type="number"
            min={1}
            max={99}
            value={form.jersey_number}
            onChange={(e) => setForm({ ...form, jersey_number: e.target.value })}
          />
        </Field>
        <Field label="Position">
          <Select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
            <option value="">Select position</option>
            {PLAYING_POSITIONS.map((position) => (
              <option key={position} value={position}>
                {position}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date of birth">
          <Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
        </Field>
        <Field label="Nationality">
          <Input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Biography">
            <TextArea value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
          </Field>
        </div>
        <Field label="Photograph">
          <Input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </Field>
        {error ? <p className="md:col-span-2 text-sm text-danger">{error}</p> : null}
        <div className="flex gap-2 md:col-span-2">
          <Button disabled={busy} type="submit">
            {editing ? 'Save player' : 'Register player'}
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

      {players.loading ? <LoadingState /> : null}
      {players.error ? <ErrorState message={players.error} onRetry={players.reload} /> : null}
      {(players.data?.length ?? 0) === 0 && !players.loading ? (
        <EmptyState title="No players" description="Register players and assign them to teams." />
      ) : (
        <div className="table-scroll rounded-2xl border border-line">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-3 text-left">Player</th>
                <th className="px-3 py-3 text-left">Team</th>
                <th className="px-3 py-3 text-left">No.</th>
                <th className="px-3 py-3 text-left">Status</th>
                <th className="px-3 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {players.data?.map((player) => (
                <tr key={player.id} className="border-t border-line">
                  <td className="px-3 py-3 font-semibold">{player.full_name}</td>
                  <td className="px-3 py-3 text-slate-400">{player.team?.name || '—'}</td>
                  <td className="px-3 py-3">{player.jersey_number ?? '—'}</td>
                  <td className="px-3 py-3">{player.is_active ? 'Active' : 'Inactive'}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" type="button" onClick={() => startEdit(player)}>
                        Edit
                      </Button>
                      <Button variant="ghost" type="button" onClick={() => setTransfer(player)}>
                        Transfer
                      </Button>
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={() => void setPlayerActive(player.id, !player.is_active).then(() => players.reload())}
                      >
                        {player.is_active ? 'Deactivate' : 'Activate'}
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
        open={Boolean(transfer)}
        title="Transfer player"
        message="Choose the destination team. Jersey numbers must remain unique in the new squad."
        confirmLabel="Transfer"
        onClose={() => setTransfer(null)}
        onConfirm={() => void confirmTransfer()}
      />
      {transfer ? (
        <div className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2">
          <Field label="New team">
            <Select value={transferTeam} onChange={(e) => setTransferTeam(e.target.value)}>
              <option value="">Select team</option>
              {teams.data?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="New jersey number">
            <Input value={transferNumber} onChange={(e) => setTransferNumber(e.target.value)} />
          </Field>
        </div>
      ) : null}
    </div>
  );
}
