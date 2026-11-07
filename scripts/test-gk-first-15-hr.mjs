import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { revisions, english, german } from './gk-first-15-hr-revisions.mjs';
import { GOALKEEPER_GOLD_PILOT_10 } from './scenario-bank/data/goalkeeper-gold-pilot-10.mjs';
import { GOALKEEPER_GOLD_BATCH_A_15 } from './scenario-bank/data/goalkeeper-gold-batch-a-15.mjs';
import { remaining } from './gk-remaining-60-revisions.mjs';
import { applyPivotCopyRevisions } from './scenario-bank/data/pivot-copy-revisions.mjs';
import { GOALKEEPER_GOLD_75 } from './scenario-bank/data/goalkeeper-gold-75.mjs';

const file = 'content/scenario-bank/scenarios.json';
const baseline = JSON.parse(execFileSync('git', ['show', `64e520c:${file}`], { maxBuffer: 20 * 1024 * 1024 }));
const actual = JSON.parse(readFileSync(file, 'utf8'));
const expected = structuredClone(baseline);
const sources = [...GOALKEEPER_GOLD_PILOT_10, ...GOALKEEPER_GOLD_BATCH_A_15.slice(0, 5)];
assert.equal(revisions.length, 15);
for (let i = 0; i < revisions.length; i++) {
  const row = expected.find(s => s.id === `scn_bank_${1061 + i}`);
  assert.equal(row.answers[1].quality, 'good');
  for (const [lang, entries] of Object.entries({ hr: revisions, en: english, de: german })) {
    assert.equal(entries.length, 15);
    const [text, feedback] = entries[i];
    row.answers[1].text[lang] = text;
    row.answers[1].feedback[lang] = feedback;
    assert.equal(sources[i].answers[1].text[lang], text);
    assert.equal(sources[i].answers[1].feedback[lang], feedback);
    assert.equal(sources[i].whyCorrectOverSecondBest[lang], lang === 'hr' ? feedback.replace(/^Dobro: /, 'Prikazani drugi odgovor: ') : feedback);
  }
}
assert.equal(remaining.length, 60);
assert.deepEqual(remaining.map(r => r[0]), Array.from({ length: 60 }, (_, i) => 1076 + i));
for (const [id, texts, feedbacks] of remaining) {
  const row = expected.find(s => s.id === `scn_bank_${id}`);
  const source = GOALKEEPER_GOLD_75[id - 1061];
  ['hr', 'en', 'de'].forEach((lang, i) => {
    row.answers[1].text[lang] = texts[i];
    row.answers[1].feedback[lang] = ({ hr: 'Dobro: ', en: 'Good: ', de: 'Gut: ' }[lang]) + feedbacks[i];
    assert.equal(source.answers[1].text[lang], row.answers[1].text[lang]);
    assert.equal(source.answers[1].feedback[lang], row.answers[1].feedback[lang]);
    assert.equal(source.whyCorrectOverSecondBest[lang], feedbacks[i]);
  });
}
applyPivotCopyRevisions(expected);
assert.deepEqual(actual, expected, 'Only reviewed goalkeeper and separately tested pivot revisions may change');
console.log('PASS: 75 goalkeeper answer revisions in three languages match source; later pivot revisions explicitly accounted for; scoring unchanged.');
