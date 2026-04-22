import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface NavFundRef {
  id: number;
  fundCode?: string;
  fundName?: string;
  baseCurrency?: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
}

export interface NavPrice {
  id: number;
  fund: NavFundRef;
  navDate: string;
  packReference: string;
  navPerUnit: number;
  totalAssets: number;
  totalLiabilities: number;
  totalUnits: number;
  valuationSourceName?: string | null;
  valuationSourceReference?: string | null;
  valuationSourceStatus: "PENDING" | "APPROVED";
  valuationDateUsed?: string | null;
  stalePriceThresholdDays?: number | null;
  stalePriceDays?: number | null;
  stalePriceCount?: number | null;
  stalePriceStatus: "CLEAR" | "EXCEPTION" | "OVERRIDDEN";
  stalePriceNote?: string | null;
  feeAccrualIncluded: boolean;
  feeAccrualAmount?: number | null;
  feeAccrualAsOfDate?: string | null;
  controlStatus: "DRAFT" | "PENDING_APPROVAL" | "PARTIALLY_APPROVED" | "APPROVED" | "REJECTED" | "PUBLISHED" | "FROZEN";
  requiredApprovalLevel: number;
  approvedLevel: number;
  submittedAt?: string | null;
  valuationApprovedAt?: string | null;
  approvedAt?: string | null;
  publishedAt?: string | null;
  frozenAt?: string | null;
  reopenedAt?: string | null;
  signedOffAt?: string | null;
  signoffComment?: string | null;
  notes?: string | null;
  createdBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  approvedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  publishedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  frozenBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  signedOffBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  createdAt: string;
}

export interface NavAuditEvent {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  commentText?: string | null;
  eventDetails?: string | null;
  performedAt: string;
  performedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
}

export interface CreateNavPriceDTO {
  fund: { id: number };
  navDate: string;
  navPerUnit: number;
  totalAssets?: number;
  totalLiabilities?: number;
  totalUnits?: number;
}

export interface CalculateNavPriceDTO {
  fundId: number;
  navDate: string;
  includeFeeAccruals?: boolean;
  stalePriceThresholdDays?: number;
  requiredApprovalLevel?: number;
  valuationSourceName?: string;
  valuationSourceReference?: string;
  notes?: string;
}

export interface NavActionCommentDTO {
  comment?: string;
}

export default function useNavPrices() {
  const [navPrices, setNavPrices] = useState<NavPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNavPrices = async (params?: { fundId?: number; status?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<NavPrice[]>("/transaction/nav-prices", { params });
      setNavPrices(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch NAV prices");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createNavPrice = async (data: CreateNavPriceDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<NavPrice>("/transaction/nav-prices", data);
      await fetchNavPrices();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save NAV price");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getNavPrice = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<NavPrice>(`/transaction/nav-prices/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch NAV price detail");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getNavPriceAudit = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<NavAuditEvent[]>(`/transaction/nav-prices/${id}/audit`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch NAV audit trail");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const calculateNavPrice = async (payload: CalculateNavPriceDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<NavPrice>("/transaction/nav-prices/calculate", payload);
      await fetchNavPrices();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to calculate NAV price");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteNavPrice = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/nav-prices/${id}`);
      await fetchNavPrices();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete NAV price");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const runNavAction = async (id: number, actionPath: string, payload?: NavActionCommentDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<NavPrice>(`/transaction/nav-prices/${id}/${actionPath}`, payload ?? {});
      await fetchNavPrices();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || `Failed to ${actionPath.replace(/-/g, " ")}`);
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveValuationSource = async (id: number, comment?: string) => runNavAction(id, "approve-valuation-source", { comment });
  const overrideStalePrice = async (id: number, comment: string) => runNavAction(id, "override-stale-price", { comment });
  const submitNavPack = async (id: number, comment?: string) => runNavAction(id, "submit", { comment });
  const approveNavPack = async (id: number, comment?: string) => runNavAction(id, "approve", { comment });
  const rejectNavPack = async (id: number, comment?: string) => runNavAction(id, "reject", { comment });
  const publishNavPack = async (id: number, comment?: string) => runNavAction(id, "publish", { comment });
  const freezeNavPack = async (id: number, comment?: string) => runNavAction(id, "freeze", { comment });
  const reopenNavPack = async (id: number, comment?: string) => runNavAction(id, "reopen", { comment });
  const signOffNavPack = async (id: number, comment: string) => runNavAction(id, "signoff", { comment });

  return {
    navPrices,
    loading,
    error,
    fetchNavPrices,
    getNavPrice,
    getNavPriceAudit,
    createNavPrice,
    calculateNavPrice,
    deleteNavPrice,
    approveValuationSource,
    overrideStalePrice,
    submitNavPack,
    approveNavPack,
    rejectNavPack,
    publishNavPack,
    freezeNavPack,
    reopenNavPack,
    signOffNavPack,
  };
}
