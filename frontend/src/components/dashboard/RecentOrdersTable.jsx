import { ClipboardList } from 'lucide-react';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});

const statusStyles = {
  pending: 'border-amber-300/20 bg-amber-300/10 text-amber-200',
  processing: 'border-blue-300/20 bg-blue-300/10 text-blue-200',
  completed: 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200',
  cancelled: 'border-rose-300/20 bg-rose-300/10 text-rose-200'
};

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
};

function RecentOrdersTable({ orders }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-white">Recent orders</h2>
          <p className="mt-1 text-xs text-slate-500">Your five latest orders</p>
        </div>
        <span className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-400">
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
            <ClipboardList aria-hidden="true" size={20} />
          </span>
          <p className="mt-4 text-sm font-medium text-slate-200">No orders yet</p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">New orders will appear here when they are created.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 sm:px-6">Order</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 sm:pr-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {orders.map((order, index) => (
                <tr className="text-sm transition hover:bg-slate-800/30" key={order.orderNumber ?? `${order.createdAt}-${index}`}>
                  <td className="px-5 py-4 font-medium text-slate-200 sm:px-6">{order.orderNumber}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-xs text-slate-400">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-300">
                    {currencyFormatter.format(Number(order.totalAmount) || 0)}
                  </td>
                  <td className="px-4 py-4 sm:pr-6">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${statusStyles[order.status] ?? 'border-slate-700 bg-slate-800 text-slate-300'}`}>
                      {order.status || 'unknown'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default RecentOrdersTable;
