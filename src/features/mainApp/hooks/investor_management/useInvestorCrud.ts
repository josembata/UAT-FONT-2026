import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export default function useInvestorCrud<T, TCreate>(endpoint: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = async (params?: Record<string, string | number | boolean>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<T[]>(endpoint, { params });
      const data = response.data;
      setItems(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || `Failed to fetch ${endpoint}`);
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createItem = async (data: TCreate, options?: { useFormData?: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      const payload = options?.useFormData ? toFormData(data as Record<string, unknown>) : data;
      const response = await api.post<T>(endpoint, payload, options?.useFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);
      await fetchItems();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || `Failed to create ${endpoint}`);
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateItem = async (id: number, data: Partial<TCreate>, options?: { useFormData?: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      const payload = options?.useFormData ? toFormData(data as Record<string, unknown>) : data;
      const response = await api.put<T>(`${endpoint}/${id}`, payload, options?.useFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined);
      await fetchItems();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || `Failed to update ${endpoint}`);
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteItem = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`${endpoint}/${id}`);
      await fetchItems();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || `Failed to delete ${endpoint}`);
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    items,
    loading,
    error,
    fetchItems,
    createItem,
    updateItem,
    deleteItem,
  };
}

function toFormData(data: Record<string, unknown>) {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (value instanceof File) {
      formData.append(key, value);
      return;
    }
    if (typeof value === "object") {
      formData.append(key, JSON.stringify(value));
      return;
    }
    formData.append(key, String(value));
  });
  return formData;
}
