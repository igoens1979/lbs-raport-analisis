import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, ClipboardList, FileSpreadsheet, FileText, LayoutDashboard, LogOut, Menu, Truck, Upload, Wallet, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { CATEGORY_LABELS } from '../../types/report.types';
import type { ReportCategory } from '../../types/report.types';
import { useAuth } from '../../features/auth/AuthContext';
import { cn } from '../../lib/cn';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/crm', label: 'Analisa CRM', icon: ClipboardList },
  { to: '/reports', label: 'Daftar laporan', icon: FileText },
  { to: '/upload', label: 'Unggah Excel', icon: Upload },
];

const MODULE_NAV: Array<NavItem & { category: ReportCategory }> = [
  { to: '/reports?category=SURAT_JALAN', label: CATEGORY_LABELS.SURAT_JALAN, icon: Truck, category: 'SURAT_JALAN' },
  { to: '/reports?category=OMZET', label: CATEGORY_LABELS.OMZET, icon: BarChart3, category: 'OMZET' },
  { to: '/reports?category=INVOICE', label: CATEGORY_LABELS.INVOICE, icon: FileSpreadsheet, category: 'INVOICE' },
  { to: '/reports?category=KEUANGAN', label: CATEGORY_LABELS.KEUANGAN, icon: Wallet, category: 'KEUANGAN' },
];

function BrandMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 8h12M6 12h8M6 16h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
      <rect x="16" y="14" width="2" height="4" fill="currentColor" />
    </svg>
  );
}

function NavGroup({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const location = useLocation();
  const current = `${location.pathname}${location.search}`;

  const isActive = (item: NavItem): boolean => {
    if (item.to.includes('?')) return current === item.to;
    if (item.end) return location.pathname === item.to;
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  return (
    <nav className="space-y-1" aria-label="Navigasi utama">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          aria-current={isActive(item) ? 'page' : undefined}
          className={cn(
            'flex h-8 items-center gap-2.5 rounded-control px-2.5 text-[14px] transition-colors',
            isActive(item) ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink',
          )}
        >
          <item.icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line px-4 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2.5">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold leading-5">LBS Raport Analisis</p>
            <p className="truncate text-[12px] text-muted">Workspace Operasional</p>
          </div>
        </div>

        <div className="mt-10">
          <NavGroup items={PRIMARY_NAV} />
        </div>

        <div className="mt-9">
          <p className="px-2.5 pb-3 text-[12px] text-muted">Modul laporan</p>
          <NavGroup items={MODULE_NAV} />
        </div>

        <div className="mt-auto flex items-center gap-2 border-t border-line pt-4">
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-[12px] text-ink">{user?.email ?? 'Pengguna'}</p>
            <p className="truncate text-[12px] text-muted">Akun aktif</p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-raised hover:text-ink"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </aside>

      <div className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-line bg-ground px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-raised hover:text-ink"
          aria-label="Buka menu"
        >
          <Menu size={20} strokeWidth={1.5} />
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark />
          <span className="truncate text-[14px] font-semibold">LBS Raport Analisis</span>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-ground px-4 py-4 lg:hidden">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrandMark />
              <span className="text-[14px] font-semibold">LBS Raport Analisis</span>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-raised hover:text-ink"
              aria-label="Tutup menu"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>
          <NavGroup items={PRIMARY_NAV} onNavigate={() => setMenuOpen(false)} />
          <p className="mb-3 mt-8 text-[12px] text-muted">Modul laporan</p>
          <NavGroup items={MODULE_NAV} onNavigate={() => setMenuOpen(false)} />
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-10 flex h-10 items-center gap-2 px-2.5 text-[14px] text-muted"
          >
            <LogOut size={16} strokeWidth={1.5} />
            Keluar
          </button>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
