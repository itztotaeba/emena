import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  MoreHorizontal,
  X,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/budget', label: 'Anggaran', icon: Wallet },
  { to: '/savings', label: 'Tabungan', icon: PiggyBank },
  { to: '/timeline', label: 'Timeline', icon: ListChecks },
  { to: '/guests', label: 'Tamu', icon: Users },
  { to: '/seserahan', label: 'Seserahan', icon: Gift },
  { to: '/vendors', label: 'Vendor', icon: Store },
];

const mobilePrimaryRoutes = ['/dashboard', '/budget', '/timeline', '/guests', '/vendors'];
const mobileSecondaryRoutes = ['/savings', '/seserahan'];

function BrandEmblem() {
  return (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-tint via-neutral-100 to-accent-tint border border-white shadow-[0_4px_12px_rgba(30,71,44,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]">
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="h-4.5 w-4.5 text-primary"
        aria-hidden="true"
      >
        <circle cx="11.5" cy="14.5" r="5.2" stroke="currentColor" strokeWidth="1.65" />
        <circle cx="16.5" cy="14.5" r="5.2" stroke="#C89646" strokeWidth="1.65" />
        <path
          d="M14 6.2L15.1 8.3L17.4 8.6L15.7 10.2L16.1 12.5L14 11.4L11.9 12.5L12.3 10.2L10.6 8.6L12.9 8.3L14 6.2Z"
          fill="#C89646"
          fillOpacity="0.95"
        />
      </svg>
    </div>
  );
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const username = getCurrentUsername(user?.email);
  const initials = username ? username.slice(0, 2).toUpperCase() : 'WP';

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const isSecondaryActive = mobileSecondaryRoutes.includes(location.pathname);

  return (
    <div className="min-h-screen atelier-canvas text-neutral-800 relative flex flex-col">
      {/* SVG Optical Refraction Filter for decorative glass orbs */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="liquid-refraction" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Atmospheric Botanical Silk Backdrop Shapes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div
          className="absolute -top-32 left-[8%] h-[420px] w-[420px] rounded-full border border-primary-border/45 bg-primary-tint/35 blur-2xl"
        />
        <div
          className="absolute top-[18%] -right-24 h-[360px] w-[360px] rounded-full border border-accent-border/50 bg-accent-tint/40 blur-2xl"
        />
        <div
          className="absolute bottom-[-10%] left-[32%] h-[340px] w-[340px] rounded-full border border-secondary-border/40 bg-secondary-tint/35 blur-2xl"
        />
      </div>

      {/* Desktop Floating Liquid Glass Header Capsule */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3.5 pb-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          {/* Brand Pill */}
          <NavLink
            to="/dashboard"
            className="liquid-glass-dock rounded-full pl-2 pr-2 sm:pr-4 py-1.5 flex items-center gap-2.5 min-w-0 hover:brightness-[1.02] transition"
          >
            <BrandEmblem />
            <div className="hidden xs:block sm:block min-w-0 leading-none">
              <p className="font-editorial text-[15px] font-semibold text-neutral-800 tracking-tight whitespace-nowrap">
                Wedding Plan
              </p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-accent-ink font-semibold mt-0.5 whitespace-nowrap">
                Mergers and acquisitions
              </p>
            </div>
          </NavLink>

          {/* Center iOS 26 Segmented Glass Navigation Pill (Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-0.5 liquid-glass-dock rounded-full p-1.5"
          >
            {navItems.map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-primary-dark font-semibold'
                      : 'text-ink-muted hover:text-neutral-800'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full liquid-segment-active"
                      aria-hidden="true"
                    />
                  )}
                  <item.icon
                    size={15}
                    strokeWidth={isActive ? 2.1 : 1.75}
                    className={`relative z-10 ${isActive ? 'text-primary' : 'text-ink-subtle'}`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right User & Logout Capsule */}
          <div className="liquid-glass-dock rounded-full p-1.5 pl-2 flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 pr-1">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white text-[11px] font-semibold flex items-center justify-center shadow-xs">
                {initials}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-neutral-800 capitalize max-w-[110px] truncate">
                {username}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-danger-tint hover:text-danger-ink transition-colors"
            >
              <LogOut size={15} strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 sm:px-6 lg:px-8 pt-4 pb-28 lg:pb-12">
        <Outlet />
      </main>

      {/* Mobile Secondary Sheet ("Lainnya": Tabungan & Seserahan) */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-40 bg-neutral-800/25 backdrop-blur-[3px] lg:hidden"
            />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="fixed bottom-24 right-4 z-50 w-56 liquid-glass-sheet rounded-3xl p-2 lg:hidden"
            >
              <div className="flex items-center justify-between px-3 py-1.5 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  Menu Lainnya
                </span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1 rounded-full text-ink-subtle hover:text-neutral-800"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {navItems
                  .filter((i) => mobileSecondaryRoutes.includes(i.to))
                  .map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-primary-tint text-primary-dark border border-primary-border'
                            : 'text-neutral-800 hover:bg-white/70'
                        }`
                      }
                    >
                      <item.icon size={17} className="text-primary" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile iOS 26 Floating Bottom Liquid Glass Tab Dock */}
      <nav
        aria-label="Navigasi seluler"
        className="lg:hidden fixed bottom-4 inset-x-3 z-40 flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto liquid-glass-dock rounded-full p-1.5 flex items-center gap-1 max-w-md w-full justify-between">
          {navItems
            .filter((i) => mobilePrimaryRoutes.includes(i.to))
            .map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={`relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-full text-[10px] font-medium transition-colors ${
                    isActive ? 'text-primary-dark font-semibold' : 'text-ink-muted'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-dock-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full liquid-segment-active"
                      aria-hidden="true"
                    />
                  )}
                  <item.icon
                    size={17}
                    strokeWidth={isActive ? 2.1 : 1.75}
                    className={`relative z-10 ${isActive ? 'text-primary' : 'text-ink-subtle'}`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 mt-0.5 truncate max-w-full">{item.label}</span>
                </NavLink>
              );
            })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-label="Menu lainnya"
            className={`relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-full text-[10px] font-medium transition-colors ${
              isSecondaryActive || moreOpen ? 'text-primary-dark font-semibold' : 'text-ink-muted'
            }`}
          >
            {(isSecondaryActive || moreOpen) && (
              <span
                className="absolute inset-0 rounded-full liquid-segment-active"
                aria-hidden="true"
              />
            )}
            <MoreHorizontal
              size={17}
              className={`relative z-10 ${isSecondaryActive || moreOpen ? 'text-primary' : 'text-ink-subtle'}`}
              aria-hidden="true"
            />
            <span className="relative z-10 mt-0.5">Lainnya</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
