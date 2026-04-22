import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

// ================= TYPES (matching backend SystemParameter entity) =================
export interface SystemParameter {
  id: number;
  parameterCode: string;
  parameterName: string;
  parameterValue: string;
  description: string | null;
  updatedAt: string;
}

export interface CreateParameterDTO {
  parameterCode: string;
  parameterName: string;
  parameterValue: string;
  description?: string;
}

// ================= HOOK =================
export default function useSystemParameters() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parameters, setParameters] = useState<SystemParameter[]>([]);

  const fetchParameters = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<SystemParameter[]>('/foundation/system-parameters');
      setParameters(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch system parameters');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchParameter = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<SystemParameter>(`/foundation/system-parameters/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch parameter');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createParameter = async (data: CreateParameterDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<SystemParameter>('/foundation/system-parameters', data);
      await fetchParameters();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create parameter');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateParameter = async (id: number, data: Partial<CreateParameterDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<SystemParameter>(`/foundation/system-parameters/${id}`, data);
      await fetchParameters();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to update parameter');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteParameter = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/system-parameters/${id}`);
      await fetchParameters();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to delete parameter');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    parameters,
    loading,
    error,
    fetchParameters,
    fetchParameter,
    createParameter,
    updateParameter,
    deleteParameter,
  };
}