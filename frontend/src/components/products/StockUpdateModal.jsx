import { useState } from 'react';
import { LoaderCircle, Boxes, X } from 'lucide-react';
import api from '../../services/api.js';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-300/10';

function StockUpdateModal({ product, onClose, onUpdated }) {
  const [quantity, setQuantity] = useState(String(product.quantity));
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const newQuantity = Number(quantity);
    if (!quantity.trim() || !Number.isSafeInteger(newQuantity) || newQuantity < 0) {
      setErrorMessage('Quantity must be a non-negative integer.');
      return;
    }

    setIsSaving(true);
    setErrorMessage('');
    try {
      const { data } = await api.patch(`/products/${product._id}/stock`, { quantity: newQuantity });
      if (!data?.product) {
        throw new Error('The server returned an unexpected product response.');
      }
      onUpdated(data.product);
      onClose();
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? error.message ?? 'Could not update stock.');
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
      <section aria-labelledby="stock-form-title" aria-modal="true" className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/40" role="dialog">
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-300/10 text-blue-200">
              <Boxes aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white" id="stock-form-title">Update stock</h2>
              <p className="mt-1 max-w-xs truncate text-xs text-slate-400">{product.productName} · {product.sku}</p>
            </div>
          </div>
          <button aria-label="Close stock form" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" disabled={isSaving} onClick={onClose} type="button">
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <form className="space-y-5 p-5" noValidate onSubmit={submit}>
          {errorMessage && <div className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">{errorMessage}</div>}
          <label className="block">
            <span className="text-xs font-medium text-slate-300">New available quantity</span>
            <input autoFocus className={fieldClass} min="0" onChange={(event) => { setQuantity(event.target.value); setErrorMessage(''); }} required step="1" type="number" value={quantity} />
            <span className="mt-2 block text-xs text-slate-500">Enter the new stock total; this is not a quantity adjustment.</span>
          </label>
          <footer className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:justify-end">
            <button className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800" disabled={isSaving} onClick={onClose} type="button">Cancel</button>
            <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60" disabled={isSaving} type="submit">
              {isSaving && <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />}
              {isSaving ? 'Saving...' : 'Update stock'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default StockUpdateModal;
