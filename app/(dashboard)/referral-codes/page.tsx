'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import ReferralCodesTable from '@/components/referral/ReferralCodesTable';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import ConfirmationModal from '@/components/ui/ConfirmationModal';

interface ReferralCode {
  code_id: string;
  code: string;
  platform: string;
  game: string;
  max_uses: number;
  current_uses: number;
  expiry_date: string | null;
  status: 'active' | 'used' | 'cancelled';
  created_at: string;
  updated_at: string;
}

interface CodesResponse {
  codes: ReferralCode[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function ReferralCodesPage() {
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();
  const { isAdmin } = useAuth();

  const [codes, setCodes] = useState<ReferralCode[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    platform: '',
    status: '',
  });
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [codeToCancel, setCodeToCancel] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchCodes = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (filters.platform) params.append('platform', filters.platform);
      if (filters.status) params.append('status', filters.status);

      const response = await fetch(`/api/referral-codes?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch referral codes');
      }

      const data: CodesResponse = await response.json();
      setCodes(data.codes);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error('Error fetching referral codes:', error);
      showError('Referans kodları yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, filters, showError]);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleFilterChange = (newFilters: { platform?: string; status?: string }) => {
    setFilters({
      platform: newFilters.platform || '',
      status: newFilters.status || '',
    });
    setPage(1);
  };

  const handleCancelClick = (codeId: string) => {
    setCodeToCancel(codeId);
    setCancelModalOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (!codeToCancel) return;

    setIsCancelling(true);
    try {
      const response = await fetch(`/api/referral-codes/${codeToCancel}/cancel`, {
        method: 'PUT',
      });

      if (!response.ok) {
        throw new Error('Failed to cancel referral code');
      }

      showSuccess('Referans kodu başarıyla iptal edildi');
      setCancelModalOpen(false);
      setCodeToCancel(null);
      fetchCodes();
    } catch (error) {
      console.error('Error cancelling referral code:', error);
      showError('Referans kodu iptal edilirken bir hata oluştu');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Referans Kodları</h1>
          <p className="mt-1 text-sm text-gray-600">
            Tüm referans kodlarınızı görüntüleyin, filtreleyin ve yönetin.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => router.push('/referral-codes/new')}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            + Yeni Kod Oluştur
          </button>
        )}
      </div>

      {/* Codes card */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-6">
          <div>
            <p className="text-sm font-medium text-gray-900">Referans kodu listesi</p>
            <p className="text-xs text-gray-500">
              Toplam {total} kod · Sayfa {page}/{totalPages || 1}
            </p>
          </div>
        </div>
        <div className="px-4 py-4 sm:px-6">
          <ReferralCodesTable
            codes={codes}
            total={total}
            page={page}
            limit={limit}
            totalPages={totalPages}
            isLoading={isLoading}
            onPageChange={handlePageChange}
            onFilterChange={handleFilterChange}
            onCancel={isAdmin ? handleCancelClick : undefined}
          />
        </div>
      </section>

      {/* Cancel Confirmation Modal */}
      <ConfirmationModal
        isOpen={cancelModalOpen}
        title="Referans Kodunu İptal Et"
        message="Bu referans kodunu iptal etmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve kod artık kullanılamayacaktır."
        confirmText="İptal Et"
        cancelText="Vazgeç"
        confirmVariant="danger"
        onConfirm={handleCancelConfirm}
        onCancel={() => {
          setCancelModalOpen(false);
          setCodeToCancel(null);
        }}
        isLoading={isCancelling}
      />
    </div>
  );
}
