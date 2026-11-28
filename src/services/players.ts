import { supabase } from '@/lib/supabase';
import { logActivity } from '@/services/activity';
import type { Player, PlayerStatistic, PlayerWithTeam } from '@/types/database';

export async function fetchPlayers(includeInactive = false): Promise<PlayerWithTeam[]> {
  let query = supabase
    .from('players')
    .select('*, team:teams(id, name, short_name, logo_url)')
    .order('full_name');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as PlayerWithTeam[];
}

export async function fetchPlayer(id: string): Promise<PlayerWithTeam | null> {
  const { data, error } = await supabase
    .from('players')
    .select('*, team:teams(id, name, short_name, logo_url)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as PlayerWithTeam | null) ?? null;
}

export async function fetchPlayersByTeam(teamId: string): Promise<Player[]> {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('team_id', teamId)
    .eq('is_active', true)
    .order('jersey_number', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as Player[];
}

export async function upsertPlayer(payload: Partial<Player> & Pick<Player, 'full_name'>, id?: string) {
  if (id) {
    const { data, error } = await supabase.from('players').update(payload).eq('id', id).select('*').single();
    if (error) throw error;
    await logActivity('PLAYER_UPDATED', 'player', id);
    return data as Player;
  }
  const { data, error } = await supabase.from('players').insert(payload).select('*').single();
  if (error) throw error;
  await logActivity('PLAYER_REGISTERED', 'player', (data as Player).id, { name: payload.full_name });
  return data as Player;
}

export async function setPlayerActive(id: string, isActive: boolean) {
  const { error } = await supabase.from('players').update({ is_active: isActive }).eq('id', id);
  if (error) throw error;
  await logActivity(isActive ? 'PLAYER_ACTIVATED' : 'PLAYER_DEACTIVATED', 'player', id);
}

export async function transferPlayer(
  playerId: string,
  toTeamId: string,
  jerseyNumber: number | null,
  notes?: string,
) {
  const { data, error } = await supabase.rpc('transfer_player', {
    p_player_id: playerId,
    p_to_team_id: toTeamId,
    p_jersey_number: jerseyNumber,
    p_notes: notes ?? null,
  });
  if (error) throw error;
  return data as Player;
}

export async function fetchTopScorers(limit = 20): Promise<PlayerStatistic[]> {
  const { data, error } = await supabase
    .from('player_statistics')
    .select('*')
    .gt('goals', 0)
    .order('goals', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as PlayerStatistic[];
}

export async function fetchPlayerStatistics(playerId: string): Promise<PlayerStatistic | null> {
  const { data, error } = await supabase
    .from('player_statistics')
    .select('*')
    .eq('player_id', playerId)
    .maybeSingle();
  if (error) throw error;
  return (data as PlayerStatistic | null) ?? null;
}
