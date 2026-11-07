import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { coachCopyRevisions, applyCoachCopyRevisions } from './scenario-bank/data/coach-copy-revisions.mjs';
import { COACH_GOLD_70 } from './scenario-bank/data/coach-gold-70.mjs';

const baseline = '357bc6981caabb78a304bdc2f6b2693103a4c07c';
const file = 'lib/coach-platform/challenges-gold.json';
const previous = path => execFileSync('git', ['show', `${baseline}:${path}`], { maxBuffer: 20 * 1024 * 1024 }).toString();
const before = JSON.parse(previous(file));
const actual = JSON.parse(readFileSync(file, 'utf8'));
const expected = structuredClone(before);
applyCoachCopyRevisions(expected);
assert.deepEqual(actual, expected, 'Only the five approved coach text revisions are permitted');
assert.equal(actual.length, 70);
const changedIds = new Set(coachCopyRevisions.map(([id]) => id));
assert.equal(changedIds.size, 5);
let fields = 0;
for (const [id, path, values] of coachCopyRevisions) {
  const source = COACH_GOLD_70.find(row => row.id === id);
  const text = path.split('.').reduce((value, key) => value[key], source);
  for (const lang of ['hr', 'en', 'de']) {
    assert.equal(text[lang], values[lang], `${id}.${path}.${lang}: source parity`);
    assert.ok(values[lang].trim());
    fields++;
  }
}
for (const row of actual) {
  const old = before.find(item => item.id === row.id);
  for (const key of ['id', 'familyKey', 'category', 'difficulty', 'coachTypeTags', 'experienceTags']) assert.deepEqual(row[key], old[key]);
  assert.deepEqual(row.answers.map(a => [a.id, a.quality]), old.answers.map(a => [a.id, a.quality]));
  if (!changedIds.has(row.id)) assert.deepEqual(row, old);
}
const playerBank = 'content/scenario-bank/scenarios.json';
assert.equal(readFileSync(playerBank, 'utf8'), previous(playerBank), 'Player bank must remain byte-identical');
console.log(`PASS: 5 coach scenarios, ${fields} localized text fields, 65 untouched scenarios; revised source parity, IDs and grading preserved; player bank unchanged`);
