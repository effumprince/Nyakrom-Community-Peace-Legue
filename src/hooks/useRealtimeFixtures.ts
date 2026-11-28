import { useEffect } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export function useRealtimeFixtures(onChange: () => void) {
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel('public-fixtures')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fixtures' }, () => {
        onChange();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_events' }, () => {
        onChange();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [onChange]);
}

export function useRealtimeMatch(fixtureId: string | undefined, onChange: () => void) {
  useEffect(() => {
    if (!isSupabaseConfigured || !fixtureId) return;
    const channel = supabase
      .channel(`match-${fixtureId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fixtures', filter: `id=eq.${fixtureId}` },
        () => onChange(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_events', filter: `fixture_id=eq.${fixtureId}` },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fixtureId, onChange]);
}
