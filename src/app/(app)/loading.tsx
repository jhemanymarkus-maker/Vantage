export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Laden" className="animate-pulse space-y-4">
      <div className="h-10 w-64 rounded-xl bg-surface" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-36 rounded-[var(--radius-card)] bg-surface" />)}
      </div>
      <div className="h-72 rounded-[var(--radius-card)] bg-surface" />
    </div>
  );
}
