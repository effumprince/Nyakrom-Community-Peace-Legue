import { supabase } from '@/lib/supabase';
import { logActivity } from '@/services/activity';
import type { Team } from '@/types/database';

export async function fetchTeams(includeInactive = false): Promise<Team[]> {
  let query = supabase.from('teams').select('*').order('name');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Team[];
}

export async function fetchTeam(id: string): Promise<Team | null> {
  const { data, error } = await supabase.from('teams').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Team | null) ?? null;
}

export async function fetchRecentTeams(limit = 6): Promise<Team[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Team[];
}

export async function upsertTeam(payload: Partial<Team> & Pick<Team, 'name'>, id?: string): Promise<Team> {
  if (id) {
    const { data, error } = await supabase.from('teams').update(payload).eq('id', id).select('*').single();
    if (error) throw error;
    await logActivity('TEAM_UPDATED', 'team', id);
    return data as Team;
  }
  const { data, error } = await supabase.from('teams').insert(payload).select('*').single();
  if (error) throw error;
  await logActivity('TEAM_CREATED', 'team', (data as Team).id, { name: payload.name });
  return data as Team;
}

export async function setTeamActive(id: string, isActive: boolean) {
  const { error } = await supabase.from('teams').update({ is_active: isActive }).eq('id', id);
  if (error) throw error;
  await logActivity(isActive ? 'TEAM_ACTIVATED' : 'TEAM_DEACTIVATED', 'team', id);
}

export async function deleteTeamSafe(id: string) {
  const { data, error } = await supabase.rpc('delete_team_safe', { p_team_id: id });
  if (error) throw error;
  return data as { deleted: boolean; players: number; fixtures: number; message?: string };
}
