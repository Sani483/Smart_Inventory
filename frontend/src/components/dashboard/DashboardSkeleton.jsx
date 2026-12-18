function DashboardSkeleton() {
  return (
    <div aria-label="Loading dashboard statistics" className="animate-pulse space-y-8" role="status">
      <div className="space-y-3">
        <div className="h-3 w-24 rounded bg-slate-800" />
        <div className="h-8 w-64 max-w-full rounded bg-slate-800" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-800" />
      </div>
      {[3, 5, 2].map((count, index) => (
        <section className="space-y-3" key={count}>
          <div className="h-4 w-40 rounded bg-slate-800" />
          <div className={`grid gap-3 sm:grid-cols-2 ${index === 0 ? 'xl:grid-cols-3' : index === 1 ? 'xl:grid-cols-3' : 'xl:grid-cols-2'}`}>
            {Array.from({ length: count }, (_, cardIndex) => (
              <div className="h-32 rounded-2xl border border-slate-800 bg-slate-900" key={cardIndex} />
            ))}
          </div>
        </section>
      ))}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-72 rounded-2xl border border-slate-800 bg-slate-900" />
        <div className="h-72 rounded-2xl border border-slate-800 bg-slate-900" />
      </div>
      <span className="sr-only">Loading dashboard data...</span>
    </div>
  );
}

export default DashboardSkeleton;
