import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import {
  FaChartBar,
  FaChartLine,
  FaDownload,
  FaExchangeAlt,
  FaFileExcel,
  FaFilePdf,
  FaFilter,
  FaMoneyBillWave,
  FaPiggyBank,
  FaPrint,
  FaUniversity,
  FaUser,
} from "react-icons/fa";
import { HiOutlineArrowPath, HiOutlineChartBarSquare, HiOutlineDocumentArrowDown, HiOutlineFunnel, HiOutlineSparkles } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../shared/DataTable";
import useFunds from "../../../hooks/funds/useFunds";
import useFundShareClasses from "../../../hooks/funds/useFundShareClasses";
import useInvestorAccounts from "../../../hooks/investor_management/useInvestorAccounts";
import useAccountingAccounts from "../../../hooks/account_journal/useAccountingAccounts";
import useAccountingReports, {
  type AccountingReportRow,
  type AccountingReportType,
  type CashBankReportRow,
  type GeneralLedgerRow,
  type HoldingsAsOfRow,
  type InvestorStatementRow,
  type JournalEntryReportRow,
  type MaturityScheduleRow,
  type NavReportRow,
  type PortfolioSummaryRow,
  type RedemptionReportRow,
  type SubscriptionReportRow,
  type TransactionHistoryRow,
  type UnitBalanceRow,
} from "../../../hooks/account_journal/useAccountingReports";

type ReportRouteKey =
  | "investor-statement"
  | "transaction-history"
  | "unit-balance-report"
  | "subscription-report"
  | "redemption-report"
  | "nav-report"
  | "portfolio-summary"
  | "cash-bank-report"
  | "general-ledger-report"
  | "journal-entries-report"
  | "holdings-as-of-report"
  | "maturity-schedule-report";

interface ReportFilter {
  name: "fundId" | "accountId" | "shareClassId" | "fromDate" | "toDate" | "asOfDate" | "status" | "accountCode";
  label: string;
  type: "select" | "date" | "text";
}

interface ReportColumn {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  render: (row: AccountingReportRow) => string;
}

interface ReportConfig {
  route: ReportRouteKey;
  type: AccountingReportType;
  name: string;
  description: string;
  icon: ReactNode;
  color: string;
  filters: ReportFilter[];
  columns: ReportColumn[];
  validate?: (filters: ReportFilters) => string | null;
}

interface ReportFilters {
  fundId: string;
  accountId: string;
  shareClassId: string;
  fromDate: string;
  toDate: string;
  asOfDate: string;
  status: string;
  accountCode: string;
}

const defaultFilters: ReportFilters = {
  fundId: "",
  accountId: "",
  shareClassId: "",
  fromDate: "",
  toDate: "",
  asOfDate: "",
  status: "",
  accountCode: "",
};

