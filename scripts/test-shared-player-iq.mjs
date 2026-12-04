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
const { calculatePositionIq } = base.load('@/lib/platform/handball-iq');
const event = (id, correct = false, position = 'Right Wing') => ({ id, position, isCorrect: correct, category: 'unknown', scenarioType: 'unknown', formation: 'unknown' });
const one = calculateHandballIq('Right Wing', [], [], [event('one')]);
assert.equal(one.positionIq.score, null);
assert.equal(one.positionIq.sampleCount, 1);
assert.ok(one.positionSkills.every(s => s.score === null && s.sampleCount === 0));
const five = Array.from({ length: 5 }, (_, i) => event(String(i), i < 3));
assert.equal(calculatePositionIq('Right Wing', five).score, 60);
assert.equal(calculatePositionIq('Right Wing', five.slice(0, 4)).score, null);
assert.equal(calculatePositionIq('Right Wing', [...five, ...five]).sampleCount, 5);
assert.equal(calculatePositionIq('Right Wing', [...five, ...five]).score, 60);
assert.equal(calculatePositionIq('Right Wing', [...five, event('0', false)]).score, null);
assert.equal(calculatePositionIq('Left Wing', five).score, null);
assert.equal(calculatePositionIq('Right Wing', [event('missing', true, ''), event('', true), { ...event('invalid'), isCorrect: 'false' }]).sampleCount, 0);
assert.equal(calculatePositionIq('Right Wing', five.map(e => ({ ...e, isCorrect: false }))).score, 0);
assert.ok(calculateHandballIq('Right Wing', [], [], five.map(e => ({ ...e, category: 'shot angle goalkeeper', formation: '6:0 defence' }))).positionSkills.every(s => s.score === null));
for (const lang of ['hr', 'en', 'de']) {
  assert.notEqual(base.load('@/lib/locale-text').createTranslator(lang)('iq.insufficientData'), 'iq.insufficientData');
}
const report = calculateHandballIq('Right Wing', [{ position: 'Right Wing', decisionScore: 0 }, { position: 'Right Wing', decisionScore: 100 }], [], []);
assert.equal(report.decisionMaking.score, 50);
assert.equal(report.positionIq.score, null, 'Session summaries are not individual positional answers');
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
