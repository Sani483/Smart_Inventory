function StatCard({ label, value, note, icon: Icon, tone = 'cyan' }) {
  const tones = {
    cyan: 'bg-cyan-300/10 text-cyan-200 ring-cyan-300/15',
    blue: 'bg-blue-400/10 text-blue-200 ring-blue-300/15',
    amber: 'bg-amber-300/10 text-amber-200 ring-amber-300/15',
    violet: 'bg-violet-300/10 text-violet-200 ring-violet-300/15',
    emerald: 'bg-emerald-300/10 text-emerald-200 ring-emerald-300/15',
    rose: 'bg-rose-300/10 text-rose-200 ring-rose-300/15'
  };

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm shadow-black/10 transition hover:border-slate-700 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium leading-5 text-slate-400 sm:text-sm">{label}</p>
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon aria-hidden="true" size={17} />
        </span>
      </div>
      <p className="mt-5 break-words text-2xl font-semibold tracking-tight text-white sm:text-[1.7rem]">
        {value}
      </p>
      {note && <p className="mt-1.5 text-xs text-slate-500">{note}</p>}
    </article>
  );
}

export default StatCard;
