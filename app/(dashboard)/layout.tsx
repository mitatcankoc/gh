'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

type NavItem = {
  href: string;
  label: string;
  badge?: string;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

type SidebarProps = {
  sections: NavSection[];
  activePath: string;
};

function decodeBase64(value: string): string {
  if (typeof window === 'undefined') {
    return Buffer.from(value, 'base64').toString('utf8');
  }

  try {
    const binary = window.atob(value);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return value;
  }
}

function Sidebar({ sections, activePath }: SidebarProps) {
  const isActive = (href: string) => {
    if (href === '/') {
      return activePath === '/';
    }
    return activePath.startsWith(href);
  };

  const profileUrlBase64 =
    'aHR0cHM6Ly93d3cucjEwLm5ldC9wcm9maWwvMjExMTU0LXZlbG91ci5odG1s';
  const creditTextBase64 =
    'QnUgc2lzdGVtIHZlbG91ciB0YXJhZsSxbmRhbiB5YXDEsWxtxLHFn3TEsXI=';

  const profileUrl = decodeBase64(profileUrlBase64);
  const creditText = decodeBase64(creditTextBase64);

  return (
    <aside className="flex h-full w-72 flex-col bg-black text-white shadow-xl">
      <div className="flex h-16 items-center border-b border-white/5 px-6">
        <div>
          <div className="text-sm font-semibold tracking-wide">
            GPT Hesap Yönetimi
          </div>
          <div className="text-xs text-white/50">Dashboard</div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-white/40">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white/10 text-indigo-300'
                        : 'text-gray-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-md border text-xs ${
                          active
                            ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                            : 'border-white/10 bg-white/5 text-gray-300'
                        }`}
                      >
                        {item.label.charAt(0)}
                      </span>
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/5 px-4 py-3 text-xs text-white/50">
        <div className="flex items-center justify-between">
          <span>Sürüm</span>
          <span className="font-mono text-[11px] text-white/70">v0.1.0</span>
        </div>
        <div className="mt-1">
          <Link
            href={profileUrl}
            target="_blank"
            className="text-[10px] text-white/60 underline-offset-2 hover:text-white hover:underline"
          >
            {creditText}
          </Link>
        </div>
      </div>
    </aside>
  );
}

function DashboardLayoutContent({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const isVerifyPage = pathname.startsWith('/verify');
  const isGetCodePage = pathname.includes('/get-code');

  const mainSection: NavSection = {
    title: 'Main',
    items: [{ href: '/', label: 'Dashboard', badge: 'LIVE' }],
  };

  const appSection: NavSection = {
    title: 'App',
    items: [
      { href: '/', label: 'Hesaplar' },
      { href: '/referral-codes', label: 'Referans Kodları' },
    ],
  };

  const adminSection: NavSection = {
    title: 'Admin',
    items: [
      { href: '/admin/accounts', label: 'Hesap Yönetimi' },
      { href: '/referral-codes/new', label: 'Yeni Kod Oluştur' },
      { href: '/statistics', label: 'İstatistikler' },
      { href: '/admin/settings', label: 'Ayarlar' },
    ],
  };

  const sidebarSections: NavSection[] = isAdmin
    ? [mainSection, appSection, adminSection]
    : [mainSection, appSection];

  if (isVerifyPage || isGetCodePage) {
    return (
      <div className="min-h-screen bg-[#F8F9FA]">
        <main>{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="flex min-h-screen">
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
          <Sidebar sections={sidebarSections} activePath={pathname} />
        </div>

        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="relative flex w-72 flex-1">
              <Sidebar sections={sidebarSections} activePath={pathname} />
            </div>
            <div
              className="flex-1 bg-black/40"
              onClick={() => setMobileSidebarOpen(false)}
            />
          </div>
        )}

        <div className="flex flex-1 flex-col lg:ml-72">
          <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/80 backdrop-blur">
            <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:hidden"
                  onClick={() => setMobileSidebarOpen(true)}
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </button>

                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Dashboard
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    GPT Hesap Yönetimi
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((open) => !open)}
                    className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-sky-500 text-xs font-semibold text-white">
                      {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <span className="hidden max-w-[140px] truncate sm:inline-block">
                      {user?.email}
                    </span>
                    <svg
                      className="h-3 w-3 text-gray-500"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M6 9l6 6 6-6"
                      />
                    </svg>
                  </button>

                  {profileMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setProfileMenuOpen(false)}
                      />
                      <div className="absolute right-0 z-20 mt-2 w-56 rounded-md border border-gray-100 bg-white py-2 shadow-lg">
                        <div className="border-b border-gray-100 px-4 pb-3 pt-2">
                          <p className="text-xs text-gray-500">Rol</p>
                          <p className="text-sm font-medium text-gray-900">
                            {isAdmin ? 'Admin' : 'Kullanıcı'}
                          </p>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              router.push('/admin/settings');
                            }}
                            className="flex w-full items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          >
                            Ayarlar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          Çıkış Yap
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardLayoutContent>{children}</DashboardLayoutContent>;
}

