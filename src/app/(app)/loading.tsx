export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Laden" className="space-y-4">
      <div className="shimmer h-10 w-64 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="shimmer h-36 rounded-[var(--radius-card)]" />)}
      </div>
      <div className="shimmer h-72 rounded-[var(--radius-card)]" />
    </div>
  );
}
