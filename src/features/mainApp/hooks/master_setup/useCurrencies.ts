import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

// ================= TYPES (matching backend Currency entity) =================
export interface Currency {
  id: number;
  currencyCode: string;
  currencyName: string;
  symbol: string | null;
  decimalPlaces: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateCurrencyDTO {
  currencyCode: string;
  currencyName: string;
  symbol?: string;
  decimalPlaces?: number;
  isActive?: boolean;
}

interface FetchCurrenciesOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
  status?: string;
}

// ================= HOOK =================
export default function useCurrencies() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchCurrenciesOptions>({});

  const fetchCurrencies = async (options?: FetchCurrenciesOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>('/foundation/currencies', {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
          status: request.status ?? "all",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<Currency>(response.data, request.size ?? pagination.size);
        setCurrencies(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
          status: request.status ?? "all",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as Currency[] : [];
      setCurrencies(items);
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
        setError(err.response?.data?.message || 'Failed to fetch currencies');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrency = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Currency>(`/foundation/currencies/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch currency');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createCurrency = async (data: CreateCurrencyDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Currency>('/foundation/currencies', data);
      await fetchCurrencies(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create currency');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateCurrency = async (id: number, data: Partial<CreateCurrencyDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Currency>(`/foundation/currencies/${id}`, data);
      await fetchCurrencies(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to update currency');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteCurrency = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/currencies/${id}`);
      await fetchCurrencies(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to delete currency');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    currencies,
    loading,
    error,
    pagination,
    fetchCurrencies,
    fetchCurrency,
    createCurrency,
    updateCurrency,
    deleteCurrency,
  };
}