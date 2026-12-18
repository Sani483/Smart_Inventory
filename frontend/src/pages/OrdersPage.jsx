import { useEffect, useState } from 'react';
import { AlertCircle, Check, ClipboardList, Eye, Plus, RefreshCw, ShoppingCart } from 'lucide-react';
import api from '../services/api.js';
import DashboardLayout from '../components/dashboard/DashboardLayout.jsx';
import CreateOrderModal from '../components/orders/CreateOrderModal.jsx';
import OrderDetailsModal from '../components/orders/OrderDetailsModal.jsx';
import OrderStatusBadge from '../components/orders/OrderStatusBadge.jsx';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});
const statuses = ['pending', 'processing', 'completed', 'cancelled'];
const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
};

function OrderTableSkeleton() {
  return (
    <div aria-label="Loading orders" className="animate-pulse divide-y divide-slate-800" role="status">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="flex items-center gap-5 px-5 py-5 sm:px-6" key={index}>
          <div className="size-10 rounded-xl bg-slate-800" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-36 rounded bg-slate-800" />
            <div className="h-3 w-24 rounded bg-slate-800" />
          </div>
          <div className="hidden h-3 w-24 rounded bg-slate-800 sm:block" />
          <div className="h-7 w-20 rounded-full bg-slate-800" />
        </div>
      ))}
      <span className="sr-only">Loading orders...</span>
    </div>
  );
}

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [listState, setListState] = useState({ loading: true, error: '' });
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = status ? { status } : {};

    api.get('/orders', { params, signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data?.orders)) {
          throw new Error('The orders API returned an unexpected response.');
        }
        if (!controller.signal.aborted) {
          setOrders(data.orders);
          setListState({ loading: false, error: '' });
        }
      })
      .catch((error) => {
        if (error.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        setListState({
          loading: false,
          error: error.response?.data?.message ?? error.message ?? 'Could not load orders.'
        });
      });

    return () => controller.abort();
  }, [status, refreshVersion]);

  const refreshOrders = (message) => {
    setNotice(message);
    setListState((current) => ({ ...current, loading: true, error: '' }));
    setRefreshVersion((current) => current + 1);
  };

  const retry = () => {
    setListState({ loading: true, error: '' });
    setRefreshVersion((current) => current + 1);
  };

  return (
    <DashboardLayout pageTitle="Orders">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Sales</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Orders</h1>
          <p className="mt-2 text-sm text-slate-400">Create orders, review details, and manage their status.</p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
          onClick={() => setCreateOpen(true)}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Create order
        </button>
      </div>

      {notice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-200" role="status">
          <span className="inline-flex items-center gap-2"><Check aria-hidden="true" size={16} />{notice}</span>
          <button aria-label="Dismiss notification" className="text-emerald-200/70 hover:text-emerald-100" onClick={() => setNotice('')} type="button">×</button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="flex flex-col gap-4 border-b border-slate-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShoppingCart aria-hidden="true" className="text-cyan-200" size={17} />
            Order history
            {!listState.loading && !listState.error && (
              <span className="ml-1 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                {orders.length} {orders.length === 1 ? 'order' : 'orders'}
              </span>
            )}
          </div>
          <label className="flex items-center gap-3 text-xs text-slate-400">
            <span>Filter status</span>
            <select
              className="min-w-40 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
              onChange={(event) => {
                setListState((current) => ({ ...current, loading: true, error: '' }));
                setStatus(event.target.value);
              }}
              value={status}
            >
              <option value="">All statuses</option>
              {statuses.map((option) => <option key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</option>)}
            </select>
          </label>
        </div>

        {listState.loading ? (
          <OrderTableSkeleton />
        ) : listState.error ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-300/10 text-rose-200">
              <AlertCircle aria-hidden="true" size={22} />
            </span>
            <h2 className="mt-4 text-sm font-semibold text-white">Orders could not be loaded</h2>
            <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">{listState.error}</p>
            <button
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
              onClick={retry}
              type="button"
            >
              <RefreshCw aria-hidden="true" size={15} />
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-800 text-slate-300">
              <ClipboardList aria-hidden="true" size={22} />
            </span>
            <h2 className="mt-4 text-sm font-semibold text-white">{status ? `No ${status} orders` : 'No orders yet'}</h2>
            <p className="mt-1.5 max-w-sm text-xs leading-5 text-slate-500">
              {status ? 'Choose another status filter to see more order history.' : 'Create an order to see it appear in your order history.'}
            </p>
            {!status && (
              <button
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200"
                onClick={() => setCreateOpen(true)}
                type="button"
              >
                <Plus aria-hidden="true" size={16} />
                Create order
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[790px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Order date</th>
                  <th className="px-4 py-3.5 text-right">Items</th>
                  <th className="px-4 py-3.5 text-right">Total amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {orders.map((order) => (
                  <tr className="text-sm transition hover:bg-slate-800/25" key={order._id}>
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs font-semibold text-slate-200">{order.orderNumber}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-400">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-4 text-right text-slate-300">
                      {Array.isArray(order.items) ? order.items.length : 0}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-medium text-slate-200">
                      {currencyFormatter.format(Number(order.totalAmount) || 0)}
                    </td>
                    <td className="px-4 py-4"><OrderStatusBadge status={order.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <button
                        aria-label={`View order ${order.orderNumber}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/5 hover:text-cyan-200"
                        onClick={() => setSelectedOrderId(order._id)}
                        type="button"
                      >
                        <Eye aria-hidden="true" size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {createOpen && (
        <CreateOrderModal
          onClose={() => setCreateOpen(false)}
          onCreated={(order) => refreshOrders(`Order ${order.orderNumber} created successfully.`)}
        />
      )}
      {selectedOrderId && (
        <OrderDetailsModal
          onClose={() => setSelectedOrderId(null)}
          onUpdated={(order) => refreshOrders(`Order ${order.orderNumber} updated successfully.`)}
          orderId={selectedOrderId}
        />
      )}
    </DashboardLayout>
  );
}

export default OrdersPage;
