import { GOALKEEPER_GOLD_PILOT_10 } from './goalkeeper-gold-pilot-10.mjs';
import { GOALKEEPER_GOLD_BATCH_A_15 } from './goalkeeper-gold-batch-a-15.mjs';
import { GOALKEEPER_GOLD_BATCH_B1_10 } from './goalkeeper-gold-batch-b1-5.mjs';
import { GOALKEEPER_GOLD_BATCH_C_15 } from './goalkeeper-gold-batch-c-15.mjs';
import { GOALKEEPER_GOLD_BATCH_D_15 } from './goalkeeper-gold-batch-d-15.mjs';
import { GOALKEEPER_GOLD_BATCH_E_10 } from './goalkeeper-gold-batch-e-10.mjs';
import { remaining } from '../../gk-remaining-60-revisions.mjs';

export const GOALKEEPER_GOLD_75 = [
  ...GOALKEEPER_GOLD_PILOT_10,
  ...GOALKEEPER_GOLD_BATCH_A_15,
  ...GOALKEEPER_GOLD_BATCH_B1_10,
  ...GOALKEEPER_GOLD_BATCH_C_15,
  ...GOALKEEPER_GOLD_BATCH_D_15,
  ...GOALKEEPER_GOLD_BATCH_E_10,
];

// Apply the reviewed contextual alternatives after historical language patches.
for (const [id, texts, feedbacks] of remaining) {
  const scenario = GOALKEEPER_GOLD_75[id - 1061];
  if (!scenario) throw new Error(`Unknown reviewed goalkeeper ID ${id}`);
  ['hr', 'en', 'de'].forEach((lang, index) => {
    scenario.answers[1].text[lang] = texts[index];
    scenario.answers[1].feedback[lang] = ({ hr: 'Dobro: ', en: 'Good: ', de: 'Gut: ' }[lang]) + feedbacks[index];
    scenario.whyCorrectOverSecondBest[lang] = feedbacks[index];
  });
}

if (GOALKEEPER_GOLD_75.length !== 75) throw new Error('Goalkeeper Gold source must contain 75 scenarios');
