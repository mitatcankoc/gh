'use client';

import { ReactNode } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4">
          <div className="w-full max-w-md">
            {children}
          </div>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