const routeToType: Record<ReportRouteKey, AccountingReportType> = {
  "investor-statement": "investor-statement",
  "transaction-history": "transaction-history",
  "unit-balance-report": "unit-balances",
  "subscription-report": "subscriptions",
  "redemption-report": "redemptions",
  "nav-report": "nav",
  "portfolio-summary": "portfolio-summary",
  "cash-bank-report": "cash-bank",
  "general-ledger-report": "general-ledger",
  "journal-entries-report": "journal-entries",
  "holdings-as-of-report": "holdings-as-of",
  "maturity-schedule-report": "maturity-schedule",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

let reportCurrencyCodeContext = "USD";
let reportUseMixedCurrencyContext = false;

function setReportCurrencyContext(currencyCode?: string | null, useMixed = false) {
  reportCurrencyCodeContext = currencyCode || "USD";
  reportUseMixedCurrencyContext = useMixed;
}

const numberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const unitFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

const reportConfigs: ReportConfig[] = [
  {
    route: "investor-statement",
    type: "investor-statement",
    name: "Investor Statement",
    description: "Investor account transactions, balances, and NAV movements.",
    icon: <FaUser />,
    color: "#2563eb",
    filters: [
      { name: "accountId", label: "Investor Account", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    validate: (filters) => (!filters.accountId ? "Investor account is required for investor statement." : null),
    columns: [
      { key: "transactionDate", label: "Date", render: (row) => formatDate((row as InvestorStatementRow).transactionDate) },
      { key: "transactionType", label: "Type", render: (row) => (row as InvestorStatementRow).transactionType || "-" },
      { key: "transactionReference", label: "Reference", render: (row) => (row as InvestorStatementRow).transactionReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as InvestorStatementRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as InvestorStatementRow).shareClassCode || (row as InvestorStatementRow).shareClassName || "Fund default" },
      { key: "accountNumber", label: "Account", render: (row) => (row as InvestorStatementRow).accountNumber || "-" },
      { key: "investorName", label: "Investor", render: (row) => (row as InvestorStatementRow).investorName || "-" },
      { key: "unitsIn", label: "Units In", align: "right", render: (row) => formatUnits((row as InvestorStatementRow).unitsIn) },
      { key: "unitsOut", label: "Units Out", align: "right", render: (row) => formatUnits((row as InvestorStatementRow).unitsOut) },
      { key: "amountIn", label: "Amount In", align: "right", render: (row) => formatCurrency((row as InvestorStatementRow).amountIn) },
      { key: "amountOut", label: "Amount Out", align: "right", render: (row) => formatCurrency((row as InvestorStatementRow).amountOut) },
      { key: "navPerUnit", label: "NAV", align: "right", render: (row) => formatCurrency((row as InvestorStatementRow).navPerUnit) },
      { key: "runningUnitsBalance", label: "Balance Units", align: "right", render: (row) => formatUnits((row as InvestorStatementRow).runningUnitsBalance) },
      { key: "remarks", label: "Remarks", render: (row) => (row as InvestorStatementRow).remarks || "-" },
    ],
  },
  {
    route: "transaction-history",
    type: "transaction-history",
    name: "Transaction History",
    description: "Subscriptions and redemptions across funds and investor accounts.",
    icon: <FaExchangeAlt />,
    color: "#7c3aed",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "accountId", label: "Investor Account", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "transactionDate", label: "Date", render: (row) => formatDate((row as TransactionHistoryRow).transactionDate) },
      { key: "transactionType", label: "Type", render: (row) => (row as TransactionHistoryRow).transactionType || "-" },
      { key: "transactionReference", label: "Reference", render: (row) => (row as TransactionHistoryRow).transactionReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as TransactionHistoryRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as TransactionHistoryRow).shareClassCode || (row as TransactionHistoryRow).shareClassName || "Fund default" },
      { key: "accountNumber", label: "Account", render: (row) => (row as TransactionHistoryRow).accountNumber || "-" },
      { key: "investorName", label: "Investor", render: (row) => (row as TransactionHistoryRow).investorName || "-" },
      { key: "amount", label: "Amount", align: "right", render: (row) => formatCurrency((row as TransactionHistoryRow).amount) },
      { key: "units", label: "Units", align: "right", render: (row) => formatUnits((row as TransactionHistoryRow).units) },
      { key: "navPerUnit", label: "NAV", align: "right", render: (row) => formatCurrency((row as TransactionHistoryRow).navPerUnit) },
      { key: "status", label: "Status", render: (row) => (row as TransactionHistoryRow).status || "-" },
    ],
  },
  {
    route: "unit-balance-report",
    type: "unit-balances",
    name: "Unit Balance Report",
    description: "Unit movements and running balances per investor account.",
    icon: <FaChartBar />,
    color: "#059669",
    filters: [
      { name: "accountId", label: "Investor Account", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "transactionDate", label: "Transaction Date", render: (row) => formatDateTime((row as UnitBalanceRow).transactionDate) },
      { key: "accountNumber", label: "Account", render: (row) => (row as UnitBalanceRow).accountNumber || "-" },
      { key: "investorName", label: "Investor", render: (row) => (row as UnitBalanceRow).investorName || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as UnitBalanceRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as UnitBalanceRow).shareClassCode || (row as UnitBalanceRow).shareClassName || "Fund default" },
      { key: "transactionReference", label: "Reference", render: (row) => (row as UnitBalanceRow).transactionReference || "-" },
      { key: "movementType", label: "Movement", render: (row) => (row as UnitBalanceRow).movementType || "-" },
      { key: "unitsDelta", label: "Units Delta", align: "right", render: (row) => formatUnits((row as UnitBalanceRow).unitsDelta) },
      { key: "balanceUnits", label: "Balance Units", align: "right", render: (row) => formatUnits((row as UnitBalanceRow).balanceUnits) },
      { key: "navPrice", label: "NAV", align: "right", render: (row) => formatCurrency((row as UnitBalanceRow).navPrice) },
      { key: "amount", label: "Amount", align: "right", render: (row) => formatCurrency((row as UnitBalanceRow).amount) },
    ],
  },
  {
    route: "subscription-report",
    type: "subscriptions",
    name: "Subscription Report",
    description: "All subscription activity for the selected period.",
    icon: <FaMoneyBillWave />,
    color: "#16a34a",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "accountId", label: "Investor Account", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "status", label: "Status", type: "text" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "tradeDate", label: "Trade Date", render: (row) => formatDate((row as SubscriptionReportRow).tradeDate) },
      { key: "transactionReference", label: "Reference", render: (row) => (row as SubscriptionReportRow).transactionReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as SubscriptionReportRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as SubscriptionReportRow).shareClassCode || (row as SubscriptionReportRow).shareClassName || "Fund default" },
      { key: "accountNumber", label: "Account", render: (row) => (row as SubscriptionReportRow).accountNumber || "-" },
      { key: "investorName", label: "Investor", render: (row) => (row as SubscriptionReportRow).investorName || "-" },
      { key: "amountSubscribed", label: "Subscribed", align: "right", render: (row) => formatCurrency((row as SubscriptionReportRow).amountSubscribed) },
      { key: "receivedAmount", label: "Received", align: "right", render: (row) => formatCurrency((row as SubscriptionReportRow).receivedAmount) },
      { key: "navPerUnit", label: "NAV", align: "right", render: (row) => formatCurrency((row as SubscriptionReportRow).navPerUnit) },
      { key: "unitsAllocated", label: "Units", align: "right", render: (row) => formatUnits((row as SubscriptionReportRow).unitsAllocated) },
      { key: "status", label: "Status", render: (row) => (row as SubscriptionReportRow).status || "-" },
      { key: "postedAt", label: "Posted At", render: (row) => formatDateTime((row as SubscriptionReportRow).postedAt) },
    ],
  },
  {
    route: "redemption-report",
    type: "redemptions",
    name: "Redemption Report",
    description: "Redemption activity, taxes, charges, and net payable amounts.",
    icon: <FaMoneyBillWave />,
    color: "#dc2626",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "accountId", label: "Investor Account", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "status", label: "Status", type: "text" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "tradeDate", label: "Trade Date", render: (row) => formatDate((row as RedemptionReportRow).tradeDate) },
      { key: "transactionReference", label: "Reference", render: (row) => (row as RedemptionReportRow).transactionReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as RedemptionReportRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as RedemptionReportRow).shareClassCode || (row as RedemptionReportRow).shareClassName || "Fund default" },
      { key: "accountNumber", label: "Account", render: (row) => (row as RedemptionReportRow).accountNumber || "-" },
      { key: "investorName", label: "Investor", render: (row) => (row as RedemptionReportRow).investorName || "-" },
      { key: "grossAmount", label: "Gross", align: "right", render: (row) => formatCurrency((row as RedemptionReportRow).grossAmount) },
      { key: "withholdingTaxAmount", label: "WHT", align: "right", render: (row) => formatCurrency((row as RedemptionReportRow).withholdingTaxAmount) },
      { key: "otherChargesAmount", label: "Other Charges", align: "right", render: (row) => formatCurrency((row as RedemptionReportRow).otherChargesAmount) },
      { key: "netAmountPayable", label: "Net Payable", align: "right", render: (row) => formatCurrency((row as RedemptionReportRow).netAmountPayable) },
      { key: "unitsRedeemed", label: "Units", align: "right", render: (row) => formatUnits((row as RedemptionReportRow).unitsRedeemed) },
      { key: "status", label: "Status", render: (row) => (row as RedemptionReportRow).status || "-" },
      { key: "postedAt", label: "Posted At", render: (row) => formatDateTime((row as RedemptionReportRow).postedAt) },
    ],
  },
  {
    route: "nav-report",
    type: "nav",
    name: "NAV Report",
    description: "Historical NAV and net asset movements by fund.",
    icon: <FaChartLine />,
    color: "#d97706",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "navDate", label: "NAV Date", render: (row) => formatDate((row as NavReportRow).navDate) },
      { key: "fundName", label: "Fund", render: (row) => (row as NavReportRow).fundName || "-" },
      { key: "navPerUnit", label: "NAV/Unit", align: "right", render: (row) => formatCurrency((row as NavReportRow).navPerUnit) },
      { key: "totalAssets", label: "Total Assets", align: "right", render: (row) => formatCurrency((row as NavReportRow).totalAssets) },
      { key: "totalLiabilities", label: "Total Liabilities", align: "right", render: (row) => formatCurrency((row as NavReportRow).totalLiabilities) },
      { key: "netAssets", label: "Net Assets", align: "right", render: (row) => formatCurrency((row as NavReportRow).netAssets) },
      { key: "totalUnits", label: "Total Units", align: "right", render: (row) => formatUnits((row as NavReportRow).totalUnits) },
    ],
  },
  {
    route: "portfolio-summary",
    type: "portfolio-summary",
    name: "Portfolio Summary",
    description: "Portfolio positions, weights, and valuations as of a date.",
    icon: <FaPiggyBank />,
    color: "#db2777",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "shareClassId", label: "Share Class", type: "select" },
      { name: "asOfDate", label: "As Of Date", type: "date" },
    ],
    columns: [
      { key: "valuationDate", label: "Valuation Date", render: (row) => formatDate((row as PortfolioSummaryRow).valuationDate) },
      { key: "fundName", label: "Fund", render: (row) => (row as PortfolioSummaryRow).fundName || "-" },
      { key: "instrumentCode", label: "Instrument Code", render: (row) => (row as PortfolioSummaryRow).instrumentCode || "-" },
      { key: "positionType", label: "Position Type", render: (row) => (row as PortfolioSummaryRow).positionType || "-" },
      { key: "positionName", label: "Position Name", render: (row) => (row as PortfolioSummaryRow).positionName || "-" },
      { key: "assetClass", label: "Asset Class", render: (row) => (row as PortfolioSummaryRow).assetClass || "-" },
      { key: "issuerName", label: "Issuer", render: (row) => (row as PortfolioSummaryRow).issuerName || "-" },
      { key: "maturityDate", label: "Maturity", render: (row) => formatDate((row as PortfolioSummaryRow).maturityDate) },
      { key: "couponRate", label: "Coupon %", align: "right", render: (row) => formatPercent((row as PortfolioSummaryRow).couponRate) },
      { key: "yieldRate", label: "Yield %", align: "right", render: (row) => formatPercent((row as PortfolioSummaryRow).yieldRate) },
      { key: "valuationMethod", label: "Valuation", render: (row) => (row as PortfolioSummaryRow).valuationMethod || "-" },
      { key: "quantity", label: "Quantity", align: "right", render: (row) => formatUnits((row as PortfolioSummaryRow).quantity) },
      { key: "price", label: "Price", align: "right", render: (row) => formatCurrency((row as PortfolioSummaryRow).price) },
      { key: "marketValue", label: "Market Value", align: "right", render: (row) => formatCurrency((row as PortfolioSummaryRow).marketValue) },
      { key: "weightPercent", label: "Weight %", align: "right", render: (row) => formatPercent((row as PortfolioSummaryRow).weightPercent) },
    ],
  },
  {
    route: "cash-bank-report",
    type: "cash-bank",
    name: "Cash / Bank Report",
    description: "Journal-based cash movements and running balances.",
    icon: <FaUniversity />,
    color: "#0891b2",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "journalDate", label: "Journal Date", render: (row) => formatDate((row as CashBankReportRow).journalDate) },
      { key: "journalReference", label: "Journal Ref", render: (row) => (row as CashBankReportRow).journalReference || "-" },
      { key: "sourceType", label: "Source Type", render: (row) => (row as CashBankReportRow).sourceType || "-" },
      { key: "sourceReference", label: "Source Ref", render: (row) => (row as CashBankReportRow).sourceReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as CashBankReportRow).fundName || "-" },
      { key: "accountCode", label: "Account Code", render: (row) => (row as CashBankReportRow).accountCode || "-" },
      { key: "accountName", label: "Account Name", render: (row) => (row as CashBankReportRow).accountName || "-" },
      { key: "debitAmount", label: "Debit", align: "right", render: (row) => formatCurrency((row as CashBankReportRow).debitAmount) },
      { key: "creditAmount", label: "Credit", align: "right", render: (row) => formatCurrency((row as CashBankReportRow).creditAmount) },
      { key: "netCashMovement", label: "Net Movement", align: "right", render: (row) => formatCurrency((row as CashBankReportRow).netCashMovement) },
      { key: "runningBalance", label: "Running Balance", align: "right", render: (row) => formatCurrency((row as CashBankReportRow).runningBalance) },
    ],
  },
  {
    route: "general-ledger-report",
    type: "general-ledger",
    name: "General Ledger Report",
    description: "Ledger lines with debit/credit postings and running balances.",
    icon: <FaUniversity />,
    color: "#0f766e",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
      { name: "accountCode", label: "Account Code", type: "select" },
    ],
    columns: [
      { key: "journalDate", label: "Journal Date", render: (row) => formatDate((row as GeneralLedgerRow).journalDate) },
      { key: "journalReference", label: "Journal Ref", render: (row) => (row as GeneralLedgerRow).journalReference || "-" },
      { key: "lineNo", label: "Line", render: (row) => String((row as GeneralLedgerRow).lineNo ?? "-") },
      { key: "sourceType", label: "Source Type", render: (row) => (row as GeneralLedgerRow).sourceType || "-" },
      { key: "sourceReference", label: "Source Ref", render: (row) => (row as GeneralLedgerRow).sourceReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as GeneralLedgerRow).fundName || "-" },
      { key: "accountCode", label: "Account Code", render: (row) => (row as GeneralLedgerRow).accountCode || "-" },
      { key: "accountName", label: "Account Name", render: (row) => (row as GeneralLedgerRow).accountName || "-" },
      { key: "lineDescription", label: "Description", render: (row) => (row as GeneralLedgerRow).lineDescription || "-" },
      { key: "debitAmount", label: "Debit", align: "right", render: (row) => formatCurrency((row as GeneralLedgerRow).debitAmount) },
      { key: "creditAmount", label: "Credit", align: "right", render: (row) => formatCurrency((row as GeneralLedgerRow).creditAmount) },
      { key: "runningBalance", label: "Running Balance", align: "right", render: (row) => formatCurrency((row as GeneralLedgerRow).runningBalance) },
    ],
  },
  {
    route: "journal-entries-report",
    type: "journal-entries",
    name: "Journal Entries Report",
    description: "Journal headers with status, totals and posting timestamps.",
    icon: <FaChartBar />,
    color: "#6d28d9",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
      { name: "status", label: "Status", type: "select" },
    ],
    columns: [
      { key: "journalDate", label: "Journal Date", render: (row) => formatDate((row as JournalEntryReportRow).journalDate) },
      { key: "journalReference", label: "Journal Ref", render: (row) => (row as JournalEntryReportRow).journalReference || "-" },
      { key: "status", label: "Status", render: (row) => (row as JournalEntryReportRow).status || "-" },
      { key: "sourceType", label: "Source Type", render: (row) => (row as JournalEntryReportRow).sourceType || "-" },
      { key: "sourceReference", label: "Source Ref", render: (row) => (row as JournalEntryReportRow).sourceReference || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as JournalEntryReportRow).fundName || "-" },
      { key: "description", label: "Description", render: (row) => (row as JournalEntryReportRow).description || "-" },
      { key: "lineCount", label: "Lines", align: "right", render: (row) => String((row as JournalEntryReportRow).lineCount ?? 0) },
      { key: "totalDebit", label: "Total Debit", align: "right", render: (row) => formatCurrency((row as JournalEntryReportRow).totalDebit) },
      { key: "totalCredit", label: "Total Credit", align: "right", render: (row) => formatCurrency((row as JournalEntryReportRow).totalCredit) },
      { key: "postedAt", label: "Posted At", render: (row) => formatDateTime((row as JournalEntryReportRow).postedAt) },
      { key: "createdAt", label: "Created At", render: (row) => formatDateTime((row as JournalEntryReportRow).createdAt) },
    ],
  },
  {
    route: "holdings-as-of-report",
    type: "holdings-as-of",
    name: "Holdings As Of Report",
    description: "Snapshot holdings with market value and unrealized P/L.",
    icon: <FaPiggyBank />,
    color: "#0ea5e9",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "asOfDate", label: "As Of Date", type: "date" },
    ],
    columns: [
      { key: "asOfDate", label: "As Of Date", render: (row) => formatDate((row as HoldingsAsOfRow).asOfDate) },
      { key: "investorName", label: "Investor", render: (row) => (row as HoldingsAsOfRow).investorName || "-" },
      { key: "accountNumber", label: "Account", render: (row) => (row as HoldingsAsOfRow).accountNumber || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as HoldingsAsOfRow).fundName || "-" },
      { key: "shareClass", label: "Share Class", render: (row) => (row as HoldingsAsOfRow).shareClassCode || (row as HoldingsAsOfRow).shareClassName || "Fund default" },
      { key: "units", label: "Units", align: "right", render: (row) => formatUnits((row as HoldingsAsOfRow).units) },
      { key: "navPerUnit", label: "NAV/Unit", align: "right", render: (row) => formatCurrency((row as HoldingsAsOfRow).navPerUnit) },
      { key: "marketValue", label: "Market Value", align: "right", render: (row) => formatCurrency((row as HoldingsAsOfRow).marketValue) },
      { key: "averageCost", label: "Avg Cost", align: "right", render: (row) => formatCurrency((row as HoldingsAsOfRow).averageCost) },
      { key: "costBasis", label: "Cost Basis", align: "right", render: (row) => formatCurrency((row as HoldingsAsOfRow).costBasis) },
      { key: "unrealizedGainLoss", label: "Unrealized P/L", align: "right", render: (row) => formatCurrency((row as HoldingsAsOfRow).unrealizedGainLoss) },
    ],
  },
  {
    route: "maturity-schedule-report",
    type: "maturity-schedule",
    name: "Maturity Schedule Report",
    description: "Upcoming maturities and expected proceeds by instrument.",
    icon: <FaChartLine />,
    color: "#f97316",
    filters: [
      { name: "fundId", label: "Fund", type: "select" },
      { name: "fromDate", label: "From Date", type: "date" },
      { name: "toDate", label: "To Date", type: "date" },
    ],
    columns: [
      { key: "maturityDate", label: "Maturity Date", render: (row) => formatDate((row as MaturityScheduleRow).maturityDate) },
      { key: "instrumentCode", label: "Instrument Code", render: (row) => (row as MaturityScheduleRow).instrumentCode || "-" },
      { key: "positionName", label: "Position", render: (row) => (row as MaturityScheduleRow).positionName || "-" },
      { key: "instrumentType", label: "Instrument", render: (row) => (row as MaturityScheduleRow).instrumentType || "-" },
      { key: "assetClass", label: "Asset Class", render: (row) => (row as MaturityScheduleRow).assetClass || "-" },
      { key: "issuerName", label: "Issuer", render: (row) => (row as MaturityScheduleRow).issuerName || "-" },
      { key: "fundName", label: "Fund", render: (row) => (row as MaturityScheduleRow).fundName || "-" },
      { key: "principalAmount", label: "Principal", align: "right", render: (row) => formatCurrency((row as MaturityScheduleRow).principalAmount) },
      { key: "couponRate", label: "Coupon %", align: "right", render: (row) => formatPercent((row as MaturityScheduleRow).couponRate) },
      { key: "yieldRate", label: "Yield %", align: "right", render: (row) => formatPercent((row as MaturityScheduleRow).yieldRate) },
      { key: "expectedInterest", label: "Expected Interest", align: "right", render: (row) => formatCurrency((row as MaturityScheduleRow).expectedInterest) },
      { key: "totalMaturityValue", label: "Maturity Value", align: "right", render: (row) => formatCurrency((row as MaturityScheduleRow).totalMaturityValue) },
      { key: "daysToMaturity", label: "Days", align: "right", render: (row) => String((row as MaturityScheduleRow).daysToMaturity ?? "-") },
    ],
  },
];

