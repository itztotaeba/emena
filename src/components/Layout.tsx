import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getCurrentUsername } from '../helpers/userUtils';
import {
  LayoutDashboard,
  Wallet,
  PiggyBank,
  ListChecks,
  Users,
  Gift,
  Store,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'overview' },
  { to: '/budget', label: 'Anggaran', icon: Wallet, group: 'finance' },
  { to: '/savings', label: 'Tabungan', icon: PiggyBank, group: 'finance' },
  { to: '/timeline', label: 'Timeline', icon: ListChecks, group: 'planning' },
  { to: '/guests', label: 'Tamu', icon: Users, group: 'planning' },
  { to: '/seserahan', label: 'Seserahan', icon: Gift, group: 'planning' },
  { to: '/vendors', label: 'Vendor', icon: Store, group: 'planning' },
];

function BrandEmblem() {
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-tint via-neutral-200 to-accent-tint border border-neutral-300 shadow-xs">
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="h-5 w-5 text-primary"
        aria-hidden="true"
      >
        <circle cx="11.5" cy="14.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="16.5" cy="14.5" r="5.5" stroke="#C89646" strokeWidth="1.6" />
        <path
          d="M14 6.2L15.1 8.3L17.4 8.6L15.7 10.2L16.1 12.5L14 11.4L11.9 12.5L12.3 10.2L10.6 8.6L12.9 8.3L14 6.2Z"
          fill="#C89646"
          fillOpacity="0.9"
        />
      </svg>
    </div>
  );
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const username = getCurrentUsername(user?.email);
  const initials = username ? username.slice(0, 2).toUpperCase() : 'WP';

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const overviewItems = navItems.filter((i) => i.group === 'overview');
  const financeItems = navItems.filter((i) => i.group === 'finance');
  const planningItems = navItems.filter((i) => i.group === 'planning');

  const renderNavLink = (item: (typeof navItems)[number]) => (
    <NavLink
      key={item.to}
      to={item.to}
      onClick={() => setSidebarOpen(false)}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
          isActive
            ? 'bg-primary-tint text-primary-dark border border-primary-border shadow-[0_1px_2px_rgba(30,71,44,0.06)]'
            : 'text-ink-muted border border-transparent hover:bg-neutral-200 hover:text-neutral-800'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <item.icon
            size={18}
            strokeWidth={isActive ? 2 : 1.75}
            className={
              isActive
                ? 'text-primary shrink-0'
                : 'text-ink-subtle group-hover:text-neutral-800 shrink-0 transition-colors'
            }
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
          {isActive && (
            <span
              className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-800 flex relative">
      {/* Subtle minimalist ambient backdrop */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        aria-hidden="true"
      >
        <div className="absolute -top-24 right-[-8%] h-96 w-96 rounded-full bg-primary-tint/50 blur-3xl" />
        <div className="absolute top-1/3 left-[15%] h-80 w-80 rounded-full bg-neutral-200/80 blur-3xl" />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-neutral-800/35 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Navigasi utama"
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-50 h-screen w-68 bg-neutral-100/95 backdrop-blur-md border-r border-neutral-300 flex flex-col transform transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-neutral-300/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandEmblem />
            <div className="min-w-0">
              <p className="font-editorial text-lg font-semibold text-neutral-800 leading-tight truncate">
                Wedding Planner
              </p>
              <p className="text-[11px] uppercase tracking-[0.14em] text-accent-ink font-semibold mt-0.5 flex items-center gap-1">
                <Sparkles size={10} className="text-accent" aria-hidden="true" />
                Atelier Kita
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:bg-neutral-200 hover:text-neutral-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 space-y-5 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Ringkasan
            </p>
            {overviewItems.map(renderNavLink)}
          </div>

          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Keuangan
            </p>
            {financeItems.map(renderNavLink)}
          </div>

          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Persiapan
            </p>
            {planningItems.map(renderNavLink)}
          </div>
        </nav>

        <div className="p-3.5 border-t border-neutral-300/70 space-y-2 bg-neutral-200/60">
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-neutral-100 border border-neutral-300">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-neutral-800 truncate capitalize">
                {username}
              </p>
              <p className="text-[11px] text-ink-subtle truncate">
                {user?.email || 'Pasangan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:bg-danger-tint hover:text-danger-ink transition-colors w-full"
          >
            <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 bg-neutral-200/45">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-neutral-100/95 backdrop-blur-md border-b border-neutral-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 rounded-xl bg-neutral-100 border border-neutral-300 text-neutral-800 hover:bg-neutral-200 transition-colors"
            >
              <Menu size={18} />
            </button>
            <span className="font-editorial text-base font-semibold text-neutral-800 truncate">
              Wedding Planner
            </span>
          </div>
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:p-10 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
