'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import Select from '@/components/ui/Select';

interface FormState {
  accountId: string;
  accountGameName: string;
  codeCount: number;
  expiryDate: string;
}

export default function NewReferralCodePage() {
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<FormState>({
    accountId: '',
    accountGameName: '',
    codeCount: 1,
    expiryDate: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!formData.accountId) {
        showError('Lütfen bir hesap seçin');
        return;
      }

      const gameName = formData.accountGameName || 'ChatGPT';
      const count = Number.isFinite(formData.codeCount)
        ? Math.max(1, Math.floor(formData.codeCount))
        : 1;

      const generatedCodes: string[] = [];

      for (let i = 0; i < count; i++) {
        // 1. Referans kodunu oluştur
        const codeResponse = await fetch('/api/referral-codes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: gameName,
            max_uses: 1,
            expiry_date: formData.expiryDate || undefined,
          }),
        });

        if (!codeResponse.ok) {
          const errorBody = await codeResponse.json().catch(() => null);
          console.error('API Error:', errorBody);
          const errorMsg =
            errorBody?.details
              ? `Validation error: ${JSON.stringify(errorBody.details)}`
              : errorBody?.error || 'Kod oluşturulamadı';
          throw new Error(errorMsg);
        }

        const { code: newCode } = await codeResponse.json();
        generatedCodes.push(newCode.code);

        // 2. Hesapla ilişkilendirecek assignment oluştur
        const assignmentResponse = await fetch('/api/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code_id: newCode.code_id,
            account_id: formData.accountId,
          }),
        });

        if (!assignmentResponse.ok) {
          console.error('Assignment oluşturulamadı');
        }
      }

      if (generatedCodes.length > 0) {
        const content = generatedCodes.join('\n');
        const blob = new Blob([content], {
          type: 'text/plain;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `referral-codes-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      showSuccess(
        `${generatedCodes.length} adet referans kodu başarıyla oluşturuldu!`,
      );
      router.push('/referral-codes');
    } catch (error: any) {
      console.error('Error creating referral code:', error);
      showError(error.message || 'Bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            ← Geri Dön
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            Yeni Referans Kodları Oluştur
          </h1>
          <p className="mt-1 text-gray-600">
            Seçtiğiniz hesap için birden fazla referans kodu oluşturun ve
            oluşturulan kodları .txt dosyası olarak indirin.
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-md">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account Selection */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Hesap Seçimi <span className="text-red-500">*</span>
              </label>
              <AccountSelector
                value={formData.accountId}
                onChange={(accountId, gameName) =>
                  setFormData((prev) => ({
                    ...prev,
                    accountId,
                    accountGameName: gameName,
                  }))
                }
              />
              <p className="mt-1 text-sm text-gray-500">
                Bu kodları kullanacak hesabı seçin.
              </p>
            </div>

            {/* Code count */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Oluşturulacak Kod Sayısı{' '}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={formData.codeCount}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    codeCount: parseInt(e.target.value || '1', 10),
                  }))
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Bu hesap için kaç adet benzersiz kod üretilecek?
              </p>
            </div>

            {/* Expiry Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Son Kullanma Tarihi (Opsiyonel)
              </label>
              <input
                type="datetime-local"
                value={formData.expiryDate}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    expiryDate: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-sm text-gray-500">
                Boş bırakılırsa kodlar süresiz olacaktır.
              </p>
            </div>

            {/* Info Box */}
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <span className="text-2xl">ℹ️</span>
                <div className="text-sm text-blue-800">
                  <p className="mb-1 font-medium">Otomatik Kod Oluşturma</p>
                  <p>
                    Sistem, her biri 8 karakterli benzersiz kodlar üretecek ve
                    oluşturulan kodları bir metin dosyası olarak
                    indirebileceksiniz.
                  </p>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => router.back()}
                disabled={isLoading}
                className="flex-1"
              >
                İptal
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? 'Oluşturuluyor...' : 'Kodları Oluştur'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Account Selector Component
interface AccountSelectorProps {
  value: string;
  onChange: (accountId: string, gameName: string) => void;
}

interface AccountOption {
  account_id: string;
  platform: string;
  game_name: string;
  email: string;
}

function AccountSelector({ value, onChange }: AccountSelectorProps) {
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    fetch('/api/accounts?limit=100&status=active')
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        setAccounts(data.accounts || []);
        setIsLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const options = [
    { value: '', label: 'Hesap Seçin' },
    ...accounts.map((account) => ({
      value: account.account_id,
      label: `${account.game_name} - ${account.email} (${account.platform})`,
    })),
  ];

  if (isLoading) {
    return (
      <Select
        value=""
        onChange={() => {}}
        options={[{ value: '', label: 'Yükleniyor...' }]}
        disabled
      />
    );
  }

  return (
    <Select
      value={value}
      onChange={(selectedId) => {
        const selected = accounts.find((a) => a.account_id === selectedId);
        onChange(selectedId, selected?.game_name || 'ChatGPT');
      }}
      options={options}
      placeholder="Hesap Seçin"
    />
  );
}