export default function Reports() {
  const location = useLocation();
  const routeKey = getCurrentRouteKey(location.pathname);
  const currentType = routeToType[routeKey];
  const currentReport = reportConfigs.find((config) => config.type === currentType) ?? reportConfigs[0];

  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [resultSearch, setResultSearch] = useState("");

  const { funds, fetchFunds } = useFunds();
  const { shareClasses, fetchShareClasses } = useFundShareClasses();
  const { investorAccounts, fetchInvestorAccounts } = useInvestorAccounts();
  const { accounts, fetchAccounts } = useAccountingAccounts();
  const { rows, loading, error, fetchReport, clearRows } = useAccountingReports();

  useEffect(() => {
    void Promise.allSettled([fetchFunds(), fetchShareClasses(), fetchInvestorAccounts(), fetchAccounts()]);
  }, []);

  useEffect(() => {
    void fetchShareClasses(filters.fundId ? Number(filters.fundId) : undefined);
  }, [filters.fundId]);

  useEffect(() => {
    setFilters(defaultFilters);
    setValidationError(null);
    setHasGenerated(false);
    clearRows();
  }, [currentType]);

  const accountOptions = useMemo(
    () => investorAccounts.map((account) => ({
      value: String(account.id),
      label: `${account.accountNumber}${account.investor?.displayName ? ` - ${account.investor.displayName}` : ""}${account.fund?.fundName ? ` (${account.fund.fundName})` : ""}`,
    })),
    [investorAccounts],
  );

  const shareClassOptions = useMemo(
    () => shareClasses.map((shareClass) => ({
      value: String(shareClass.id),
      label: `${shareClass.classCode || shareClass.className || `Class ${shareClass.id}`}${shareClass.classType ? ` · ${shareClass.classType}` : ""}`,
    })),
    [shareClasses],
  );

  const filteredRows = useMemo(() => {
    if (!filters.shareClassId) {
      return rows;
    }
    const selected = shareClasses.find((shareClass) => String(shareClass.id) === filters.shareClassId);
    if (!selected) {
      return rows;
    }
    const selectedId = String(selected.id);
    const selectedCode = (selected.classCode || "").toUpperCase();
    const selectedName = (selected.className || "").toUpperCase();
    return rows.filter((row) => {
      const candidate = row as { shareClassId?: number | string | null; shareClassCode?: string | null; shareClassName?: string | null };
      const rowId = candidate.shareClassId == null ? "" : String(candidate.shareClassId);
      const rowCode = (candidate.shareClassCode || "").toUpperCase();
      const rowName = (candidate.shareClassName || "").toUpperCase();
      return rowId === selectedId || (selectedCode !== "" && rowCode === selectedCode) || (selectedName !== "" && rowName === selectedName);
    });
  }, [filters.shareClassId, rows, shareClasses]);

  const exportRows = useMemo(
    () => filteredRows.map((row) => Object.fromEntries(currentReport.columns.map((column) => [column.label, column.render(row)]))),
    [currentReport.columns, filteredRows],
  );

  const visibleRows = useMemo(() => {
    const term = resultSearch.trim().toLowerCase();
    if (!term) {
      return filteredRows;
    }
    return filteredRows.filter((row) =>
      currentReport.columns.some((column) => String(column.render(row)).toLowerCase().includes(term))
    );
  }, [currentReport.columns, filteredRows, resultSearch]);

  const visibleRowsForTable = useMemo(
    () => visibleRows.map((row, index) => ({ ...row, __rowKey: `${currentReport.type}-${index}-${JSON.stringify(row).slice(0, 80)}` })),
    [currentReport.type, visibleRows],
  );

  const accountCodeOptions = useMemo(
    () => accounts.map((account) => account.accountCode).filter((code): code is string => Boolean(code && code.trim())),
    [accounts],
  );

  const currentFundLabel = useMemo(() => {
    if (!filters.fundId) return "All funds";
    const selectedFund = funds.find((fund) => String(fund.id) === String(filters.fundId));
    return selectedFund?.fundName || selectedFund?.fundCode || "Selected fund";
  }, [filters.fundId, funds]);

  const reportCurrencyContext = useMemo(() => {
    const selectedFund = filters.fundId
      ? funds.find((fund) => String(fund.id) === String(filters.fundId))
      : undefined;

    if (selectedFund?.baseCurrency?.currencyCode) {
      return {
        currencyCode: selectedFund.baseCurrency.currencyCode,
        label: selectedFund.baseCurrency.currencyCode,
        mixed: false,
      };
    }

    const selectedAccount = filters.accountId
      ? investorAccounts.find((account) => String(account.id) === String(filters.accountId))
      : undefined;
    const accountFund = selectedAccount?.fund?.id
      ? funds.find((fund) => fund.id === selectedAccount.fund?.id)
      : undefined;

    if (accountFund?.baseCurrency?.currencyCode) {
      return {
        currencyCode: accountFund.baseCurrency.currencyCode,
        label: accountFund.baseCurrency.currencyCode,
        mixed: false,
      };
    }

    return {
      currencyCode: "USD",
      label: "Mixed currencies",
      mixed: true,
    };
  }, [filters.fundId, filters.accountId, funds, investorAccounts]);
  useEffect(() => {
    setReportCurrencyContext(reportCurrencyContext.currencyCode, reportCurrencyContext.mixed);
  }, [reportCurrencyContext.currencyCode, reportCurrencyContext.mixed]);

  const dataColumns = useMemo<Column<AccountingReportRow>[]>(
    () =>
      currentReport.columns.map((column) => ({
        key: column.key,
        label: column.label,
        sortable: true,
        align: column.align,
        render: (_value, row) => {
          const rendered = column.render(row);
          if (column.key.toLowerCase().includes("status")) {
            const normalized = rendered.toUpperCase();
            const variant =
              normalized === "POSTED" || normalized === "APPLIED"
                ? "success"
                : normalized === "DRAFT" || normalized === "PENDING" || normalized === "PREVIEWED"
                  ? "warning"
                  : normalized === "REVERSED" || normalized === "FAILED" || normalized === "CANCELLED"
                    ? "danger"
                    : "default";
            return <Badge variant={variant}>{rendered}</Badge>;
          }

          if (column.align === "right") {
            return <span style={{ fontVariantNumeric: "tabular-nums", display: "block" }}>{rendered}</span>;
          }

          return rendered;
        },
      })),
    [currentReport.columns],
  );

  const handleFilterChange = (name: keyof ReportFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "fundId" ? { shareClassId: "" } : {}),
    }));
  };

  const handleGenerateReport = async () => {
    const validationMessage = currentReport.validate?.(filters) ?? null;
    if (validationMessage) {
      setValidationError(validationMessage);
      setHasGenerated(false);
      return;
    }

    setValidationError(null);
    try {
      await fetchReport(currentReport.type, {
        fundId: filters.fundId ? Number(filters.fundId) : undefined,
        accountId: filters.accountId ? Number(filters.accountId) : undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
        asOfDate: filters.asOfDate || undefined,
        status: currentReport.type === "journal-entries" ? filters.status || undefined : undefined,
        accountCode: currentReport.type === "general-ledger" ? filters.accountCode || undefined : undefined,
      });
      setHasGenerated(true);
    } catch {
      setHasGenerated(false);
    }
  };

  const handleExport = async (format: "pdf" | "excel" | "print" | "download") => {
    if (exportRows.length === 0) {
      window.alert("No report data to export. Generate a report first.");
      return;
    }

    const fileName = `${currentReport.name.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}`;

    if (format === "download") {
      downloadCsv(exportRows, fileName);
      return;
    }

    if (format === "excel") {
      await exportExcel(exportRows, fileName);
      return;
    }

    if (format === "print") {
      printTable(currentReport.name, exportRows);
      return;
    }

    await exportPdf(currentReport.name, exportRows, fileName);
  };

  return (
    <div className="inv-table-wrap inv-report-shell">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Reports Centre</div>
          <div className="inv-toolbar-sub">Investor, transaction, portfolio, treasury, and accounting intelligence in one premium register.</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{reportConfigs.length} report templates</span>
          </div>
          <div className="inv-stats-pill">
            <HiOutlineSparkles style={{ width: 13, height: 13 }} />
            <span>{currentReport.name}</span>
          </div>
        </div>
      </div>

      <div className="inv-report-hero">
        <div style={reportHeroCopyStyle}>
          <div style={reportHeroBadgeStyle}>
            <span style={reportHeroBadgeDotStyle} />
            Active Report Surface
          </div>
          <h2 style={reportHeroTitleStyle}>{currentReport.name}</h2>
          <p style={reportHeroTextStyle}>{currentReport.description}</p>
          <div style={reportMiniStatsStyle}>
            <div style={reportMiniStatCardStyle}>
              <span style={reportMiniStatLabelStyle}>Scope</span>
              <strong style={reportMiniStatValueStyle}>{currentFundLabel}</strong>
            </div>
            <div style={reportMiniStatCardStyle}>
              <span style={reportMiniStatLabelStyle}>Currency</span>
              <strong style={reportMiniStatValueStyle}>{reportCurrencyContext.label}</strong>
            </div>
            <div style={reportMiniStatCardStyle}>
              <span style={reportMiniStatLabelStyle}>Rows In View</span>
              <strong style={reportMiniStatValueStyle}>{visibleRows.length}</strong>
            </div>
          </div>
        </div>
      </div>

      <TableContainer
        title={`${currentReport.name} Filters`}
        subtitle="Refine parameters before generating a backend-backed report result."
        stats={<StatsPill><HiOutlineFunnel style={{ fontSize: "15px" }} /><span>{currentReport.filters.length} active filters</span></StatsPill>}
        actions={
          <>
            <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => { setFilters(defaultFilters); setValidationError(null); setResultSearch(""); clearRows(); setHasGenerated(false); }}>
              <HiOutlineArrowPath />
              <span>Reset</span>
            </button>
            <button type="button" className="inv-btn-create" onClick={() => void handleGenerateReport()} disabled={loading}>
              <span className="inv-btn-create-icon">+</span>
              {loading ? "Generating..." : "Generate Report"}
            </button>
          </>
        }
      >
        <div className="inv-report-panel" style={filterPanelStyle}>
          <div className="inv-report-filter-grid">
            {currentReport.filters.map((filter) => (
              <label key={filter.name} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <span style={filterLabelStyle}>{filter.label}</span>
                {renderFilterInput(filter, filters, handleFilterChange, funds, accountOptions, shareClassOptions, accountCodeOptions)}
              </label>
            ))}
          </div>

          {validationError && <div style={errorStyle}>{validationError}</div>}
          {error && <div style={errorStyle}>{error}</div>}
        </div>
      </TableContainer>

      {hasGenerated && (
        <TableContainer
          title={currentReport.name}
          subtitle={`${visibleRows.length} record${visibleRows.length === 1 ? "" : "s"} in the current view`}
          stats={<StatsPill><HiOutlineChartBarSquare style={{ fontSize: "15px" }} /><span>{reportCurrencyContext.label}</span></StatsPill>}
          actions={
            <div className="inv-report-actions">
              <SearchInput value={resultSearch} onChange={setResultSearch} placeholder="Filter generated rows..." />
              <div className="inv-report-export-row">
                <ExportButton onClick={() => void handleExport("pdf")} color="#dc2626" icon={<FaFilePdf />} label="PDF" />
                <ExportButton onClick={() => void handleExport("excel")} color="#16a34a" icon={<FaFileExcel />} label="Excel" />
                <ExportButton onClick={() => void handleExport("print")} color="#475569" icon={<FaPrint />} label="Print" />
                <ExportButton onClick={() => void handleExport("download")} color="#2563eb" icon={<FaDownload />} label="CSV" />
              </div>
            </div>
          }
        >
          <div className="inv-report-result-head">
            <div>
              <div style={{ color: "var(--inv-ink-900)", fontWeight: 700, fontSize: 14 }}>Generated result view</div>
              <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: "13px" }}>Display currency: {reportCurrencyContext.label}</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <div className="inv-stats-pill">
                <FaFilter style={{ width: 11, height: 11 }} />
                <span>{currentReport.filters.length} filters applied</span>
              </div>
              <div className="inv-stats-pill">
                <HiOutlineDocumentArrowDown style={{ width: 11, height: 11 }} />
                <span>{exportRows.length} exportable rows</span>
              </div>
            </div>
          </div>

          <div className="inv-report-table-pad">
            <DataTable
              data={visibleRowsForTable}
              columns={dataColumns}
              rowKey="__rowKey"
              loading={loading}
              emptyMessage="No data returned for the selected filters."
            />
          </div>
        </TableContainer>
      )}
    </div>
  );
}

