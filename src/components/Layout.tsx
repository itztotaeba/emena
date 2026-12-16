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
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FDF4F5] via-[#FAF2EA] to-[#F4E6D8] border border-[#E8DEC8] shadow-xs">
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="h-5 w-5 text-[#9E525E]"
        aria-hidden="true"
      >
        <circle cx="11.5" cy="14.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="16.5" cy="14.5" r="5.5" stroke="#A6824B" strokeWidth="1.6" />
        <path
          d="M14 6.2L15.1 8.3L17.4 8.6L15.7 10.2L16.1 12.5L14 11.4L11.9 12.5L12.3 10.2L10.6 8.6L12.9 8.3L14 6.2Z"
          fill="#A6824B"
          fillOpacity="0.85"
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
            ? 'bg-[#FDF4F5] text-[#7F3D48] border border-[#F2D7DC] shadow-[0_1px_2px_rgba(158,82,94,0.06)]'
            : 'text-[#665E57] border border-transparent hover:bg-[#F7F3EE] hover:text-[#241F1C]'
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
                ? 'text-[#9E525E] shrink-0'
                : 'text-[#8C8178] group-hover:text-[#574F49] shrink-0 transition-colors'
            }
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
          {isActive && (
            <span
              className="ml-auto h-1.5 w-1.5 rounded-full bg-[#9E525E]"
              aria-hidden="true"
            />
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#241F1C] flex relative">
      {/* Subtle ambient editorial backdrop */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        aria-hidden="true"
      >
        <div className="absolute -top-24 right-[-8%] h-96 w-96 rounded-full bg-[#F6E2E5]/35 blur-3xl" />
        <div className="absolute top-1/3 left-[15%] h-80 w-80 rounded-full bg-[#F7F1E5]/60 blur-3xl" />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#241F1C]/35 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Navigasi utama"
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-50 h-screen w-68 bg-white/95 backdrop-blur-md border-r border-[#EAE3DA] flex flex-col transform transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-[#F1ECE4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandEmblem />
            <div className="min-w-0">
              <p className="font-editorial text-lg font-semibold text-[#241F1C] leading-tight truncate">
                Wedding Planner
              </p>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A6824B] font-medium mt-0.5 flex items-center gap-1">
                <Sparkles size={10} aria-hidden="true" />
                Atelier Kita
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-1.5 rounded-lg text-[#736A63] hover:bg-[#F4EFE8] hover:text-[#241F1C] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 space-y-5 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9C9187]">
              Ringkasan
            </p>
            {overviewItems.map(renderNavLink)}
          </div>

          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9C9187]">
              Keuangan
            </p>
            {financeItems.map(renderNavLink)}
          </div>

          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9C9187]">
              Persiapan
            </p>
            {planningItems.map(renderNavLink)}
          </div>
        </nav>

        <div className="p-3.5 border-t border-[#F1ECE4] space-y-2 bg-[#FCFBF9]">
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#EAE3DA]">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#9E525E] to-[#A6824B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#241F1C] truncate capitalize">
                {username}
              </p>
              <p className="text-[11px] text-[#8C8178] truncate">
                {user?.email || 'Pasangan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#736A63] hover:bg-[#FDF4F5] hover:text-[#7F3D48] transition-colors w-full"
          >
            <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#EAE3DA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 rounded-xl bg-white border border-[#EAE3DA] text-[#574F49] hover:bg-[#F4EFE8] transition-colors"
            >
              <Menu size={18} />
            </button>
            <span className="font-editorial text-base font-semibold text-[#241F1C] truncate">
              Wedding Planner
            </span>
          </div>
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#9E525E] to-[#A6824B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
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
