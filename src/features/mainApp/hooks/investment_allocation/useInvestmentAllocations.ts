import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type InvestmentAllocationStrategy = "EQUAL_WEIGHT" | "MARKET_VALUE_PROPORTIONAL" | "CUSTOM_TARGET";
export type InvestmentAllocationStatus = "PREVIEWED" | "APPLIED";

export interface AllocationBatchSummary {
  id: number;
  fundId: number | null;
  fundName: string | null;
  allocationDate: string;
  strategy: InvestmentAllocationStrategy;
  status: InvestmentAllocationStatus;
  totalAmount: number;
  amountAllocated: number;
  amountUnallocated: number;
  createdAt?: string;
  appliedAt?: string | null;
}

export interface AllocationItemDetail {
  id: number;
  sortOrder: number;
  positionType: string;
  instrumentId?: number | null;
  instrumentCode?: string | null;
  instrumentName?: string | null;
  assetClass?: string | null;
  issuerName?: string | null;
  positionName: string;
  targetWeightPct: number;
  allocatedAmount: number;
  priceUsed: number;
  unitsAllocated: number;
  currentMarketValue: number;
  projectedMarketValue: number;
}

export interface AllocationBatchDetail extends AllocationBatchSummary {
  cashReserveAmount: number;
  maxPositionWeightPct?: number | null;
  customWeightsInput?: string | null;
  notes?: string | null;
  items: AllocationItemDetail[];
}

export interface AllocationPreviewRequest {
  fundId: number;
  allocationDate: string;
  totalAmount: number;
  cashReserveAmount?: number;
  strategy: InvestmentAllocationStrategy;
  maxPositionWeightPct?: number;
  customWeightsInput?: string;
  notes?: string;
}

export default function useInvestmentAllocations() {
  const [batches, setBatches] = useState<AllocationBatchSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBatches = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AllocationBatchSummary[]>("/transaction/investment-allocations");
      setBatches(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch allocation batches");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getBatch = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AllocationBatchDetail>(`/transaction/investment-allocations/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch allocation batch");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const previewBatch = async (data: AllocationPreviewRequest) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<AllocationBatchDetail>("/transaction/investment-allocations/preview", data);
      await fetchBatches();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to preview allocation batch");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const applyBatch = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<AllocationBatchDetail>(`/transaction/investment-allocations/${id}/apply`);
      await fetchBatches();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to apply allocation batch");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteBatch = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/investment-allocations/${id}`);
      await fetchBatches();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete allocation batch");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    batches,
    loading,
    error,
    fetchBatches,
    getBatch,
    previewBatch,
    applyBatch,
    deleteBatch,
  };
}