function renderFilterInput(
  filter: ReportFilter,
  filters: ReportFilters,
  onChange: (name: keyof ReportFilters, value: string) => void,
  funds: Array<{ id: number; fundName: string; fundCode: string }>,
  accountOptions: Array<{ value: string; label: string }>,
  shareClassOptions: Array<{ value: string; label: string }>,
  accountCodeOptions: string[],
) {
  if (filter.type === "date") {
    return (
      <input
        type="date"
        className="inv-input"
        value={filters[filter.name]}
        onChange={(event) => onChange(filter.name, event.target.value)}
      />
    );
  }

  if (filter.type === "text") {
    return (
      <input
        type="text"
        className="inv-input"
        value={filters[filter.name]}
        placeholder="Enter status"
        onChange={(event) => onChange(filter.name, event.target.value)}
      />
    );
  }

  if (filter.name === "status") {
    return (
      <select className="inv-select" value={filters.status} onChange={(event) => onChange("status", event.target.value)}>
        <option value="">All</option>
        <option value="DRAFT">DRAFT</option>
        <option value="POSTED">POSTED</option>
        <option value="REVERSED">REVERSED</option>
      </select>
    );
  }

  const options = filter.name === "fundId"
    ? funds.map((fund) => ({ value: String(fund.id), label: fund.fundName || fund.fundCode }))
    : filter.name === "shareClassId"
      ? shareClassOptions
    : filter.name === "accountCode"
      ? accountCodeOptions.map((code) => ({ value: code, label: code }))
      : accountOptions;

  return (
    <select className="inv-select" value={filters[filter.name]} onChange={(event) => onChange(filter.name, event.target.value)}>
      <option value="">All</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function ExportButton({ onClick, color, icon, label }: { onClick: () => void; color: string; icon: ReactNode; label: string }) {
  return (
    <button
      type="button"
      className="inv-action-btn"
      onClick={onClick}
      style={{ backgroundColor: color, color: "#ffffff", borderColor: `${color}22`, minHeight: 34, padding: "0 12px", boxShadow: "none", whiteSpace: "nowrap", flex: "0 0 auto" }}
    >
      <span style={{ marginRight: "6px" }}>{icon}</span>
      {label}
    </button>
  );
}

function getCurrentRouteKey(pathname: string): ReportRouteKey {
  const route = pathname.split("/").pop() as ReportRouteKey | undefined;
  if (route && route in routeToType) {
    return route;
  }
  return "investor-statement";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return value.slice(0, 10);
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  return value.replace("T", " ").slice(0, 16);
}

function formatCurrency(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "-";
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";

  if (reportUseMixedCurrencyContext) {
    return numberFormatter.format(numericValue);
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: reportCurrencyCodeContext,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericValue);
  } catch {
    return currencyFormatter.format(numericValue);
  }
}

function formatUnits(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "-";
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? unitFormatter.format(numericValue) : "-";
}

function formatPercent(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "-";
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numberFormatter.format(numericValue)}%` : "-";
}

function toCsv(data: Array<Record<string, string>>) {
  if (data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const rows = data.map((row) => headers.map((header) => escapeCsv(row[header] ?? "")).join(","));
  return [headers.join(","), ...rows].join("\n");
}

function escapeCsv(value: string) {
  if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadCsv(data: Array<Record<string, string>>, fileName: string) {
  const csv = toCsv(data);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.csv`;
  link.click();
  window.URL.revokeObjectURL(url);
}

