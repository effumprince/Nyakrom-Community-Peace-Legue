import { supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types/database';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function setProfileRole(profileId: string, role: UserRole, isActive = true) {
  const { data, error } = await supabase.rpc('set_profile_role', {
    p_profile_id: profileId,
    p_role: role,
    p_is_active: isActive,
  });
  if (error) throw error;
  return data as Profile;
}

export async function fetchAdminOverview() {
  const { data, error } = await supabase.rpc('admin_overview_stats');
  if (error) throw error;
  return data as {
    teams: number;
    players: number;
    fixtures: number;
    completed: number;
    live: number;
    upcoming: number;
  };
}

export async function assignMatchOfficial(fixtureId: string, profileId: string) {
  const { error } = await supabase.from('match_officials').insert({
    fixture_id: fixtureId,
    profile_id: profileId,
  });
  if (error) throw error;
}

export async function fetchOfficialsForFixture(fixtureId: string) {
  const { data, error } = await supabase
    .from('match_officials')
    .select('*, profile:profiles(*)')
    .eq('fixture_id', fixtureId);
  if (error) throw error;
  return data ?? [];
}

export async function fetchAssignedFixtureIds(profileId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('match_officials')
    .select('fixture_id')
    .eq('profile_id', profileId);
  if (error) throw error;
  return (data ?? []).map((row) => row.fixture_id as string);
}
