import { useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, Check, ClipboardList, LoaderCircle, X } from 'lucide-react';
import api from '../../services/api.js';
import OrderStatusBadge from './OrderStatusBadge.jsx';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});
const allowedNextStatuses = {
  pending: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};
const statusLabels = {
  processing: 'Mark as processing',
  completed: 'Mark as completed',
  cancelled: 'Cancel order'
};
const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
};

function OrderDetailsModal({ orderId, onClose, onUpdated }) {
  const [order, setOrder] = useState(null);
  const [requestState, setRequestState] = useState({ loading: true, error: '' });
  const [reloadCount, setReloadCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmCancellation, setConfirmCancellation] = useState(false);
  const [savingStatus, setSavingStatus] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api.get(`/orders/${orderId}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!data?.order?._id || !Array.isArray(data.order.items)) {
          throw new Error('The order details API returned an unexpected response.');
        }
        if (!controller.signal.aborted) {
          setOrder(data.order);
          setRequestState({ loading: false, error: '' });
        }
      })
      .catch((error) => {
        if (error.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        setRequestState({
          loading: false,
          error: error.response?.data?.message ?? error.message ?? 'Could not load order details.'
        });
      });

    return () => controller.abort();
  }, [orderId, reloadCount]);

  const updateStatus = async (status) => {
    setSavingStatus(status);
    setErrorMessage('');
    setNotice('');
    setConfirmCancellation(false);
    try {
      const { data } = await api.patch(`/orders/${orderId}/status`, { status });
      if (!data?.order?._id) {
        throw new Error('The order status API returned an unexpected response.');
      }
      setOrder(data.order);
      setNotice(status === 'cancelled'
        ? 'Order cancelled. Inventory restoration was handled by the server.'
        : `Order marked ${status}.`);
      onUpdated(data.order);
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? error.message ?? 'Could not update order status.');
    } finally {
      setSavingStatus('');
    }
  };

  const nextStatuses = allowedNextStatuses[order?.status] ?? [];
  const statusAction = (status) => {
    if (status === 'cancelled') {
      setConfirmCancellation(true);
      setErrorMessage('');
      setNotice('');
      return;
    }
    updateStatus(status);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !savingStatus) onClose();
      }}
    >
      <section
        aria-labelledby="order-details-title"
        aria-modal="true"
        className="my-auto w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/40"
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
              <ClipboardList aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white" id="order-details-title">Order details</h2>
              <p className="mt-1 text-xs text-slate-400">{order?.orderNumber ?? 'Loading order...'}</p>
            </div>
          </div>
          <button
            aria-label="Close order details"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            disabled={Boolean(savingStatus)}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
          {requestState.loading ? (
            <div aria-label="Loading order details" className="flex min-h-56 items-center justify-center gap-2 text-sm text-slate-400" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-cyan-200" size={18} />
              Loading order details...
            </div>
          ) : requestState.error ? (
            <div className="rounded-xl border border-rose-300/20 bg-rose-300/5 px-4 py-7 text-center">
              <AlertCircle aria-hidden="true" className="mx-auto text-rose-200" size={20} />
              <p className="mt-3 text-sm text-rose-200">{requestState.error}</p>
              <button
                className="mt-4 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                onClick={() => {
                  setRequestState({ loading: true, error: '' });
                  setReloadCount((current) => current + 1);
                }}
                type="button"
              >
                Retry
              </button>
            </div>
          ) : order ? (
            <>
              <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-sm font-semibold text-white">{order.orderNumber}</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <CalendarDays aria-hidden="true" size={14} />
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-200">Items</h3>
                  <span className="text-xs text-slate-500">
                    {order.items.length} {order.items.length === 1 ? 'product' : 'products'}
                  </span>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-800">
                  <div className="divide-y divide-slate-800">
                    {order.items.map((item, index) => (
                      <div className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={`${item.product}-${index}`}>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">{item.productName}</p>
                          {item.sku && <p className="mt-1 font-mono text-[11px] text-slate-500">{item.sku}</p>}
                          <p className="mt-1 text-xs text-slate-400">
                            {item.quantity} × {currencyFormatter.format(Number(item.unitPrice) || 0)}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-slate-200 sm:text-right">
                          {currencyFormatter.format(Number(item.subtotal) || 0)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/70 px-4 py-4">
                    <span className="text-sm font-medium text-slate-300">Total</span>
                    <span className="text-base font-semibold text-cyan-200">
                      {currencyFormatter.format(Number(order.totalAmount) || 0)}
                    </span>
                  </div>
                </div>
              </section>

              {notice && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-200" role="status">
                  <Check aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
                  <span>{notice}</span>
                </div>
              )}
              {errorMessage && (
                <div className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">
                  {errorMessage}
                </div>
              )}
              {confirmCancellation && (
                <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-4">
                  <p className="text-sm font-medium text-white">Cancel this order?</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">The server will restore eligible stock. This order will remain in your history.</p>
                  <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                      onClick={() => setConfirmCancellation(false)}
                      type="button"
                    >
                      Keep order
                    </button>
                    <button
                      className="rounded-lg bg-rose-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-rose-300"
                      onClick={() => updateStatus('cancelled')}
                      type="button"
                    >
                      Confirm cancellation
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex flex-col gap-2 sm:flex-row">
            {!requestState.loading && !requestState.error && nextStatuses.map((status) => (
              <button
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  status === 'cancelled'
                    ? 'border border-rose-300/20 bg-rose-300/10 text-rose-200 hover:bg-rose-300/15'
                    : 'border border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
                disabled={Boolean(savingStatus) || confirmCancellation}
                key={status}
                onClick={() => statusAction(status)}
                type="button"
              >
                {savingStatus === status && <LoaderCircle aria-hidden="true" className="mr-1.5 inline animate-spin" size={13} />}
                {statusLabels[status]}
              </button>
            ))}
          </div>
          <button
            className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
            disabled={Boolean(savingStatus)}
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}

export default OrderDetailsModal;
