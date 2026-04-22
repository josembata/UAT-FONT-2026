import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface FundOption {
  id: number;
  fundCode?: string;
  fundName?: string;
}

export interface ShareClassOption {
  id: number;
  classCode?: string;
  className?: string;
  classType?: string;
  fund?: FundOption | null;
}

export interface InvestorOption {
  id: number;
  displayName?: string;
}

export interface InvestorAccountOption {
  id: number;
  accountNumber?: string;
  investor?: InvestorOption | null;
  fund?: FundOption | null;
}

export interface TransactionStatusOption {
  id: number;
  statusCode?: string;
  statusName?: string;
}

export interface PaymentMethodOption {
  id: number;
  methodCode?: string;
  methodName?: string;
}

export interface InvestorBankAccountOption {
  id: number;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
}

export default function useTransactionOptions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOptions = async () => {
    setLoading(true);
    setError(null);
    try {
      const [fundsRes, shareClassesRes, accountsRes, statusesRes, methodsRes, bankAccountsRes] = await Promise.all([
        api.get<FundOption[]>("/foundation/funds"),
        api.get<ShareClassOption[]>("/foundation/fund-share-classes"),
        api.get<InvestorAccountOption[]>("/investor/investor-accounts"),
        api.get<TransactionStatusOption[]>("/transaction/transaction-statuses"),
        api.get<PaymentMethodOption[]>("/transaction/payment-methods"),
        api.get<InvestorBankAccountOption[]>("/investor/investor-bank-accounts"),
      ]);

      return {
        funds: fundsRes.data,
        shareClasses: shareClassesRes.data,
        investorAccounts: accountsRes.data,
        transactionStatuses: statusesRes.data,
        paymentMethods: methodsRes.data,
        investorBankAccounts: bankAccountsRes.data,
      };
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to load transaction options");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchOptions,
  };
}
