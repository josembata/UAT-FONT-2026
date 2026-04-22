import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface FundShareClass {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  classCode: string;
  className: string;
  classType: string;
  dealingCurrency?: { id: number; currencyCode?: string; currencyName?: string } | null;
  defaultClass: boolean;
  isActive: boolean;
  minimumSubscriptionAmount?: number | null;
  minimumRedemptionUnits?: number | null;
  navDecimalPlaces?: number | null;
  unitDecimalPlaces?: number | null;
  managementFeeRate?: number | null;
  performanceFeeRate?: number | null;
  notes?: string | null;
}

export interface SaveFundShareClassDTO {
  id?: number;
  fund: { id: number };
  classCode: string;
  className: string;
  classType: string;
  dealingCurrency?: { id: number };
  defaultClass: boolean;
  isActive: boolean;
  minimumSubscriptionAmount?: number;
  minimumRedemptionUnits?: number;
  navDecimalPlaces?: number;
  unitDecimalPlaces?: number;
  managementFeeRate?: number;
  performanceFeeRate?: number;
  notes?: string;
}

export default function useFundShareClasses() {
  const [shareClasses, setShareClasses] = useState<FundShareClass[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchShareClasses = async (fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundShareClass[]>("/foundation/fund-share-classes", { params: fundId ? { fundId } : undefined });
      setShareClasses(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch share classes");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveShareClass = async (data: SaveFundShareClassDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id == null
        ? await api.post<FundShareClass>("/foundation/fund-share-classes", data)
        : await api.put<FundShareClass>(`/foundation/fund-share-classes/${data.id}`, data);
      await fetchShareClasses(data.fund.id);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save share class");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteShareClass = async (id: number, fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/fund-share-classes/${id}`);
      await fetchShareClasses(fundId);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete share class");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    shareClasses,
    loading,
    error,
    fetchShareClasses,
    saveShareClass,
    deleteShareClass,
  };
}