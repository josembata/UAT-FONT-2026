import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type BankTransactionType = "DEPOSIT" | "WITHDRAWAL";
export type BankTransactionSourceType = "MANUAL" | "BANK_STATEMENT" | "SUBSCRIPTION" | "REDEMPTION_PAYMENT" | "ADJUSTMENT";

export interface BankTransactionAccountRef {
  id: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  isActive: boolean;
  fund?: {
    id: number;
    fundCode?: string;
    fundName?: string;
  } | null;
  currency?: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
}

export interface BankTransaction {
  id: number;
  fundBankAccount: BankTransactionAccountRef;
  transactionType: BankTransactionType;
  transactionDate: string;
  amount: number;
  referenceNumber?: string | null;
  description?: string | null;
  sourceType: BankTransactionSourceType;
  sourceReference?: string | null;
  reconciled: boolean;
  reconciledAt?: string | null;
  releasedAt?: string | null;
  releaseReason?: string | null;
  releasedSourceType?: BankTransactionSourceType | null;
  releasedSourceReference?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface BankAccountSummary {
  fundBankAccountId: number;
  fundId?: number | null;
  fundName?: string | null;
  bankName: string;
  accountName: string;
  accountNumber: string;
  currencyCode?: string | null;
  currentBalance: number;
  reconciledBalance: number;
  lastReconciledDate?: string | null;
  unreconciledCount: number;
  transactionCount: number;
  active: boolean;
}

export interface SaveBankTransactionDTO {
  fundBankAccount: { id: number };
  transactionType: BankTransactionType;
  transactionDate: string;
  amount: number;
  referenceNumber?: string;
  description?: string;
  sourceType: BankTransactionSourceType;
  sourceReference?: string;
}

export interface FetchBankTransactionsParams {
  fundBankAccountId?: number;
  reconciled?: boolean;
  fromDate?: string;
  toDate?: string;
  q?: string;
}

export interface UnreconciledAgingRow {
  bankTransactionId: number;
  transactionDate: string;
  fundId?: number | null;
  fundName?: string | null;
  fundBankAccountId?: number | null;
  bankName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  currencyCode?: string | null;
  transactionType?: string | null;
  amount: number;
  referenceNumber?: string | null;
  description?: string | null;
  sourceType?: string | null;
  sourceReference?: string | null;
  daysOutstanding: number;
  agingBucket: string;
}

export interface DailyCashPositionRow {
  positionDate: string;
  fundId?: number | null;
  fundName?: string | null;
  fundBankAccountId?: number | null;
  bankName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  currencyCode?: string | null;
  openingBalance: number;
  deposits: number;
  withdrawals: number;
  netMovement: number;
  closingBalance: number;
}

export interface ReconciliationHistoryRow {
  bankTransactionId: number;
  transactionDate: string;
  reconciledAt?: string | null;
  fundId?: number | null;
  fundName?: string | null;
  fundBankAccountId?: number | null;
  bankName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  currencyCode?: string | null;
  transactionType?: string | null;
  amount: number;
  referenceNumber?: string | null;
  sourceType?: string | null;
  sourceReference?: string | null;
  description?: string | null;
  reconciledBy?: string | null;
}

export interface ReleasedTransactionAuditRow {
  bankTransactionId: number;
  transactionDate: string;
  releasedAt?: string | null;
  fundId?: number | null;
  fundName?: string | null;
  fundBankAccountId?: number | null;
  bankName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  currencyCode?: string | null;
  transactionType?: string | null;
  amount: number;
  referenceNumber?: string | null;
  description?: string | null;
  releasedSourceType?: string | null;
  releasedSourceReference?: string | null;
  releaseReason?: string | null;
  releasedBy?: string | null;
}

export interface ReversedPaymentAuditRow {
  paymentId: number;
  paymentReference: string;
  paymentDate: string;
  reversalRequestedAt?: string | null;
  reversalApprovedAt?: string | null;
  reversedAt?: string | null;
  redemptionId?: number | null;
  redemptionReference?: string | null;
  fundId?: number | null;
  fundName?: string | null;
  currencyCode?: string | null;
  investorName?: string | null;
  amountPaid: number;
  externalReference?: string | null;
  reversalReason?: string | null;
  reversalRequestedBy?: string | null;
  reversalApprovedBy?: string | null;
  reversedBy?: string | null;
}

export interface BankTransactionReportParams {
  fundId?: number;
  fundBankAccountId?: number;
  fromDate?: string;
  toDate?: string;
  asOfDate?: string;
}

export default function useBankTransactions() {
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [accountSummaries, setAccountSummaries] = useState<BankAccountSummary[]>([]);
  const [unreconciledAgingRows, setUnreconciledAgingRows] = useState<UnreconciledAgingRow[]>([]);
  const [dailyCashPositionRows, setDailyCashPositionRows] = useState<DailyCashPositionRow[]>([]);
  const [reconciliationHistoryRows, setReconciliationHistoryRows] = useState<ReconciliationHistoryRow[]>([]);
  const [releasedTransactionAuditRows, setReleasedTransactionAuditRows] = useState<ReleasedTransactionAuditRow[]>([]);
  const [reversedPaymentAuditRows, setReversedPaymentAuditRows] = useState<ReversedPaymentAuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = async (params?: FetchBankTransactionsParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<BankTransaction[]>("/transaction/bank-transactions", { params });
      setTransactions(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch bank transactions", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchAccountSummaries = async (fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<BankAccountSummary[]>("/transaction/bank-transactions/account-summaries", {
        params: fundId ? { fundId } : undefined,
      });
      setAccountSummaries(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch bank account summaries", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createTransaction = async (data: SaveBankTransactionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<BankTransaction>("/transaction/bank-transactions", data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to create bank transaction", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateTransaction = async (id: number, data: SaveBankTransactionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<BankTransaction>(`/transaction/bank-transactions/${id}`, data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to update bank transaction", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteTransaction = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/bank-transactions/${id}`);
    } catch (err) {
      handleError(err, "Failed to delete bank transaction", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reconcileTransaction = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<BankTransaction>(`/transaction/bank-transactions/${id}/reconcile`);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to reconcile bank transaction", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const unreconcileTransaction = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<BankTransaction>(`/transaction/bank-transactions/${id}/unreconcile`);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to unreconcile bank transaction", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reconcileAllForAccount = async (fundBankAccountId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<{ reconciledCount: number }>("/transaction/bank-transactions/reconcile-bulk", null, {
        params: { fundBankAccountId },
      });
      return response.data;
    } catch (err) {
      handleError(err, "Failed to reconcile bank account transactions", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const autoMatchTransactions = async (params?: { fundId?: number; fundBankAccountId?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<{ matchedCount: number }>("/transaction/bank-transactions/auto-match", null, {
        params,
      });
      return response.data;
    } catch (err) {
      handleError(err, "Failed to auto-match bank transactions", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreconciledAging = async (params?: BankTransactionReportParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<UnreconciledAgingRow[]>("/transaction/bank-transactions/reports/unreconciled-aging", {
        params,
      });
      setUnreconciledAgingRows(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch unreconciled aging report", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyCashPosition = async (params?: BankTransactionReportParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<DailyCashPositionRow[]>("/transaction/bank-transactions/reports/daily-cash-position", {
        params,
      });
      setDailyCashPositionRows(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch daily cash position report", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchReconciliationHistory = async (params?: BankTransactionReportParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ReconciliationHistoryRow[]>("/transaction/bank-transactions/reports/reconciliation-history", {
        params,
      });
      setReconciliationHistoryRows(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch reconciliation history report", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchReleasedTransactionAudit = async (params?: BankTransactionReportParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ReleasedTransactionAuditRow[]>('/transaction/bank-transactions/reports/released-transactions', {
        params,
      });
      setReleasedTransactionAuditRows(response.data);
      return response.data;
    } catch (err) {
      handleError(err, 'Failed to fetch released transaction audit', setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchReversedPaymentAudit = async (params?: BankTransactionReportParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ReversedPaymentAuditRow[]>('/transaction/redemption-payments/reports/reversal-history', {
        params: {
          fundId: params?.fundId,
          fromDate: params?.fromDate,
          toDate: params?.toDate,
        },
      });
      setReversedPaymentAuditRows(response.data);
      return response.data;
    } catch (err) {
      handleError(err, 'Failed to fetch reversed payment audit', setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    transactions,
    accountSummaries,
    unreconciledAgingRows,
    dailyCashPositionRows,
    reconciliationHistoryRows,
    releasedTransactionAuditRows,
    reversedPaymentAuditRows,
    loading,
    error,
    fetchTransactions,
    fetchAccountSummaries,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    reconcileTransaction,
    unreconcileTransaction,
    reconcileAllForAccount,
    autoMatchTransactions,
    fetchUnreconciledAging,
    fetchDailyCashPosition,
    fetchReconciliationHistory,
    fetchReleasedTransactionAudit,
    fetchReversedPaymentAudit,
  };
}

function handleError(error: unknown, fallbackMessage: string, setError: (message: string) => void) {
  if (axios.isAxiosError(error)) {
    setError(error.response?.data?.message || fallbackMessage);
    return;
  }
  setError("An unexpected error occurred");
}