import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface AuditTrailEventRow {
  id: number;
  occurredAt: string;
  action: string;
  moduleKey: string;
  moduleName: string;
  entityType: string;
  entityId?: string | null;
  entityReference?: string | null;
  entityName?: string | null;
  username?: string | null;
  userRole?: string | null;
  sourcePath?: string | null;
  requestMethod?: string | null;
  ipAddress?: string | null;
  details?: string | null;
  beforeState?: string | null;
  afterState?: string | null;
}

export interface AuditTrailPageResponse {
  content: AuditTrailEventRow[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

export interface AuditTrailQuery {
  q?: string;
  action?: string;
  module?: string;
  username?: string;
  entityType?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}

export default function useAuditTrail() {
  const [events, setEvents] = useState<AuditTrailEventRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageState, setPageState] = useState<AuditTrailPageResponse | null>(null);

  const fetchAuditEvents = async (query: AuditTrailQuery = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AuditTrailPageResponse>("/foundation/audit-events", {
        params: {
          ...query,
          action: query.action || undefined,
          module: query.module || undefined,
          username: query.username || undefined,
          entityType: query.entityType || undefined,
          q: query.q || undefined,
        },
      });
      setEvents(response.data.content);
      setPageState(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch audit trail", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    events,
    loading,
    error,
    pageState,
    fetchAuditEvents,
  };
}

function handleError(err: unknown, fallback: string, setError: (value: string | null) => void) {
  if (axios.isAxiosError(err)) {
    setError(err.response?.data?.message || fallback);
    return;
  }
  setError("An unexpected error occurred");
}