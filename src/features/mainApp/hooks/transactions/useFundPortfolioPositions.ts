import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type FundPortfolioPositionType = "ASSET" | "LIABILITY";

export interface PortfolioFundRef {
  id: number;
  fundCode?: string;
  fundName?: string;
  baseCurrency?: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
}

export interface FundPortfolioPosition {
  id: number;
  fund: PortfolioFundRef;
  instrument?: {
    id: number;
    instrumentCode?: string;
    instrumentName?: string;
    assetClass?: string;
    issuerName?: string | null;
    maturityDate?: string | null;
    couponRate?: number | null;
    yieldRate?: number | null;
    marketName?: string | null;
    shariahStatus?: string;
    riskBucket?: string | null;
    valuationMethod?: string;
    settlementRule?: string | null;
    settlementCycleDays?: number | null;
    isActive?: boolean;
  } | null;
  positionType: FundPortfolioPositionType;
  positionName: string;
  valuationDate: string;
  quantity: number;
  price: number;
  notes?: string | null;
  createdAt: string;
  marketValue?: number;
}

export interface SaveFundPortfolioPositionDTO {
  id?: number;
  fund: { id: number };
  instrument?: { id: number };
  positionType: FundPortfolioPositionType;
  positionName: string;
  valuationDate: string;
  quantity: number;
  price: number;
  notes?: string;
}

export default function useFundPortfolioPositions() {
  const [positions, setPositions] = useState<FundPortfolioPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPositions = async (params?: { fundId?: number; asOfDate?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundPortfolioPosition[]>("/transaction/portfolio-positions", {
        params: {
          fundId: params?.fundId,
          asOfDate: params?.asOfDate,
        },
      });
      setPositions(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch portfolio positions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const savePosition = async (data: SaveFundPortfolioPositionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundPortfolioPosition>("/transaction/portfolio-positions", data);
      await fetchPositions();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save portfolio position");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getPosition = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundPortfolioPosition>(`/transaction/portfolio-positions/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch portfolio position detail");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deletePosition = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/portfolio-positions/${id}`);
      await fetchPositions();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete portfolio position");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    positions,
    loading,
    error,
    fetchPositions,
    getPosition,
    savePosition,
    deletePosition,
  };
}
