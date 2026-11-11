import { DEFAULT_SESSION_LENGTH } from '@/lib/development/session-config';
import { getAllScenarios } from '@/lib/scenario-bank';
import { SupportedLanguage } from '@/locales';
import { scenarioTextDe, scenarioTextHr } from '@/locales/scenario-text';
import { translatePlayerType, translateSkill, translatePosition, translateCategory, translateDefensiveSystem, translateFormation, TFunc } from '@/lib/translations';
import { normalizeSupportedLanguage } from '@/lib/locale';
import { createTranslator } from '@/lib/locale-text';
import { SESSION_RESULTS } from '@/lib/scenarios';
import { SESSION_INFO } from '@/lib/scenarios';
import { getDailySession } from '@/lib/positions';
import type { HandballPosition } from '@/lib/positions';
import { loadProfile } from '@/lib/storage';
import { resolvePlayerPosition } from '@/lib/platform/resolve-position';

function pickLocalizedField<T extends string | string[]>(
  info: Record<string, unknown>,
  baseKey: string,
  lang: SupportedLanguage,
): T {
  if (lang === 'en') return info[baseKey] as T;
  const suffix = lang === 'hr' ? '_hr' : '_de';
  return (info[`${baseKey}${suffix}`] as T | undefined) ?? (info[baseKey] as T);
}

/**
 * Session intro copy must follow the player's position.
 * Never fall back to the legacy Goalkeeper SESSION_INFO title/subtitle for field players.
 */
export function getLocalizedSessionInfo(
  lang: SupportedLanguage,
  position?: HandballPosition | null,
  scenarioCount = DEFAULT_SESSION_LENGTH,
) {
  lang = normalizeSupportedLanguage(lang);
  const t = createTranslator(lang);
  const resolved =
    position !== undefined ? position : resolvePlayerPosition(loadProfile());
  const daily = getDailySession(resolved);
  const structure = pickLocalizedField<string[]>(SESSION_INFO, 'structure', lang).slice();
  structure[0] = t('training.scenariosCount', { n: scenarioCount });

  if (daily && resolved && resolved !== 'Goalkeeper') {
    return {
      title: localizeContent(daily.title, lang, t),
      subtitle: t('training.positionIq', { position: translatePosition(resolved, t) }),
      sessionNumber: pickLocalizedField<string>(SESSION_INFO, 'sessionNumber', lang),
      description: t('training.positionSessionDescription', { position: translatePosition(resolved, t) }),
      structure,
      instruction: t('training.fieldPlayerInstruction'),
      duration: SESSION_INFO.duration,
      difficulty: SESSION_INFO.difficulty,
    };
  }

  if (daily && resolved === 'Goalkeeper') {
    return {
      title: pickLocalizedField<string>(SESSION_INFO, 'title', lang),
      subtitle: pickLocalizedField<string>(SESSION_INFO, 'subtitle', lang),
      sessionNumber: pickLocalizedField<string>(SESSION_INFO, 'sessionNumber', lang),
      description: t('training.goalkeeperSessionDescription'),
      structure,
      instruction: pickLocalizedField<string>(SESSION_INFO, 'instruction', lang),
      duration: SESSION_INFO.duration,
      difficulty: SESSION_INFO.difficulty,
    };
  }

  // No position — generic player session (never Goalkeeper IQ)
  return {
    title: lang === 'hr' ? 'Trening odlučivanja' : lang === 'de' ? 'Entscheidungstraining' : 'Decision Training',
    subtitle: 'Handball IQ',
    sessionNumber: pickLocalizedField<string>(SESSION_INFO, 'sessionNumber', lang),
    description:
      lang === 'hr'
        ? "Analiziraj situacije iz utakmice i odaberi najbolju odluku za svoju poziciju."
        : lang === 'de'
          ? 'Du analysierst realistische Spielsituationen und wählst die beste Reaktion für deine Position.'
          : 'You will analyze realistic match situations and choose the best response for your position.',
    structure,
    instruction: t('training.fieldPlayerInstruction'),
    duration: SESSION_INFO.duration,
    difficulty: SESSION_INFO.difficulty,
  };
}

