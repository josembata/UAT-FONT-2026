import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type TradeOrderSide = "BUY" | "SELL";
export type TradeOrderStatus = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "PARTIALLY_FILLED" | "FILLED" | "CANCELLED";
export type TradeSettlementStatus = "PENDING_INSTRUCTION" | "INSTRUCTED" | "CUSTODIAN_CONFIRMED" | "SETTLED" | "FAILED" | "RECONCILED";
export type TradeSettlementInstructionStatus = "PENDING" | "ISSUED" | "ACKNOWLEDGED";
export type TradeSettlementConfirmationStatus = "PENDING" | "CONFIRMED" | "DISPUTED";

export interface TradeOrder {
  id: number;
  orderReference: string;
  fund: { id: number; fundCode?: string; fundName?: string };
  instrument: { id: number; instrumentCode?: string; instrumentName?: string; assetClass?: string };
  side: TradeOrderSide;
  orderStatus: TradeOrderStatus;
  approvalReference?: string | null;
  approvalStatus?: string | null;
  requiredApprovalLevel: number;
  approvedLevel: number;
  orderQuantity: number;
  limitPrice?: number | null;
  tradeDate?: string | null;
  settlementDate?: string | null;
  brokerName?: string | null;
  brokerAccount?: string | null;
  brokerContact?: string | null;
  notes?: string | null;
  filledQuantity: number;
  averageExecutedPrice?: number | null;
  grossExecutedAmount: number;
  totalFeesAmount: number;
  cancelReason?: string | null;
  approvedAt?: string | null;
  lastExecutedAt?: string | null;
  remainingQuantity?: number;
  completionPercent?: number;
  executionCount?: number;
  settledExecutionCount?: number;
  unsettledExecutionCount?: number;
  failedExecutionCount?: number;
  reconciliationPendingCount?: number;
  settlementStatus?: "NOT_EXECUTED" | "UNSETTLED" | "PARTIALLY_SETTLED" | "SETTLED" | "FAILED";
}

export interface SaveTradeOrderDTO {
  id?: number;
  fund: { id: number };
  instrument: { id: number };
  side: TradeOrderSide;
  orderQuantity: number;
  limitPrice?: number;
  tradeDate?: string;
  settlementDate?: string;
  brokerName?: string;
  brokerAccount?: string;
  brokerContact?: string;
  requiredApprovalLevel?: number;
  notes?: string;
}

export interface TradeOrderExecution {
  id: number;
  dealTicketNumber: string;
  brokerName?: string | null;
  brokerReference?: string | null;
  tradeDate: string;
  settlementDate: string;
  executedQuantity: number;
  executedPrice: number;
  feesAmount: number;
  notes?: string | null;
  grossAmount?: number;
  netAmount?: number;
  settlementWorkflow?: TradeSettlement | null;
}

export interface TradeSettlement {
  id: number;
  settlementReference: string;
  execution?: { id: number; dealTicketNumber?: string; settlementDate?: string | null; tradeOrder?: { id: number; orderReference?: string } };
  counterpartyName?: string | null;
  counterpartyAccount?: string | null;
  counterpartyContact?: string | null;
  custodianName?: string | null;
  custodianAccount?: string | null;
  settlementInstructionReference?: string | null;
  instructionStatus: TradeSettlementInstructionStatus;
  confirmationStatus: TradeSettlementConfirmationStatus;
  settlementStatus: TradeSettlementStatus;
  instructionSentAt?: string | null;
  instructionAcknowledgedAt?: string | null;
  custodianConfirmationReference?: string | null;
  custodianConfirmedAt?: string | null;
  expectedSettlementDate?: string | null;
  actualSettlementDate?: string | null;
  settlementAmount?: number | null;
  failedAt?: string | null;
  failReason?: string | null;
  failResolutionNote?: string | null;
  reconciledAt?: string | null;
  reconciledBy?: { id: number; username?: string; fullName?: string } | null;
  notes?: string | null;
}

export interface TradeSettlementEvent {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  commentText?: string | null;
  eventDetails?: string | null;
  performedAt?: string | null;
  performedBy?: { id: number; username?: string; fullName?: string } | null;
}

export interface TradeOrderExecutionImpactRow {
  phase: "TRADE_DATE" | "SETTLEMENT_DATE";
  positionId?: number | null;
  valuationDate: string;
  positionType: "ASSET" | "LIABILITY";
  positionName: string;
  instrumentId?: number | null;
  instrumentCode?: string | null;
  instrumentName?: string | null;
  quantity: number;
  price: number;
  marketValue: number;
  notes?: string | null;
}

export interface TradeOrderExecutionPortfolioImpact {
  executionId: number;
  dealTicketNumber: string;
  tradeDate?: string | null;
  settlementDate?: string | null;
  rows: TradeOrderExecutionImpactRow[];
}

export interface SaveTradeOrderExecutionDTO {
  brokerName?: string;
  brokerReference?: string;
  tradeDate: string;
  settlementDate: string;
  executedQuantity: number;
  executedPrice: number;
  feesAmount?: number;
  notes?: string;
}

export interface TradeSettlementInstructionDTO {
  counterpartyName?: string;
  counterpartyAccount?: string;
  counterpartyContact?: string;
  custodianName?: string;
  custodianAccount?: string;
  settlementInstructionReference?: string;
  expectedSettlementDate?: string;
  settlementAmount?: number;
  notes?: string;
  comment?: string;
}

export interface TradeSettlementActionDTO {
  comment?: string;
}

export interface TradeSettlementConfirmationDTO {
  confirmationReference?: string;
  comment?: string;
}

export interface TradeSettlementFailureDTO {
  reason: string;
  resolutionNote?: string;
  comment?: string;
}

