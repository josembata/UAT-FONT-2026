import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export default function useLookupCrud<TEntity, TCreate>(path: string) {
  const [items, setItems] = useState<TEntity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = async (params?: Record<string, string | number | boolean>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TEntity[]>(path, { params });
      setItems(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch data");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createItem = async (data: TCreate) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<TEntity>(path, data);
      await fetchAll();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create item");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateItem = async (id: number, data: Partial<TCreate>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<TEntity>(`${path}/${id}`, data);
      await fetchAll();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update item");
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
      await api.delete(`${path}/${id}`);
      await fetchAll();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete item");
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
    fetchAll,
    createItem,
    updateItem,
    deleteItem,
  };
}
