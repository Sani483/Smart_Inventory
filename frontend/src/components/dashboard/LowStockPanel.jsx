import { PackageSearch, TriangleAlert } from 'lucide-react';

function LowStockPanel({ products }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-white">Low-stock products</h2>
          <p className="mt-1 text-xs text-slate-500">Products at or below their threshold</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-amber-300/10 text-amber-200">
          <TriangleAlert aria-hidden="true" size={17} />
        </span>
      </div>

      {products.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-200">
            <PackageSearch aria-hidden="true" size={20} />
          </span>
          <p className="mt-4 text-sm font-medium text-slate-200">Stock levels look good</p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">No products currently meet the low-stock alert threshold.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-800/80">
          {products.map((product) => (
            <li className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6" key={product._id ?? product.sku}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-300/10 text-amber-200">
                  <PackageSearch aria-hidden="true" size={17} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-200">{product.productName}</p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {product.sku}{product.category ? ` · ${product.category}` : ''}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-amber-200">{product.quantity}</p>
                <p className="mt-1 text-[11px] text-slate-500">Threshold {product.lowStockThreshold}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default LowStockPanel;
