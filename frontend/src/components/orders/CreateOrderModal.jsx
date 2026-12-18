import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, LoaderCircle, Minus, Package, Plus, ShoppingCart, X } from 'lucide-react';
import api from '../../services/api.js';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-50';
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
});

function CreateOrderModal({ onClose, onCreated }) {
  const [products, setProducts] = useState([]);
  const [productState, setProductState] = useState({ loading: true, error: '' });
  const [reloadProducts, setReloadProducts] = useState(0);
  const [items, setItems] = useState([{ key: 0, productId: '', quantity: '1' }]);
  const [nextKey, setNextKey] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    api.get('/products', { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) {
          throw new Error('The products API returned an unexpected response.');
        }
        if (!controller.signal.aborted) {
          setProducts(data.products);
          setProductState({ loading: false, error: '' });
        }
      })
      .catch((error) => {
        if (error.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        setProductState({
          loading: false,
          error: error.response?.data?.message ?? error.message ?? 'Could not load products.'
        });
      });

    return () => controller.abort();
  }, [reloadProducts]);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product._id, product])),
    [products]
  );
  const previewTotal = items.reduce((total, item) => {
    const product = productsById.get(item.productId);
    const quantity = Number(item.quantity);
    if (!product || !Number.isSafeInteger(quantity) || quantity < 1) {
      return total;
    }
    return total + product.price * quantity;
  }, 0);

  const updateItem = (key, field, value) => {
    setItems((current) => current.map((item) => (
      item.key === key ? { ...item, [field]: value } : item
    )));
    setErrorMessage('');
  };

  const addItem = () => {
    setItems((current) => [...current, { key: nextKey, productId: '', quantity: '1' }]);
    setNextKey((current) => current + 1);
  };

  const removeItem = (key) => {
    setItems((current) => current.filter((item) => item.key !== key));
    setErrorMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const selectedIds = items.map((item) => item.productId);

    if (items.some((item) => !item.productId)) {
      setErrorMessage('Select a product for every order line.');
      return;
    }
    if (new Set(selectedIds).size !== selectedIds.length) {
      setErrorMessage('Each product can only be added once. Change its quantity on the existing line.');
      return;
    }
    const invalidItem = items.find((item) => {
      const product = productsById.get(item.productId);
      const quantity = Number(item.quantity);
      return !product || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > product.quantity;
    });
    if (invalidItem) {
      setErrorMessage('Enter a whole-number quantity within the available stock for each product.');
      return;
    }

    setIsSaving(true);
    setErrorMessage('');
    try {
      const { data } = await api.post('/orders', {
        items: items.map(({ productId, quantity }) => ({
          productId,
          quantity: Number(quantity)
        }))
      });
      if (!data?.order?._id || !Array.isArray(data.order.items)) {
        throw new Error('The orders API returned an unexpected response.');
      }
      onCreated(data.order);
      onClose();
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? error.message ?? 'Could not create this order.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        aria-labelledby="create-order-title"
        aria-modal="true"
        className="my-auto w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/40"
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
              <ShoppingCart aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white" id="create-order-title">Create order</h2>
              <p className="mt-1 text-xs text-slate-400">Choose products and quantities. Final prices and stock are verified by the server.</p>
            </div>
          </div>
          <button
            aria-label="Close create order"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            disabled={isSaving}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <form className="space-y-5 px-5 py-5 sm:px-7 sm:py-6" noValidate onSubmit={submit}>
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          {productState.loading ? (
            <div aria-label="Loading available products" className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-400" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-cyan-200" size={18} />
              Loading available products...
            </div>
          ) : productState.error ? (
            <div className="rounded-xl border border-rose-300/20 bg-rose-300/5 px-4 py-6 text-center">
              <p className="text-sm text-rose-200">{productState.error}</p>
              <button
                className="mt-3 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                onClick={() => {
                  setProductState({ loading: true, error: '' });
                  setReloadProducts((current) => current + 1);
                }}
                type="button"
              >
                Retry product loading
              </button>
            </div>
          ) : products.length === 0 || products.every((product) => product.quantity < 1) ? (
            <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950/60 px-5 text-center">
              <Package aria-hidden="true" className="text-slate-500" size={22} />
              <p className="mt-3 text-sm font-medium text-slate-200">No products currently have available stock</p>
              <p className="mt-1 text-xs text-slate-500">Update inventory before creating an order.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => {
                  const product = productsById.get(item.productId);
                  const selectedIds = items
                    .filter((other) => other.key !== item.key)
                    .map((other) => other.productId);
                  const options = products.filter((option) => (
                    option.quantity > 0 &&
                    (!selectedIds.includes(option._id) || option._id === item.productId)
                  ));

                  return (
                    <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3 sm:grid-cols-[minmax(0,1fr)_130px_42px] sm:items-end sm:p-4" key={item.key}>
                      <label className="block min-w-0">
                        <span className="text-xs font-medium text-slate-300">Product</span>
                        <select
                          className={fieldClass}
                          onChange={(event) => updateItem(item.key, 'productId', event.target.value)}
                          value={item.productId}
                        >
                          <option value="">Select a product</option>
                          {options.map((option) => (
                            <option key={option._id} value={option._id}>
                              {option.productName} · {option.sku}
                            </option>
                          ))}
                        </select>
                        {product && (
                          <span className="mt-1.5 block text-xs text-slate-500">
                            {currencyFormatter.format(Number(product.price) || 0)} each · {product.quantity} available
                          </span>
                        )}
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-300">Quantity</span>
                        <input
                          className={fieldClass}
                          disabled={!product}
                          max={product?.quantity}
                          min="1"
                          onChange={(event) => updateItem(item.key, 'quantity', event.target.value)}
                          step="1"
                          type="number"
                          value={item.quantity}
                        />
                      </label>
                      <button
                        aria-label="Remove order item"
                        className="flex size-10 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:border-rose-300/30 hover:bg-rose-300/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={items.length === 1 || isSaving}
                        onClick={() => removeItem(item.key)}
                        type="button"
                      >
                        <Minus aria-hidden="true" size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={isSaving || items.length >= Math.min(100, products.filter((product) => product.quantity > 0).length)}
                onClick={addItem}
                type="button"
              >
                <Plus aria-hidden="true" size={15} />
                Add another product
              </button>
            </>
          )}

          <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">Estimated total only. The backend recalculates the total and checks stock when you submit.</p>
            <p className="shrink-0 text-right text-sm font-semibold text-white">
              Preview total <span className="ml-2 text-cyan-200">{currencyFormatter.format(previewTotal)}</span>
            </p>
          </div>

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
            <button
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Close
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving || productState.loading || Boolean(productState.error) || products.length === 0 || products.every((product) => product.quantity < 1)}
              type="submit"
            >
              {isSaving ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <ShoppingCart aria-hidden="true" size={16} />}
              {isSaving ? 'Creating order...' : 'Create order'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default CreateOrderModal;