export interface TradeSettlementCompleteDTO {
  actualSettlementDate?: string;
  settlementAmount?: number;
  comment?: string;
}

export default function useTradeOrders() {
  const [tradeOrders, setTradeOrders] = useState<TradeOrder[]>([]);
  const [executions, setExecutions] = useState<Record<number, TradeOrderExecution[]>>({});
  const [settlements, setSettlements] = useState<Record<number, TradeSettlement[]>>({});
  const [settlementAudit, setSettlementAudit] = useState<Record<number, TradeSettlementEvent[]>>({});
  const [portfolioImpacts, setPortfolioImpacts] = useState<Record<number, TradeOrderExecutionPortfolioImpact[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTradeOrders = async (params?: { fundId?: number; status?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeOrder[]>("/transaction/trade-orders", { params });
      setTradeOrders(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch trade orders");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getTradeOrder = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeOrder>(`/transaction/trade-orders/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch trade order detail");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveTradeOrder = async (data: SaveTradeOrderDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id == null
        ? await api.post<TradeOrder>("/transaction/trade-orders", data)
        : await api.put<TradeOrder>(`/transaction/trade-orders/${data.id}`, data);
      await fetchTradeOrders();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save trade order");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postOrderAction = async (id: number, action: "submit-approval" | "approve" | "reject" | "cancel", comment?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<TradeOrder>(`/transaction/trade-orders/${id}/${action}`, null, { params: { comment } });
      await fetchTradeOrders();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update trade order workflow");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchExecutions = async (tradeOrderId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeOrderExecution[]>(`/transaction/trade-orders/${tradeOrderId}/executions`);
      setExecutions((current) => ({ ...current, [tradeOrderId]: response.data }));
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch deal tickets");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchSettlements = async (tradeOrderId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeSettlement[]>(`/transaction/trade-orders/${tradeOrderId}/settlements`);
      setSettlements((current) => ({ ...current, [tradeOrderId]: response.data }));
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch trade settlements");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchSettlementAudit = async (settlementId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeSettlementEvent[]>(`/transaction/trade-settlements/${settlementId}/audit`);
      setSettlementAudit((current) => ({ ...current, [settlementId]: response.data }));
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch settlement audit");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchPortfolioImpact = async (tradeOrderId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TradeOrderExecutionPortfolioImpact[]>(`/transaction/trade-orders/${tradeOrderId}/portfolio-impact`);
      setPortfolioImpacts((current) => ({ ...current, [tradeOrderId]: response.data }));
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch portfolio impact");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const recordExecution = async (tradeOrderId: number, data: SaveTradeOrderExecutionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<TradeOrderExecution>(`/transaction/trade-orders/${tradeOrderId}/executions`, data);
      await Promise.all([fetchTradeOrders(), fetchExecutions(tradeOrderId), fetchPortfolioImpact(tradeOrderId), fetchSettlements(tradeOrderId)]);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to record deal ticket");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateSettlementInstruction = async (settlementId: number, tradeOrderId: number, data: TradeSettlementInstructionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<TradeSettlement>(`/transaction/trade-settlements/${settlementId}/instruction`, data);
      await Promise.all([fetchTradeOrders(), fetchSettlements(tradeOrderId), fetchExecutions(tradeOrderId)]);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update settlement instruction");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postSettlementAction = async <TPayload extends object | undefined>(
    settlementId: number,
    tradeOrderId: number,
    action: string,
    payload?: TPayload,
  ) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<TradeSettlement>(`/transaction/trade-settlements/${settlementId}/${action}`, payload ?? {});
      await Promise.all([fetchTradeOrders(), fetchSettlements(tradeOrderId), fetchExecutions(tradeOrderId)]);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update settlement workflow");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    tradeOrders,
    executions,
    settlements,
    settlementAudit,
    portfolioImpacts,
    loading,
    error,
    fetchTradeOrders,
    getTradeOrder,
    saveTradeOrder,
    submitTradeOrderForApproval: (id: number, comment?: string) => postOrderAction(id, "submit-approval", comment),
    approveTradeOrder: (id: number, comment?: string) => postOrderAction(id, "approve", comment),
    rejectTradeOrder: (id: number, comment?: string) => postOrderAction(id, "reject", comment),
    cancelTradeOrder: (id: number, comment?: string) => postOrderAction(id, "cancel", comment),
    fetchExecutions,
    fetchSettlements,
    fetchSettlementAudit,
    fetchPortfolioImpact,
    recordExecution,
    updateSettlementInstruction,
    issueSettlementInstruction: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementActionDTO) => postSettlementAction(settlementId, tradeOrderId, "issue-instruction", payload),
    acknowledgeSettlementInstruction: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementActionDTO) => postSettlementAction(settlementId, tradeOrderId, "acknowledge-instruction", payload),
    confirmCustodianSettlement: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementConfirmationDTO) => postSettlementAction(settlementId, tradeOrderId, "confirm-custodian", payload),
    failSettlement: (settlementId: number, tradeOrderId: number, payload: TradeSettlementFailureDTO) => postSettlementAction(settlementId, tradeOrderId, "fail", payload),
    settleTradeSettlement: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementCompleteDTO) => postSettlementAction(settlementId, tradeOrderId, "settle", payload),
    reconcileTradeSettlement: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementActionDTO) => postSettlementAction(settlementId, tradeOrderId, "reconcile", payload),
    reopenTradeSettlement: (settlementId: number, tradeOrderId: number, payload?: TradeSettlementActionDTO) => postSettlementAction(settlementId, tradeOrderId, "reopen", payload),
  };
}