import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface FundBankAccount {
  id: number;
  fund: {
    id: number;
    fundCode?: string;
    fundName?: string;
  };
  bankName: string;
  branchName: string | null;
  accountName: string;
  accountNumber: string;
  swiftCode: string | null;
  iban: string | null;
  currency: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  };
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
  approvedAt?: string | null;
  updatedAt: string | null;
}

export interface CreateFundBankAccountDTO {
  fund: { id: number };
  bankName: string;
  branchName?: string;
  accountName: string;
  accountNumber: string;
  swiftCode?: string;
  iban?: string;
  currency: { id: number };
  isPrimary: boolean;
  isActive: boolean;
}

export default function useFundBankAccounts() {
  const [accounts, setAccounts] = useState<FundBankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAccounts = async (fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundBankAccount[]>("/foundation/fund-bank-accounts", {
        params: fundId ? { fundId } : undefined,
      });
      setAccounts(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch fund bank accounts");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async (data: CreateFundBankAccountDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundBankAccount>("/foundation/fund-bank-accounts", data);
      await fetchAccounts();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create fund bank account");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/fund-bank-accounts/${id}`);
      await fetchAccounts();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete fund bank account");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveAccount = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/foundation/fund-bank-accounts/${id}/approve`);
      await fetchAccounts();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve fund bank account");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    accounts,
    loading,
    error,
    fetchAccounts,
    createAccount,
    deleteAccount,
    approveAccount,
  };
}
