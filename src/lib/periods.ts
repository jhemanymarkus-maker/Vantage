export type Period = "day" | "week" | "month" | "year";

export const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "day", label: "D" },
  { value: "week", label: "W" },
  { value: "month", label: "M" },
  { value: "year", label: "J" },
];

export const PERIOD_LABEL: Record<Period, { current: string; compare: string }> = {
  day: { current: "Vandaag", compare: "t.o.v. gisteren" },
  week: { current: "Deze week", compare: "t.o.v. vorige week" },
  month: { current: "Deze maand", compare: "t.o.v. vorige maand" },
  year: { current: "Dit jaar", compare: "t.o.v. vorig jaar" },
};
