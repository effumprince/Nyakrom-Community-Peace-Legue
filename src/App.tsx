import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AuthProvider } from '@/contexts/AuthContext';
import { ActivityPage } from '@/pages/admin/ActivityPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { CompetitionsAdminPage } from '@/pages/admin/CompetitionsAdminPage';
import { FixturesAdminPage } from '@/pages/admin/FixturesAdminPage';
import { MatchControlPage } from '@/pages/admin/MatchControlPage';
import { MatchListPage } from '@/pages/admin/MatchListPage';
import { PlayersAdminPage } from '@/pages/admin/PlayersAdminPage';
import { TeamsAdminPage } from '@/pages/admin/TeamsAdminPage';
import { UsersAdminPage } from '@/pages/admin/UsersAdminPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { FixturesPage } from '@/pages/public/FixturesPage';
import { HomePage } from '@/pages/public/HomePage';
import { LiveScoresPage } from '@/pages/public/LiveScoresPage';
import { MatchCentrePage } from '@/pages/public/MatchCentrePage';
import { PlayerProfilePage } from '@/pages/public/PlayerProfilePage';
import { PlayersPage } from '@/pages/public/PlayersPage';
import { ResultsPage } from '@/pages/public/ResultsPage';
import { StandingsPage } from '@/pages/public/StandingsPage';
import { TeamProfilePage } from '@/pages/public/TeamProfilePage';
import { TeamsPage } from '@/pages/public/TeamsPage';
import { TopScorersPage } from '@/pages/public/TopScorersPage';
import { RoleGuard, StaffGuard } from '@/routes/guards';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/live" element={<LiveScoresPage />} />
            <Route path="/fixtures" element={<FixturesPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/standings" element={<StandingsPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/teams/:id" element={<TeamProfilePage />} />
            <Route path="/players" element={<PlayersPage />} />
            <Route path="/players/:id" element={<PlayerProfilePage />} />
            <Route path="/scorers" element={<TopScorersPage />} />
            <Route path="/matches/:id" element={<MatchCentrePage />} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<StaffGuard />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminOverviewPage />} />
              <Route path="/admin/matches" element={<MatchListPage />} />
              <Route path="/admin/matches/:id" element={<MatchControlPage />} />
              <Route path="/admin/activity" element={<ActivityPage />} />
              <Route element={<RoleGuard roles={['SUPER_ADMIN', 'ADMIN']} />}>
                <Route path="/admin/teams" element={<TeamsAdminPage />} />
                <Route path="/admin/players" element={<PlayersAdminPage />} />
                <Route path="/admin/fixtures" element={<FixturesAdminPage />} />
                <Route path="/admin/competitions" element={<CompetitionsAdminPage />} />
              </Route>
              <Route element={<RoleGuard roles={['SUPER_ADMIN']} />}>
                <Route path="/admin/users" element={<UsersAdminPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
