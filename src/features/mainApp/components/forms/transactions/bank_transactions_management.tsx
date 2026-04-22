import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaArrowDown, FaArrowUp, FaCheckCircle, FaExchangeAlt, FaFileCsv, FaFilePdf, FaFilter, FaHistory, FaMagic, FaPlus, FaUniversity } from "react-icons/fa";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Overlay from "../overlay";
import "../table.css";
import useFundBankAccounts, { type FundBankAccount } from "../../../hooks/funds/useFundBankAccounts";
import useBankTransactions, {
  type BankAccountSummary,
  type BankTransaction,
  type BankTransactionSourceType,
  type BankTransactionType,
  type DailyCashPositionRow,
  type ReleasedTransactionAuditRow,
  type ReconciliationHistoryRow,
  type ReversedPaymentAuditRow,
  type SaveBankTransactionDTO,
  type UnreconciledAgingRow,
} from "../../../hooks/transactions/useBankTransactions";

type ReconciliationView = "transactions" | "aging" | "cash-position" | "history" | "released-transactions" | "payment-reversals";

interface ExportDataset {
  title: string;
  fileBaseName: string;
  columns: string[];
  rows: string[][];
}

interface FormState {
  fundBankAccountId: string;
  transactionDate: string;
  transactionType: BankTransactionType;
  amount: string;
  referenceNumber: string;
  description: string;
  sourceType: BankTransactionSourceType;
  sourceReference: string;
}

const defaultFormState: FormState = {
  fundBankAccountId: "",
  transactionDate: new Date().toISOString().slice(0, 10),
  transactionType: "DEPOSIT",
  amount: "",
  referenceNumber: "",
  description: "",
  sourceType: "MANUAL",
  sourceReference: "",
};

