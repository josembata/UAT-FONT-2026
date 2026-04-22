import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface TransactionApproval {
  id: number;
  approvalReference: string;
  transactionType: string;
  transactionReference: string;
  actionCode: string;
  approvalStatus: string;
  requiredLevel: number;
  approvedLevel: number;
  requestComment?: string | null;
  decisionComment?: string | null;
  requestedAt?: string | null;
  decidedAt?: string | null;
  requestedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  decidedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
}

export interface CreateTransactionApprovalDTO {
  transactionType: string;
  transactionReference: string;
  actionCode: string;
  requiredLevel?: number;
  requestComment?: string;
}

export default function useTransactionApprovals() {
  const [transactionApprovals, setTransactionApprovals] = useState<TransactionApproval[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactionApprovals = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TransactionApproval[]>("/transaction/transaction-approvals");
      setTransactionApprovals(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch transaction approvals");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createTransactionApproval = async (data: CreateTransactionApprovalDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<TransactionApproval>("/transaction/transaction-approvals", data);
      await fetchTransactionApprovals();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create transaction approval");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateTransactionApproval = async (id: number, data: CreateTransactionApprovalDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<TransactionApproval>(`/transaction/transaction-approvals/${id}`, { ...data, id });
      await fetchTransactionApprovals();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update transaction approval");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveTransactionApproval = async (id: number, comment?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/transaction-approvals/${id}/approve`, null, { params: { comment } });
      await fetchTransactionApprovals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve transaction");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const rejectTransactionApproval = async (id: number, comment?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/transaction-approvals/${id}/reject`, null, { params: { comment } });
      await fetchTransactionApprovals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to reject transaction");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelTransactionApproval = async (id: number, comment?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/transaction-approvals/${id}/cancel`, null, { params: { comment } });
      await fetchTransactionApprovals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to cancel transaction");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteTransactionApproval = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/transaction-approvals/${id}`);
      await fetchTransactionApprovals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete transaction approval");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    transactionApprovals,
    loading,
    error,
    fetchTransactionApprovals,
    createTransactionApproval,
    updateTransactionApproval,
    approveTransactionApproval,
    rejectTransactionApproval,
    cancelTransactionApproval,
    deleteTransactionApproval,
  };
}