async function exportExcel(data: Array<Record<string, string>>, fileName: string) {
  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.xlsx`;
  link.click();
  window.URL.revokeObjectURL(url);
}

async function exportPdf(title: string, data: Array<Record<string, string>>, fileName: string) {
  const jsPDF = (await import("jspdf")).default;
  const autoTable = (await import("jspdf-autotable")).default;
  const headers = data.length > 0 ? Object.keys(data[0]) : [];
  const rows = data.map((row) => headers.map((header) => row[header] ?? "-"));

  const doc = new jsPDF({ orientation: headers.length > 8 ? "landscape" : "portrait" });
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 26);

  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 32,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [37, 99, 235] },
  });

  doc.save(`${fileName}.pdf`);
}

function printTable(title: string, data: Array<Record<string, string>>) {
  const printWindow = window.open("", "_blank", "noopener,noreferrer");
  if (!printWindow) return;

  const headers = data.length > 0 ? Object.keys(data[0]) : [];
  const rows = data
    .map(
      (row) =>
        `<tr>${headers.map((header) => `<td>${row[header] ?? "-"}</td>`).join("")}</tr>`,
    )
    .join("");

  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; }
          h1 { margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th, td { border: 1px solid #dbe2ea; padding: 8px; font-size: 12px; text-align: left; }
          th { background: #2563eb; color: white; }
          tr:nth-child(even) { background: #f8fafc; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <div>Generated: ${new Date().toLocaleString()}</div>
        <table>
          <thead><tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
}

const filterPanelStyle = {
  background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
  border: "1px solid rgba(10, 40, 64, 0.1)",
  borderRadius: "10px",
  padding: "18px",
} as const;

const filterLabelStyle = {
  fontSize: "11px",
  fontWeight: 700,
  color: "var(--inv-ink-500)",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
} as const;

const errorStyle = {
  color: "#c0392b",
  fontSize: "12.5px",
  marginTop: "12px",
  padding: "10px 12px",
  background: "var(--inv-red-100)",
  border: "1px solid rgba(192, 57, 43, 0.18)",
  borderRadius: "6px",
} as const;

const reportHeroCopyStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "12px",
} as const;

const reportHeroBadgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  minHeight: "32px",
  padding: "0 12px",
  width: "fit-content",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.9)",
  border: "1px solid rgba(10, 40, 64, 0.08)",
  color: "#8a650f",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
} as const;

const reportHeroBadgeDotStyle = {
  width: "7px",
  height: "7px",
  borderRadius: "50%",
  background: "linear-gradient(180deg, #dfc07d, #c9a961)",
  boxShadow: "0 0 0 4px rgba(201, 169, 97, 0.14)",
} as const;

const reportHeroTitleStyle = {
  margin: 0,
  color: "var(--inv-ink-900)",
  fontFamily: "var(--inv-font-display)",
  fontSize: "30px",
  lineHeight: 1.02,
  letterSpacing: "-0.04em",
} as const;

const reportHeroTextStyle = {
  margin: 0,
  maxWidth: "860px",
  color: "var(--inv-ink-500)",
  fontSize: "14px",
  lineHeight: 1.75,
} as const;

const reportMiniStatsStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
  gap: "12px",
  marginTop: "6px",
} as const;

const reportMiniStatCardStyle = {
  padding: "14px",
  borderRadius: "8px",
  border: "1px solid rgba(10, 40, 64, 0.08)",
  background: "rgba(255,255,255,0.78)",
} as const;

const reportMiniStatLabelStyle = {
  display: "block",
  marginBottom: "6px",
  color: "var(--inv-ink-500)",
  fontSize: "10.5px",
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
} as const;

const reportMiniStatValueStyle = {
  color: "var(--inv-ink-900)",
  fontFamily: "var(--inv-font-display)",
  fontSize: "16px",
  fontWeight: 700,
  letterSpacing: "-0.02em",
} as const;