export default function BankTransactionManagement() {
  const [searchParams] = useSearchParams();
  const { accounts, fetchAccounts } = useFundBankAccounts();
  const {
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
  } = useBankTransactions();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<BankTransaction | null>(null);
  const [filterAccountId, setFilterAccountId] = useState("all");
  const [filterType, setFilterType] = useState<"all" | BankTransactionType>("all");
  const [filterReconciled, setFilterReconciled] = useState<"all" | "reconciled" | "unreconciled">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeView, setActiveView] = useState<ReconciliationView>("transactions");
  const [reportFromDate, setReportFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [reportToDate, setReportToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportAsOfDate, setReportAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportFundId, setReportFundId] = useState<string>("all");
  const [notice, setNotice] = useState<string | null>(null);

  const selectedAccountSummary = useMemo(() => {
    if (filterAccountId === "all") {
      return null;
    }
    return accountSummaries.find((summary) => String(summary.fundBankAccountId) === filterAccountId) || null;
  }, [accountSummaries, filterAccountId]);

  const reportParams = useMemo(() => ({
    fundBankAccountId: filterAccountId !== "all" ? Number(filterAccountId) : undefined,
    fundId: reportFundId !== "all"
      ? Number(reportFundId)
      : selectedAccountSummary?.fundId ?? undefined,
    fromDate: reportFromDate || undefined,
    toDate: reportToDate || undefined,
    asOfDate: reportAsOfDate || undefined,
  }), [filterAccountId, reportFundId, selectedAccountSummary, reportFromDate, reportToDate, reportAsOfDate]);

  useEffect(() => {
    const requestedTab = searchParams.get("tab") as ReconciliationView | null;
    const requestedFromDate = searchParams.get("fromDate");
    const requestedToDate = searchParams.get("toDate");
    const requestedFundId = searchParams.get("fundId");

    if (requestedTab && ["transactions", "aging", "cash-position", "history", "released-transactions", "payment-reversals"].includes(requestedTab)) {
      setActiveView(requestedTab);
    }
    if (requestedFromDate) {
      setReportFromDate(requestedFromDate);
    }
    if (requestedToDate) {
      setReportToDate(requestedToDate);
    }
    if (requestedFundId) {
      setReportFundId(requestedFundId);
    }
  }, [searchParams]);

  const refreshTransactionsAndSummaries = async (accountId = filterAccountId) => {
    await Promise.allSettled([
      fetchTransactions({
        fundBankAccountId: accountId !== "all" ? Number(accountId) : undefined,
      }),
      fetchAccountSummaries(),
    ]);
  };

  const refreshActiveView = async (view = activeView) => {
    if (view === "aging") {
      await fetchUnreconciledAging({
        fundBankAccountId: reportParams.fundBankAccountId,
        fundId: reportParams.fundId,
        asOfDate: reportParams.asOfDate,
      });
      return;
    }
    if (view === "cash-position") {
      await fetchDailyCashPosition({
        fundBankAccountId: reportParams.fundBankAccountId,
        fundId: reportParams.fundId,
        fromDate: reportParams.fromDate,
        toDate: reportParams.toDate,
      });
      return;
    }
    if (view === "history") {
      await fetchReconciliationHistory({
        fundBankAccountId: reportParams.fundBankAccountId,
        fundId: reportParams.fundId,
        fromDate: reportParams.fromDate,
        toDate: reportParams.toDate,
      });
      return;
    }
    if (view === "released-transactions") {
      await fetchReleasedTransactionAudit({
        fundBankAccountId: reportParams.fundBankAccountId,
        fundId: reportParams.fundId,
        fromDate: reportParams.fromDate,
        toDate: reportParams.toDate,
      });
      return;
    }
    if (view === "payment-reversals") {
      await fetchReversedPaymentAudit({
        fundId: reportParams.fundId,
        fromDate: reportParams.fromDate,
        toDate: reportParams.toDate,
      });
    }
  };

  useEffect(() => {
    void Promise.allSettled([fetchAccounts(), refreshTransactionsAndSummaries("all")]);
  }, []);

  useEffect(() => {
    void fetchTransactions({
      fundBankAccountId: filterAccountId !== "all" ? Number(filterAccountId) : undefined,
    });
  }, [filterAccountId]);

  useEffect(() => {
    if (activeView === "transactions") {
      return;
    }
    void refreshActiveView(activeView);
  }, [activeView, reportParams]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesSearch = [
        transaction.referenceNumber || "",
        transaction.description || "",
        transaction.sourceReference || "",
        transaction.fundBankAccount?.bankName || "",
        transaction.fundBankAccount?.accountName || "",
        transaction.fundBankAccount?.accountNumber || "",
        transaction.fundBankAccount?.fund?.fundName || "",
      ].join(" ").toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = filterType === "all" || transaction.transactionType === filterType;
      const matchesReconciled = filterReconciled === "all"
        || (filterReconciled === "reconciled" && transaction.reconciled)
        || (filterReconciled === "unreconciled" && !transaction.reconciled);

      return matchesSearch && matchesType && matchesReconciled;
    });
  }, [transactions, searchTerm, filterType, filterReconciled]);

  const totals = useMemo(() => {
    return filteredTransactions.reduce((accumulator, transaction) => {
      if (transaction.transactionType === "DEPOSIT") {
        accumulator.deposits += Number(transaction.amount || 0);
      } else {
        accumulator.withdrawals += Number(transaction.amount || 0);
      }
      if (!transaction.reconciled) {
        accumulator.unreconciled += 1;
      }
      return accumulator;
    }, { deposits: 0, withdrawals: 0, unreconciled: 0 });
  }, [filteredTransactions]);

  const reportScopeLabel = useMemo(() => {
    if (selectedAccountSummary) {
      return `${selectedAccountSummary.accountName} (${selectedAccountSummary.accountNumber})`;
    }
    return "All Fund Bank Accounts";
  }, [selectedAccountSummary]);

  const activeExportDataset = useMemo<ExportDataset | null>(() => {
    if (activeView === "aging") {
      return {
        title: `Unreconciled Aging - ${reportScopeLabel} - As of ${formatDate(reportAsOfDate)}`,
        fileBaseName: `unreconciled-aging-${slugify(reportScopeLabel)}-${reportAsOfDate || todayFileToken()}`,
        columns: ["Date", "Account", "Reference", "Source", "Days Outstanding", "Aging Bucket", "Amount"],
        rows: unreconciledAgingRows.map((row) => [
          formatDate(row.transactionDate),
          [row.accountName || "-", row.accountNumber || "-", row.fundName || row.bankName || "-"].join(" | "),
          [row.referenceNumber || "-", row.description || "No description"].join(" | "),
          [formatLabel(row.sourceType), row.sourceReference || "-"].join(" | "),
          String(row.daysOutstanding ?? 0),
          row.agingBucket || "-",
          formatCurrency(row.amount, row.currencyCode),
        ]),
      };
    }

    if (activeView === "cash-position") {
      return {
        title: `Daily Cash Position - ${reportScopeLabel} - ${formatDate(reportFromDate)} to ${formatDate(reportToDate)}`,
        fileBaseName: `daily-cash-position-${slugify(reportScopeLabel)}-${reportFromDate || todayFileToken()}-${reportToDate || todayFileToken()}`,
        columns: ["Date", "Account", "Opening", "Deposits", "Withdrawals", "Net Movement", "Closing"],
        rows: dailyCashPositionRows.map((row) => [
          formatDate(row.positionDate),
          [row.accountName || "-", row.accountNumber || "-", row.fundName || row.bankName || "-"].join(" | "),
          formatCurrency(row.openingBalance, row.currencyCode),
          formatCurrency(row.deposits, row.currencyCode),
          formatCurrency(row.withdrawals, row.currencyCode),
          formatCurrency(row.netMovement, row.currencyCode),
          formatCurrency(row.closingBalance, row.currencyCode),
        ]),
      };
    }

    if (activeView === "history") {
      return {
        title: `Reconciliation History - ${reportScopeLabel} - ${formatDate(reportFromDate)} to ${formatDate(reportToDate)}`,
        fileBaseName: `reconciliation-history-${slugify(reportScopeLabel)}-${reportFromDate || todayFileToken()}-${reportToDate || todayFileToken()}`,
        columns: ["Reconciled At", "Transaction Date", "Account", "Reference", "Source", "Reconciled By", "Amount"],
        rows: reconciliationHistoryRows.map((row) => [
          formatDateTime(row.reconciledAt),
          formatDate(row.transactionDate),
          [row.accountName || "-", row.accountNumber || "-", row.fundName || row.bankName || "-"].join(" | "),
          [row.referenceNumber || "-", row.description || "No description"].join(" | "),
          [formatLabel(row.sourceType), row.sourceReference || "-"].join(" | "),
          row.reconciledBy || "System",
          formatCurrency(row.amount, row.currencyCode),
        ]),
      };
    }

    if (activeView === "released-transactions") {
      return {
        title: `Released Transactions Audit - ${reportScopeLabel} - ${formatDate(reportFromDate)} to ${formatDate(reportToDate)}`,
        fileBaseName: `released-transactions-${slugify(reportScopeLabel)}-${reportFromDate || todayFileToken()}-${reportToDate || todayFileToken()}`,
        columns: ["Released At", "Transaction Date", "Account", "Reference", "Released Source", "Released By", "Amount"],
        rows: releasedTransactionAuditRows.map((row) => [
          formatDateTime(row.releasedAt),
          formatDate(row.transactionDate),
          [row.accountName || "-", row.accountNumber || "-", row.fundName || row.bankName || "-"].join(" | "),
          [row.referenceNumber || "-", row.description || "No description"].join(" | "),
          [formatLabel(row.releasedSourceType), row.releasedSourceReference || "-", row.releaseReason || "No reason recorded"].join(" | "),
          row.releasedBy || "System",
          formatCurrency(row.amount, row.currencyCode),
        ]),
      };
    }

    if (activeView === "payment-reversals") {
      return {
        title: `Reversed Redemption Payments - ${reportScopeLabel} - ${formatDate(reportFromDate)} to ${formatDate(reportToDate)}`,
        fileBaseName: `reversed-redemption-payments-${slugify(reportScopeLabel)}-${reportFromDate || todayFileToken()}-${reportToDate || todayFileToken()}`,
        columns: ["Reversed At", "Payment Ref", "Redemption Ref", "Investor", "Actors", "Reason", "Amount"],
        rows: reversedPaymentAuditRows.map((row) => [
          formatDateTime(row.reversedAt),
          [row.paymentReference || "-", formatDate(row.paymentDate)].join(" | "),
          row.redemptionReference || "-",
          row.investorName || "-",
          [`Requested: ${row.reversalRequestedBy || "System"}`, `Approved: ${row.reversalApprovedBy || "System"}`, `Reversed: ${row.reversedBy || "System"}`].join(" | "),
          row.reversalReason || "No reason recorded",
          formatCurrency(row.amountPaid, row.currencyCode),
        ]),
      };
    }

    return null;
  }, [activeView, reportAsOfDate, reportFromDate, reportScopeLabel, reportToDate, unreconciledAgingRows, dailyCashPositionRows, reconciliationHistoryRows, releasedTransactionAuditRows, reversedPaymentAuditRows]);

  const handleCsvExport = () => {
    if (!activeExportDataset || activeExportDataset.rows.length === 0) {
      return;
    }

    const worksheet = XLSX.utils.aoa_to_sheet([
      activeExportDataset.columns,
      ...activeExportDataset.rows,
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, `${activeExportDataset.fileBaseName}.csv`, { bookType: "csv" });
  };

  const handlePdfExport = () => {
    if (!activeExportDataset || activeExportDataset.rows.length === 0) {
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(14);
    doc.text(activeExportDataset.title, 14, 14);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString("en-US")}`, 14, 21);

    autoTable(doc, {
      startY: 28,
      head: [activeExportDataset.columns],
      body: activeExportDataset.rows,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });

    doc.save(`${activeExportDataset.fileBaseName}.pdf`);
  };

  const handleSave = async (payload: SaveBankTransactionDTO) => {
    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, payload);
    } else {
      await createTransaction(payload);
    }

    await Promise.allSettled([refreshTransactionsAndSummaries(), refreshActiveView()]);
    setEditingTransaction(null);
    setFormOpen(false);
    setNotice("Bank transaction saved successfully.");
  };

  const handleDelete = async (transactionId: number) => {
    if (!window.confirm("Delete this bank transaction?")) {
      return;
    }
    await deleteTransaction(transactionId);
    await Promise.allSettled([refreshTransactionsAndSummaries(), refreshActiveView()]);
    setNotice("Bank transaction deleted.");
  };

  const handleReconcile = async (transactionId: number) => {
    await reconcileTransaction(transactionId);
    await Promise.allSettled([refreshTransactionsAndSummaries(), refreshActiveView()]);
    setNotice("Transaction reconciled.");
  };

  const handleUnreconcile = async (transactionId: number) => {
    await unreconcileTransaction(transactionId);
    await Promise.allSettled([refreshTransactionsAndSummaries(), refreshActiveView()]);
    setNotice("Transaction moved back to unreconciled.");
  };

  const handleBulkReconcile = async (fundBankAccountId: number) => {
    const response = await reconcileAllForAccount(fundBankAccountId);
    await Promise.allSettled([refreshTransactionsAndSummaries(String(fundBankAccountId)), refreshActiveView()]);
    setNotice(`${response.reconciledCount} transaction(s) reconciled for the selected bank account.`);
  };

  const handleAutoMatch = async (fundBankAccountId?: number) => {
    const response = await autoMatchTransactions({
      fundBankAccountId,
      fundId: fundBankAccountId ? accountSummaries.find((summary) => summary.fundBankAccountId === fundBankAccountId)?.fundId ?? undefined : selectedAccountSummary?.fundId ?? undefined,
    });
    await Promise.allSettled([refreshTransactionsAndSummaries(fundBankAccountId ? String(fundBankAccountId) : filterAccountId), refreshActiveView()]);
    setNotice(`${response.matchedCount} transaction(s) matched automatically against subscriptions or redemption payments.`);
  };

  return (
    <div style={{ position: "relative" }}>
      <div className="table-container">
        <div className="top-sub-container-left">
          <h2 className="heading">
            <span>Bank Reconciliation and Cash Management</span>
            <span className="gradient-line"></span>
            <span className="data-stats">
              <ImStatsBars style={{ fontSize: "15px" }} />
              <span>{filteredTransactions.length} of {transactions.length} Transactions</span>
            </span>
          </h2>

          <div className="top-sub-container-right" style={{ gap: "10px", flexWrap: "wrap" }}>
            <button type="button" onClick={() => { setEditingTransaction(null); setFormOpen(true); }} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />New Bank Transaction</button>
            <button type="button" onClick={() => void handleAutoMatch(filterAccountId !== "all" ? Number(filterAccountId) : undefined)} className="submit-btn" style={{ backgroundColor: "#0f766e" }} disabled={loading}><FaMagic style={{ marginRight: "8px" }} />Auto Match</button>
            <button type="button" className="submit-btn" style={{ backgroundColor: "#64748b" }} onClick={() => void Promise.allSettled([refreshTransactionsAndSummaries(), refreshActiveView()])} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
            <div className="table-search"><input type="text" placeholder="Search transactions..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
          <SummaryCard label="Deposits" value={formatCurrency(totals.deposits, selectedAccountSummary?.currencyCode)} color="#16a34a" />
          <SummaryCard label="Withdrawals" value={formatCurrency(totals.withdrawals, selectedAccountSummary?.currencyCode)} color="#dc2626" />
          <SummaryCard label="Net Cash Flow" value={formatCurrency(totals.deposits - totals.withdrawals, selectedAccountSummary?.currencyCode)} color="#2563eb" />
          <SummaryCard label="Unreconciled" value={String(totals.unreconciled)} color="#d97706" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "15px", marginBottom: "20px" }}>
          {accountSummaries.map((summary) => (
            <AccountCard
              key={summary.fundBankAccountId}
              summary={summary}
              selected={String(summary.fundBankAccountId) === filterAccountId}
              onSelect={() => setFilterAccountId((current) => current === String(summary.fundBankAccountId) ? "all" : String(summary.fundBankAccountId))}
              onReconcileAll={() => void handleBulkReconcile(summary.fundBankAccountId)}
              onAutoMatch={() => void handleAutoMatch(summary.fundBankAccountId)}
            />
          ))}
          {accountSummaries.length === 0 && (
            <div style={{ padding: "18px", borderRadius: "10px", border: "1px dashed #cbd5e1", color: "#64748b" }}>
              No approved fund bank accounts are available yet. Create and approve a fund bank account first.
            </div>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "18px" }}>
          <div>
            <label className="label">Bank Account</label>
            <select className="select dbColor" value={filterAccountId} onChange={(event) => setFilterAccountId(event.target.value)}>
              <option value="all">All Accounts</option>
              {accountSummaries.map((summary) => <option key={summary.fundBankAccountId} value={summary.fundBankAccountId}>{summary.accountName} ({summary.accountNumber})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Transaction Type</label>
            <select className="select dbColor" value={filterType} onChange={(event) => setFilterType(event.target.value as "all" | BankTransactionType)}>
              <option value="all">All Types</option>
              <option value="DEPOSIT">Deposits</option>
              <option value="WITHDRAWAL">Withdrawals</option>
            </select>
          </div>
          <div>
            <label className="label">Reconciliation Status</label>
            <select className="select dbColor" value={filterReconciled} onChange={(event) => setFilterReconciled(event.target.value as "all" | "reconciled" | "unreconciled")}>
              <option value="all">All Statuses</option>
              <option value="reconciled">Reconciled</option>
              <option value="unreconciled">Unreconciled</option>
            </select>
          </div>
          <div>
            <label className="label">Report Fund Scope</label>
            <select className="select dbColor" value={reportFundId} onChange={(event) => setReportFundId(event.target.value)}>
              <option value="all">All Funds</option>
              {Array.from(new Map(accountSummaries.filter((summary) => summary.fundId != null).map((summary) => [summary.fundId, summary])).values()).map((summary) => (
                <option key={summary.fundId} value={summary.fundId || "all"}>{summary.fundName || `Fund ${summary.fundId}`}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "end" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569", fontSize: "13px" }}>
              <FaFilter />
              <span>{selectedAccountSummary ? `${selectedAccountSummary.fundName || "Fund"} | ${selectedAccountSummary.bankName}` : reportFundId !== "all" ? `Filtered to fund ${reportFundId}` : "Viewing all fund bank accounts"}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "18px" }}>
          <ViewTabButton active={activeView === "transactions"} label="Transactions" onClick={() => setActiveView("transactions")} />
          <ViewTabButton active={activeView === "aging"} label="Unreconciled Aging" onClick={() => setActiveView("aging")} />
          <ViewTabButton active={activeView === "cash-position"} label="Daily Cash Position" onClick={() => setActiveView("cash-position")} />
          <ViewTabButton active={activeView === "history"} label="Reconciliation History" onClick={() => setActiveView("history")} />
          <ViewTabButton active={activeView === "released-transactions"} label="Released Transactions" onClick={() => setActiveView("released-transactions")} />
          <ViewTabButton active={activeView === "payment-reversals"} label="Reversed Payments" onClick={() => setActiveView("payment-reversals")} />
        </div>

        {activeView !== "transactions" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "18px" }}>
            {activeView === "aging" ? (
              <div>
                <label className="label">As Of Date</label>
                <input type="date" className="input dbColor" value={reportAsOfDate} onChange={(event) => setReportAsOfDate(event.target.value)} />
              </div>
            ) : (
              <>
                <div>
                  <label className="label">From Date</label>
                  <input type="date" className="input dbColor" value={reportFromDate} onChange={(event) => setReportFromDate(event.target.value)} />
                </div>
                <div>
                  <label className="label">To Date</label>
                  <input type="date" className="input dbColor" value={reportToDate} onChange={(event) => setReportToDate(event.target.value)} />
                </div>
              </>
            )}
            <div style={{ display: "flex", alignItems: "end" }}>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className="submit-btn" style={{ width: "auto", padding: "10px 16px" }} onClick={() => void refreshActiveView()} disabled={loading}>Refresh View</button>
                <button type="button" className="submit" style={{ width: "auto", padding: "10px 16px" }} onClick={handleCsvExport} disabled={loading || !activeExportDataset || activeExportDataset.rows.length === 0}><FaFileCsv style={{ marginRight: "8px" }} />CSV</button>
                <button type="button" className="submit" style={{ width: "auto", padding: "10px 16px" }} onClick={handlePdfExport} disabled={loading || !activeExportDataset || activeExportDataset.rows.length === 0}><FaFilePdf style={{ marginRight: "8px" }} />PDF</button>
              </div>
            </div>
          </div>
        )}

        {notice && <div style={{ marginBottom: "12px", color: "#0f766e", backgroundColor: "#dcfce7", border: "1px solid #86efac", borderRadius: "8px", padding: "8px 10px" }}>{notice}</div>}
        {error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{error}</div>}

        {activeView === "transactions" && (
          <TransactionTable
            rows={filteredTransactions}
            onEdit={(transaction) => {
              setEditingTransaction(transaction);
              setFormOpen(true);
            }}
            onDelete={(transactionId) => void handleDelete(transactionId)}
            onReconcile={(transactionId) => void handleReconcile(transactionId)}
            onUnreconcile={(transactionId) => void handleUnreconcile(transactionId)}
          />
        )}

        {activeView === "aging" && <UnreconciledAgingTable rows={unreconciledAgingRows} />}
        {activeView === "cash-position" && <DailyCashPositionTable rows={dailyCashPositionRows} />}
        {activeView === "history" && <ReconciliationHistoryTable rows={reconciliationHistoryRows} />}
        {activeView === "released-transactions" && <ReleasedTransactionAuditTable rows={releasedTransactionAuditRows} />}
        {activeView === "payment-reversals" && <ReversedPaymentAuditTable rows={reversedPaymentAuditRows} />}
      </div>

      <TransactionForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTransaction(null);
        }}
        accounts={accounts}
        onSave={handleSave}
        editingTransaction={editingTransaction}
        loading={loading}
      />
    </div>
  );
}

function ViewTabButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: active ? "1px solid #2563eb" : "1px solid #cbd5e1",
        backgroundColor: active ? "#dbeafe" : "#ffffff",
        color: active ? "#1d4ed8" : "#334155",
        borderRadius: "999px",
        padding: "8px 14px",
        fontSize: "13px",
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

function AccountCard({
  summary,
  selected,
  onSelect,
  onReconcileAll,
  onAutoMatch,
}: {
  summary: BankAccountSummary;
  selected: boolean;
  onSelect: () => void;
  onReconcileAll: () => void;
  onAutoMatch: () => void;
}) {
  return (
    <div
      style={{
        backgroundColor: "#f8fafc",
        padding: "15px",
        borderRadius: "10px",
        border: selected ? "2px solid #2563eb" : "1px solid #e2e8f0",
        cursor: "pointer",
      }}
      onClick={onSelect}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "12px" }}>
        <div>
          <div style={{ fontWeight: 700, color: "#0f172a", display: "flex", gap: "8px", alignItems: "center" }}><FaUniversity />{summary.accountName}</div>
          <div style={{ fontSize: "12px", color: "#475569", marginTop: "4px" }}>{summary.bankName}</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px", fontFamily: "monospace" }}>{summary.accountNumber}</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>{summary.fundName || "No Fund"}</div>
        </div>
        <span className={summary.active ? "is-active" : "is-deactive"}>{summary.active ? "Active" : "Inactive"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
        <MiniMetric label="Current Balance" value={formatCurrency(summary.currentBalance, summary.currencyCode)} />
        <MiniMetric label="Reconciled Balance" value={formatCurrency(summary.reconciledBalance, summary.currencyCode)} />
        <MiniMetric label="Transactions" value={String(summary.transactionCount)} />
        <MiniMetric label="Unreconciled" value={String(summary.unreconciledCount)} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginTop: "8px" }}>
        <div style={{ fontSize: "12px", color: "#64748b" }}>{summary.lastReconciledDate ? `Last Reconciled: ${formatDate(summary.lastReconciledDate)}` : "Never Reconciled"}</div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button type="button" className="submit" style={{ width: "auto", padding: "6px 12px", backgroundColor: "#0f766e" }} onClick={(event) => { event.stopPropagation(); onAutoMatch(); }}>
            <FaMagic style={{ marginRight: "6px" }} />Auto Match
          </button>
          {summary.unreconciledCount > 0 && (
            <button type="button" className="submit" style={{ width: "auto", padding: "6px 12px" }} onClick={(event) => { event.stopPropagation(); onReconcileAll(); }}>
              Reconcile All ({summary.unreconciledCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ backgroundColor: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px" }}>
      <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{label}</div>
      <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>{value}</div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div>
      <div style={{ fontSize: "22px", fontWeight: "bold", color }}>{value}</div>
    </div>
  );
}

function TransactionTable({
  rows,
  onEdit,
  onDelete,
  onReconcile,
  onUnreconcile,
}: {
  rows: BankTransaction[];
  onEdit: (transaction: BankTransaction) => void;
  onDelete: (transactionId: number) => void;
  onReconcile: (transactionId: number) => void;
  onUnreconcile: (transactionId: number) => void;
}) {
  const [sortField, setSortField] = useState<keyof BankTransaction>("transactionDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const sortedRows = useMemo(() => {
    return [...rows].sort((left, right) => {
      const leftValue = left[sortField];
      const rightValue = right[sortField];
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        return sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
      }
      return sortDirection === "asc"
        ? String(leftValue ?? "").localeCompare(String(rightValue ?? ""))
        : String(rightValue ?? "").localeCompare(String(leftValue ?? ""));
    });
  }, [rows, sortField, sortDirection]);

  const toggleSort = (field: keyof BankTransaction) => {
    if (sortField === field) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
      return;
    }
    setSortField(field);
    setSortDirection("asc");
  };

  const SortIcon = ({ field }: { field: keyof BankTransaction }) => {
    if (sortField !== field) {
      return <FaArrowDown style={{ opacity: 0.3, marginLeft: 5 }} />;
    }
    return sortDirection === "asc" ? <FaArrowUp style={{ marginLeft: 5 }} /> : <FaArrowDown style={{ marginLeft: 5 }} />;
  };

  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner" onClick={() => toggleSort("transactionDate")}>Date <SortIcon field="transactionDate" /></th>
          <th>Account</th>
          <th onClick={() => toggleSort("transactionType")}>Type <SortIcon field="transactionType" /></th>
          <th onClick={() => toggleSort("amount")}>Amount <SortIcon field="amount" /></th>
          <th onClick={() => toggleSort("referenceNumber")}>Reference <SortIcon field="referenceNumber" /></th>
          <th onClick={() => toggleSort("sourceType")}>Source <SortIcon field="sourceType" /></th>
          <th>Reconciliation</th>
          <th className="round-top-right-corner">Actions</th>
        </tr>
      </thead>
      <tbody>
        {sortedRows.map((row) => (
          <tr key={row.id} className="td-row" style={{ backgroundColor: row.reconciled ? "transparent" : "#fefce8" }}>
            <td>{formatDate(row.transactionDate)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.fundBankAccount?.accountName || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundBankAccount?.accountNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundBankAccount?.fund?.fundName || "-"}</span>
              </div>
            </td>
            <td>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: row.transactionType === "DEPOSIT" ? "#15803d" : "#b91c1c" }}>
                <FaExchangeAlt />{formatLabel(row.transactionType)}
              </span>
            </td>
            <td style={{ color: row.transactionType === "DEPOSIT" ? "#15803d" : "#b91c1c", fontWeight: 700 }}>{formatCurrency(row.amount, row.fundBankAccount?.currency?.currencyCode)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.referenceNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.description || "No description"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{formatLabel(row.sourceType)}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.sourceReference || "-"}</span>
              </div>
            </td>
            <td>
              {row.reconciled ? (
                <span className="is-active" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><FaCheckCircle />Reconciled</span>
              ) : (
                <span className="is-deactive">Pending</span>
              )}
            </td>
            <td>
              <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                {!row.reconciled && <span className="action-button" title="Edit" onClick={() => onEdit(row)}><HiOutlinePencilSquare /></span>}
                {!row.reconciled && <span className="action-button" title="Reconcile" onClick={() => onReconcile(row.id)} style={{ color: "#15803d" }}><FaCheckCircle /></span>}
                {row.reconciled && <span className="action-button" title="Unreconcile" onClick={() => onUnreconcile(row.id)} style={{ color: "#d97706" }}><FaExchangeAlt /></span>}
                {!row.reconciled && <span className="action-button" title="Delete" onClick={() => onDelete(row.id)}><RiDeleteBin5Line /></span>}
              </div>
            </td>
          </tr>
        ))}
        {sortedRows.length === 0 && <tr><td colSpan={8} className="no-results">No bank transactions found</td></tr>}
      </tbody>
    </table>
  );
}

function UnreconciledAgingTable({ rows }: { rows: UnreconciledAgingRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Date</th>
          <th>Account</th>
          <th>Reference</th>
          <th>Source</th>
          <th>Days Outstanding</th>
          <th>Aging Bucket</th>
          <th className="round-top-right-corner" style={{ textAlign: "right" }}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.bankTransactionId} className="td-row">
            <td>{formatDate(row.transactionDate)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.accountName || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundName || row.bankName || "-"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.referenceNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.description || "No description"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{formatLabel(row.sourceType)}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.sourceReference || "-"}</span>
              </div>
            </td>
            <td>{row.daysOutstanding}</td>
            <td>{row.agingBucket}</td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(row.amount, row.currencyCode)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={7} className="no-results">No unreconciled items for the selected scope</td></tr>}
      </tbody>
    </table>
  );
}

function DailyCashPositionTable({ rows }: { rows: DailyCashPositionRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Date</th>
          <th>Account</th>
          <th style={{ textAlign: "right" }}>Opening</th>
          <th style={{ textAlign: "right" }}>Deposits</th>
          <th style={{ textAlign: "right" }}>Withdrawals</th>
          <th style={{ textAlign: "right" }}>Net Movement</th>
          <th className="round-top-right-corner" style={{ textAlign: "right" }}>Closing</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={`${row.fundBankAccountId}-${row.positionDate}-${index}`} className="td-row">
            <td>{formatDate(row.positionDate)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.accountName || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundName || row.bankName || "-"}</span>
              </div>
            </td>
            <td style={{ textAlign: "right" }}>{formatCurrency(row.openingBalance, row.currencyCode)}</td>
            <td style={{ textAlign: "right", color: "#15803d" }}>{formatCurrency(row.deposits, row.currencyCode)}</td>
            <td style={{ textAlign: "right", color: "#b91c1c" }}>{formatCurrency(row.withdrawals, row.currencyCode)}</td>
            <td style={{ textAlign: "right", color: row.netMovement >= 0 ? "#15803d" : "#b91c1c", fontWeight: 700 }}>{formatCurrency(row.netMovement, row.currencyCode)}</td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(row.closingBalance, row.currencyCode)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={7} className="no-results">No daily cash position rows for the selected scope</td></tr>}
      </tbody>
    </table>
  );
}

function ReconciliationHistoryTable({ rows }: { rows: ReconciliationHistoryRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Reconciled At</th>
          <th>Transaction Date</th>
          <th>Account</th>
          <th>Reference</th>
          <th>Source</th>
          <th>Reconciled By</th>
          <th className="round-top-right-corner" style={{ textAlign: "right" }}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.bankTransactionId}-${row.reconciledAt || row.transactionDate}`} className="td-row">
            <td>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <FaHistory style={{ color: "#2563eb" }} />
                <span>{formatDateTime(row.reconciledAt)}</span>
              </div>
            </td>
            <td>{formatDate(row.transactionDate)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.accountName || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundName || row.bankName || "-"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.referenceNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.description || "No description"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{formatLabel(row.sourceType)}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.sourceReference || "-"}</span>
              </div>
            </td>
            <td>{row.reconciledBy || "System"}</td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(row.amount, row.currencyCode)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={7} className="no-results">No reconciliation history rows for the selected scope</td></tr>}
      </tbody>
    </table>
  );
}

