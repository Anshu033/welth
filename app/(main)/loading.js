export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex animate-pulse flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-36 rounded-md border border-border bg-card" />)}
      </div>
      <div className="h-80 rounded-lg border border-border bg-card" />
      <div className="h-64 rounded-lg border border-border bg-card" />
    </div>
  );
}
