import { useState } from 'react';
import { AlertTriangle, LoaderCircle, Trash2, X } from 'lucide-react';
import api from '../../services/api.js';

function DeleteProductDialog({ product, onClose, onDeleted }) {
  const [errorMessage, setErrorMessage] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    setIsDeleting(true);
    setErrorMessage('');
    try {
      await api.delete(`/products/${product._id}`);
      onDeleted(product);
      onClose();
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? error.message ?? 'Could not delete this product.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onClose();
      }}
    >
      <section aria-labelledby="delete-product-title" aria-modal="true" className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl shadow-black/40 sm:p-6" role="alertdialog">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-300/10 text-rose-200">
            <AlertTriangle aria-hidden="true" size={21} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-white" id="delete-product-title">Delete product?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              This will delete <span className="font-medium text-slate-200">{product.productName}</span>. Products referenced by an order cannot be deleted.
            </p>
          </div>
          <button aria-label="Close delete confirmation" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white" disabled={isDeleting} onClick={onClose} type="button">
            <X aria-hidden="true" size={17} />
          </button>
        </div>

        {errorMessage && <div className="mt-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">{errorMessage}</div>}

        <footer className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800" disabled={isDeleting} onClick={onClose} type="button">Keep product</button>
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-rose-300 disabled:cursor-not-allowed disabled:opacity-60" disabled={isDeleting} onClick={confirmDelete} type="button">
            {isDeleting ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Trash2 aria-hidden="true" size={16} />}
            {isDeleting ? 'Deleting...' : 'Delete product'}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default DeleteProductDialog;
