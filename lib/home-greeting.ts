export function resolveGreetingName(
  names: Array<string | null | undefined>,
  isCoachMode: boolean,
  t: (key: string) => string,
): string {
  return names.map(name => name?.trim()).find(Boolean)
    || t(isCoachMode ? 'home.greetingCoach' : 'home.greetingPlayer');
}
