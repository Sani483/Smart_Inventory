import { useState } from 'react';
import { LoaderCircle, PackagePlus, Save, X } from 'lucide-react';
import api from '../../services/api.js';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10';

function ProductFormModal({ product, onClose, onSaved }) {
  const isEditing = Boolean(product);
  const [form, setForm] = useState({
    productName: product?.productName ?? '',
    description: product?.description ?? '',
    sku: product?.sku ?? '',
    category: product?.category ?? '',
    price: product ? String(product.price) : '',
    quantity: '',
    lowStockThreshold: String(product?.lowStockThreshold ?? 5)
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrorMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const productName = form.productName.trim();
    const sku = form.sku.trim();
    const category = form.category.trim();
    const price = Number(form.price);
    const lowStockThreshold = Number(form.lowStockThreshold);
    const quantity = Number(form.quantity);

    if (!productName || !sku || !category) {
      setErrorMessage('Product name, SKU, and category are required.');
      return;
    }
    if (!form.price.trim() || !Number.isFinite(price) || price <= 0) {
      setErrorMessage('Price must be a valid amount greater than zero.');
      return;
    }
    if (!form.lowStockThreshold.trim() || !Number.isSafeInteger(lowStockThreshold) || lowStockThreshold < 0) {
      setErrorMessage('Low-stock threshold must be a non-negative integer.');
      return;
    }
    if (!isEditing && (!form.quantity.trim() || !Number.isSafeInteger(quantity) || quantity < 0)) {
      setErrorMessage('Initial quantity must be a non-negative integer.');
      return;
    }

    const body = {
      productName,
      description: form.description.trim(),
      sku: sku.toUpperCase(),
      category,
      price,
      lowStockThreshold,
      ...(!isEditing ? { quantity } : {})
    };

    setIsSaving(true);
    setErrorMessage('');
    try {
      const { data } = isEditing
        ? await api.put(`/products/${product._id}`, body)
        : await api.post('/products', body);
      if (!data?.product) {
        throw new Error('The server returned an unexpected product response.');
      }
      onSaved(data.product, isEditing);
      onClose();
    } catch (error) {
      if (error.response?.status === 409 && /sku/i.test(error.response?.data?.message ?? '')) {
        setErrorMessage('That SKU is already in use. Choose a unique SKU.');
      } else {
        setErrorMessage(error.response?.data?.message ?? error.message ?? 'Could not save this product.');
      }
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
        aria-labelledby="product-form-title"
        aria-modal="true"
        className="my-auto w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/40"
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
              <PackagePlus aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white" id="product-form-title">
                {isEditing ? 'Edit product' : 'Add product'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {isEditing ? 'Update product details. Manage stock separately.' : 'Add a product to your inventory.'}
              </p>
            </div>
          </div>
          <button
            aria-label="Close product form"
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
            <div className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Product name <span className="text-rose-300">*</span></span>
              <input autoComplete="off" className={fieldClass} maxLength={120} name="productName" onChange={updateField} required value={form.productName} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-300">SKU <span className="text-rose-300">*</span></span>
              <input autoComplete="off" className={`${fieldClass} uppercase`} maxLength={64} name="sku" onChange={updateField} required value={form.sku} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Category <span className="text-rose-300">*</span></span>
              <input autoComplete="off" className={fieldClass} maxLength={100} name="category" onChange={updateField} required value={form.category} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Price (INR) <span className="text-rose-300">*</span></span>
              <input className={fieldClass} min="0.01" name="price" onChange={updateField} required step="0.01" type="number" value={form.price} />
            </label>
            {!isEditing && (
              <label className="block">
                <span className="text-xs font-medium text-slate-300">Initial quantity <span className="text-rose-300">*</span></span>
                <input className={fieldClass} min="0" name="quantity" onChange={updateField} required step="1" type="number" value={form.quantity} />
              </label>
            )}
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Low-stock threshold</span>
              <input className={fieldClass} min="0" name="lowStockThreshold" onChange={updateField} step="1" type="number" value={form.lowStockThreshold} />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Description</span>
            <textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={1000} name="description" onChange={updateField} rows="3" value={form.description} />
          </label>

          <footer className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
            <button
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Save aria-hidden="true" size={16} />}
              {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add product'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default ProductFormModal;
