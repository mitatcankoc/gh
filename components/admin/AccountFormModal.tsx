'use client';

import { useState, useEffect, useCallback } from 'react';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import Select from '@/components/ui/Select';

interface AccountFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accountId?: string | null;
}

interface AccountFormState {
  platform: string;
  game_name: string;
  email: string;
  password: string;
  website: string;
  authenticator_code: string;
  notes: string;
  status: 'active' | 'inactive';
}

const defaultFormState: AccountFormState = {
  platform: 'ChatGPT',
  game_name: 'General',
  email: '',
  password: '',
  website: '',
  authenticator_code: '',
  notes: '',
  status: 'active',
};

export default function AccountFormModal({
  isOpen,
  onClose,
  onSuccess,
  accountId,
}: AccountFormModalProps) {
  const { error: showError, success: showSuccess } = useToast();
  const [formData, setFormData] = useState<AccountFormState>(defaultFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (accountId) {
      fetchAccount();
    } else {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, accountId]);

  const fetchAccount = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/accounts/${accountId}`);
      if (!response.ok) {
        throw new Error('Hesap bilgileri yüklenemedi');
      }

      const data = await response.json();
      setFormData({
        platform: data.account.platform || 'ChatGPT',
        game_name: data.account.game_name || 'General',
        email: data.account.email || '',
        password: '',
        website: data.account.website || '',
        authenticator_code: '',
        notes: data.account.notes || '',
        status: data.account.status || 'active',
      });
    } catch (error) {
      console.error('Error loading account:', error);
      showError('Hesap bilgileri yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(defaultFormState);
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url = accountId ? `/api/accounts/${accountId}` : '/api/accounts';
      const method = accountId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData: any = await response.json().catch(() => ({}));

        let message =
          typeof errorData?.error === 'string'
            ? errorData.error
            : 'İşlem başarısız';

        if (Array.isArray(errorData?.details) && errorData.details.length > 0) {
          const firstIssue = errorData.details[0];
          if (typeof firstIssue?.message === 'string') {
            message = firstIssue.message;
          }
        }

        showError(message);
        return;
      }

      showSuccess(accountId ? 'Hesap güncellendi' : 'Hesap oluşturuldu');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Error saving account:', error);
      const message =
        error instanceof Error ? error.message : 'Bir hata oluştu';
      showError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
        <div className="border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {accountId ? 'Hesabı Düzenle' : 'Yeni Hesap Ekle'}
          </h3>
        </div>

        {isLoading ? (
          <div className="p-6 text-center text-sm text-gray-500">
            Yükleniyor...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Platform *
                </label>
                <Select
                  value={formData.platform}
                  onChange={(value) => handleChange({ target: { name: 'platform', value } } as any)}
                  options={[
                    { value: 'ChatGPT', label: 'ChatGPT' },
                    { value: 'Claude', label: 'Claude' },
                    { value: 'Gemini', label: 'Gemini' },
                  ]}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Hesap Adı *
                </label>
                <input
                  type="text"
                  name="game_name"
                  value={formData.game_name}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                  placeholder="Örn. General / İş Hesabı"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                E-posta *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                disabled={isSubmitting}
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Şifre {accountId ? '(değiştirmek için doldurun)' : '*'}
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                disabled={isSubmitting}
                required={!accountId}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Website (ör. chatgpt.com)
              </label>
              <input
                type="text"
                name="website"
                value={formData.website}
                onChange={handleChange}
                disabled={isSubmitting}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Authenticator Code
              </label>
              <input
                type="text"
                name="authenticator_code"
                value={formData.authenticator_code}
                onChange={handleChange}
                disabled={isSubmitting}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Notlar
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                disabled={isSubmitting}
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Durum
              </label>
              <Select
                value={formData.status}
                onChange={(value) => handleChange({ target: { name: 'status', value } } as any)}
                options={[
                  { value: 'active', label: 'Aktif' },
                  { value: 'inactive', label: 'Pasif' },
                ]}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                className="flex-1"
              >
                {accountId ? 'Güncelle' : 'Oluştur'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1"
              >
                İptal
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
