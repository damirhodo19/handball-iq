import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRuntime } from './lib/localization-test-runtime.mjs';

const sessions = [{ id: 'local', metrics: Array.from({ length: 5 }, () => ({ correct: false })) }];
const remote = [{ id: 'remote', metrics: Array.from({ length: 5 }, () => ({ correct: true })) }];
const calls = [];
const r = createRuntime(process.cwd(), {
  '@/lib/storage': { loadSessions: () => sessions, loadProfile: () => ({ position: 'Right Wing' }) },
  '@/services/sessionService': {
    fetchSessionResultsForPlayer: async (owner, limit) => { calls.push([owner, limit]); return remote; },
    sessionResultToRecord: row => row,
  },
});
const { loadPlayerIqSessions } = r.load('@/services/playerIqService');
const { calculatePlayerIq } = r.load('@/lib/player-iq');
assert.equal(calculatePlayerIq(await loadPlayerIqSessions()).overall, 0);
assert.equal(calls.length, 0);
assert.equal(calculatePlayerIq(await loadPlayerIqSessions('user-a')).overall, 100);
assert.deepEqual(calls, [['user-a', 50]]);
assert.equal((await loadPlayerIqSessions('user-a')).length, 1, 'Do not merge cloud and local copies');

const base = createRuntime();
const { calculateHandballIq } = base.load('@/lib/platform/handball-iq');
const report = calculateHandballIq('Right Wing', [{ position: 'Right Wing', decisionScore: 0 }, { position: 'Right Wing', decisionScore: 100 }], [], []);
assert.equal(report.decisionMaking.score, 50);
assert.equal(report.positionIq.score, 50);
const match = calculateHandballIq(null, [], [{ decisionScore: 0, pressureControl: 0, readingAbility: 0, consistency: 0 }], []);
for (const key of ['decisionMaking', 'gameReading', 'mentalIq', 'pressureDecisions']) assert.equal(match[key].score, 0);
assert.equal(calculateHandballIq(null, [{ decisionScore: NaN }, { decisionScore: -1 }, { decisionScore: 101 }], [], []).decisionMaking.score, null);

// Exercise the shared hook's loading, account changes and focus cancellation.
let state, ref = { current: 0 }, auth = { user: { id: 'a' }, loading: false }, focus;
const pending = [];
const hookRuntime = createRuntime(process.cwd(), {
  react: {
    useState: initial => { state ??= initial; return [state, value => { state = value; }]; },
    useRef: () => ref,
    useMemo: fn => fn(),
    useCallback: fn => fn,
  },
  'expo-router': { useFocusEffect: fn => { focus = fn; } },
  '@/context/AuthContext': { useAuth: () => auth },
  '@/services/playerIqService': { loadPlayerIqSessions: owner => new Promise(resolve => pending.push({ owner, resolve })) },
});
const { usePlayerIq } = hookRuntime.load('@/hooks/usePlayerIq');
assert.equal(usePlayerIq().iq.overall, null);
let cleanup = focus();
pending.shift().resolve(remote);
await new Promise(setImmediate);
assert.equal(usePlayerIq().iq.overall, 100);
cleanup();
auth = { user: { id: 'b' }, loading: false };
assert.equal(usePlayerIq().iq.overall, null, 'Never show previous account score');
cleanup = focus();
const old = pending.shift();
cleanup();
old.resolve(remote);
await new Promise(setImmediate);
assert.equal(usePlayerIq().iq.overall, null, 'Ignore responses after losing focus');
focus();
pending.shift().resolve(sessions);
await new Promise(setImmediate);
assert.equal(usePlayerIq().iq.overall, 0);

for (const screen of ['home', 'profile', 'progress']) {
  const source = readFileSync(`app/(tabs)/${screen}.tsx`, 'utf8');
  assert.ok(source.includes('usePlayerIq()'), `${screen}: shared data source`);
  assert.ok(source.includes('playerIq.overall'), `${screen}: shared total score`);
  assert.ok(!source.includes('resolved.iq.overall'), `${screen}: no legacy total score`);
}
console.log('PASS: shared IQ source, account isolation, focus cancellation, cloud/local separation, zero scores and all three screen bindings');
