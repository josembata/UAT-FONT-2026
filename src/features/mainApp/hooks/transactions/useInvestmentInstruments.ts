import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface InvestmentInstrument {
  id: number;
  instrumentCode: string;
  instrumentName: string;
  assetClass: string;
  issuerName?: string | null;
  maturityDate?: string | null;
  couponRate?: number | null;
  yieldRate?: number | null;
  marketName?: string | null;
  shariahStatus: string;
  riskBucket?: string | null;
  valuationMethod: string;
  settlementRule?: string | null;
  settlementCycleDays?: number | null;
  relatedParty: boolean;
  isActive: boolean;
  notes?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface SaveInvestmentInstrumentDTO {
  id?: number;
  instrumentCode: string;
  instrumentName: string;
  assetClass: string;
  issuerName?: string;
  maturityDate?: string;
  couponRate?: number;
  yieldRate?: number;
  marketName?: string;
  shariahStatus: string;
  riskBucket?: string;
  valuationMethod: string;
  settlementRule?: string;
  settlementCycleDays?: number;
  relatedParty: boolean;
  isActive: boolean;
  notes?: string;
}

export default function useInvestmentInstruments() {
  const [instruments, setInstruments] = useState<InvestmentInstrument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInstruments = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<InvestmentInstrument[]>("/transaction/investment-instruments");
      setInstruments(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch investment instruments");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveInstrument = async (data: SaveInvestmentInstrumentDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id == null
        ? await api.post<InvestmentInstrument>("/transaction/investment-instruments", data)
        : await api.put<InvestmentInstrument>(`/transaction/investment-instruments/${data.id}`, data);
      await fetchInstruments();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save investment instrument");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteInstrument = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/investment-instruments/${id}`);
      await fetchInstruments();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete investment instrument");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    instruments,
    loading,
    error,
    fetchInstruments,
    saveInstrument,
    deleteInstrument,
  };
}