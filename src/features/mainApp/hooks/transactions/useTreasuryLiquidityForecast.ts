import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface ForecastTotals {
  currentCash: number;
  subscriptionInflows7Day: number;
  redemptionOutflows7Day: number;
  tradeSettlementInflows7Day: number;
  tradeSettlementOutflows7Day: number;
  operationalOutflows7Day: number;
  subscriptionInflowsHorizon: number;
  redemptionOutflowsHorizon: number;
  tradeSettlementInflowsHorizon: number;
  tradeSettlementOutflowsHorizon: number;
  operationalOutflowsHorizon: number;
  projectedClosingBalance: number;
  lowestProjectedBalance: number;
  lowestProjectedDate?: string | null;
  liquidAssets7Day: number;
  liquidAssetsHorizon: number;
  coverageRatio7Day: number;
  coverageRatioHorizon: number;
}

export interface DailyLiquidityProjectionRow {
  fundId?: number | null;
  fundCode?: string | null;
  fundName?: string | null;
  projectionDate: string;
  openingBalance: number;
  subscriptionInflows: number;
  tradeSettlementInflows: number;
  totalInflows: number;
  redemptionOutflows: number;
  tradeSettlementOutflows: number;
  operationalOutflows: number;
  totalOutflows: number;
  netMovement: number;
  closingBalance: number;
}

export interface FundLiquiditySummary {
  fundId: number;
  fundCode?: string | null;
  fundName?: string | null;
  currentCash: number;
  subscriptionInflows7Day: number;
  redemptionOutflows7Day: number;
  tradeSettlementInflows7Day: number;
  tradeSettlementOutflows7Day: number;
  operationalOutflows7Day: number;
  subscriptionInflowsHorizon: number;
  redemptionOutflowsHorizon: number;
  tradeSettlementInflowsHorizon: number;
  tradeSettlementOutflowsHorizon: number;
  operationalOutflowsHorizon: number;
  projectedClosingBalance: number;
  lowestProjectedBalance: number;
  lowestProjectedDate?: string | null;
  liquidAssets7Day: number;
  liquidAssetsHorizon: number;
  coverageRatio7Day: number;
  coverageRatioHorizon: number;
  dailyProjection: DailyLiquidityProjectionRow[];
}

export interface PendingCapitalFlowRow {
  flowType: "SUBSCRIPTION" | "REDEMPTION";
  fundId: number;
  fundCode?: string | null;
  fundName?: string | null;
  reference: string;
  investorName?: string | null;
  shareClassName?: string | null;
  expectedDate: string;
  grossAmount: number;
  outstandingAmount: number;
  status?: string | null;
}

export interface PendingTradeSettlementRow {
  fundId: number;
  fundCode?: string | null;
  fundName?: string | null;
  orderReference: string;
  dealTicketNumber: string;
  side?: string | null;
  expectedSettlementDate: string;
  settlementStatus?: string | null;
  inflowAmount: number;
  outflowAmount: number;
  instrumentCode?: string | null;
  instrumentName?: string | null;
  counterpartyName?: string | null;
  settlementId?: number | null;
  settlementReference?: string | null;
  custodianName?: string | null;
  instructionStatus?: string | null;
  confirmationStatus?: string | null;
  failReason?: string | null;
}

export interface PendingOperationalOutflowRow {
  obligationType: "FEE_PAYMENT" | "DISTRIBUTION_PAYOUT" | string;
  fundId: number;
  fundCode?: string | null;
  fundName?: string | null;
  reference: string;
  obligationName?: string | null;
  expectedDate: string;
  outstandingAmount: number;
  status?: string | null;
  notes?: string | null;
  feeAccrualId?: number | null;
  distributionId?: number | null;
  distributionLineId?: number | null;
  sourceReference?: string | null;
  investorName?: string | null;
  shareClassName?: string | null;
  settlementReference?: string | null;
  subtype?: string | null;
  reinvest?: boolean | null;
}

export interface LiquidityLadderRow {
  fundId: number;
  fundCode?: string | null;
  fundName?: string | null;
  valuationDate: string;
  bucketLabel: string;
  bucketStartDays: number;
  bucketEndDays?: number | null;
  marketValue: number;
}

export interface LiquidityAlert {
  severity: "HIGH" | "MEDIUM" | "LOW" | string;
  fundId?: number | null;
  fundCode?: string | null;
  fundName?: string | null;
  title: string;
  message: string;
}

export interface TreasuryLiquidityForecast {
  asOfDate: string;
  horizonDays: number;
  totals: ForecastTotals;
  fundSummaries: FundLiquiditySummary[];
  aggregateDailyProjection: DailyLiquidityProjectionRow[];
  pendingCapitalFlows: PendingCapitalFlowRow[];
  pendingTradeSettlements: PendingTradeSettlementRow[];
  pendingOperationalOutflows: PendingOperationalOutflowRow[];
  liquidityLadder: LiquidityLadderRow[];
  alerts: LiquidityAlert[];
}

export interface TreasuryLiquidityForecastParams {
  fundId?: number;
  asOfDate?: string;
  horizonDays?: number;
}

export default function useTreasuryLiquidityForecast() {
  const [forecast, setForecast] = useState<TreasuryLiquidityForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchForecast = async (params?: TreasuryLiquidityForecastParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<TreasuryLiquidityForecast>("/transaction/treasury-liquidity/forecast", { params });
      setForecast(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch treasury liquidity forecast");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    forecast,
    loading,
    error,
    fetchForecast,
  };
}