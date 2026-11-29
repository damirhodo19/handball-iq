import assert from 'node:assert/strict';
import { createRuntime } from './lib/localization-test-runtime.mjs';
const r = createRuntime();
const { createTranslator } = r.load('@/lib/locale-text');
const { localizeContent } = r.load('@/lib/content-localize');
const { translateSkill, translateDay } = r.load('@/lib/translations');
const { resolveContent } = r.load('@/lib/platform/content-resolver');
const { DEFAULT_SESSION_LENGTH } = r.load('@/lib/development/session-config');
const { resolveGreetingName } = r.load('@/lib/home-greeting');
for (const [lang, label] of [['hr', 'Broj igrača'], ['en', 'Player count'], ['de', 'Spieleranzahl']]) {
  assert.equal(createTranslator(lang)('team.roster'), label, `${lang}: label must describe a player count, not multiple rosters`);
}
for (const [lang, coach, player] of [['hr', 'treneru', 'igraču'], ['en', 'Coach', 'Player'], ['de', 'Trainer', 'Spieler']]) {
  const t = createTranslator(lang);
  for (const mode of [true, false]) {
    assert.equal(resolveGreetingName([undefined, null, '  '], mode, t), mode ? coach : player);
    assert.equal(resolveGreetingName(['  Ana  ', 'Marko'], mode, t), 'Ana');
    assert.equal(resolveGreetingName(['  ', ' Marko '], mode, t), 'Marko');
    assert.ok(t('home.goodMorning', { name: resolveGreetingName([], mode, t) }).endsWith(mode ? coach : player));
  }
}
for (const lang of ['hr', 'de']) {
  const t = createTranslator(lang);
  for (const skill of ['gameReading', 'pressureDecisions', 'shotSelection', 'breakthrough', 'defensiveReading', 'passing']) {
    assert.notEqual(translateSkill(skill, t), skill);
    const result = localizeContent(`Strengthen ${skill} (20% accuracy).`, lang, t);
    assert.ok(!result.includes(skill) && !result.includes('Strengthen') && !result.includes('{'));
    assert.equal(localizeContent(`Focus on ${skill} scenarios (20% accuracy).`, lang, t), result);
  }
  for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) assert.notEqual(translateDay(day, t), day);
  for (const text of ['Position Skills', 'Practice reading Standard 6-0 defence formations.', 'Complete weekly day: Position Skills.', 'Review "passing" situations — repeated mistakes detected.']) {
    const result = localizeContent(text, lang, t);
    assert.notEqual(result, text);
    assert.ok(!/Position Skills|Standard 6-0 defence|"passing"|\{\w+\}/.test(result), result);
  }
  assert.ok(!/snimati|fotografieren/.test(localizeContent('Choose when and where to shoot', lang, t)));
  for (const position of Object.keys(r.load('@/lib/positions').POSITION_CONFIGS)) {
    const profile = { ...r.load('@/lib/storage').loadProfile(), position, primaryPosition: position, role: 'player' };
    r.storage.setItem('hbiq_profile', JSON.stringify(profile));
    const plan = resolveContent({ profile, activeMode: 'player' }).training;
    assert.equal(plan.recommendedCount, Math.min(plan.scenarioIds.length || DEFAULT_SESSION_LENGTH, DEFAULT_SESSION_LENGTH));
    const focus = t(plan.focusKey, plan.focusParams ? { skill: translateSkill(plan.focusParams.skill, t) } : undefined);
    assert.ok(!/\{\w+\}/.test(focus), `${position}: ${focus}`);
  }
}
console.log('PASS: player UI skill labels, days, saved recommendations, focus and session counts in HR/DE');
