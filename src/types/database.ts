export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MATCH_OFFICIAL' | 'PUBLIC';

export type CompetitionStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export type CompetitionFormat = 'LEAGUE' | 'GROUPS' | 'KNOCKOUT' | 'MIXED';

export type FixtureStatus =
  | 'SCHEDULED'
  | 'LIVE'
  | 'HALF_TIME'
  | 'PAUSED'
  | 'COMPLETED'
  | 'POSTPONED'
  | 'CANCELLED';

export type MatchEventType =
  | 'GOAL'
  | 'OWN_GOAL'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'SUBSTITUTION'
  | 'PERIOD';

export type MatchPeriod = 'FIRST_HALF' | 'SECOND_HALF';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Competition {
  id: string;
  name: string;
  description: string | null;
  season: string;
  start_date: string | null;
  end_date: string | null;
  points_win: number;
  points_draw: number;
  points_loss: number;
  format: CompetitionFormat;
  status: CompetitionStatus;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  short_name: string | null;
  logo_url: string | null;
  description: string | null;
  coach_name: string | null;
  coach_contact: string | null;
  manager_name: string | null;
  manager_contact: string | null;
  home_venue: string | null;
  founded_year: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompetitionTeam {
  id: string;
  competition_id: string;
  team_id: string;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string | null;
  full_name: string;
  photo_url: string | null;
  jersey_number: number | null;
  position: string | null;
  date_of_birth: string | null;
  nationality: string | null;
  biography: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Fixture {
  id: string;
  competition_id: string;
  home_team_id: string;
  away_team_id: string;
  match_date: string;
  kickoff_time: string | null;
  venue: string | null;
  round_name: string | null;
  status: FixtureStatus;
  home_score: number;
  away_score: number;
  current_minute: number;
  period: MatchPeriod | null;
  started_at: string | null;
  ended_at: string | null;
  is_published: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MatchEvent {
  id: string;
  fixture_id: string;
  event_type: MatchEventType;
  team_id: string | null;
  player_id: string | null;
  related_player_id: string | null;
  minute: number;
  extra_minute: number | null;
  is_corrected: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

export interface MatchOfficial {
  id: string;
  fixture_id: string;
  profile_id: string;
  assigned_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface LeagueStanding {
  competition_id: string;
  team_id: string;
  team_name: string;
  short_name: string | null;
  logo_url: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

export interface PlayerStatistic {
  player_id: string;
  full_name: string;
  photo_url: string | null;
  jersey_number: number | null;
  position: string | null;
  team_id: string | null;
  team_name: string | null;
  team_logo_url: string | null;
  goals: number;
  own_goals: number;
  yellow_cards: number;
  red_cards: number;
  appearances: number;
}

export interface FixtureWithTeams extends Fixture {
  home_team: Team | null;
  away_team: Team | null;
  competition: Pick<Competition, 'id' | 'name' | 'season'> | null;
}

export interface PlayerWithTeam extends Player {
  team: Pick<Team, 'id' | 'name' | 'short_name' | 'logo_url'> | null;
}

export interface AdminOverviewStats {
  teams: number;
  players: number;
  fixtures: number;
  completed: number;
  live: number;
  upcoming: number;
}

export const PLAYING_POSITIONS = [
  'Goalkeeper',
  'Defender',
  'Right Back',
  'Left Back',
  'Centre Back',
  'Defensive Midfielder',
  'Central Midfielder',
  'Attacking Midfielder',
  'Right Winger',
  'Left Winger',
  'Forward',
  'Striker',
] as const;

export const LIVE_STATUSES: FixtureStatus[] = ['LIVE', 'HALF_TIME', 'PAUSED'];
export const STAFF_ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'MATCH_OFFICIAL'];
export const ADMIN_ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN'];
