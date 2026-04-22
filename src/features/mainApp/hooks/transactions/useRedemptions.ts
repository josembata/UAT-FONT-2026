import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface Redemption {
  id: number;
  transactionReference: string;
  investorAccount: {
    id: number;
    accountNumber?: string;
    investor?: { id: number; displayName?: string } | null;
  } | null;
  fund: { id: number; fundCode?: string; fundName?: string; baseCurrency?: { id?: number; currencyCode?: string; symbol?: string } | null } | null;
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  dealingDate: string;
  tradeDate: string;
  settlementDate?: string | null;
  unitsRedeemed: number;
  navPerUnit?: number | null;
  grossAmount?: number | null;
  withholdingTaxAmount?: number | null;
  otherChargesAmount?: number | null;
  netAmountPayable?: number | null;
  transactionStatus: { id: number; statusCode?: string; statusName?: string } | null;
  settlementBankAccount?: { id: number; bankName?: string; accountNumber?: string } | null;
  remarks?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  postedAt?: string | null;
  cancelledAt?: string | null;
  reversedAt?: string | null;
  reversalRequestedAt?: string | null;
  reversalApprovedAt?: string | null;
  reversalReason?: string | null;
  versionNo?: number | null;
}

export interface CreateRedemptionDTO {
  transactionReference: string;
  investorAccount: { id: number };
  fund: { id: number };
  shareClass?: { id: number };
  dealingDate: string;
  tradeDate: string;
  settlementDate?: string;
  unitsRedeemed: number;
  withholdingTaxAmount?: number;
  otherChargesAmount?: number;
  settlementBankAccount?: { id: number };
  remarks?: string;
  versionNo?: number;
}

interface FetchRedemptionsOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
}

export default function useRedemptions() {
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchRedemptionsOptions>({});

  const fetchRedemptions = async (options?: FetchRedemptionsOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>("/transaction/redemptions", {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<Redemption>(response.data, request.size ?? pagination.size);
        setRedemptions(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as Redemption[] : [];
      setRedemptions(items);
      setPagination({
        page: 0,
        size: items.length || DEFAULT_SERVER_PAGE_SIZE,
        totalElements: items.length,
        totalPages: 1,
        first: true,
        last: true,
        numberOfElements: items.length,
      });
      lastRequestRef.current = {};
      return items;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch redemptions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createRedemption = async (data: CreateRedemptionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Redemption>("/transaction/redemptions", data);
      await fetchRedemptions(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRedemption = async (id: number, data: CreateRedemptionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Redemption>(`/transaction/redemptions/${id}`, data);
      await fetchRedemptions(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteRedemption = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/redemptions/${id}`);
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveRedemption = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/approve`);
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const unapproveRedemption = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/unapprove`);
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to unapprove redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postRedemption = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/post`);
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to post redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelRedemption = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/cancel`);
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to cancel redemption");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reverseRedemption = async (id: number, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/reverse`, undefined, {
        params: reason ? { reason } : undefined,
      });
      await fetchRedemptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to request redemption reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveRedemptionReverse = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/redemptions/${id}/reverse-approve`);
      await fetchRedemptions();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve redemption reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const downloadRedemptionReceiptPdf = async (id: number) => {
    const apiBase = String(api.defaults.baseURL || "");
    const serverBase = apiBase.replace(/\/api\/?$/, "");
    const url = `${serverBase}/redemptions/receipt/${id}/pdf`;
    const response = await api.get(url, { responseType: "blob" });
    const blob = new Blob([response.data], { type: "application/pdf" });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `redemption-receipt-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  return {
    redemptions,
    loading,
    error,
    pagination,
    fetchRedemptions,
    createRedemption,
    updateRedemption,
    approveRedemption,
    unapproveRedemption,
    postRedemption,
    cancelRedemption,
    reverseRedemption,
    approveRedemptionReverse,
    downloadRedemptionReceiptPdf,
    deleteRedemption,
  };
}
