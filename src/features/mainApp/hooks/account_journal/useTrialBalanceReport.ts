import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
}

export default function useTrialBalanceReport() {
  const [rows, setRows] = useState<TrialBalanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTrialBalance = async (params?: { fromDate?: string; toDate?: string; fundId?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TrialBalanceRow[]>("/transaction/accounting/reports/trial-balance", {
        params: {
          fromDate: params?.fromDate,
          toDate: params?.toDate,
          fundId: params?.fundId,
        },
      });
      setRows(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch trial balance");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    rows,
    loading,
    error,
    fetchTrialBalance,
  };
}
