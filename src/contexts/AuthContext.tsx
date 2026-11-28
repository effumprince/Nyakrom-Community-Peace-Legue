import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { fetchProfile } from '@/services/profiles';
import type { Profile, UserRole } from '@/types/database';
import { ADMIN_ROLES, STAFF_ROLES } from '@/types/database';

const AUTH_BYPASS = import.meta.env.VITE_AUTH_BYPASS === 'true';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function load(nextSession: Session | null) {
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const nextProfile = await fetchProfile(nextSession.user.id);
        if (mounted) setProfile(nextProfile);
      } catch {
        if (mounted) setProfile(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void load(nextSession);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const role = profile?.role;
    return {
      session,
      user: session?.user ?? null,
      profile,
      loading,
      configured: isSupabaseConfigured,
      signIn: async (email, password) => {
        // 🔓 DEV BYPASS — skip Supabase Auth completely (local development only)
        if (AUTH_BYPASS) {
          const devProfile: Profile = {
            id: 'dev-user-id-0001',
            full_name: 'Development Admin',
            email: email || 'admin@dev.local',
            role: 'SUPER_ADMIN',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          const devSession = {
            user: {
              id: devProfile.id,
              email: devProfile.email,
            } as User,
          } as unknown as Session;

          setSession(devSession);
          setProfile(devProfile);
          setLoading(false);
          return;
        }

        // 🔐 Normal Supabase Auth
        if (!isSupabaseConfigured) {
          throw new Error('Supabase is not configured yet.');
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(getErrorMessage(error, 'Unable to sign in.'));
      },
      signOut: async () => {
        if (!isSupabaseConfigured) return;
        await supabase.auth.signOut();
        setProfile(null);
      },
      hasRole: (...roles) => Boolean(role && roles.includes(role)),
      isStaff: Boolean(role && STAFF_ROLES.includes(role) && profile?.is_active),
      isAdmin: Boolean(role && ADMIN_ROLES.includes(role) && profile?.is_active),
      isSuperAdmin: role === 'SUPER_ADMIN' && Boolean(profile?.is_active),
    };
  }, [loading, profile, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
