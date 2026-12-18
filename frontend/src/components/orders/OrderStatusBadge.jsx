const statusStyles = {
  pending: 'border-amber-300/20 bg-amber-300/10 text-amber-200',
  processing: 'border-blue-300/20 bg-blue-300/10 text-blue-200',
  completed: 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200',
  cancelled: 'border-rose-300/20 bg-rose-300/10 text-rose-200'
};

function OrderStatusBadge({ status }) {
  const normalizedStatus = typeof status === 'string' ? status : 'unknown';

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${
      statusStyles[normalizedStatus] ?? 'border-slate-700 bg-slate-800 text-slate-300'
    }`}>
      {normalizedStatus}
    </span>
  );
}

export default OrderStatusBadge;
