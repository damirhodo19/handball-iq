import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { calculatePlayerIq } from '@/lib/player-iq';
import type { SessionRecord } from '@/lib/storage';
import { loadPlayerIqSessions } from '@/services/playerIqService';

export function usePlayerIq() {
  const { user, loading: authLoading } = useAuth();
  const owner = user?.id;
  const request = useRef(0);
  const [snapshot, setSnapshot] = useState<{
    owner?: string; sessions: SessionRecord[]; loading: boolean;
  }>({ sessions: [], loading: true });
  const refresh = useCallback(async () => {
    const id = ++request.current;
    setSnapshot({ owner, sessions: [], loading: true });
    if (authLoading) return;
    try {
      const sessions = await loadPlayerIqSessions(owner);
      if (request.current === id) setSnapshot({ owner, sessions, loading: false });
    } catch {
      if (request.current === id) setSnapshot({ owner, sessions: [], loading: false });
    }
  }, [owner, authLoading]);
  useFocusEffect(useCallback(() => {
    void refresh();
    return () => { request.current++; };
  }, [refresh]));
  const loading = authLoading || snapshot.loading || snapshot.owner !== owner;
  const sessions = useMemo(() => loading ? [] : snapshot.sessions, [loading, snapshot.sessions]);
  const iq = useMemo(() => calculatePlayerIq(sessions), [sessions]);
  return { sessions, iq, loading, refresh };
}
