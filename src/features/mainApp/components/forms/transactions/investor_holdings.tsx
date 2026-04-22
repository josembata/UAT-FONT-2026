import { useEffect, useMemo, useState } from "react";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import { FaChartLine, FaEye } from "react-icons/fa";
import "../table.css";
import useInvestorHoldings, { type InvestorHolding } from "../../../hooks/transactions/useInvestorHoldings";

interface HoldingViewModel {
  id: number;
  investorName: string;
  accountNumber: string;
  fundName: string;
  shareClassLabel: string;
  currencyCode: string;
  fundId: string;
  accountId: string;
  totalUnits: number;
  navPrice: number;
  marketValue: number;
  averageCost: number;
  totalCost: number;
  unrealizedGainLoss: number;
  returnPercentage: number;
  lastUpdated: string;
}

export default function InvestorHoldings() {
  const { holdings, loading, error, fetchHoldings } = useInvestorHoldings();

  useEffect(() => {
    void fetchHoldings();
  }, []);

  const rows = useMemo<HoldingViewModel[]>(() => {
    return holdings.map((holding) => {
      const totalUnits = Number(holding.totalUnits || 0);
      const averageCost = Number(holding.averageCost || 0);
      const navPrice = Number(holding.navPrice || 0);
      const marketValue = Number(holding.marketValue || 0);
      const totalCost = totalUnits * averageCost;
      const unrealizedGainLoss = marketValue - totalCost;
      const returnPercentage = totalCost > 0 ? (unrealizedGainLoss / totalCost) * 100 : 0;

      return {
        id: holding.id,
        investorName: getInvestorName(holding),
        accountNumber: holding.account?.accountNumber || `Account ${holding.account?.id ?? "-"}`,
        fundName: holding.fund?.fundName || holding.fund?.fundCode || `Fund ${holding.fund?.id ?? "-"}`,
        shareClassLabel: holding.shareClass?.classCode || holding.shareClass?.className || "Fund default",
        currencyCode: holding.fund?.baseCurrency?.currencyCode || "USD",
        fundId: String(holding.fund?.id ?? ""),
        accountId: String(holding.account?.id ?? ""),
        totalUnits,
        navPrice,
        marketValue,
        averageCost,
        totalCost,
        unrealizedGainLoss,
        returnPercentage,
        lastUpdated: holding.lastUpdated,
      };
    });
  }, [holdings]);

  return <HoldingsTable rows={rows} loading={loading} error={error} onRefresh={fetchHoldings} />;
}

