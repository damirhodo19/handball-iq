#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRuntime } from './lib/localization-test-runtime.mjs';

// Reviewed baseline for non-HR fields: IDs, family keys, counts/order,
// answers, scoring and EN/DE wording. Refreshed on 2026-10-08 only after
// checking the intentional left-back content revisions; scoring,
// metadata and all other non-HR scenarios were unchanged.
// 2026-10-25: user-approved early-match score correction in 70 scenarios.
// test-early-match-scores.mjs verifies the exact permitted changes against
// the prior commit, including 622 untouched scenarios and preserved decisions.
// 2026-10-26: 52 approved first-half score corrections and one phase correction.
// correct-first-half-scores.mjs verifies the exact delta and 640 unchanged rows.
// 2026-11-04: all 75 goalkeeper second answers revised in HR/EN/DE.
// test-gk-first-15-hr.mjs verifies exactly 450 changed text fields against
// 64e520c, unchanged scoring/metadata and the 617 untouched scenarios.
// 2026-11-07: approved copy revisions in 13 pivot scenarios, 45 text fields.
// test-pivot-copy-revisions.mjs verifies the exact delta against 1c29992,
// source parity, unchanged scoring/metadata and 679 untouched scenarios.
// Six approved coach clarity revisions: test-coach-copy-revisions.mjs checks
// 18 localized fields against 357bc69, 64 untouched coaches and unchanged players.
// The latest revision changes only scenario 039 situation against 80395472.
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/croatian-content-invariants.json', import.meta.url)));
const omitCroatian = value => Array.isArray(value) ? value.map(omitCroatian)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value)
    .filter(([key]) => key !== 'hr').map(([key, child]) => [key, omitCroatian(child)])) : value;
const badCalques = /oporavi kukove|ispupčavanje|čitanje pacijenta|nahrani pivota|brtvu osovine|vozi prazninu|brzi prekid|prije obveze|tajming trake|prekomjerna obveza/i;
let texts = 0;
function check(text, label) {
  assert.equal(typeof text, 'string', label);
  assert.ok(!badCalques.test(text), `${label}: ${text}`);
  texts++;
}
function visit(value, path = '') {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'hr' && typeof child === 'string') check(child, path);
    else visit(child, `${path}.${key}`);
  }
}
for (const [file, expected] of Object.entries(fixtures)) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const hash = createHash('sha256').update(JSON.stringify(omitCroatian(data))).digest('hex');
  assert.equal(hash, expected, `${file}: non-Croatian content changed; review any intentional bank update before refreshing fixture`);
  visit(data, file);
}
const { load } = createRuntime();
for (const [key, text] of Object.entries(load('@/locales').translations.hr)) check(text, key);
for (const [key, text] of Object.entries(load('@/locales/scenario-text').scenarioTextHr)) check(text, key);
const t = load('@/lib/locale-text').createTranslator('hr');
assert.equal(t('position.centreBack'), 'Srednji vanjski');
assert.equal(t('admin.recentlyEdited'), 'NEDAVNO UREĐIVANO');
assert.ok(!t('admin.contentWarnings').includes('CONTENT'));
console.log(`PASS: ${texts} Croatian strings; all non-HR bank fields match the reviewed baseline`);
