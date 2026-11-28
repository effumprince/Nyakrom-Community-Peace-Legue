import { supabase } from '@/lib/supabase';
import type { LeagueStanding } from '@/types/database';

export async function fetchStandings(competitionId: string): Promise<LeagueStanding[]> {
  const { data, error } = await supabase
    .from('league_standings')
    .select('*')
    .eq('competition_id', competitionId)
    .order('points', { ascending: false })
    .order('goal_difference', { ascending: false })
    .order('goals_for', { ascending: false })
    .order('team_name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as LeagueStanding[];
}
