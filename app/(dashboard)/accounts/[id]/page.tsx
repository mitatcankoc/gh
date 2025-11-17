'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AccountDetailCard from '@/components/accounts/AccountDetailCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/contexts/ToastContext';
import Button from '@/components/ui/Button';

interface Account {
  account_id: string;
  platform: string;
  game_name: string;
  email: string;
  website: string | null;
  notes: string | null;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  has_2fa?: boolean;
}

export default function AccountDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { error: showError } = useToast();
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAccount = async () => {
      try {
        const response = await fetch(`/api/accounts/${params.id}`);

        if (!response.ok) {
          if (response.status === 404) {
            showError('Hesap bulunamadı');
            router.push('/');
            return;
          }
          throw new Error('Failed to fetch account');
        }

        const data = await response.json();
        setAccount(data.account);
      } catch (error) {
        console.error('Error fetching account:', error);
        showError('Hesap yüklenirken bir hata oluştu');
      } finally {
        setIsLoading(false);
      }
    };

    if (params.id) {
      fetchAccount();
    }
  }, [params.id, router, showError]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" text="Hesap yükleniyor..." />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold text-gray-900">Hesap bulunamadı</h2>
          <p className="mb-4 text-gray-600">Aradığınız hesap mevcut değil.</p>
          <Button variant="primary" onClick={() => router.push('/')}>
            Ana sayfaya dön
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push('/')}
        className="flex items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-900"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Geri dön
      </button>

      <AccountDetailCard account={account} />
    </div>
  );
}

