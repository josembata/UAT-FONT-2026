import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export type AccountingReportType =
  | "investor-statement"
  | "transaction-history"
  | "unit-balances"
  | "subscriptions"
  | "redemptions"
  | "nav"
  | "portfolio-summary"
  | "cash-bank"
  | "general-ledger"
  | "journal-entries"
  | "holdings-as-of"
  | "maturity-schedule";

export interface ReportQueryParams {
  fromDate?: string;
  toDate?: string;
  asOfDate?: string;
  fundId?: number;
  accountId?: number;
  shareClassId?: number;
  status?: string;
  accountCode?: string;
}

export interface InvestorStatementRow {
  transactionDate: string;
  transactionType: string;
  transactionReference: string;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  accountNumber: string;
  investorName: string;
  unitsIn: number;
  unitsOut: number;
  amountIn: number;
  amountOut: number;
  navPerUnit: number;
  runningUnitsBalance: number;
  remarks: string | null;
}

export interface TransactionHistoryRow {
  transactionDate: string;
  transactionType: string;
  transactionReference: string;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  accountNumber: string;
  investorName: string;
  amount: number;
  units: number;
  navPerUnit: number;
  status: string;
}

export interface UnitBalanceRow {
  transactionDate: string;
  accountNumber: string;
  investorName: string;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  transactionReference: string;
  movementType: string;
  unitsDelta: number;
  balanceUnits: number;
  navPrice: number;
  amount: number;
}

export interface SubscriptionReportRow {
  tradeDate: string;
  transactionReference: string;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  accountNumber: string;
  investorName: string;
  amountSubscribed: number;
  navPerUnit: number;
  unitsAllocated: number;
  receivedAmount: number;
  status: string;
  postedAt: string | null;
}

export interface RedemptionReportRow {
  tradeDate: string;
  transactionReference: string;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  accountNumber: string;
  investorName: string;
  unitsRedeemed: number;
  navPerUnit: number;
  grossAmount: number;
  withholdingTaxAmount: number;
  otherChargesAmount: number;
  netAmountPayable: number;
  status: string;
  postedAt: string | null;
}

export interface NavReportRow {
  navDate: string;
  fundId: number;
  fundName: string;
  navPerUnit: number;
  totalAssets: number;
  totalLiabilities: number;
  netAssets: number;
  totalUnits: number;
}

export interface PortfolioSummaryRow {
  valuationDate: string;
  fundId: number;
  fundName: string;
  instrumentId?: number | null;
  instrumentCode?: string | null;
  assetClass?: string | null;
  issuerName?: string | null;
  maturityDate?: string | null;
  couponRate?: number | null;
  yieldRate?: number | null;
  marketName?: string | null;
  shariahStatus?: string | null;
  riskBucket?: string | null;
  valuationMethod?: string | null;
  positionType: string;
  positionName: string;
  quantity: number;
  price: number;
  marketValue: number;
  weightPercent: number;
}

export interface CashBankReportRow {
  journalDate: string;
  journalReference: string;
  sourceType: string;
  sourceReference: string;
  fundName: string;
  accountCode: string;
  accountName: string;
  debitAmount: number;
  creditAmount: number;
  netCashMovement: number;
  runningBalance: number;
}

export interface GeneralLedgerRow {
  journalDate: string;
  journalReference: string;
  lineNo: number;
  sourceType: string;
  sourceReference: string;
  fundName: string;
  accountCode: string;
  accountName: string;
  lineDescription: string;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
}

export interface JournalEntryReportRow {
  journalDate: string;
  journalReference: string;
  status: string;
  sourceType: string;
  sourceReference: string;
  fundName: string;
  description: string;
  lineCount: number;
  totalDebit: number;
  totalCredit: number;
  postedAt: string | null;
  createdAt: string | null;
}

export interface HoldingsAsOfRow {
  asOfDate: string;
  investorId: number;
  investorName: string;
  accountId: number;
  accountNumber: string;
  fundId: number;
  fundName: string;
  shareClassId?: number | null;
  shareClassCode?: string | null;
  shareClassName?: string | null;
  units: number;
  navPerUnit: number;
  marketValue: number;
  averageCost: number;
  costBasis: number;
  unrealizedGainLoss: number;
}

export interface MaturityScheduleRow {
  maturityDate: string;
  instrumentId?: number | null;
  instrumentCode?: string | null;
  positionName: string;
  instrumentType: string;
  assetClass?: string | null;
  issuerName?: string | null;
  fundName: string;
  principalAmount: number;
  couponRate: number;
  yieldRate?: number | null;
  expectedInterest: number;
  totalMaturityValue: number;
  daysToMaturity: number;
}

export type AccountingReportRow =
  | InvestorStatementRow
  | TransactionHistoryRow
  | UnitBalanceRow
  | SubscriptionReportRow
  | RedemptionReportRow
  | NavReportRow
  | PortfolioSummaryRow
  | CashBankReportRow
  | GeneralLedgerRow
  | JournalEntryReportRow
  | HoldingsAsOfRow
  | MaturityScheduleRow;

interface ReportRowMap {
  "investor-statement": InvestorStatementRow;
  "transaction-history": TransactionHistoryRow;
  "unit-balances": UnitBalanceRow;
  subscriptions: SubscriptionReportRow;
  redemptions: RedemptionReportRow;
  nav: NavReportRow;
  "portfolio-summary": PortfolioSummaryRow;
  "cash-bank": CashBankReportRow;
  "general-ledger": GeneralLedgerRow;
  "journal-entries": JournalEntryReportRow;
  "holdings-as-of": HoldingsAsOfRow;
  "maturity-schedule": MaturityScheduleRow;
}

const endpointMap: Record<AccountingReportType, string> = {
  "investor-statement": "/transaction/accounting/reports/investor-statement",
  "transaction-history": "/transaction/accounting/reports/transaction-history",
  "unit-balances": "/transaction/accounting/reports/unit-balances",
  subscriptions: "/transaction/accounting/reports/subscriptions",
  redemptions: "/transaction/accounting/reports/redemptions",
  nav: "/transaction/accounting/reports/nav",
  "portfolio-summary": "/transaction/accounting/reports/portfolio-summary",
  "cash-bank": "/transaction/accounting/reports/cash-bank",
  "general-ledger": "/transaction/accounting/reports/general-ledger",
  "journal-entries": "/transaction/accounting/reports/journal-entries",
  "holdings-as-of": "/transaction/accounting/reports/holdings-as-of",
  "maturity-schedule": "/transaction/accounting/reports/maturity-schedule",
};

function cleanParams(params?: ReportQueryParams) {
  return Object.fromEntries(
    Object.entries(params ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}

export default function useAccountingReports() {
  const [rows, setRows] = useState<AccountingReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async <T extends AccountingReportType>(type: T, params?: ReportQueryParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Array<ReportRowMap[T]>>(endpointMap[type], {
        params: cleanParams(params),
      });
      setRows(response.data as AccountingReportRow[]);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch report");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearRows = () => {
    setRows([]);
    setError(null);
  };

  return {
    rows,
    loading,
    error,
    fetchReport,
    clearRows,
  };
}
