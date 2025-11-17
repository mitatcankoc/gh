'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const [referralCode, setReferralCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!referralCode.trim()) {
      showError('Lütfen geçerli bir referans kodu girin');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/referral-codes/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: referralCode.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 404) {
          showError('Referans kodu bulunamadı');
        } else if (data.error?.includes('used')) {
          showError('Bu kod zaten kullanılmış');
        } else if (data.error?.includes('expired')) {
          showError('Bu kodun süresi dolmuş');
        } else {
          showError(data.error || 'Geçersiz referans kodu');
        }
        return;
      }

      showSuccess('Kod doğrulandı! Hesap bilgilerine yönlendiriliyorsunuz...');

      if (data.assignmentId && data.accountId) {
        const has2FA = Boolean(data.account?.authenticator_code);

        setTimeout(() => {
          if (has2FA) {
            router.push(
              `/accounts/${data.accountId}/get-code?assignment=${data.assignmentId}`,
            );
          } else {
            router.push(`/accounts/${data.accountId}`);
          }
        }, 1500);
      } else {
        showError('Geçersiz yanıt: hesap bilgisi bulunamadı');
      }
    } catch (error) {
      console.error('Verification error:', error);
      showError('Bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-16 px-4">
      <div className="w-full rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <span className="text-2xl">🔑</span>
          </div>
          <h1 className="text-xl font-semibold text-gray-900">
            Referans kodu doğrulama
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Hesap bilgilerine erişmek için kodunuzu girin.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Referans kodu
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="XXXXXXXX"
              maxLength={8}
              className="w-full rounded-md border border-gray-300 px-4 py-3 text-center text-lg font-mono tracking-[0.4em] uppercase focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isLoading}
            />
            <p className="mt-2 text-center text-xs text-gray-500">
              8 karakterli referans kodunuzu girin.
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700"
            disabled={isLoading}
          >
            {isLoading ? 'Doğrulanıyor...' : 'Doğrula ve devam et'}
          </Button>
        </form>

        {/* Helper text */}
        <div className="mt-6 border-t border-gray-100 pt-6 text-sm text-gray-600">
          <div className="flex items-start gap-3">
            <span className="text-xl">💡</span>
            <p>
              Referans kodunuz size e-posta veya başka bir kanal ile
              gönderilmiş olmalıdır. Kodu bulamıyorsanız lütfen destek ekibiyle
              iletişime geçin.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-[11px] text-gray-500">
        <a
          href="https://www.r10.net/profil/211154-velour.html"
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-2 hover:text-gray-700 hover:underline"
        >
          Bu sistem velour tarafından yapılmıştır
        </a>
      </p>
    </div>
  );
}
