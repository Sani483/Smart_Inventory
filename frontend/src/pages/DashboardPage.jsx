import { useEffect, useState } from 'react';
import {
  Archive,
  Boxes,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock3,
  IndianRupee,
  LoaderCircle,
  Package,
  ShoppingCart,
  TriangleAlert
} from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/useAuth.js';
import DashboardLayout from '../components/dashboard/DashboardLayout.jsx';
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.jsx';
import LowStockPanel from '../components/dashboard/LowStockPanel.jsx';
import RecentOrdersTable from '../components/dashboard/RecentOrdersTable.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';

const numberFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});

const metricGroups = [
  {
    title: 'Product & inventory overview',
    columns: 'xl:grid-cols-3',
    metrics: [
      { key: 'totalProducts', label: 'Total products', icon: Package, tone: 'cyan', format: numberFormatter },
      { key: 'totalInventoryQuantity', label: 'Inventory quantity', note: 'Units on hand', icon: Boxes, tone: 'blue', format: numberFormatter },
      { key: 'lowStockProducts', label: 'Low-stock products', note: 'At or below threshold', icon: TriangleAlert, tone: 'amber', format: numberFormatter }
    ]
  },
  {
    title: 'Order overview',
    columns: 'xl:grid-cols-5',
    metrics: [
      { key: 'totalOrders', label: 'Total orders', icon: ShoppingCart, tone: 'cyan', format: numberFormatter },
      { key: 'pendingOrders', label: 'Pending', icon: Clock3, tone: 'amber', format: numberFormatter },
      { key: 'processingOrders', label: 'Processing', icon: LoaderCircle, tone: 'blue', format: numberFormatter },
      { key: 'completedOrders', label: 'Completed', icon: CircleCheck, tone: 'emerald', format: numberFormatter },
      { key: 'cancelledOrders', label: 'Cancelled', icon: CircleX, tone: 'rose', format: numberFormatter }
    ]
  },
  {
    title: 'Sales & inventory value',
    columns: 'xl:grid-cols-2',
    metrics: [
      { key: 'totalInventoryValue', label: 'Inventory value', note: 'Based on current stock', icon: Archive, tone: 'violet', format: currencyFormatter },
      { key: 'totalSales', label: 'Total sales', note: 'Completed orders only', icon: IndianRupee, tone: 'emerald', format: currencyFormatter }
    ]
  }
];

const fetchDashboard = async (signal) => {
  try {
    const { data } = await api.get('/dashboard/stats', { signal });
    if (
      !data?.stats ||
      !Array.isArray(data.recentOrders) ||
      !Array.isArray(data.lowStockProducts)
    ) {
      throw new Error('The dashboard API returned an unexpected response.');
    }

    return { data, error: '' };
  } catch (error) {
    if (error.code === 'ERR_CANCELED') {
      return null;
    }

    return {
      data: null,
      error: error.response?.data?.message ?? error.message ?? 'Please try again in a moment.'
    };
  }
};

function DashboardError({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-300/20 bg-rose-300/5 px-5 py-10 text-center sm:px-8">
      <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-rose-300/10 text-rose-200">
        <CircleAlert aria-hidden="true" size={21} />
      </span>
      <h2 className="mt-4 text-base font-semibold text-white">Dashboard data could not be loaded</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">{message}</p>
      <button
        className="mt-5 rounded-lg bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState({ loading: true, data: null, error: '' });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboard(controller.signal).then((result) => {
      if (result && !controller.signal.aborted) {
        setDashboard({ ...result, loading: false });
      }
    });

    return () => controller.abort();
  }, [retryCount]);

  const retry = () => {
    setDashboard({ loading: true, data: null, error: '' });
    setRetryCount((count) => count + 1);
  };

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const stats = dashboard.data?.stats;

  return (
    <DashboardLayout pageTitle="Dashboard">
      {dashboard.loading ? (
        <DashboardSkeleton />
      ) : dashboard.error ? (
        <>
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Dashboard overview</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Welcome back, {firstName}</h1>
          </div>
          <DashboardError message={dashboard.error} onRetry={retry} />
        </>
      ) : (
        <>
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Dashboard overview</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Welcome back, {firstName}</h1>
            <p className="mt-2 text-sm text-slate-400">Here is the latest view of your products, stock, and orders.</p>
          </div>

          <div className="space-y-8">
            {metricGroups.map((group) => (
              <section className="space-y-3" key={group.title}>
                <h2 className="text-sm font-semibold text-slate-300">{group.title}</h2>
                <div className={`grid gap-3 sm:grid-cols-2 ${group.columns}`}>
                  {group.metrics.map((metric) => (
                    <StatCard
                      icon={metric.icon}
                      key={metric.key}
                      label={metric.label}
                      note={metric.note}
                      tone={metric.tone}
                      value={metric.format.format(Number(stats?.[metric.key] ?? 0))}
                    />
                  ))}
                </div>
              </section>
            ))}

            <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
              <RecentOrdersTable orders={dashboard.data.recentOrders} />
              <LowStockPanel products={dashboard.data.lowStockProducts} />
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default DashboardPage;