function ReleasedTransactionAuditTable({ rows }: { rows: ReleasedTransactionAuditRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Released At</th>
          <th>Transaction Date</th>
          <th>Account</th>
          <th>Reference</th>
          <th>Released Source</th>
          <th>Released By</th>
          <th className="round-top-right-corner" style={{ textAlign: "right" }}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.bankTransactionId}-${row.releasedAt || row.transactionDate}`} className="td-row">
            <td>{formatDateTime(row.releasedAt)}</td>
            <td>{formatDate(row.transactionDate)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.accountName || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.fundName || row.bankName || "-"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.referenceNumber || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.description || "No description"}</span>
              </div>
            </td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{formatLabel(row.releasedSourceType)}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.releasedSourceReference || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.releaseReason || "No reason recorded"}</span>
              </div>
            </td>
            <td>{row.releasedBy || "System"}</td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(row.amount, row.currencyCode)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={7} className="no-results">No released transaction audit rows for the selected scope</td></tr>}
      </tbody>
    </table>
  );
}

function ReversedPaymentAuditTable({ rows }: { rows: ReversedPaymentAuditRow[] }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Reversed At</th>
          <th>Payment</th>
          <th>Redemption</th>
          <th>Investor</th>
          <th>Actors</th>
          <th>Reason</th>
          <th className="round-top-right-corner" style={{ textAlign: "right" }}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.paymentId}-${row.reversedAt || row.paymentDate}`} className="td-row">
            <td>{formatDateTime(row.reversedAt)}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>{row.paymentReference || "-"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{formatDate(row.paymentDate)}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{row.externalReference || "-"}</span>
              </div>
            </td>
            <td>{row.redemptionReference || "-"}</td>
            <td>{row.investorName || "-"}</td>
            <td>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span>Requested: {row.reversalRequestedBy || "System"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Approved: {row.reversalApprovedBy || "System"}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Reversed: {row.reversedBy || "System"}</span>
              </div>
            </td>
            <td>{row.reversalReason || "No reason recorded"}</td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(row.amountPaid, row.currencyCode)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={7} className="no-results">No reversed payment audit rows for the selected scope</td></tr>}
      </tbody>
    </table>
  );
}

