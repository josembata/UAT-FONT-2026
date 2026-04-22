import { useEffect, useMemo, useState } from "react";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import { FaEye } from "react-icons/fa";
import "../table.css";
import useUnitLedger, { type UnitLedgerEntry } from "../../../hooks/transactions/useUnitLedger";

interface LedgerViewRow {
  id: number;
  transactionDate: string;
  investorName: string;
  accountNumber: string;
  fundName: string;
  shareClassLabel: string;
  currencyCode: string;
  transactionType: string;
  sourceReference: string;
  unitsIn: number;
  unitsOut: number;
  navPrice: number;
  amount: number;
  balanceUnits: number;
  createdAt: string;
}

export default function UnitLedgerForm() {
  const { entries, loading, error, fetchEntries } = useUnitLedger();

  useEffect(() => {
    void fetchEntries().catch(() => undefined);
  }, []);

  const safeEntries = useMemo(() => (Array.isArray(entries) ? entries : []), [entries]);

  const rows = useMemo<LedgerViewRow[]>(() => {
    return safeEntries.map((entry) => {
      const units = Number(entry.units || 0);
      const hasSub = !!entry.subscription?.transactionReference;
      const hasRed = !!entry.redemption?.transactionReference;

      let transactionType: string;
      if (hasSub && units >= 0) transactionType = "Subscription";
      else if (hasSub && units < 0) transactionType = "Sub. Reversal";
      else if (hasRed && units < 0) transactionType = "Redemption";
      else if (hasRed && units >= 0) transactionType = "Red. Reversal";
      else transactionType = units >= 0 ? "Credit" : "Debit";

      const sourceReference =
        entry.subscription?.transactionReference ||
        entry.redemption?.transactionReference ||
        `Ledger ${entry.id}`;

      return {
        id: entry.id,
        transactionDate: entry.transactionDate,
        investorName: getInvestorName(entry),
        accountNumber: entry.account?.accountNumber || `Account ${entry.account?.id ?? "-"}`,
        fundName: entry.account?.fund?.fundName || entry.account?.fund?.fundCode || `Fund ${entry.account?.fund?.id ?? "-"}`,
        shareClassLabel: entry.shareClass?.classCode || entry.shareClass?.className || "Fund default",
        currencyCode: entry.account?.fund?.baseCurrency?.currencyCode || "USD",
        transactionType,
        sourceReference,
        unitsIn: units > 0 ? units : 0,
        unitsOut: units < 0 ? Math.abs(units) : 0,
        navPrice: Number(entry.navPrice || 0),
        amount: Number(entry.amount || 0),
        balanceUnits: Number(entry.balanceUnits || 0),
        createdAt: entry.createdAt,
      };
    });
  }, [safeEntries]);

  return <LedgerTable rows={rows} loading={loading} error={error} onRefresh={fetchEntries} />;
}

