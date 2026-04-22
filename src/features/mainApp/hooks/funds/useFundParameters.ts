import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface FundParameter {
  id: number;
  fund: {
    id: number;
    fundCode?: string;
    fundName?: string;
  };
  parameterCode: string;
  parameterName: string;
  parameterValue: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
}

export interface CreateFundParameterDTO {
  fund: { id: number };
  parameterCode: string;
  parameterName: string;
  parameterValue: string;
  effectiveFrom: string;
  effectiveTo?: string;
}

export default function useFundParameters() {
  const [parameters, setParameters] = useState<FundParameter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchParameters = async (fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundParameter[]>("/foundation/fund-parameters", {
        params: fundId ? { fundId } : undefined,
      });
      setParameters(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch fund parameters");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createParameter = async (data: CreateFundParameterDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundParameter>("/foundation/fund-parameters", data);
      await fetchParameters();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create fund parameter");
      } else {
        setError("An unexpected error occurred");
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
      await api.delete(`/foundation/fund-parameters/${id}`);
      await fetchParameters();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete fund parameter");
      } else {
        setError("An unexpected error occurred");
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
    createParameter,
    deleteParameter,
  };
}
