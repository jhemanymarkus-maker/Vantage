// Begroeting en datum op basis van de ingestelde tijdzone (CLAUDE.md §6.1).
// Tot het Personal Profile bestaat (fase 2) gebruiken we Europe/Amsterdam.
export const DEFAULT_TIMEZONE = "Europe/Amsterdam";

export function localHour(date: Date, timeZone: string) {
  const h = new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hourCycle: "h23", timeZone }).format(date);
  return Number(h);
}

export function greetingFor(date: Date, timeZone = DEFAULT_TIMEZONE) {
  const h = localHour(date, timeZone);
  if (h >= 6 && h < 12) return "Goedemorgen";
  if (h >= 12 && h < 18) return "Goedemiddag";
  return "Goedenavond";
}

export function longDate(date: Date, timeZone = DEFAULT_TIMEZONE) {
  return new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(date);
}
