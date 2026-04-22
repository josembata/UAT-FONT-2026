import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

// ================= TYPES (matching backend SystemModule entity) =================
export interface SystemModule {
  id: number;
  moduleCode: string;
  moduleName: string;
  description: string | null;
  createdAt: string;
}

export interface CreateModuleDTO {
  moduleCode: string;
  moduleName: string;
  description?: string;
}

interface FetchModulesOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
}

// ================= HOOK =================
export function useSystemModules() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modules, setModules] = useState<SystemModule[]>([]);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchModulesOptions>({});

  const fetchModules = async (options?: FetchModulesOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>('/foundation/system-modules', {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<SystemModule>(response.data, request.size ?? pagination.size);
        setModules(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as SystemModule[] : [];
      setModules(items);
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
        setError(err.response?.data?.message || 'Failed to fetch system modules');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchModule = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<SystemModule>(`/foundation/system-modules/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch module');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createModule = async (data: CreateModuleDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<SystemModule>('/foundation/system-modules', data);
      await fetchModules(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create module');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateModule = async (id: number, data: Partial<CreateModuleDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<SystemModule>(`/foundation/system-modules/${id}`, data);
      await fetchModules(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to update module');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteModule = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/system-modules/${id}`);
      await fetchModules(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to delete module');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    modules,
    loading,
    error,
    pagination,
    fetchModules,
    fetchModule,
    createModule,
    updateModule,
    deleteModule,
  };
}

export default useSystemModules;