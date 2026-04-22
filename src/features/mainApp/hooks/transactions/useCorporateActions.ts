import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type CorporateActionType = "COUPON" | "BONUS_ISSUE" | "STOCK_SPLIT" | "RIGHTS_ISSUE" | "CALL" | "MATURITY" | "EARLY_REDEMPTION" | "STATUS_CHANGE";
export type CorporateActionStatus = "DRAFT" | "APPLIED" | "SETTLED" | "CANCELLED";
export type CorporateActionLifecycleStatus = "ACTIVE" | "SUSPENDED" | "CALLED" | "MATURED" | "REDEEMED" | "INACTIVE";

export interface CorporateAction {
  id: number;
  fund: { id: number; fundCode?: string; fundName?: string };
  instrument: { id: number; instrumentCode?: string; instrumentName?: string; assetClass?: string; issuerName?: string | null; maturityDate?: string | null; couponRate?: number | null };
  actionReference: string;
  actionType: CorporateActionType;
  effectiveDate: string;
  recordDate?: string | null;
  paymentDate?: string | null;
  status: CorporateActionStatus;
  resultingLifecycleStatus?: CorporateActionLifecycleStatus | null;
  ratioNumerator?: number | null;
  ratioDenominator?: number | null;
  electionPercent?: number | null;
  affectedQuantity?: number | null;
  subscriptionPrice?: number | null;
  cashAmount?: number | null;
  quantityBefore?: number | null;
  quantityAfter?: number | null;
  priceBefore?: number | null;
  priceAfter?: number | null;
  applicationJournalReference?: string | null;
  settlementJournalReference?: string | null;
  notes?: string | null;
}

export interface SaveCorporateActionDTO {
  id?: number;
  fundId: number;
  instrumentId: number;
  actionType: CorporateActionType;
  effectiveDate: string;
  recordDate?: string;
  paymentDate?: string;
  resultingLifecycleStatus?: CorporateActionLifecycleStatus;
  ratioNumerator?: number | null;
  ratioDenominator?: number | null;
  electionPercent?: number | null;
  affectedQuantity?: number | null;
  subscriptionPrice?: number | null;
  cashAmount?: number | null;
  notes?: string;
}

export default function useCorporateActions() {
  const [actions, setActions] = useState<CorporateAction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      setError(err.response?.data?.message || fallback);
    } else {
      setError(fallback);
    }
  };

  const fetchActions = async (fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<CorporateAction[]>("/transaction/corporate-actions", { params: { fundId } });
      setActions(response.data);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to fetch corporate actions");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveAction = async (payload: SaveCorporateActionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = payload.id == null
        ? await api.post<CorporateAction>("/transaction/corporate-actions", payload)
        : await api.put<CorporateAction>(`/transaction/corporate-actions/${payload.id}`, payload);
      await fetchActions(payload.fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to save corporate action");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const applyAction = async (actionId: number, fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<CorporateAction>(`/transaction/corporate-actions/${actionId}/apply`);
      await fetchActions(fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to apply corporate action");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const settleAction = async (actionId: number, fundId: number, settlementDate?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<CorporateAction>(`/transaction/corporate-actions/${actionId}/settle`, settlementDate ? { settlementDate } : {});
      await fetchActions(fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to settle corporate action");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelAction = async (actionId: number, fundId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<CorporateAction>(`/transaction/corporate-actions/${actionId}/cancel`);
      await fetchActions(fundId);
      return response.data;
    } catch (err) {
      handleError(err, "Failed to cancel corporate action");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    actions,
    loading,
    error,
    fetchActions,
    saveAction,
    applyAction,
    settleAction,
    cancelAction,
  };
}