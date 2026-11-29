import { loadSessions, type SessionRecord } from '@/lib/storage';
import { fetchSessionResultsForPlayer, sessionResultToRecord } from '@/services/sessionService';

/** Same source on every IQ surface: latest 50 cloud sessions when signed in.
 * Do not merge local copies into cloud results: that would count answers twice.
 */
export async function loadPlayerIqSessions(userId?: string): Promise<SessionRecord[]> {
  if (!userId) return loadSessions();
  const results = await fetchSessionResultsForPlayer(userId, 50);
  return results.map(sessionResultToRecord);
}
