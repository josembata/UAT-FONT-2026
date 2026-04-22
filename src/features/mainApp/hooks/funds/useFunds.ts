import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface Fund {
  id: number;
  fundCode: string;
  fundName: string;
  shortName: string | null;
  fundType: string;
  baseCurrency: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
  inceptionDate: string;
  fundStatus: string;
  isShariahCompliant: boolean;
  minimumSubscriptionAmount: number;
  minimumRedemptionUnits: number;
  navDecimalPlaces: number;
  unitDecimalPlaces: number;
  managementFeeRate: number;
  performanceFeeRate: number;
  trusteeName: string | null;
  custodianName: string | null;
  registrarName: string | null;
  auditorName: string | null;
  externalReference: string | null;
  approvedAt?: string | null;
  launchDate?: string | null;
  softCloseDate?: string | null;
  hardCloseDate?: string | null;
  suspendedAt?: string | null;
  reopenedAt?: string | null;
  windDownAt?: string | null;
  mergedAt?: string | null;
  terminatedAt?: string | null;
  lifecycleNotes?: string | null;
  successorFund?: { id: number; fundCode?: string; fundName?: string } | null;
}

export interface CreateFundDTO {
  fundCode: string;
  fundName: string;
  shortName?: string;
  fundType: string;
  baseCurrency: { id: number };
  inceptionDate: string;
  fundStatus?: string;
  isShariahCompliant: boolean;
  minimumSubscriptionAmount: number;
  minimumRedemptionUnits: number;
  navDecimalPlaces: number;
  unitDecimalPlaces: number;
  managementFeeRate: number;
  performanceFeeRate: number;
  trusteeName?: string;
  custodianName?: string;
  registrarName?: string;
  auditorName?: string;
  externalReference?: string;
  lifecycleNotes?: string;
}

export type FundLifecycleAction = "LAUNCH" | "SOFT_CLOSE" | "HARD_CLOSE" | "SUSPEND" | "REOPEN" | "MERGE" | "WIND_DOWN" | "TERMINATE";

export interface FundLifecycleEvent {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  lifecycleAction: FundLifecycleAction;
  fromStatus: string;
  toStatus: string;
  effectiveDate: string;
  reason?: string | null;
  successorFund?: { id: number; fundCode?: string; fundName?: string } | null;
  approvalReference?: string | null;
  approvalStatus?: string | null;
  requiredLevel?: number | null;
  approvedLevel?: number | null;
  requestComment?: string | null;
  decisionComment?: string | null;
  requestedAt?: string | null;
  decidedAt?: string | null;
  requestedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  decidedBy?: { id: number; username?: string; firstName?: string; lastName?: string } | null;
  appliedAt?: string | null;
  createdAt: string;
  createdBy?: { id: number; username?: string; fullName?: string } | null;
}

export interface FundLifecycleActionDTO {
  action: FundLifecycleAction;
  effectiveDate?: string;
  reason?: string;
  successorFundId?: number;
  requiredLevel?: number;
}

export default function useFunds() {
  const [funds, setFunds] = useState<Fund[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFunds = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Fund[]>("/foundation/funds");
      setFunds(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch funds");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createFund = async (data: CreateFundDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Fund>("/foundation/funds", data);
      await fetchFunds();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create fund");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateFund = async (id: number, data: Partial<CreateFundDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Fund>(`/foundation/funds/${id}`, data);
      await fetchFunds();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update fund");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteFund = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/funds/${id}`);
      await fetchFunds();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete fund");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveFund = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/foundation/funds/${id}/approve`);
      await fetchFunds();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve fund");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchLifecycleEvents = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundLifecycleEvent[]>(`/foundation/funds/${id}/lifecycle-events`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch fund lifecycle events");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const executeLifecycleAction = async (id: number, data: FundLifecycleActionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundLifecycleEvent>(`/foundation/funds/${id}/lifecycle-actions`, data);
      await fetchFunds();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to execute fund lifecycle action");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    funds,
    loading,
    error,
    fetchFunds,
    createFund,
    updateFund,
    deleteFund,
    approveFund,
    fetchLifecycleEvents,
    executeLifecycleAction,
  };
}