function LedgerTable({ rows, loading, error, onRefresh }: { rows: LedgerViewRow[]; loading: boolean; error: string | null; onRefresh: () => Promise<UnitLedgerEntry[]> }) {
  const [sortField, setSortField] = useState<keyof LedgerViewRow>("transactionDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFund, setFilterFund] = useState("all");
  const [filterType, setFilterType] = useState("all");

  const fundOptions = useMemo(() => Array.from(new Map(rows.map((row) => [row.fundName, row.fundName])).values()), [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = [row.investorName, row.accountNumber, row.fundName, row.shareClassLabel, row.transactionType, row.sourceReference].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFund = filterFund === "all" || row.fundName === filterFund;
      const matchesType = filterType === "all" || row.transactionType === filterType;
      return matchesSearch && matchesFund && matchesType;
    });
  }, [rows, searchTerm, filterFund, filterType]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((left, right) => {
      const a = left[sortField];
      const b = right[sortField];
      if (typeof a === "number" && typeof b === "number") {
        return sortDirection === "asc" ? a - b : b - a;
      }
      return sortDirection === "asc" ? String(a ?? "").localeCompare(String(b ?? "")) : String(b ?? "").localeCompare(String(a ?? ""));
    });
  }, [filteredRows, sortField, sortDirection]);

  const totalUnitsIn = filteredRows.reduce((sum, row) => sum + row.unitsIn, 0);
  const totalUnitsOut = filteredRows.reduce((sum, row) => sum + row.unitsOut, 0);
  const totalAmount = filteredRows.reduce((sum, row) => sum + row.amount, 0);
  const amountCurrencyCodes = useMemo(
    () => Array.from(new Set(filteredRows.map((row) => row.currencyCode).filter(Boolean))),
    [filteredRows]
  );
  const hasSingleAmountCurrency = amountCurrencyCodes.length === 1;
  const totalAmountDisplay = hasSingleAmountCurrency
    ? formatCurrency(totalAmount, 2, amountCurrencyCodes[0])
    : `${formatNumber(totalAmount)} (mixed currencies)`;

  const SortIcon = ({ field }: { field: keyof LedgerViewRow }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Unit Ledger</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filteredRows.length} of {rows.length} Transactions</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button className="submit-btn" onClick={() => void onRefresh().catch(() => undefined)} style={{ backgroundColor: "#64748b" }} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search"><input type="text" placeholder="Search ledger..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard label="Total Units In" value={formatNumber(totalUnitsIn, 4)} color="#16a34a" />
        <SummaryCard label="Total Units Out" value={formatNumber(totalUnitsOut, 4)} color="#dc2626" />
        <SummaryCard label="Net Units" value={formatNumber(totalUnitsIn - totalUnitsOut, 4)} color="#2563eb" />
        <SummaryCard
          label={hasSingleAmountCurrency ? `Total Amount (${amountCurrencyCodes[0]})` : "Total Amount"}
          value={totalAmountDisplay}
          color="#7c3aed"
        />
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <select className="select dbColor" value={filterFund} onChange={(event) => setFilterFund(event.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Funds</option>
          {fundOptions.map((fund) => <option key={fund} value={fund}>{fund}</option>)}
        </select>
        <select className="select dbColor" value={filterType} onChange={(event) => setFilterType(event.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Types</option>
          <option value="Subscription">Subscription</option>
          <option value="Sub. Reversal">Sub. Reversal</option>
          <option value="Redemption">Redemption</option>
          <option value="Red. Reversal">Red. Reversal</option>
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
        </select>
      </div>

      {error && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{error}</div>}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("transactionDate", sortField, sortDirection, setSortField, setSortDirection)}>Date <SortIcon field="transactionDate" /></th>
            <th onClick={() => toggleSort("investorName", sortField, sortDirection, setSortField, setSortDirection)}>Investor <SortIcon field="investorName" /></th>
            <th onClick={() => toggleSort("fundName", sortField, sortDirection, setSortField, setSortDirection)}>Fund <SortIcon field="fundName" /></th>
            <th onClick={() => toggleSort("shareClassLabel", sortField, sortDirection, setSortField, setSortDirection)}>Share Class <SortIcon field="shareClassLabel" /></th>
            <th onClick={() => toggleSort("transactionType", sortField, sortDirection, setSortField, setSortDirection)}>Type <SortIcon field="transactionType" /></th>
            <th>Reference</th>
            <th style={{ textAlign: "right" }}>Units In</th>
            <th style={{ textAlign: "right" }}>Units Out</th>
            <th style={{ textAlign: "right" }}>NAV</th>
            <th style={{ textAlign: "right" }}>Amount</th>
            <th style={{ textAlign: "right" }}>Balance</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{formatDateTime(row.transactionDate)}</td>
              <td>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span>{row.investorName}</span>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber}</span>
                </div>
              </td>
              <td>{row.fundName}</td>
              <td>{row.shareClassLabel}</td>
              <td><span className={row.unitsIn > 0 ? "is-active" : row.unitsOut > 0 ? "is-deactive" : ""}>{row.transactionType}</span></td>
              <td>{row.sourceReference}</td>
              <td style={{ textAlign: "right", color: "#16a34a" }}>{row.unitsIn > 0 ? formatNumber(row.unitsIn, 4) : "-"}</td>
              <td style={{ textAlign: "right", color: "#dc2626" }}>{row.unitsOut > 0 ? formatNumber(row.unitsOut, 4) : "-"}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(row.navPrice, 4, row.currencyCode)}</td>
              <td style={{ textAlign: "right" }}><strong>{formatCurrency(row.amount, 2, row.currencyCode)}</strong></td>
              <td style={{ textAlign: "right" }}>{formatNumber(row.balanceUnits, 4)}</td>
              <td><div className="actions-column"><span className="action-button" title="Ledger details" style={{ color: "#64748b" }}><FaEye /></span></div></td>
            </tr>
          ))}
          {sortedRows.length === 0 && <tr><td colSpan={12} className="no-results">{loading ? "Loading..." : "No ledger entries found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div></div>;
}

function getInvestorName(entry: UnitLedgerEntry) {
  const investor = entry.account?.investor;
  if (!investor) return "-";
  return investor.displayName || investor.companyName || [investor.firstName, investor.lastName].filter(Boolean).join(" ") || `Investor ${investor.id}`;
}

function toggleSort(field: keyof LedgerViewRow, currentField: keyof LedgerViewRow, currentDirection: "asc" | "desc", setField: (field: keyof LedgerViewRow) => void, setDirection: (direction: "asc" | "desc") => void) {
  if (currentField === field) setDirection(currentDirection === "asc" ? "desc" : "asc");
  else {
    setField(field);
    setDirection("asc");
  }
}

function formatCurrency(value: number | null | undefined, fractionDigits = 2, currencyCode = "USD") {
  const numericValue = Number(value || 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(numericValue);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(numericValue);
  }
}
function formatNumber(value: number | null | undefined, fractionDigits = 2) { return new Intl.NumberFormat("en-US", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(Number(value || 0)); }
function formatDateTime(value: string | null | undefined) { if (!value) return "-"; return new Date(value).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
