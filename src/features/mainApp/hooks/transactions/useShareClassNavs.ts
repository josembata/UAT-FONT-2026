import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface ShareClassNavPrice {
  id: number;
  shareClass: {
    id: number;
    classCode?: string;
    className?: string;
    fund?: { id: number; fundCode?: string; fundName?: string };
    dealingCurrency?: { id: number; currencyCode?: string; currencyName?: string } | null;
  };
  navDate: string;
  baseFundNavPerUnit: number;
  fxRate: number;
  feeAdjustmentPerUnit: number;
  navPerUnit: number;
  totalUnits: number;
  totalNetAssets: number;
  notes?: string | null;
}

export interface CalculateShareClassNavDTO {
  shareClassId: number;
  navDate: string;
  fxRate?: number | null;
  feeAdjustmentPerUnit?: number | null;
  notes?: string;
}

export default function useShareClassNavs() {
  const [navs, setNavs] = useState<ShareClassNavPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchShareClassNavs = async (params?: { fundId?: number; shareClassId?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ShareClassNavPrice[]>("/transaction/share-class-navs", { params });
      setNavs(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch share-class NAVs");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const calculateShareClassNav = async (payload: CalculateShareClassNavDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<ShareClassNavPrice>("/transaction/share-class-navs/calculate", payload);
      await fetchShareClassNavs({ shareClassId: payload.shareClassId });
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to calculate share-class NAV");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    navs,
    loading,
    error,
    fetchShareClassNavs,
    calculateShareClassNav,
  };
}