function HoldingsTable({ rows, loading, error, onRefresh }: { rows: HoldingViewModel[]; loading: boolean; error: string | null; onRefresh: () => Promise<InvestorHolding[]> }) {
  const [sortField, setSortField] = useState<keyof HoldingViewModel>("lastUpdated");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFund, setFilterFund] = useState("all");
  const [filterInvestor, setFilterInvestor] = useState("all");

  const investorOptions = useMemo(
    () => Array.from(new Map(rows.map((row) => [row.accountId, { value: row.accountId, label: `${row.investorName} (${row.accountNumber})` }])).values()),
    [rows],
  );

  const fundOptions = useMemo(
    () => Array.from(new Map(rows.map((row) => [row.fundId, { value: row.fundId, label: row.fundName }])).values()),
    [rows],
  );

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const haystack = [row.investorName, row.accountNumber, row.fundName, row.shareClassLabel].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(searchTerm.toLowerCase());
      const matchesFund = filterFund === "all" || row.fundId === filterFund;
      const matchesInvestor = filterInvestor === "all" || row.accountId === filterInvestor;
      return matchesSearch && matchesFund && matchesInvestor;
    });
  }, [rows, searchTerm, filterFund, filterInvestor]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((left, right) => {
      const leftValue = left[sortField];
      const rightValue = right[sortField];
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        return sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
      }
      const a = String(leftValue ?? "");
      const b = String(rightValue ?? "");
      return sortDirection === "asc" ? a.localeCompare(b) : b.localeCompare(a);
    });
  }, [filteredRows, sortField, sortDirection]);

  const totalMarketValue = filteredRows.reduce((sum, row) => sum + row.marketValue, 0);
  const totalCost = filteredRows.reduce((sum, row) => sum + row.totalCost, 0);
  const totalGainLoss = filteredRows.reduce((sum, row) => sum + row.unrealizedGainLoss, 0);
  const avgReturn = filteredRows.length > 0 ? filteredRows.reduce((sum, row) => sum + row.returnPercentage, 0) / filteredRows.length : 0;
  const amountCurrencyCodes = useMemo(
    () => Array.from(new Set(filteredRows.map((row) => row.currencyCode).filter(Boolean))),
    [filteredRows]
  );
  const hasSingleAmountCurrency = amountCurrencyCodes.length === 1;
  const totalMarketValueDisplay = hasSingleAmountCurrency
    ? formatCurrency(totalMarketValue, 2, amountCurrencyCodes[0])
    : `${formatNumber(totalMarketValue)} (mixed currencies)`;
  const totalCostDisplay = hasSingleAmountCurrency
    ? formatCurrency(totalCost, 2, amountCurrencyCodes[0])
    : `${formatNumber(totalCost)} (mixed currencies)`;
  const totalGainLossDisplay = hasSingleAmountCurrency
    ? formatCurrency(totalGainLoss, 2, amountCurrencyCodes[0])
    : `${formatNumber(totalGainLoss)} (mixed currencies)`;

  const SortIcon = ({ field }: { field: keyof HoldingViewModel }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Investor Holdings</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filteredRows.length} of {rows.length} Holdings</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button className="submit-btn" onClick={() => void onRefresh()} style={{ backgroundColor: "#64748b" }} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search">
            <input type="text" placeholder="Search holdings..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard
          label={hasSingleAmountCurrency ? `Total Market Value (${amountCurrencyCodes[0]})` : "Total Market Value"}
          value={totalMarketValueDisplay}
          color="#2563eb"
        />
        <SummaryCard
          label={hasSingleAmountCurrency ? `Total Cost Basis (${amountCurrencyCodes[0]})` : "Total Cost Basis"}
          value={totalCostDisplay}
          color="#7c3aed"
        />
        <SummaryCard
          label={hasSingleAmountCurrency ? `Unrealized Gain/Loss (${amountCurrencyCodes[0]})` : "Unrealized Gain/Loss"}
          value={totalGainLossDisplay}
          color={totalGainLoss >= 0 ? "#16a34a" : "#dc2626"}
        />
        <SummaryCard label="Average Return" value={formatPercent(avgReturn)} color={avgReturn >= 0 ? "#16a34a" : "#dc2626"} />
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <select className="select dbColor" value={filterFund} onChange={(event) => setFilterFund(event.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Funds</option>
          {fundOptions.map((fund) => <option key={fund.value} value={fund.value}>{fund.label}</option>)}
        </select>
        <select className="select dbColor" value={filterInvestor} onChange={(event) => setFilterInvestor(event.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto", minWidth: "220px" }}>
          <option value="all">All Investors</option>
          {investorOptions.map((investor) => <option key={investor.value} value={investor.value}>{investor.label}</option>)}
        </select>
      </div>

      {error && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{error}</div>}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("lastUpdated", sortField, sortDirection, setSortField, setSortDirection)}>Updated <SortIcon field="lastUpdated" /></th>
            <th onClick={() => toggleSort("investorName", sortField, sortDirection, setSortField, setSortDirection)}>Investor <SortIcon field="investorName" /></th>
            <th onClick={() => toggleSort("fundName", sortField, sortDirection, setSortField, setSortDirection)}>Fund <SortIcon field="fundName" /></th>
            <th onClick={() => toggleSort("shareClassLabel", sortField, sortDirection, setSortField, setSortDirection)}>Share Class <SortIcon field="shareClassLabel" /></th>
            <th onClick={() => toggleSort("totalUnits", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Units <SortIcon field="totalUnits" /></th>
            <th onClick={() => toggleSort("navPrice", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>NAV <SortIcon field="navPrice" /></th>
            <th onClick={() => toggleSort("marketValue", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Market Value <SortIcon field="marketValue" /></th>
            <th onClick={() => toggleSort("averageCost", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Avg Cost <SortIcon field="averageCost" /></th>
            <th onClick={() => toggleSort("totalCost", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Total Cost <SortIcon field="totalCost" /></th>
            <th onClick={() => toggleSort("unrealizedGainLoss", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Gain/Loss <SortIcon field="unrealizedGainLoss" /></th>
            <th onClick={() => toggleSort("returnPercentage", sortField, sortDirection, setSortField, setSortDirection)} style={{ textAlign: "right" }}>Return % <SortIcon field="returnPercentage" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{formatDateTime(row.lastUpdated)}</td>
              <td>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span>{row.investorName}</span>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>{row.accountNumber}</span>
                </div>
              </td>
              <td>{row.fundName}</td>
              <td>{row.shareClassLabel}</td>
              <td style={{ textAlign: "right" }}>{formatNumber(row.totalUnits, 4)}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(row.navPrice, 4, row.currencyCode)}</td>
              <td style={{ textAlign: "right" }}><strong>{formatCurrency(row.marketValue, 2, row.currencyCode)}</strong></td>
              <td style={{ textAlign: "right" }}>{formatCurrency(row.averageCost, 4, row.currencyCode)}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(row.totalCost, 2, row.currencyCode)}</td>
              <td style={{ textAlign: "right" }}><span className={row.unrealizedGainLoss >= 0 ? "is-active" : "is-deactive"}>{formatCurrency(row.unrealizedGainLoss, 2, row.currencyCode)}</span></td>
              <td style={{ textAlign: "right" }}><span className={row.returnPercentage >= 0 ? "is-active" : "is-deactive"}>{formatPercent(row.returnPercentage)}</span></td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Holding snapshot" style={{ color: "#64748b" }}><FaEye /></span>
                  <span className="action-button" title="Performance" style={{ color: "#2563eb" }}><FaChartLine /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedRows.length === 0 && <tr><td colSpan={12} className="no-results">{loading ? "Loading..." : "No investor holdings found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div>
      <div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div>
    </div>
  );
}

function getInvestorName(holding: InvestorHolding) {
  const investor = holding.account?.investor;
  if (!investor) return "-";
  return investor.displayName || investor.companyName || [investor.firstName, investor.lastName].filter(Boolean).join(" ") || investor.investorCode || `Investor ${investor.id}`;
}

function toggleSort(field: keyof HoldingViewModel, currentField: keyof HoldingViewModel, currentDirection: "asc" | "desc", setField: (field: keyof HoldingViewModel) => void, setDirection: (direction: "asc" | "desc") => void) {
  if (currentField === field) {
    setDirection(currentDirection === "asc" ? "desc" : "asc");
  } else {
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

function formatNumber(value: number | null | undefined, fractionDigits = 2) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(Number(value || 0));
}

function formatPercent(value: number | null | undefined) {
  return `${formatNumber(Number(value || 0), 2)}%`;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
