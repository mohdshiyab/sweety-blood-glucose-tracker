import { NavLink } from 'react-router-dom';
import { BarChart3, ClipboardList, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandMark } from './BrandMark.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/readings', label: 'Readings', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const initial = (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] text-[#14211E]">
      <header className="sticky top-0 z-30 border-b border-[#E5E8E4] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <NavLink to="/" aria-label="Sweety home">
              <BrandMark />
            </NavLink>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EAF5F3] text-[#0F766E]'
                        : 'text-[#556560] hover:bg-[#F1F3F0] hover:text-[#14211E]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 pr-1">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF5F3] text-xs font-semibold text-[#0F766E]"
                aria-hidden="true"
              >
                {initial}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium text-[#14211E]">{user?.name}</p>
                <p className="text-xs text-[#556560]">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E8E4] bg-white px-3 py-1.5 text-sm font-medium text-[#556560] transition-colors hover:bg-[#F1F3F0] hover:text-[#14211E] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        <nav
          className="flex md:hidden items-center justify-around border-t border-[#E5E8E4] bg-white px-2 py-1.5"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors ${
                  isActive ? 'bg-[#EAF5F3] text-[#0F766E]' : 'text-[#556560]'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="border-t border-[#E5E8E4] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-[#556560] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Sweety — Personal blood glucose log.</p>
          <p>Reference ranges are informational only; always follow your doctor&apos;s guidance.</p>
        </div>
      </footer>
    </div>
  );
}
