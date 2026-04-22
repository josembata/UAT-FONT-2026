import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type FundFeeType = "MANAGEMENT" | "PERFORMANCE" | "EXPENSE";
export type FundFeeCalculationMethod =
  | "ANNUAL_RATE_ON_NET_ASSETS"
  | "FIXED_DAILY_AMOUNT"
  | "FIXED_MONTHLY_AMOUNT"
  | "PERFORMANCE_RATE_ON_GAIN";
export type FundFeeAccrualStatus = "ACCRUED" | "POSTED" | "PARTIALLY_PAID" | "PAID";

export interface FundFeeSetup {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  feeType: FundFeeType;
  calculationMethod: FundFeeCalculationMethod;
  feeName: string;
  expenseType?: string | null;
  feeRate?: number | null;
  fixedAmount?: number | null;
  highWatermarkEnabled: boolean;
  highWatermarkNav?: number | null;
  hurdleRate?: number | null;
  hurdleBaseNav?: number | null;
  hurdleStartDate?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  expenseAccountCode?: string | null;
  payableAccountCode?: string | null;
  payeeName?: string | null;
  isActive: boolean;
  notes?: string | null;
}

export interface FundFeeAccrual {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  feeSetup: FundFeeSetup;
  feeType: FundFeeType;
  feeName: string;
  accrualDate: string;
  periodStart: string;
  periodEnd: string;
  navPerUnit?: number | null;
  totalUnits?: number | null;
  totalAssets?: number | null;
  totalLiabilities?: number | null;
  netAssets?: number | null;
  referenceNav?: number | null;
  rateApplied?: number | null;
  baseAmount?: number | null;
  accruedAmount: number;
  paidAmount: number;
  accrualStatus: FundFeeAccrualStatus;
  journalReference?: string | null;
  paymentReference?: string | null;
  notes?: string | null;
}

export interface FundFeePayment {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  feeSetup?: FundFeeSetup | null;
  fundBankAccount?: {
    id: number;
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
  } | null;
  paymentReference: string;
  paymentDate: string;
  requestedAmount: number;
  appliedAmount: number;
  paymentStatus: "POSTED" | "CANCELLED";
  journalReference?: string | null;
  payeeName?: string | null;
  notes?: string | null;
}

export interface SaveFundFeeSetupDTO {
  fund: { id: number };
  feeType: FundFeeType;
  calculationMethod: FundFeeCalculationMethod;
  feeName: string;
  expenseType?: string;
  feeRate?: number | null;
  fixedAmount?: number | null;
  highWatermarkEnabled?: boolean;
  highWatermarkNav?: number | null;
  hurdleRate?: number | null;
  hurdleBaseNav?: number | null;
  hurdleStartDate?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  expenseAccountCode?: string;
  payableAccountCode?: string;
  payeeName?: string;
  isActive?: boolean;
  notes?: string;
}

export interface FeePaymentDTO {
  fundId: number;
  feeSetupId: number;
  fundBankAccountId?: number;
  paymentDate: string;
  amount?: number | null;
  payeeName?: string;
  notes?: string;
}

export default function useFeeEngine() {
  const [setups, setSetups] = useState<FundFeeSetup[]>([]);
  const [accruals, setAccruals] = useState<FundFeeAccrual[]>([]);
  const [payments, setPayments] = useState<FundFeePayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      setError(err.response?.data?.message || fallback);
    } else {
      setError(fallback);
    }
  };

  const fetchSetups = async (fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundFeeSetup[]>("/transaction/fee-engine/setups", { params: { fundId } });
      setSetups(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch fee setups");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveSetup = async (payload: SaveFundFeeSetupDTO, id?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = id
        ? await api.put<FundFeeSetup>(`/transaction/fee-engine/setups/${id}`, payload)
        : await api.post<FundFeeSetup>("/transaction/fee-engine/setups", payload);
      await fetchSetups(payload.fund.id);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to save fee setup");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteSetup = async (id: number, fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/fee-engine/setups/${id}`);
      await fetchSetups(fundId);
    } catch (err) {
      handleError(err, "Failed to delete fee setup");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchAccruals = async (fundId: number, fromDate?: string, toDate?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundFeeAccrual[]>("/transaction/fee-engine/accruals", {
        params: { fundId, fromDate, toDate },
      });
      setAccruals(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch fee accruals");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const generateAccruals = async (fundId: number, fromDate: string, toDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundFeeAccrual[]>("/transaction/fee-engine/accruals/generate", {
        fundId,
        fromDate,
        toDate,
      });
      await fetchAccruals(fundId, fromDate, toDate);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to generate fee accruals");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postMonthlyAccruals = async (fundId: number, periodDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundFeeAccrual[]>("/transaction/fee-engine/accruals/post", {
        fundId,
        periodDate,
      });
      await fetchAccruals(fundId);
      await fetchPayments(fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to post monthly accruals");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async (fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundFeePayment[]>("/transaction/fee-engine/payments", { params: { fundId } });
      setPayments(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch fee payments");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createPayment = async (payload: FeePaymentDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundFeePayment>("/transaction/fee-engine/payments", payload);
      await fetchPayments(payload.fundId);
      await fetchAccruals(payload.fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to record fee payment");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    setups,
    accruals,
    payments,
    loading,
    error,
    fetchSetups,
    saveSetup,
    deleteSetup,
    fetchAccruals,
    generateAccruals,
    postMonthlyAccruals,
    fetchPayments,
    createPayment,
  };
}