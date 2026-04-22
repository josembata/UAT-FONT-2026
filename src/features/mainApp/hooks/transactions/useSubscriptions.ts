import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface Subscription {
  id: number;
  transactionReference: string;
  investorAccount: {
    id: number;
    accountNumber?: string;
    investor?: { id: number; displayName?: string } | null;
  } | null;
  fund: { id: number; fundCode?: string; fundName?: string; baseCurrency?: { id?: number; currencyCode?: string; symbol?: string } | null } | null;
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  amountSubscribed: number;
  dealingDate: string;
  tradeDate: string;
  settlementDate?: string | null;
  transactionStatus: { id: number; statusCode?: string; statusName?: string } | null;
  receivedAmount?: number | null;
  navPerUnit?: number | null;
  unitsAllocated?: number | null;
  paymentMethod?: { id: number; methodCode?: string; methodName?: string } | null;
  remarks?: string | null;
  bankStatementFileName?: string | null;
  bankStatementFileSize?: number | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  postedAt?: string | null;
  cancelledAt?: string | null;
  reversedAt?: string | null;
  reversalRequestedAt?: string | null;
  reversalApprovedAt?: string | null;
  versionNo?: number | null;
  bankTransactionSyncAction?: "CREATED" | "AUTO_MATCHED" | "UPDATED_EXISTING" | "SKIPPED" | null;
  bankTransactionSyncTransactionId?: number | null;
}

export interface CreateSubscriptionDTO {
  transactionReference: string;
  investorAccount: { id: number };
  fund: { id: number };
  shareClass?: { id: number };
  dealingDate: string;
  tradeDate: string;
  settlementDate?: string;
  amountSubscribed: number;
  paymentMethod?: { id: number };
  receivedAmount?: number;
  remarks?: string;
  versionNo?: number;
  bankStatement?: File;
}

interface FetchSubscriptionsOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
}

const toSubscriptionFormData = (data: CreateSubscriptionDTO) => {
  const formData = new FormData();
  formData.append("transactionReference", data.transactionReference);
  formData.append("investorAccount.id", String(data.investorAccount.id));
  formData.append("fund.id", String(data.fund.id));
  if (data.shareClass?.id != null) formData.append("shareClass.id", String(data.shareClass.id));
  formData.append("dealingDate", data.dealingDate);
  formData.append("tradeDate", data.tradeDate);
  if (data.settlementDate) formData.append("settlementDate", data.settlementDate);
  formData.append("amountSubscribed", String(data.amountSubscribed));
  if (data.paymentMethod?.id != null) formData.append("paymentMethod.id", String(data.paymentMethod.id));
  if (data.receivedAmount != null) formData.append("receivedAmount", String(data.receivedAmount));
  if (data.remarks) formData.append("remarks", data.remarks);
  if (data.versionNo != null) formData.append("versionNo", String(data.versionNo));
  if (data.bankStatement) formData.append("bankStatement", data.bankStatement);
  return formData;
};

export default function useSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchSubscriptionsOptions>({});

  const fetchSubscriptions = async (options?: FetchSubscriptionsOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>("/transaction/subscriptions", {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<Subscription>(response.data, request.size ?? pagination.size);
        setSubscriptions(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as Subscription[] : [];
      setSubscriptions(items);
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
        setError(err.response?.data?.message || "Failed to fetch subscriptions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createSubscription = async (data: CreateSubscriptionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Subscription>("/transaction/subscriptions", toSubscriptionFormData(data), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await fetchSubscriptions(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteSubscription = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/subscriptions/${id}`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateSubscription = async (id: number, data: CreateSubscriptionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Subscription>(`/transaction/subscriptions/${id}`, toSubscriptionFormData(data), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await fetchSubscriptions(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveSubscription = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/approve`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const unapproveSubscription = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/unapprove`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to unapprove subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postSubscription = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/post`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to post subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelSubscription = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/cancel`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to cancel subscription");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reverseSubscription = async (id: number, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/reverse`, undefined, {
        params: reason ? { reason } : undefined,
      });
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to request subscription reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveSubscriptionReverse = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/subscriptions/${id}/reverse-approve`);
      await fetchSubscriptions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve subscription reversal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const downloadSubscriptionReceiptPdf = async (id: number) => {
    const apiBase = String(api.defaults.baseURL || "");
    const serverBase = apiBase.replace(/\/api\/?$/, "");
    const url = `${serverBase}/subscriptions/receipt/${id}/pdf`;
    const response = await api.get(url, { responseType: "blob" });
    const blob = new Blob([response.data], { type: "application/pdf" });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `subscription-receipt-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  const downloadSubscriptionBankStatement = async (id: number, preferredFileName?: string) => {
    const apiBase = String(api.defaults.baseURL || "");
    const serverBase = apiBase.replace(/\/api\/?$/, "");
    const url = `${serverBase}/subscriptions/bank-statement/${id}/download`;

    const response = await api.get(url, { responseType: "blob" });
    const contentDisposition = response.headers["content-disposition"] as string | undefined;
    const fromHeader = contentDisposition?.match(/filename\*?=(?:UTF-8''|\")?([^\";]+)/i)?.[1];
    const decodedHeaderName = fromHeader ? decodeURIComponent(fromHeader.replace(/\"/g, "")) : undefined;
    const fileName = decodedHeaderName || preferredFileName || `subscription-bank-statement-${id}`;

    const blob = new Blob([response.data], {
      type: (response.headers["content-type"] as string | undefined) || "application/octet-stream",
    });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  return {
    subscriptions,
    loading,
    error,
    pagination,
    fetchSubscriptions,
    createSubscription,
    updateSubscription,
    approveSubscription,
    unapproveSubscription,
    postSubscription,
    cancelSubscription,
    reverseSubscription,
    approveSubscriptionReverse,
    downloadSubscriptionReceiptPdf,
    downloadSubscriptionBankStatement,
    deleteSubscription,
  };
}
