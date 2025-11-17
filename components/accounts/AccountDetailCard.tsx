'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';

interface AccountDetail {
  account_id: string;
  platform: string;
  email: string;
  website: string | null;
  notes: string | null;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  has_2fa?: boolean;
}

interface AccountDetailCardProps {
  account: AccountDetail;
  isVerified?: boolean;
}

export default function AccountDetailCard({
  account,
  isVerified = false,
}: AccountDetailCardProps) {
  const router = useRouter();
  const { error: showError } = useToast();
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false);
  const [credentials, setCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const getStatusBadge = () => {
    return account.status === 'active' ? (
      <span className="px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800">
        Aktif
      </span>
    ) : (
      <span className="px-3 py-1 text-sm font-medium rounded-full bg-gray-100 text-gray-800">
        Pasif
      </span>
    );
  };

  const getVerificationBadge = () => {
    return isVerified ? (
      <span className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 flex items-center gap-1">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clipRule="evenodd"
          />
        </svg>
        Doğrulanmış
      </span>
    ) : (
      <span className="px-3 py-1 text-sm font-medium rounded-full bg-yellow-100 text-yellow-800 flex items-center gap-1">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 9.293 8.707 7.293z"
            clipRule="evenodd"
          />
        </svg>
        Doğrulanmamış
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleContinue = () => {
    router.push(`/accounts/${account.account_id}/get-code`);
  };

  const handleShowCredentials = async () => {
    setIsLoadingCredentials(true);
    try {
      const response = await fetch(
        `/api/accounts/${account.account_id}/credentials`
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Hesap bilgileri alınamadı');
      }

      const data = await response.json();
      setCredentials({
        email: data.email,
        password: data.password,
      });
    } catch (error: any) {
      console.error('Error fetching account credentials:', error);
      showError(error?.message || 'Hesap bilgileri alınamadı');
    } finally {
      setIsLoadingCredentials(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Hesap Detayları</h2>
          <div className="flex gap-2">
            {getStatusBadge()}
            {getVerificationBadge()}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Account Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Platform
            </label>
            <p className="text-base font-semibold text-gray-900">
              {account.platform}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              E-posta
            </label>
            <p className="text-base font-semibold text-gray-900">
              {account.email}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Website
            </label>
            <p className="text-base font-semibold text-gray-900">
              {account.website || '-'}
            </p>
          </div>
        </div>

        {/* Notes */}
        {account.notes && (
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Notlar
            </label>
            <div className="bg-gray-50 rounded-md p-4 border border-gray-200">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {account.notes}
              </p>
            </div>
          </div>
        )}

        {/* Timestamps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-200">
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Oluşturulma Tarihi
            </label>
            <p className="text-sm text-gray-700">
              {formatDate(account.created_at)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              Son Güncellenme
            </label>
            <p className="text-sm text-gray-700">
              {formatDate(account.updated_at)}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 space-y-4">
          {account.status === 'inactive' ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <div className="flex items-start gap-3">
                <svg
                  className="w-5 h-5 text-yellow-600 mt-0.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-yellow-800">
                    Bu hesap şu anda pasif durumda
                  </p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Kod almak için hesabın aktif olması gerekmektedir.
                  </p>
                </div>
              </div>
            </div>
          ) : account.has_2fa === false ? (
            <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-4">
              <p className="text-sm text-gray-700">
                Bu hesap için 2FA yapılandırılmamış. Önce aşağıdaki hesap
                bilgileriyle giriş yapıp 2FA&apos;yı ayarlamanız gerekiyor.
              </p>
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={handleShowCredentials}
                isLoading={isLoadingCredentials}
              >
                Hesap Bilgilerini Göster
              </Button>
              {credentials && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">
                      E-posta
                    </label>
                    <p className="text-sm font-mono break-all text-gray-900 bg-white border border-gray-200 rounded-md px-3 py-2">
                      {credentials.email}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">
                      Şifre
                    </label>
                    <p className="text-sm font-mono break-all text-gray-900 bg-white border border-gray-200 rounded-md px-3 py-2">
                      {credentials.password}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleContinue}
            >
              2FA Kodu Al
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
