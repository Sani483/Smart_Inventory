import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  Check,
  Package,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  SquarePen,
  Trash2
} from 'lucide-react';
import api from '../services/api.js';
import DashboardLayout from '../components/dashboard/DashboardLayout.jsx';
import DeleteProductDialog from '../components/products/DeleteProductDialog.jsx';
import ProductFormModal from '../components/products/ProductFormModal.jsx';
import StockUpdateModal from '../components/products/StockUpdateModal.jsx';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});

const getStockStatus = (product) => {
  if (product.quantity === 0) {
    return { label: 'Out of stock', className: 'border-rose-300/20 bg-rose-300/10 text-rose-200', dotClass: 'bg-rose-300' };
  }
  if (product.quantity <= product.lowStockThreshold) {
    return { label: 'Low stock', className: 'border-amber-300/20 bg-amber-300/10 text-amber-200', dotClass: 'bg-amber-300' };
  }
  return { label: 'In stock', className: 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200', dotClass: 'bg-emerald-300' };
};

function ProductTableSkeleton() {
  return (
    <div aria-label="Loading products" className="animate-pulse divide-y divide-slate-800" role="status">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="flex items-center gap-5 px-5 py-5 sm:px-6" key={index}>
          <div className="size-10 rounded-xl bg-slate-800" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-36 rounded bg-slate-800" />
            <div className="h-3 w-24 rounded bg-slate-800" />
          </div>
          <div className="hidden h-3 w-20 rounded bg-slate-800 sm:block" />
          <div className="hidden h-3 w-16 rounded bg-slate-800 md:block" />
          <div className="h-7 w-20 rounded-full bg-slate-800" />
        </div>
      ))}
      <span className="sr-only">Loading product list...</span>
    </div>
  );
}

function ProductEmptyState({ hasFilters, onAdd, onClear }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-800 text-slate-300">
        <Package aria-hidden="true" size={22} />
      </span>
      <h2 className="mt-4 text-sm font-semibold text-white">
        {hasFilters ? 'No products match these filters' : 'No products yet'}
      </h2>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-slate-500">
        {hasFilters ? 'Try another search or clear the current filters.' : 'Add your first product to start managing inventory.'}
      </p>
      {hasFilters ? (
        <button className="mt-5 text-sm font-medium text-cyan-200 hover:text-cyan-100" onClick={onClear} type="button">
          Clear filters
        </button>
      ) : (
        <button className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200" onClick={onAdd} type="button">
          <Plus aria-hidden="true" size={16} />
          Add product
        </button>
      )}
    </div>
  );
}

function ProductsError({ message, onRetry }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-300/10 text-rose-200">
        <AlertCircle aria-hidden="true" size={22} />
      </span>
      <h2 className="mt-4 text-sm font-semibold text-white">Products could not be loaded</h2>
      <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">{message}</p>
      <button className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800" onClick={onRetry} type="button">
        <RefreshCw aria-hidden="true" size={15} />
        Try again
      </button>
    </div>
  );
}

