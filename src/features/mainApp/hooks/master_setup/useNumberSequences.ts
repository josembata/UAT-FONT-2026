import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface NumberSequence {
  id: number;
  sequenceCode: string;
  sequenceName: string;
  prefix: string | null;
  suffix: string | null;
  currentValue: number;
  incrementBy: number;
  padLength: number;
  updatedAt: string;
}

export interface SaveNumberSequenceDTO {
  sequenceCode: string;
  sequenceName: string;
  prefix?: string;
  suffix?: string;
  currentValue?: number;
  incrementBy?: number;
  padLength?: number;
}

interface FetchNumberSequencesOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
}

export default function useNumberSequences() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sequences, setSequences] = useState<NumberSequence[]>([]);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchNumberSequencesOptions>({});

  const fetchNumberSequences = async (options?: FetchNumberSequencesOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>('/foundation/number-sequences', {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<NumberSequence>(response.data, request.size ?? pagination.size);
        setSequences(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as NumberSequence[] : [];
      setSequences(items);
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
        setError(err.response?.data?.message || "Failed to fetch number sequences");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createNumberSequence = async (data: SaveNumberSequenceDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<NumberSequence>("/foundation/number-sequences", data);
      await fetchNumberSequences(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create number sequence");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateNumberSequence = async (id: number, data: Partial<SaveNumberSequenceDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<NumberSequence>(`/foundation/number-sequences/${id}`, data);
      await fetchNumberSequences(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update number sequence");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteNumberSequence = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/number-sequences/${id}`);
      await fetchNumberSequences(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete number sequence");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    sequences,
    loading,
    error,
    pagination,
    fetchNumberSequences,
    createNumberSequence,
    updateNumberSequence,
    deleteNumberSequence,
  };
}
