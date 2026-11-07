import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pivotCopyRevisions, applyPivotCopyRevisions } from './scenario-bank/data/pivot-copy-revisions.mjs';
import { PIVOT_GOLD_60 } from './scenario-bank/data/pivot-gold-60.mjs';

const file = 'content/scenario-bank/scenarios.json';
const before = JSON.parse(execFileSync('git', ['show', `1c29992:${file}`], { maxBuffer: 20 * 1024 * 1024 }));
const after = JSON.parse(readFileSync(file, 'utf8'));
const expected = structuredClone(before);
applyPivotCopyRevisions(expected);
assert.deepEqual(after, expected, 'Only enumerated pivot text changes are permitted');
assert.equal(after.length, 692);
assert.equal(after.filter(s => s.primaryPosition === 'Pivot').length, 60);
const changed = new Set(pivotCopyRevisions.map(([id]) => `scn_bank_${id}`));
let fields = 0;
for (const [id, path, values] of pivotCopyRevisions) {
  const source = PIVOT_GOLD_60[id - 1001];
  const value = path.split('.').reduce((o, k) => o[k], source);
  for (const [lang, text] of Object.entries(values)) {
    assert.equal(value[lang], text, `${id}.${path}.${lang}: source parity`);
    assert.ok(text.trim());
    fields++;
  }
}
for (const row of after) {
  const old = before.find(s => s.id === row.id);
  for (const key of ['minute', 'score', 'primaryPosition', 'qualityScore', 'skillTags']) assert.deepEqual(row[key], old[key]);
  assert.deepEqual(row.answers.map(a => a.quality), old.answers.map(a => a.quality));
  if (!changed.has(row.id)) assert.deepEqual(row, old);
}
console.log(`PASS: ${changed.size} reviewed pivot scenarios, ${fields} text fields; ${692 - changed.size} other scenarios unchanged; source parity, IDs, minutes, scores and grading preserved`);
