import { useEffect, useMemo, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useUnitLedger, { type UnitLedgerEntry } from "../../../hooks/transactions/useUnitLedger";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../shared/DataTable";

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

  const columns: Column<LedgerViewRow>[] = [
    { key: "transactionDate", label: "Date", sortable: true, render: (value) => formatDateTime(String(value)) },
    { key: "investorName", label: "Investor", sortable: true, render: (_, row) => <div style={{ display: "grid", gap: "2px" }}><span>{row.investorName}</span><span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber}</span></div> },
    { key: "fundName", label: "Fund", sortable: true },
    { key: "shareClassLabel", label: "Share Class", sortable: true },
    { key: "transactionType", label: "Type", sortable: true, render: (value, row) => <Badge variant={row.unitsIn > 0 ? "success" : row.unitsOut > 0 ? "danger" : "default"}>{String(value)}</Badge> },
    { key: "sourceReference", label: "Reference", sortable: true },
    { key: "unitsIn", label: "Units In", sortable: true, align: "right", render: (value) => Number(value) > 0 ? formatNumber(Number(value), 4) : "-" },
    { key: "unitsOut", label: "Units Out", sortable: true, align: "right", render: (value) => Number(value) > 0 ? formatNumber(Number(value), 4) : "-" },
    { key: "navPrice", label: "NAV", sortable: true, align: "right", render: (value, row) => formatCurrency(Number(value), 4, row.currencyCode) },
    { key: "amount", label: "Amount", sortable: true, align: "right", render: (value, row) => <strong>{formatCurrency(Number(value), 2, row.currencyCode)}</strong> },
    { key: "balanceUnits", label: "Balance", sortable: true, align: "right", render: (value) => formatNumber(Number(value), 4) },
  ];

  return (
    <div className="inv-table-wrap">
      <TableContainer
        title="Unit Ledger"
        subtitle="Investor unit movement register with running balances across subscriptions and redemptions."
        stats={<StatsPill><ImStatsBars style={{ fontSize: "15px" }} /><span>{filteredRows.length} of {rows.length} Transactions</span></StatsPill>}
        actions={<div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="submit-btn" onClick={() => void onRefresh().catch(() => undefined)} style={{ backgroundColor: "#64748b" }} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
          <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search ledger..." />
        </div>}
      >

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
        <DataTable
          data={filteredRows}
          columns={columns}
          rowKey="id"
          loading={loading}
          emptyMessage="No ledger entries found"
        />
      </TableContainer>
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
