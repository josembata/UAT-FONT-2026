import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface RedemptionPayment {
  id: number;
  paymentReference: string;
  redemption: {
    id: number;
    transactionReference?: string;
    netAmountPayable?: number | null;
    investorAccount?: {
      id: number;
      investor?: { id: number; displayName?: string } | null;
    } | null;
    fund?: {
      id: number;
      fundName?: string;
      baseCurrency?: { currencyCode?: string } | null;
    } | null;
  } | null;
  paymentMethod: { id: number; methodCode?: string; methodName?: string } | null;
  settlementBankAccount?: { id: number; bankName?: string; accountNumber?: string } | null;
  paymentDate: string;
  amountPaid: number;
  externalReference?: string | null;
  remarks?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  postedAt?: string | null;
  cancelledAt?: string | null;
  reversalRequestedAt?: string | null;
  reversalApprovedAt?: string | null;
  reversedAt?: string | null;
  reversalReason?: string | null;
}

export interface CreateRedemptionPaymentDTO {
  id?: number;
  redemption: { id: number };
  paymentMethod: { id: number };
  settlementBankAccount?: { id: number };
  paymentDate: string;
  amountPaid: number;
  externalReference?: string;
  remarks?: string;
}

export default function useRedemptionPayments() {
  const [redemptionPayments, setRedemptionPayments] = useState<RedemptionPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRedemptionPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<RedemptionPayment[]>("/transaction/redemption-payments");
      setRedemptionPayments(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch redemption payments");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createRedemptionPayment = async (data: CreateRedemptionPaymentDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<RedemptionPayment>("/transaction/redemption-payments", data);
      await fetchRedemptionPayments();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create redemption payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRedemptionPayment = async (id: number, data: CreateRedemptionPaymentDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<RedemptionPayment>(`/transaction/redemption-payments/${id}`, { ...data, id });
      await fetchRedemptionPayments();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update redemption payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveRedemptionPayment = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemption-payments/${id}/approve`);
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postRedemptionPayment = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemption-payments/${id}/post`);
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to post payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelRedemptionPayment = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemption-payments/${id}/cancel`);
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to cancel payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reverseRedemptionPayment = async (id: number, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemption-payments/${id}/reverse`, undefined, {
        params: reason ? { reason } : undefined,
      });
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to request payment reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveRedemptionPaymentReverse = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemption-payments/${id}/reverse-approve`);
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve payment reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteRedemptionPayment = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/redemption-payments/${id}`);
      await fetchRedemptionPayments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete redemption payment");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    redemptionPayments,
    loading,
    error,
    fetchRedemptionPayments,
    createRedemptionPayment,
    updateRedemptionPayment,
    approveRedemptionPayment,
    postRedemptionPayment,
    cancelRedemptionPayment,
    reverseRedemptionPayment,
    approveRedemptionPaymentReverse,
    deleteRedemptionPayment,
  };
}
