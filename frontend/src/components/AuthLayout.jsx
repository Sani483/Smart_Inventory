import { Boxes, Check } from 'lucide-react';

function AuthLayout({ title, description, children, footer }) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r border-white/10 bg-slate-900 px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -left-36 top-24 size-96 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute -right-36 bottom-10 size-96 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-cyan-300 text-slate-950">
            <Boxes aria-hidden="true" size={23} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-white">Smart Inventory</p>
            <p className="text-xs text-slate-400">Inventory &amp; order management</p>
          </div>
        </div>

        <div className="relative max-w-lg py-16">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
            Clarity for every stock movement
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
            Keep your inventory and orders moving together.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-400">
            A single place to understand stock levels, keep products organized, and stay on top of orders.
          </p>

          <div className="mt-10 space-y-4">
            {['Inventory visibility', 'Order tracking', 'Low-stock awareness'].map((feature) => (
              <div className="flex items-center gap-3 text-sm text-slate-300" key={feature}>
                <span className="flex size-6 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-300">
                  <Check aria-hidden="true" size={14} />
                </span>
                {feature}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">Smart Inventory &amp; Order Management System</p>
      </aside>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-300 text-slate-950">
              <Boxes aria-hidden="true" size={21} />
            </div>
            <span className="text-sm font-semibold text-white">Smart Inventory</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-semibold tracking-tight text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          </div>

          {children}
          <div className="mt-7 text-center text-sm text-slate-400">{footer}</div>
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;
