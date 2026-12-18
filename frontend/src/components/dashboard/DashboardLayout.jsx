import { useState } from 'react';
import {
  Archive,
  Boxes,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  X
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Products', icon: Package, path: '/products' },
  { label: 'Orders', icon: ShoppingCart, path: '/orders' },
  { label: 'Inventory', icon: Archive, comingSoon: true }
];

function UserAvatar({ name }) {
  const initial = name?.trim().charAt(0).toUpperCase() || 'U';

  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cyan-300/15 text-sm font-semibold text-cyan-200">
      {initial}
    </span>
  );
}

function DashboardLayout({ children, pageTitle = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {mobileOpen && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
          type="button"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-200 md:w-20 md:translate-x-0 xl:w-64 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5 md:justify-center md:px-0 xl:justify-start xl:px-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cyan-300 text-slate-950">
            <Boxes aria-hidden="true" size={20} />
          </span>
          <span className="min-w-0 md:hidden xl:block">
            <span className="block truncate text-sm font-semibold text-white">Smart Inventory</span>
            <span className="mt-0.5 block text-[11px] text-slate-500">Workspace</span>
          </span>
          <button
            aria-label="Close navigation menu"
            className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden"
            onClick={() => setMobileOpen(false)}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 md:hidden xl:block">
            Workspace
          </p>
          {navigation.map(({ label, icon: Icon, path, comingSoon }) => (
            path ? (
              <NavLink
                className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium md:justify-center xl:justify-start ${
                  isActive ? 'bg-cyan-300/10 text-cyan-200' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
                key={label}
                onClick={() => setMobileOpen(false)}
                title={label}
                to={path}
              >
                <Icon aria-hidden="true" className="shrink-0" size={18} />
                <span className="md:hidden xl:inline">{label}</span>
              </NavLink>
            ) : (
              <button
                aria-disabled="true"
                className="flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-500 opacity-75 md:justify-center xl:justify-start"
                disabled
                key={label}
                title={`${label} — coming soon`}
                type="button"
              >
                <Icon aria-hidden="true" className="shrink-0" size={18} />
                <span className="flex flex-1 items-center justify-between md:hidden xl:flex">
                  {label}
                  {comingSoon && (
                    <span className="rounded-md border border-slate-700 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">
                      Soon
                    </span>
                  )}
                </span>
              </button>
            )
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2 md:justify-center md:px-0 xl:justify-start xl:px-2">
            <UserAvatar name={user?.name} />
            <div className="min-w-0 md:hidden xl:block">
              <p className="truncate text-xs font-medium text-slate-200">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-h-screen md:pl-20 xl:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 md:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              type="button"
            >
              <Menu aria-hidden="true" size={20} />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-slate-500 sm:inline">Workspace</span>
              <span className="hidden text-slate-700 sm:inline">/</span>
              <span className="font-medium text-slate-200">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-40 truncate text-xs font-medium text-slate-200">{user?.name}</p>
              <p className="max-w-40 truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
            <UserAvatar name={user?.name} />
            <button
              aria-label="Sign out"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:bg-slate-900 hover:text-white sm:px-3"
              onClick={handleLogout}
              type="button"
            >
              <LogOut aria-hidden="true" size={16} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