function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [listState, setListState] = useState({ loading: true, error: '' });
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;

      try {
        const { data } = await api.get('/products', { params, signal: controller.signal });
        if (!Array.isArray(data?.products)) {
          throw new Error('The products API returned an unexpected response.');
        }

        if (!controller.signal.aborted) {
          setProducts(data.products);
          setCategories((current) => [...new Set([
            ...current,
            ...data.products.map((product) => product.category).filter(Boolean)
          ])].sort((first, second) => first.localeCompare(second)));
          setListState({ loading: false, error: '' });
        }
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        setListState({
          loading: false,
          error: error.response?.data?.message ?? error.message ?? 'Please try again in a moment.'
        });
      }
    }, search.trim() ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, refreshVersion]);

  const refreshProducts = (product, message) => {
    if (product?.category) {
      setCategories((current) => [...new Set([...current, product.category])]
        .sort((first, second) => first.localeCompare(second)));
    }
    setListState((current) => ({ ...current, loading: true, error: '' }));
    setRefreshVersion((version) => version + 1);
    setNotice(message);
  };

  const clearFilters = () => {
    setListState((current) => ({ ...current, loading: true, error: '' }));
    setSearch('');
    setCategory('');
  };

  const retry = () => {
    setListState({ loading: true, error: '' });
    setRefreshVersion((version) => version + 1);
  };

  const hasFilters = Boolean(search.trim() || category);

  return (
    <DashboardLayout pageTitle="Products">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Inventory</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Products</h1>
          <p className="mt-2 text-sm text-slate-400">Manage product details and keep stock levels up to date.</p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
          onClick={() => setModal({ type: 'create' })}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Add product
        </button>
      </div>

      {notice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-200" role="status">
          <span className="inline-flex items-center gap-2"><Check aria-hidden="true" size={16} />{notice}</span>
          <button aria-label="Dismiss notification" className="text-emerald-200/70 hover:text-emerald-100" onClick={() => setNotice('')} type="button">×</button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="flex flex-col gap-4 border-b border-slate-800 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Package aria-hidden="true" className="text-cyan-200" size={17} />
            Product catalog
            {!listState.loading && !listState.error && (
              <span className="ml-1 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                {products.length} {products.length === 1 ? 'product' : 'products'}
              </span>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_190px_auto]">
            <label className="relative block">
              <span className="sr-only">Search products by name or SKU</span>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
                maxLength={100}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setListState((current) => ({ ...current, loading: true, error: '' }));
                }}
                placeholder="Search name or SKU"
                type="search"
                value={search}
              />
            </label>

            <label className="relative block">
              <span className="sr-only">Filter products by category</span>
              <SlidersHorizontal aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
              <select
                className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10"
                onChange={(event) => {
                  setCategory(event.target.value);
                  setListState((current) => ({ ...current, loading: true, error: '' }));
                }}
                value={category}
              >
                <option value="">All categories</option>
                {categories.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>

            <button
              className="rounded-xl border border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-400 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!hasFilters}
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          </div>
        </div>

        {listState.loading ? (
          <ProductTableSkeleton />
        ) : listState.error ? (
          <ProductsError message={listState.error} onRetry={retry} />
        ) : products.length === 0 ? (
          <ProductEmptyState hasFilters={hasFilters} onAdd={() => setModal({ type: 'create' })} onClear={clearFilters} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">SKU</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5 text-right">Price</th>
                  <th className="px-4 py-3.5 text-right">Available</th>
                  <th className="px-4 py-3.5 text-right">Threshold</th>
                  <th className="px-4 py-3.5">Stock status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {products.map((product) => {
                  const stock = getStockStatus(product);
                  return (
                    <tr className="text-sm transition hover:bg-slate-800/25" key={product._id}>
                      <td className="px-5 py-4">
                        <div className="flex max-w-56 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                            <Package aria-hidden="true" size={17} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-200">{product.productName}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{product.description || 'No description'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-400">{product.sku}</td>
                      <td className="px-4 py-4 text-slate-400">{product.category}</td>
                      <td className="px-4 py-4 text-right font-medium text-slate-200">{currencyFormatter.format(Number(product.price) || 0)}</td>
                      <td className={`px-4 py-4 text-right font-semibold ${product.quantity === 0 ? 'text-rose-200' : 'text-slate-200'}`}>{product.quantity}</td>
                      <td className="px-4 py-4 text-right text-slate-400">{product.lowStockThreshold}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${stock.className}`}>
                          <span className={`size-1.5 rounded-full ${stock.dotClass}`} />
                          {stock.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            aria-label={`Edit ${product.productName}`}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-200"
                            onClick={() => setModal({ type: 'edit', product })}
                            title="Edit product"
                            type="button"
                          >
                            <SquarePen aria-hidden="true" size={16} />
                          </button>
                          <button
                            aria-label={`Update stock for ${product.productName}`}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-blue-200"
                            onClick={() => setModal({ type: 'stock', product })}
                            title="Update stock"
                            type="button"
                          >
                            <Boxes aria-hidden="true" size={16} />
                          </button>
                          <button
                            aria-label={`Delete ${product.productName}`}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-rose-200"
                            onClick={() => setModal({ type: 'delete', product })}
                            title="Delete product"
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal?.type === 'create' && (
        <ProductFormModal
          key="create-product"
          onClose={() => setModal(null)}
          onSaved={(product) => refreshProducts(product, 'Product created successfully.')}
        />
      )}
      {modal?.type === 'edit' && (
        <ProductFormModal
          key={`edit-${modal.product._id}`}
          onClose={() => setModal(null)}
          onSaved={(product) => refreshProducts(product, 'Product updated successfully.')}
          product={modal.product}
        />
      )}
      {modal?.type === 'stock' && (
        <StockUpdateModal
          key={`stock-${modal.product._id}`}
          onClose={() => setModal(null)}
          onUpdated={(product) => refreshProducts(product, 'Stock quantity updated successfully.')}
          product={modal.product}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteProductDialog
          key={`delete-${modal.product._id}`}
          onClose={() => setModal(null)}
          onDeleted={() => refreshProducts(null, 'Product deleted successfully.')}
          product={modal.product}
        />
      )}
    </DashboardLayout>
  );
}

export default ProductsPage;
