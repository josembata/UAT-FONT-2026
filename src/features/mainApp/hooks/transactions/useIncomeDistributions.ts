import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type IncomeDistributionType = "DIVIDEND" | "PROFIT_DISTRIBUTION" | "COUPON" | "OTHER";
export type IncomeDistributionStatus = "ACCRUED" | "RECEIVED" | "DECLARED" | "PROCESSING" | "COMPLETED" | "CANCELLED";
export type IncomeDistributionLineStatus = "PENDING" | "PAID" | "REINVESTED" | "CANCELLED";

export interface IncomeDistribution {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  distributionReference: string;
  incomeType: IncomeDistributionType;
  accrualDate: string;
  declarationDate?: string | null;
  recordDate?: string | null;
  paymentDate?: string | null;
  reinvestmentNavDate?: string | null;
  grossAmount: number;
  receivableAmount: number;
  receivedAmount: number;
  totalUnitsEligible: number;
  distributionPerUnit: number;
  totalWithholdingTax: number;
  totalNetAmount: number;
  defaultReinvest: boolean;
  status: IncomeDistributionStatus;
  receivableJournalReference?: string | null;
  receiptJournalReference?: string | null;
  declarationJournalReference?: string | null;
  notes?: string | null;
}

export interface IncomeDistributionLine {
  id: number;
  distribution: { id: number; distributionReference?: string };
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  investorAccount: {
    id: number;
    accountNumber?: string;
    investor?: { displayName?: string; firstName?: string; lastName?: string } | null;
  };
  unitsEligible: number;
  grossAmount: number;
  withholdingTaxRate: number;
  withholdingTaxAmount: number;
  netAmount: number;
  reinvest: boolean;
  reinvestNavPerUnit?: number | null;
  reinvestUnits?: number | null;
  status: IncomeDistributionLineStatus;
  settlementReference?: string | null;
  notes?: string | null;
}

export interface IncomeAccrualDTO {
  fundId: number;
  shareClassId?: number;
  incomeType: IncomeDistributionType;
  accrualDate: string;
  grossAmount: number;
  recordDate?: string;
  paymentDate?: string;
  notes?: string;
}

export interface IncomeReceiptDTO {
  receiptDate: string;
  amount?: number | null;
}

export interface DistributionDeclarationDTO {
  declarationDate: string;
  recordDate: string;
  paymentDate: string;
  reinvestmentNavDate?: string;
  defaultReinvest?: boolean;
  notes?: string;
}

export interface DistributionLineUpdateDTO {
  reinvest?: boolean;
  withholdingTaxRate?: number | null;
  reinvestNavPerUnit?: number | null;
  notes?: string;
}

export default function useIncomeDistributions() {
  const [distributions, setDistributions] = useState<IncomeDistribution[]>([]);
  const [lines, setLines] = useState<IncomeDistributionLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      setError(err.response?.data?.message || fallback);
    } else {
      setError(fallback);
    }
  };

  const fetchDistributions = async (fundId: number, shareClassId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<IncomeDistribution[]>("/transaction/income-distributions", { params: { fundId, shareClassId } });
      setDistributions(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch income distributions");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchLines = async (distributionId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<IncomeDistributionLine[]>(`/transaction/income-distributions/${distributionId}/lines`);
      setLines(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch entitlement lines");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const accrueIncome = async (payload: IncomeAccrualDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<IncomeDistribution>("/transaction/income-distributions/accrue", payload);
      await fetchDistributions(payload.fundId, payload.shareClassId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to accrue income");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const receiveIncome = async (distributionId: number, fundId: number, payload: IncomeReceiptDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<IncomeDistribution>(`/transaction/income-distributions/${distributionId}/receive`, payload);
      await fetchDistributions(fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to receive accrued income");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const declareDistribution = async (distributionId: number, fundId: number, payload: DistributionDeclarationDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<IncomeDistribution>(`/transaction/income-distributions/${distributionId}/declare`, payload);
      await fetchDistributions(fundId);
      await fetchLines(distributionId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to declare distribution");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateLine = async (lineId: number, distributionId: number, payload: DistributionLineUpdateDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<IncomeDistributionLine>(`/transaction/income-distributions/lines/${lineId}`, payload);
      await fetchLines(distributionId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to update entitlement line");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const processDistribution = async (distributionId: number, fundId: number, processingDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<IncomeDistribution>(`/transaction/income-distributions/${distributionId}/process`, { processingDate });
      await fetchDistributions(fundId);
      await fetchLines(distributionId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to process distribution");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    distributions,
    lines,
    loading,
    error,
    fetchDistributions,
    fetchLines,
    accrueIncome,
    receiveIncome,
    declareDistribution,
    updateLine,
    processDistribution,
  };
}