import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type FundComplianceRuleType =
  | "ISSUER_CONCENTRATION"
  | "ASSET_ALLOCATION_MAX"
  | "LIQUIDITY_MINIMUM"
  | "SHARIAH_NON_COMPLIANT_MAX"
  | "RELATED_PARTY_MAX";

export type FundComplianceBreachStatus = "OPEN" | "WAIVED" | "RESOLVED";
export type FundComplianceBreachStage = "PRE_TRADE" | "POST_TRADE";

export interface FundComplianceRule {
  id: number;
  ruleType: FundComplianceRuleType;
  ruleName: string;
  scopeCode?: string | null;
  scopeLabel?: string | null;
  limitPercent: number;
  liquidityDays?: number | null;
  hardStop: boolean;
  active: boolean;
  notes?: string | null;
  createdAt?: string | null;
}

export interface SaveFundComplianceRuleDTO {
  id?: number;
  fundId: number;
  ruleType: FundComplianceRuleType;
  ruleName: string;
  scopeCode?: string;
  scopeLabel?: string;
  limitPercent: number;
  liquidityDays?: number;
  hardStop: boolean;
  active: boolean;
  notes?: string;
}

export interface FundComplianceBreach {
  id: number;
  breachReference: string;
  breachStage: FundComplianceBreachStage;
  sourceType: string;
  sourceReference?: string | null;
  scopeLabel?: string | null;
  status: FundComplianceBreachStatus;
  summary: string;
  details?: string | null;
  measuredPercent?: number | null;
  limitPercent?: number | null;
  variancePercent?: number | null;
  valuationDate?: string | null;
  resolutionComment?: string | null;
  createdAt?: string | null;
  resolvedAt?: string | null;
  rule?: FundComplianceRule | null;
}

export default function useFundCompliance() {
  const [rules, setRules] = useState<FundComplianceRule[]>([]);
  const [breaches, setBreaches] = useState<FundComplianceBreach[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRules = async (fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundComplianceRule[]>("/transaction/fund-compliance/rules", { params: { fundId } });
      setRules(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch compliance rules", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveRule = async (data: SaveFundComplianceRuleDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id == null
        ? await api.post<FundComplianceRule>("/transaction/fund-compliance/rules", data)
        : await api.put<FundComplianceRule>(`/transaction/fund-compliance/rules/${data.id}`, data);
      await fetchRules(data.fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to save compliance rule", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteRule = async (id: number, fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/fund-compliance/rules/${id}`);
      await fetchRules(fundId);
    } catch (err) {
      handleError(err, "Failed to delete compliance rule", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchBreaches = async (fundId?: number, status?: FundComplianceBreachStatus) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<FundComplianceBreach[]>("/transaction/fund-compliance/breaches", { params: { fundId, status } });
      setBreaches(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch compliance breaches", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const evaluateFund = async (fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundComplianceBreach[]>(`/transaction/fund-compliance/funds/${fundId}/evaluate`);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to evaluate fund compliance", setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateBreachStatus = async (id: number, action: "waive" | "resolve", comment: string | undefined, fundId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<FundComplianceBreach>(`/transaction/fund-compliance/breaches/${id}/${action}`, { comment });
      if (fundId != null) {
        await fetchBreaches(fundId);
      }
      return response.data;
    } catch (err) {
      handleError(err, `Failed to ${action} breach`, setError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    rules,
    breaches,
    loading,
    error,
    fetchRules,
    saveRule,
    deleteRule,
    fetchBreaches,
    evaluateFund,
    updateBreachStatus,
  };
}

function handleError(err: unknown, fallback: string, setError: (value: string | null) => void) {
  if (axios.isAxiosError(err)) {
    setError(err.response?.data?.message || fallback);
    return;
  }
  setError("An unexpected error occurred");
}