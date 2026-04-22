import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface ReportingOverview {
  totalAum: number;
  periodNetFlow: number;
  openBreaches: number;
  openExceptions: number;
  fundsCovered: number;
}

export interface AumTrendRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  navDate: string;
  netAssets: number;
  navPerUnit: number | null;
  totalUnits: number | null;
  periodReturnPercent: number | null;
}

export interface PerformanceAttributionRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  dimensionType: string;
  dimensionLabel: string;
  previousMarketValue: number;
  currentMarketValue: number;
  deltaMarketValue: number;
  contributionPercent: number | null;
}

export interface ExposureRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  dimensionType: string;
  label: string;
  sourceField: string;
  marketValue: number;
  weightPercent: number | null;
}

export interface ExposurePack {
  issuerExposure: ExposureRow[];
  countryExposure: ExposureRow[];
  sectorExposure: ExposureRow[];
}

export interface ComplianceBreachRow {
  breachId: number;
  breachReference: string;
  fundCode: string | null;
  fundName: string | null;
  ruleName: string | null;
  scopeLabel: string | null;
  summary: string;
  measuredPercent: number | null;
  limitPercent: number | null;
  variancePercent: number | null;
  valuationDate: string | null;
  createdDate: string | null;
  status: string;
}

export interface CompliancePack {
  openBreaches: number;
  resolvedBreaches: number;
  openBreachesByRule: Record<string, number>;
  breaches: ComplianceBreachRow[];
}

export interface LiquidityFundRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  currentCash: number;
  projectedClosingBalance: number;
  lowestProjectedBalance: number;
  lowestProjectedDate: string | null;
  coverageRatio7Day: number | null;
  coverageRatioHorizon: number | null;
}

export interface LiquidityAlertRow {
  severity: string;
  fundCode: string | null;
  fundName: string | null;
  title: string;
  message: string;
}

export interface LiquidityPack {
  currentCash: number;
  projectedClosingBalance: number;
  lowestProjectedBalance: number;
  lowestProjectedDate: string | null;
  coverageRatio7Day: number | null;
  coverageRatioHorizon: number | null;
  fundRows: LiquidityFundRow[];
  alerts: LiquidityAlertRow[];
}

export interface ExpenseRatioRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  totalAccruedExpenses: number;
  averageNetAssets: number;
  periodExpenseRatioPercent: number | null;
  outstandingExpenses: number;
  feeBreakdown: Record<string, number>;
}

export interface ExpenseRatioPack {
  rows: ExpenseRatioRow[];
}

export interface BoardPackRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  currentAum: number;
  periodReturnPercent: number | null;
  netFlow: number;
  openBreaches: number;
  liquidityCoveragePercent: number | null;
  expenseRatioPercent: number | null;
  unresolvedExceptions: number;
}

export interface BoardPack {
  rows: BoardPackRow[];
}

export interface RegulatorSubmissionRow {
  fundId: number;
  fundCode: string;
  fundName: string;
  latestNavDate: string | null;
  navPerUnit: number | null;
  netAssets: number;
  investorAccounts: number;
  activeInvestors: number;
  subscriptionsAmount: number;
  redemptionsAmount: number;
  openBreaches: number;
  liquidityCoveragePercent: number | null;
  staleNav: boolean;
  stalePositions: boolean;
  openExceptions: number;
  filingStatus: string;
}

export interface RegulatorPack {
  rows: RegulatorSubmissionRow[];
}

export interface AdvancedManagementReportingResponse {
  asOfDate: string;
  fromDate: string;
  toDate: string;
  overview: ReportingOverview;
  aumTrends: AumTrendRow[];
  performanceAttribution: PerformanceAttributionRow[];
  exposurePack: ExposurePack;
  compliancePack: CompliancePack;
  liquidityPack: LiquidityPack;
  expenseRatioPack: ExpenseRatioPack;
  boardPack: BoardPack;
  regulatorPack: RegulatorPack;
}

export interface AdvancedReportingFilters {
  asOfDate?: string;
  fromDate?: string;
  toDate?: string;
  fundId?: number;
}

export default function useAdvancedManagementReporting() {
  const [report, setReport] = useState<AdvancedManagementReportingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async (filters: AdvancedReportingFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AdvancedManagementReportingResponse>("/transaction/accounting/reports/advanced-management", {
        params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== "")),
      });
      setReport(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to load advanced reporting pack");
      } else {
        setError("Failed to load advanced reporting pack");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    report,
    loading,
    error,
    fetchReport,
  };
}