export function localizeContent(text: string, lang: SupportedLanguage, t?: TFunc): string {
  lang = normalizeSupportedLanguage(lang);
  if (!text) return text;
  t ??= createTranslator(lang);
  const keyed = t(text);
  if (keyed !== text) return keyed;

  // Older saved reports contain English sentences with dynamic metric IDs.
  // Translate at display time without rewriting the user's stored report.
  const skillRecommendation = text.match(/^(?:Strengthen (.+)|Focus on (.+) scenarios) \((\d+(?:\.\d+)?)% accuracy\)\.$/);
  if (skillRecommendation) return t('dev.rec.focusCategory', {
    category: translateSkill(skillRecommendation[1] ?? skillRecommendation[2], t),
    accuracy: skillRecommendation[3],
  });
  const formationRecommendation = text.match(/^Practice reading (.+) formations\.$/);
  if (formationRecommendation) return t('dev.rec.formation', {
    formation: translateFormation(translateDefensiveSystem(formationRecommendation[1], t), t),
  });
  const mistakeRecommendation = text.match(/^Review "(.+)" situations — repeated mistakes detected\.$/);
  if (mistakeRecommendation) return t('dev.rec.repeatedMistake', {
    scenario: localizeContent(mistakeRecommendation[1], lang, t),
  });
  if (text === 'Work on faster first reads — commit after one scan, not two.') return t('dev.rec.slowReads');
  if (text === 'Maintain consistency — rotate through advanced categories this week.') return t('dev.rec.maintainConsistency');
  const weeklyRecommendation = text.match(/^Complete weekly day: (.+)\.$/);
  if (weeklyRecommendation) return t('dev.rec.completeWeeklyFocus', {
    focus: localizeContent(weeklyRecommendation[1], lang, t),
  });

  if (t) {
    const asSkill = translateSkill(text, t);
    if (asSkill !== text) return asSkill;
    const asType = translatePlayerType(text, t);
    if (asType !== text) return asType;
    const asCategory = translateCategory(text, t);
    if (asCategory !== text) return asCategory;
    const asFormation = translateFormation(translateDefensiveSystem(text, t), t);
    if (asFormation !== text) return asFormation;
  }

  const map = lang === 'hr' ? scenarioTextHr : scenarioTextDe;
  const title = getAllScenarios().find((scenario) => Object.values(scenario.title).includes(text))?.title;
  return title?.[lang] ?? (lang === 'en' ? text : map[text] ?? text);
}

export function localizeContentList(texts: string[], lang: SupportedLanguage, t?: TFunc): string[] {
  return texts.map((text) => localizeContent(text, lang, t));
}

export function getLocalizedSessionResults(lang: SupportedLanguage, position?: HandballPosition | null) {
  lang = normalizeSupportedLanguage(lang);
  const resolved =
    position !== undefined ? position : resolvePlayerPosition(loadProfile());

  if (resolved && resolved !== 'Goalkeeper') {
    const generic = {
      strengths: [
        'Clear early decisions under pressure',
        'Good recognition of space and timing',
        'Calm choices in transition moments',
      ],
      strengths_hr: [
        'Jasne rane odluke pod pritiskom',
        "Dobro prepoznavanje prostora i pravog trenutka za akciju",
        "Smirene odluke pri prijelazu iz obrane u napad i iz napada u obranu",
      ],
      strengths_de: [
        'Klare frühe Entscheidungen unter Druck',
        'Gute Wahrnehmung von Raum und Timing',
        'Ruhige Entscheidungen in Umschaltmomenten',
      ],
      improve: [
        'Scan before you commit',
        'Prefer the highest-percentage option',
        'Stay balanced when the defence recovers',
      ],
      improve_hr: [
        "Pregledaj igru prije nego što odlučiš",
        "Biraj akciju s najvećom vjerojatnošću uspjeha",
        "Zadrži ravnotežu kad se obrana ponovno postavi",
      ],
      improve_de: [
        'Scanne, bevor du dich festlegst',
        'Bevorzuge die Option mit der höchsten Erfolgsquote',
        'Bleib ausgeglichen, wenn die Abwehr nachrückt',
      ],
      recommendation:
        'Repeat this session in 48 hours and focus on one decision cue at a time.',
      recommendation_hr:
        "Ponovi ovaj trening za 48 sati i svaki put usmjeri pažnju na jedan znak koji ti pomaže donijeti odluku.",
      recommendation_de:
        'Wiederhole diese Einheit in 48 Stunden und fokussiere dich auf ein Entscheidungssignal.',
    };
    if (lang === 'en') {
      return {
        strengths: generic.strengths,
        improve: generic.improve,
        recommendation: generic.recommendation,
      };
    }
    const suffix = lang === 'hr' ? '_hr' : '_de';
    return {
      strengths: generic[`strengths${suffix}` as keyof typeof generic] as string[],
      improve: generic[`improve${suffix}` as keyof typeof generic] as string[],
      recommendation: generic[`recommendation${suffix}` as keyof typeof generic] as string,
    };
  }

  if (lang === 'en') {
    return {
      strengths: SESSION_RESULTS.strengths,
      improve: SESSION_RESULTS.improve,
      recommendation: SESSION_RESULTS.recommendation,
    };
  }
  const suffix = lang === 'hr' ? '_hr' : '_de';
  const s = SESSION_RESULTS as typeof SESSION_RESULTS & {
    strengths_de?: string[];
    improve_de?: string[];
    recommendation_de?: string;
  };
  return {
    strengths: (s[`strengths${suffix}` as keyof typeof s] as string[] | undefined) ?? SESSION_RESULTS.strengths,
    improve: (s[`improve${suffix}` as keyof typeof s] as string[] | undefined) ?? SESSION_RESULTS.improve,
    recommendation:
      (s[`recommendation${suffix}` as keyof typeof s] as string | undefined) ?? SESSION_RESULTS.recommendation,
  };
}
