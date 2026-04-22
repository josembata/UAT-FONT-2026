import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type AccountingAccountType = "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";

export interface AccountingAccount {
  id: number;
  accountCode: string;
  accountName: string;
  accountType: AccountingAccountType;
  isActive: boolean;
  createdAt?: string;
}

export interface CreateAccountingAccountDTO {
  accountCode: string;
  accountName: string;
  accountType: AccountingAccountType;
  isActive?: boolean;
}

export interface UpdateAccountingAccountDTO extends CreateAccountingAccountDTO {
  id: number;
}

export default function useAccountingAccounts() {
  const [accounts, setAccounts] = useState<AccountingAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAccounts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AccountingAccount[]>("/transaction/accounting/accounts");
      setAccounts(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch chart of accounts");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async (data: CreateAccountingAccountDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<AccountingAccount>("/transaction/accounting/accounts", data);
      await fetchAccounts();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create account");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateAccount = async (data: UpdateAccountingAccountDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<AccountingAccount>("/transaction/accounting/accounts", data);
      await fetchAccounts();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update account");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const toggleAccountStatus = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/accounting/accounts/${id}/toggle`);
      await fetchAccounts();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to toggle account status");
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
    updateAccount,
    toggleAccountStatus,
  };
}
