'use client';

import { useEffect } from 'react';
import Button from '@/components/ui/Button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
        <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-red-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Bir Hata Oluştu
        </h2>

        <p className="text-gray-600 mb-6">
          Üzgünüz, bir şeyler ters gitti. Lütfen tekrar deneyin.
        </p>

        {error.message && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-6">
            <p className="text-sm text-red-800 font-mono">
              {error.message}
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <Button
            variant="primary"
            onClick={reset}
            className="flex-1"
          >
            Tekrar Dene
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/'}
            className="flex-1"
          >
            Ana Sayfaya Dön
          </Button>
        </div>

        {error.digest && (
          <p className="mt-4 text-xs text-gray-500">
            Hata Kodu: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
