"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import AccountsTable from "@/components/accounts/AccountsTable";
import AccountFormModal from "@/components/admin/AccountFormModal";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

interface Account {
  account_id: string;
  platform: string;
  game_name: string;
  email: string;
  website: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

interface AccountsResponse {
  accounts: Account[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function AdminAccountsPage() {
  const router = useRouter();
  const { error: showError, success: showSuccess } = useToast();
  const { isAdmin } = useAuth();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    platform: "",
    status: "",
  });
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAccounts = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sortBy,
        sortOrder,
      });

      if (filters.platform) params.append("platform", filters.platform);
      if (filters.status) params.append("status", filters.status);

      const response = await fetch(`/api/accounts?${params.toString()}`);

      if (!response.ok) {
        throw new Error("Failed to fetch accounts");
      }

      const data: AccountsResponse = await response.json();
      setAccounts(data.accounts);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      showError("Hesaplar yüklenirken bir hata oluştu");
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, filters, sortBy, sortOrder, showError]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleFilterChange = (newFilters: { platform?: string; status?: string }) => {
    setFilters({
      platform: newFilters.platform || "",
      status: newFilters.status || "",
    });
    setPage(1);
  };

  const handleSortChange = (newSortBy: string, newSortOrder: "asc" | "desc") => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  const handleView = (accountId: string) => {
    router.push(`/accounts/${accountId}`);
  };

  const handleAddNew = () => {
    setEditingAccountId(null);
    setFormModalOpen(true);
  };

  const handleEdit = (accountId: string) => {
    setEditingAccountId(accountId);
    setFormModalOpen(true);
  };

  const handleDeleteClick = (accountId: string) => {
    setAccountToDelete(accountId);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!accountToDelete) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/accounts/${accountToDelete}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        let message = "Hesap silinemedi";
        try {
          const data = await response.json();
          if (data?.error) {
            message = data.error;
          }
        } catch {
          // JSON parse error ignored, fallback to default message
        }
        showError(message);
        return;
      }

      showSuccess("Hesap başarıyla silindi");
      setDeleteModalOpen(false);
      setAccountToDelete(null);
      fetchAccounts();
    } catch (error) {
      console.error("Error deleting account:", error);
      showError("Hesap silinirken bir hata oluştu");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFormSuccess = () => {
    fetchAccounts();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Hesap Yönetimi
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Tüm GPT hesaplarınızı yönetin.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={handleAddNew}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            + Yeni Hesap Ekle
          </button>
        )}
      </div>

      {/* Accounts card */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-6">
          <div>
            <p className="text-sm font-medium text-gray-900">Hesap listesi</p>
            <p className="text-xs text-gray-500">
              Toplam {total} hesap • Sayfa {page}/{totalPages || 1}
            </p>
          </div>
        </div>
        <div className="px-4 py-4 sm:px-6">
          <AccountsTable
            accounts={accounts}
            total={total}
            page={page}
            limit={limit}
            totalPages={totalPages}
            isLoading={isLoading}
            onPageChange={handlePageChange}
            onFilterChange={handleFilterChange}
            onSortChange={handleSortChange}
            onView={handleView}
            onEdit={isAdmin ? handleEdit : undefined}
            onDelete={isAdmin ? handleDeleteClick : undefined}
          />
        </div>
      </section>

      <AccountFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingAccountId(null);
        }}
        onSuccess={handleFormSuccess}
        accountId={editingAccountId}
      />

      <ConfirmationModal
        isOpen={deleteModalOpen}
        title="Hesabı Sil"
        message="Bu hesabı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve hesapla ilişkili tüm veriler silinecektir."
        confirmText="Sil"
        cancelText="İptal"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setDeleteModalOpen(false);
          setAccountToDelete(null);
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}
