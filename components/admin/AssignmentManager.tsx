'use client';

import { useState, useEffect } from 'react';
import Button from '@/components/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import Select from '@/components/ui/Select';

interface AssignmentManagerProps {
  onAssignmentCreated?: () => void;
}

export default function AssignmentManager({ onAssignmentCreated }: AssignmentManagerProps) {
  const { error: showError, success: showSuccess } = useToast();
  const [referralCodes, setReferralCodes] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedCodeId, setSelectedCodeId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchReferralCodes();
    fetchAccounts();
  }, []);

  const fetchReferralCodes = async () => {
    try {
      const response = await fetch('/api/referral-codes?status=active&limit=100');
      if (response.ok) {
        const data = await response.json();
        setReferralCodes(data.codes || []);
      }
    } catch (error) {
      console.error('Error fetching referral codes:', error);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts?status=active&limit=100');
      if (response.ok) {
        const data = await response.json();
        setAccounts(data.accounts || []);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCodeId || !selectedAccountId) {
      showError('Lütfen kod ve hesap seçin');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code_id: selectedCodeId,
          account_id: selectedAccountId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create assignment');
      }

      showSuccess('Atama başarıyla oluşturuldu');
      setSelectedCodeId('');
      setSelectedAccountId('');
      fetchReferralCodes(); // Refresh to update current_uses
      if (onAssignmentCreated) {
        onAssignmentCreated();
      }
    } catch (error: any) {
      showError(error.message || 'Atama oluşturulurken bir hata oluştu');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Kod Ataması Oluştur
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Referans Kodu
          </label>
          <Select
            value={selectedCodeId}
            onChange={setSelectedCodeId}
            options={[
              { value: '', label: 'Kod seçin' },
              ...referralCodes.map((code) => ({
                value: code.code_id,
                label: `${code.code} - ${code.game} (${code.current_uses}/${code.max_uses})`,
              })),
            ]}
            disabled={isSubmitting}
            placeholder="Kod seçin"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            GPT Hesabı
          </label>
          <Select
            value={selectedAccountId}
            onChange={setSelectedAccountId}
            options={[
              { value: '', label: 'Hesap seçin' },
              ...accounts.map((account) => ({
                value: account.account_id,
                label: `${account.email} - ${account.platform}`,
              })),
            ]}
            disabled={isSubmitting}
            placeholder="Hesap seçin"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isSubmitting}
        >
          Atama Oluştur
        </Button>
      </form>
    </div>
  );
}
