import { supabase } from '@/lib/supabase';
import { logActivity } from '@/services/activity';
import type { Competition, Team } from '@/types/database';

export async function fetchPublishedCompetitions(): Promise<Competition[]> {
  const { data, error } = await supabase
    .from('competitions')
    .select('*')
    .eq('is_published', true)
    .order('start_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Competition[];
}

export async function fetchAllCompetitions(): Promise<Competition[]> {
  const { data, error } = await supabase
    .from('competitions')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Competition[];
}

export async function fetchCompetition(id: string): Promise<Competition | null> {
  const { data, error } = await supabase.from('competitions').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Competition | null) ?? null;
}

export async function fetchCompetitionTeams(competitionId: string): Promise<Team[]> {
  const { data, error } = await supabase
    .from('competition_teams')
    .select('team:teams(*)')
    .eq('competition_id', competitionId);
  if (error) throw error;
  return ((data ?? []) as Array<{ team: Team | Team[] | null }>)
    .map((row) => (Array.isArray(row.team) ? row.team[0] : row.team))
    .filter((team): team is Team => Boolean(team));
}

export async function upsertCompetition(
  payload: Partial<Competition> & Pick<Competition, 'name' | 'season'>,
  id?: string,
): Promise<Competition> {
  if (id) {
    const { data, error } = await supabase
      .from('competitions')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    await logActivity('COMPETITION_UPDATED', 'competition', id);
    return data as Competition;
  }

  const { data, error } = await supabase.from('competitions').insert(payload).select('*').single();
  if (error) throw error;
  await logActivity('COMPETITION_CREATED', 'competition', (data as Competition).id);
  return data as Competition;
}

export async function setCompetitionTeams(competitionId: string, teamIds: string[]) {
  const { error: deleteError } = await supabase
    .from('competition_teams')
    .delete()
    .eq('competition_id', competitionId);
  if (deleteError) throw deleteError;

  if (teamIds.length === 0) return;

  const { error } = await supabase.from('competition_teams').insert(
    teamIds.map((team_id) => ({ competition_id: competitionId, team_id })),
  );
  if (error) throw error;
  await logActivity('COMPETITION_TEAMS_UPDATED', 'competition', competitionId, {
    team_count: teamIds.length,
  });
}
