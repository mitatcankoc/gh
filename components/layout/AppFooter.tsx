'use client';

import { usePathname } from 'next/navigation';

const DASHBOARD_ROOTS = ['/', '/referral-codes', '/admin', '/statistics', '/accounts'];

export default function AppFooter() {
  const pathname = usePathname();

  const isDashboardRoute = DASHBOARD_ROOTS.some(
    (root) => pathname === root || pathname.startsWith(root + '/'),
  );

  if (isDashboardRoute) {
    return null;
  }

  return (
    <footer className="border-t border-gray-200 bg-white/80 px-4 py-3 text-center text-[11px] text-gray-500">
      <a
        href="https://www.r10.net/profil/211154-velour.html"
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-2 hover:text-gray-700 hover:underline"
      >
        Bu sistem velour tarafından yapılmıştır
      </a>
    </footer>
  );
}

