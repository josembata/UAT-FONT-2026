import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface OperationsQueueItem {
  category: string;
  severity: string;
  title: string;
  entityType: string;
  entityId: number | null;
  reference: string | null;
  subtitle: string | null;
  fundId: number | null;
  fundCode: string | null;
  fundName: string | null;
  investorCode: string | null;
  businessDate: string | null;
  ageDays: number;
  status: string;
  message: string;
  recommendedAction: string;
  routePath: string;
  routeLabel: string;
}

export interface OperationsQueueSummary {
  totalItems: number;
  criticalItems: number;
  highItems: number;
  mediumItems: number;
  categoryCounts: Record<string, number>;
}

export interface OperationsWorkQueueResponse {
  asOfDate: string;
  summary: OperationsQueueSummary;
  items: OperationsQueueItem[];
}

export interface OperationsWorkQueueFilters {
  asOfDate?: string;
  overdueApprovalDays?: number;
  postingDelayDays?: number;
  stalePositionDays?: number;
}

export default function useOperationsWorkQueue() {
  const [queue, setQueue] = useState<OperationsWorkQueueResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQueue = async (filters: OperationsWorkQueueFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<OperationsWorkQueueResponse>("/transaction/operations-work-queue", { params: filters });
      setQueue(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to load operations work queue");
      } else {
        setError("Failed to load operations work queue");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    queue,
    loading,
    error,
    fetchQueue,
  };
}