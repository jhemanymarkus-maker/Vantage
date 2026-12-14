import { greetingFor, longDate, DEFAULT_TIMEZONE } from "@/lib/greeting";

export function Greeting({ firstName, timeZone = DEFAULT_TIMEZONE }: { firstName: string | null; timeZone?: string }) {
  const now = new Date();
  return (
    <div className="mb-8 animate-in">
      <p className="text-sm text-faint first-letter:uppercase">{longDate(now, timeZone)}</p>
      <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-[-0.035em] sm:text-[40px]">
        {greetingFor(now, timeZone)}{firstName ? <>, <span className="text-gradient">{firstName}</span></> : ""}!
      </h1>
      <p className="mt-1.5 text-sm text-muted">Hier is het overzicht van jouw webshop vandaag.</p>
    </div>
  );
}