function TransactionForm({
  open,
  onClose,
  accounts,
  onSave,
  editingTransaction,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  accounts: FundBankAccount[];
  onSave: (payload: SaveBankTransactionDTO) => Promise<void>;
  editingTransaction: BankTransaction | null;
  loading: boolean;
}) {
  const [formData, setFormData] = useState<FormState>(defaultFormState);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFormData(defaultFormState);
      setError(null);
      return;
    }

    if (editingTransaction) {
      setFormData({
        fundBankAccountId: String(editingTransaction.fundBankAccount?.id || ""),
        transactionDate: editingTransaction.transactionDate,
        transactionType: editingTransaction.transactionType,
        amount: String(editingTransaction.amount ?? ""),
        referenceNumber: editingTransaction.referenceNumber || "",
        description: editingTransaction.description || "",
        sourceType: editingTransaction.sourceType,
        sourceReference: editingTransaction.sourceReference || "",
      });
      setError(null);
      return;
    }

    const firstActiveAccount = accounts.find((account) => account.isActive);
    setFormData({
      ...defaultFormState,
      fundBankAccountId: firstActiveAccount ? String(firstActiveAccount.id) : "",
    });
    setError(null);
  }, [open, editingTransaction, accounts]);

  const activeAccounts = accounts.filter((account) => account.isActive);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.fundBankAccountId) {
      setError("Fund bank account is required.");
      return;
    }
    if (!formData.transactionDate) {
      setError("Transaction date is required.");
      return;
    }
    if (!(Number(formData.amount) > 0)) {
      setError("Amount must be greater than zero.");
      return;
    }

    setError(null);
    await onSave({
      fundBankAccount: { id: Number(formData.fundBankAccountId) },
      transactionDate: formData.transactionDate,
      transactionType: formData.transactionType,
      amount: Number(formData.amount),
      referenceNumber: formData.referenceNumber || undefined,
      description: formData.description || undefined,
      sourceType: formData.sourceType,
      sourceReference: formData.sourceReference || undefined,
    });
  };

  return (
    <section
      style={
        open
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(event) => event.preventDefault()} style={{ width: "min(760px, 92vw)", maxHeight: "90vh", overflowY: "auto" }}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingTransaction ? "Edit Bank Transaction" : "New Bank Transaction"}</h3>

        {error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{error}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
          <div className="formRow">
            <label className="label">Fund Bank Account *</label>
            <select className="select dbColor" name="fundBankAccountId" value={formData.fundBankAccountId} onChange={handleChange}>
              <option value="">Select fund bank account</option>
              {activeAccounts.map((account) => (
                <option key={account.id} value={account.id}>{account.accountName} | {account.accountNumber} | {account.fund?.fundName || account.fund?.fundCode || "Fund"}</option>
              ))}
            </select>
          </div>
          <div className="formRow">
            <label className="label">Transaction Date *</label>
            <input type="date" className="input dbColor" name="transactionDate" value={formData.transactionDate} onChange={handleChange} />
          </div>
          <div className="formRow">
            <label className="label">Transaction Type *</label>
            <select className="select dbColor" name="transactionType" value={formData.transactionType} onChange={handleChange}>
              <option value="DEPOSIT">Deposit</option>
              <option value="WITHDRAWAL">Withdrawal</option>
            </select>
          </div>
          <div className="formRow">
            <label className="label">Amount *</label>
            <input type="number" className="input dbColor" name="amount" value={formData.amount} onChange={handleChange} min="0" step="0.01" placeholder="0.00" />
          </div>
          <div className="formRow">
            <label className="label">Reference Number</label>
            <input className="input dbColor" name="referenceNumber" value={formData.referenceNumber} onChange={handleChange} placeholder="e.g. TRF-24001" />
          </div>
          <div className="formRow">
            <label className="label">Source Type *</label>
            <select className="select dbColor" name="sourceType" value={formData.sourceType} onChange={handleChange}>
              <option value="MANUAL">Manual</option>
              <option value="BANK_STATEMENT">Bank Statement</option>
              <option value="SUBSCRIPTION">Subscription</option>
              <option value="REDEMPTION_PAYMENT">Redemption Payment</option>
              <option value="ADJUSTMENT">Adjustment</option>
            </select>
          </div>
          <div className="formRow" style={{ gridColumn: "1 / -1" }}>
            <label className="label">Source Reference</label>
            <input className="input dbColor" name="sourceReference" value={formData.sourceReference} onChange={handleChange} placeholder="Optional source reference" />
          </div>
          <div className="formRow" style={{ gridColumn: "1 / -1" }}>
            <label className="label">Description</label>
            <textarea className="input dbColor" name="description" value={formData.description} onChange={handleChange} rows={4} placeholder="Describe the cash movement..." />
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "18px", justifyContent: "flex-end" }}>
          <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "8px 16px" }} onClick={onClose}>Cancel</button>
          <button type="button" className="submit" style={{ width: "auto", padding: "8px 16px" }} onClick={() => void handleSubmit()} disabled={loading}>{loading ? "Saving..." : editingTransaction ? "Update Transaction" : "Create Transaction"}</button>
        </div>
      </form>
      <div onClick={onClose}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };

function formatCurrency(amount: number, currencyCode?: string | null) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode || "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatLabel(value?: string | null) {
  return String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (match) => match.toUpperCase()) || "-";
}

function slugify(value: string) {
  return String(value || "report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "report";
}

function todayFileToken() {
  return new Date().toISOString().slice(0, 10);
}
