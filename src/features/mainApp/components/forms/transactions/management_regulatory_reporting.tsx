import { useEffect, useMemo, useState } from "react";
import { FaFileCsv } from "react-icons/fa";
import { ImStatsBars } from "react-icons/im";
import useFunds from "../../../hooks/funds/useFunds";
import useAdvancedManagementReporting, {
  type AdvancedManagementReportingResponse,
  type BoardPackRow,
  type ExposureRow,
  type PerformanceAttributionRow,
  type RegulatorSubmissionRow,
} from "../../../hooks/account_journal/useAdvancedManagementReporting";
import "../table.css";
import { SearchInput, StatsPill, TableContainer } from "../shared/DataTable";

const CARD_STYLES = ["#0f172a", "#991b1b", "#1d4ed8", "#92400e", "#065f46"];

export default function ManagementRegulatoryReporting() {
  const { funds, fetchFunds } = useFunds();
  const { report, loading, error, fetchReport } = useAdvancedManagementReporting();
  const [fundId, setFundId] = useState("");
  const [asOfDate, setAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fromDate, setFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1).toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedFundCode, setSelectedFundCode] = useState("ALL");
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    void fetchFunds();
    void fetchReport({ asOfDate, fromDate, toDate });
  }, []);

  const refresh = async () => {
    await fetchReport({
      asOfDate,
      fromDate,
      toDate,
      fundId: fundId ? Number(fundId) : undefined,
    });
  };

  const visibleFundCode = fundId ? funds.find((fund) => String(fund.id) === fundId)?.fundCode || "ALL" : "ALL";

  useEffect(() => {
    setSelectedFundCode(visibleFundCode);
  }, [visibleFundCode]);

  const filteredAum = useMemo(() => filterByFund(report?.aumTrends || [], selectedFundCode), [report?.aumTrends, selectedFundCode]);
  const filteredAttribution = useMemo(() => filterByFund(report?.performanceAttribution || [], selectedFundCode), [report?.performanceAttribution, selectedFundCode]);
  const filteredIssuerExposure = useMemo(() => filterByFund(report?.exposurePack.issuerExposure || [], selectedFundCode), [report?.exposurePack.issuerExposure, selectedFundCode]);
  const filteredCountryExposure = useMemo(() => filterByFund(report?.exposurePack.countryExposure || [], selectedFundCode), [report?.exposurePack.countryExposure, selectedFundCode]);
  const filteredSectorExposure = useMemo(() => filterByFund(report?.exposurePack.sectorExposure || [], selectedFundCode), [report?.exposurePack.sectorExposure, selectedFundCode]);
  const filteredBoard = useMemo(() => filterByFund(report?.boardPack.rows || [], selectedFundCode), [report?.boardPack.rows, selectedFundCode]);
  const filteredRegulator = useMemo(() => filterByFund(report?.regulatorPack.rows || [], selectedFundCode), [report?.regulatorPack.rows, selectedFundCode]);
  const filteredExpense = useMemo(() => filterByFund(report?.expenseRatioPack.rows || [], selectedFundCode), [report?.expenseRatioPack.rows, selectedFundCode]);
  const quickLabel = quickSearch.trim().toLowerCase();
  const includes = (values: Array<string | number | null | undefined>) => values.join(" ").toLowerCase().includes(quickLabel);
  const genericIncludes = <T extends Record<string, unknown>>(row: T) =>
    Object.values(row).some((value) => String(value ?? "").toLowerCase().includes(quickLabel));
  const scopedAum = quickLabel ? filteredAum.filter((row) => includes([row.fundCode, row.fundName, row.navDate])) : filteredAum;
  const scopedAttribution = quickLabel ? filteredAttribution.filter((row) => includes([row.fundCode, row.dimensionType, row.dimensionLabel])) : filteredAttribution;
  const scopedIssuer = quickLabel ? filteredIssuerExposure.filter((row) => includes([row.fundCode, row.label])) : filteredIssuerExposure;
  const scopedCountry = quickLabel ? filteredCountryExposure.filter((row) => includes([row.fundCode, row.label])) : filteredCountryExposure;
  const scopedSector = quickLabel ? filteredSectorExposure.filter((row) => includes([row.fundCode, row.label])) : filteredSectorExposure;
  const scopedBoard = quickLabel ? filteredBoard.filter((row) => genericIncludes(row as unknown as Record<string, unknown>)) : filteredBoard;
  const scopedRegulator = quickLabel ? filteredRegulator.filter((row) => genericIncludes(row as unknown as Record<string, unknown>)) : filteredRegulator;
  const scopedExpense = quickLabel ? filteredExpense.filter((row) => includes([row.fundCode, row.fundName])) : filteredExpense;

  return (
    <div className="inv-table-wrap inv-mobile-workspace" style={{ display: "grid", gap: 18 }}>
      <TableContainer
        title="Management and Regulatory Reporting"
        subtitle="Executive pack for AUM, exposure, liquidity, board reporting, and regulator submissions."
        stats={<StatsPill><ImStatsBars style={{ fontSize: "15px" }} /><span>{report?.overview.fundsCovered || 0} Funds in Pack</span></StatsPill>}
        actions={<div className="inv-mobile-toolbar-actions inv-mobile-filter-row" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <SearchInput value={quickSearch} onChange={setQuickSearch} placeholder="Quick filter visible sections..." />
          <select className="select dbColor" value={fundId} onChange={(event) => setFundId(event.target.value)}>
            <option value="">All Funds</option>
            {funds.map((fund) => (
              <option key={fund.id} value={String(fund.id)}>{fund.fundCode || `Fund ${fund.id}`} | {fund.fundName}</option>
            ))}
          </select>
          <input className="input dbColor" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} style={{ width: 150 }} />
          <input className="input dbColor" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} style={{ width: 150 }} />
          <input className="input dbColor" type="date" value={asOfDate} onChange={(event) => setAsOfDate(event.target.value)} style={{ width: 150 }} />
          <button type="button" className="submit pbColor lColor1" style={{ width: "auto", padding: "10px 16px" }} onClick={() => void refresh()}>
            Refresh Pack
          </button>
        </div>}
      >
        <div />
      </TableContainer>

      {error ? <div className="no-results" style={{ color: "#991b1b" }}>{error}</div> : null}

      <OverviewCards report={report} />

      <section className="inv-mobile-two-pane inv-mobile-even-grid" style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(320px, 1fr)", gap: 16 }}>
        <AumTrendSection rows={scopedAum} loading={loading} />
        <AttributionSection rows={scopedAttribution} loading={loading} />
      </section>

      <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, backgroundColor: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 12 }}>
          <div>
            <strong style={{ fontSize: 16, color: "#0f172a" }}>Exposure Pack</strong>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Country exposure is derived from instrument market. Sector exposure currently uses the instrument asset-class dimension.</div>
          </div>
        </div>
        <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          <ExposureTable title="Issuer Exposure" rows={scopedIssuer} loading={loading} />
          <ExposureTable title="Country Exposure" rows={scopedCountry} loading={loading} />
          <ExposureTable title="Sector Exposure" rows={scopedSector} loading={loading} />
        </div>
      </section>

      <section className="inv-mobile-two-pane" style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1.1fr) minmax(320px, 1fr)", gap: 16 }}>
        <ComplianceSection report={report} />
        <LiquiditySection report={report} />
      </section>

      <section className="inv-mobile-two-pane inv-mobile-even-grid" style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(320px, 1fr)", gap: 16 }}>
        <ExpenseRatioSection rows={scopedExpense} />
        <BoardPackSection rows={scopedBoard} />
      </section>

      <RegulatorSection rows={scopedRegulator} />
    </div>
  );
}

function OverviewCards({ report }: { report: AdvancedManagementReportingResponse | null }) {
  const overview = report?.overview;
  const cards = [
    { label: "Total AUM", value: formatCurrency(overview?.totalAum || 0) },
    { label: "Period Net Flow", value: formatCurrency(overview?.periodNetFlow || 0) },
    { label: "Open Breaches", value: String(overview?.openBreaches || 0) },
    { label: "Open Exceptions", value: String(overview?.openExceptions || 0) },
    { label: "Funds Covered", value: String(overview?.fundsCovered || 0) },
  ];

  return (
    <section className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
      {cards.map((card, index) => (
        <article key={card.label} style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", color: "#64748b" }}>{card.label}</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: CARD_STYLES[index % CARD_STYLES.length], marginTop: 8 }}>{card.value}</div>
        </article>
      ))}
    </section>
  );
}

function AumTrendSection({ rows, loading }: { rows: Array<{ fundCode: string; fundName: string; navDate: string; netAssets: number; navPerUnit: number | null; periodReturnPercent: number | null }>; loading: boolean }) {
  return (
    <Panel title="AUM Trends" subtitle="NAV-based asset growth, fund size, and period returns.">
      <SimpleTable
        columns={["Fund", "NAV Date", "Net Assets", "NAV/Unit", "Period Return %"]}
        rows={rows.slice(-18).map((row) => [
          `${row.fundCode} | ${row.fundName}`,
          formatDate(row.navDate),
          formatCurrency(row.netAssets),
          formatNumber(row.navPerUnit, 8),
          formatPercent(row.periodReturnPercent),
        ])}
        emptyMessage={loading ? "Loading AUM trends..." : "No NAV trend data found."}
      />
    </Panel>
  );
}

function AttributionSection({ rows, loading }: { rows: PerformanceAttributionRow[]; loading: boolean }) {
  return (
    <Panel title="Performance Attribution" subtitle="Contribution based on change in portfolio market values between the latest two valuation snapshots.">
      <SimpleTable
        columns={["Fund", "Dimension", "Label", "Delta MV", "Contribution %"]}
        rows={rows.slice(0, 18).map((row) => [
          row.fundCode,
          row.dimensionType,
          row.dimensionLabel,
          formatCurrency(row.deltaMarketValue),
          formatPercent(row.contributionPercent),
        ])}
        emptyMessage={loading ? "Loading attribution..." : "Not enough valuation history to compute attribution."}
      />
    </Panel>
  );
}

function ExposureTable({ title, rows, loading }: { title: string; rows: ExposureRow[]; loading: boolean }) {
  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: 14 }}>
      <strong style={{ color: "#0f172a" }}>{title}</strong>
      <div style={{ marginTop: 10 }}>
        <SimpleTable
          columns={["Fund", "Label", "Market Value", "Weight %"]}
          rows={rows.slice(0, 10).map((row) => [row.fundCode, row.label, formatCurrency(row.marketValue), formatPercent(row.weightPercent)])}
          emptyMessage={loading ? "Loading exposures..." : "No exposure data found."}
        />
      </div>
    </div>
  );
}

function ComplianceSection({ report }: { report: AdvancedManagementReportingResponse | null }) {
  const pack = report?.compliancePack;
  const topRules = Object.entries(pack?.openBreachesByRule || {}).slice(0, 6);

  return (
    <Panel title="Compliance Breach Report" subtitle="Open and resolved compliance events with top breached rule categories.">
      <div className="inv-mobile-compact-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(120px, 1fr))", gap: 12, marginBottom: 14 }}>
        <Metric label="Open" value={String(pack?.openBreaches || 0)} />
        <Metric label="Resolved" value={String(pack?.resolvedBreaches || 0)} />
      </div>
      <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
        {topRules.length === 0 ? <div className="no-results">No open breach concentrations.</div> : topRules.map(([rule, count]) => (
          <div key={rule} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderRadius: 12, backgroundColor: "#f8fafc", padding: "10px 12px" }}>
            <span>{rule}</span>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      <SimpleTable
        columns={["Ref", "Fund", "Rule", "Variance %", "Status"]}
        rows={(pack?.breaches || []).slice(0, 10).map((row) => [row.breachReference, row.fundCode || "-", row.ruleName || "-", formatPercent(row.variancePercent), row.status])}
        emptyMessage="No breach rows available."
      />
    </Panel>
  );
}

function LiquiditySection({ report }: { report: AdvancedManagementReportingResponse | null }) {
  const pack = report?.liquidityPack;
  return (
    <Panel title="Liquidity Report" subtitle="Treasury forecast coverage, closing cash, and liquidity alerts.">
      <div className="inv-mobile-compact-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(120px, 1fr))", gap: 12, marginBottom: 14 }}>
        <Metric label="Current Cash" value={formatCurrency(pack?.currentCash || 0)} />
        <Metric label="Projected Close" value={formatCurrency(pack?.projectedClosingBalance || 0)} />
        <Metric label="7D Coverage" value={formatPercent(pack?.coverageRatio7Day)} />
        <Metric label="Horizon Coverage" value={formatPercent(pack?.coverageRatioHorizon)} />
      </div>
      <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
        {(pack?.alerts || []).slice(0, 4).map((alert) => (
          <article key={`${alert.title}-${alert.fundCode || "all"}`} style={{ borderRadius: 12, padding: 12, backgroundColor: alert.severity === "HIGH" ? "#fee2e2" : "#fef3c7", color: alert.severity === "HIGH" ? "#991b1b" : "#92400e" }}>
            <strong>{alert.title}</strong>
            <div style={{ fontSize: 13, marginTop: 4 }}>{alert.message}</div>
          </article>
        ))}
      </div>
      <SimpleTable
        columns={["Fund", "Current Cash", "Projected Close", "Coverage %"]}
        rows={(pack?.fundRows || []).slice(0, 10).map((row) => [row.fundCode, formatCurrency(row.currentCash), formatCurrency(row.projectedClosingBalance), formatPercent(row.coverageRatioHorizon)])}
        emptyMessage="No liquidity rows available."
      />
    </Panel>
  );
}

function ExpenseRatioSection({ rows }: { rows: Array<{ fundCode: string; fundName: string; totalAccruedExpenses: number; averageNetAssets: number; periodExpenseRatioPercent: number | null; outstandingExpenses: number; feeBreakdown: Record<string, number> }> }) {
  return (
    <Panel title="Expense Ratio Pack" subtitle="Fee accruals compared to average net assets for the selected period.">
      <SimpleTable
        columns={["Fund", "Accrued Expenses", "Avg Net Assets", "Expense Ratio %", "Outstanding"]}
        rows={rows.map((row) => [
          `${row.fundCode} | ${row.fundName}`,
          formatCurrency(row.totalAccruedExpenses),
          formatCurrency(row.averageNetAssets),
          formatPercent(row.periodExpenseRatioPercent),
          formatCurrency(row.outstandingExpenses),
        ])}
        emptyMessage="No expense pack rows available."
      />
    </Panel>
  );
}

function BoardPackSection({ rows }: { rows: BoardPackRow[] }) {
  return (
    <Panel title="Board Pack" subtitle="Fund-level summary of AUM, returns, flows, risk, liquidity, and unresolved control items.">
      <SimpleTable
        columns={["Fund", "AUM", "Return %", "Net Flow", "Breaches", "Liquidity %", "Exceptions"]}
        rows={rows.map((row) => [
          `${row.fundCode} | ${row.fundName}`,
          formatCurrency(row.currentAum),
          formatPercent(row.periodReturnPercent),
          formatCurrency(row.netFlow),
          String(row.openBreaches),
          formatPercent(row.liquidityCoveragePercent),
          String(row.unresolvedExceptions),
        ])}
        emptyMessage="No board pack rows available."
      />
    </Panel>
  );
}

function RegulatorSection({ rows }: { rows: RegulatorSubmissionRow[] }) {
  return (
    <Panel title="Regulator-Ready Submission Pack" subtitle="Submission-oriented fund snapshots with readiness flags and exportable filing rows.">
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "8px 14px" }} onClick={() => exportCsv(rows)} disabled={rows.length === 0}>
          <FaFileCsv style={{ marginRight: 6 }} />Export CSV
        </button>
      </div>
      <SimpleTable
        columns={["Fund", "NAV Date", "Net Assets", "Accounts", "Breaches", "Coverage %", "Stale NAV", "Stale Positions", "Status"]}
        rows={rows.map((row) => [
          `${row.fundCode} | ${row.fundName}`,
          formatDate(row.latestNavDate),
          formatCurrency(row.netAssets),
          String(row.investorAccounts),
          String(row.openBreaches),
          formatPercent(row.liquidityCoveragePercent),
          row.staleNav ? "Yes" : "No",
          row.stalePositions ? "Yes" : "No",
          row.filingStatus,
        ])}
        emptyMessage="No regulator submission rows available."
      />
    </Panel>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, backgroundColor: "#ffffff" }}>
      <div style={{ marginBottom: 12 }}>
        <strong style={{ fontSize: 16, color: "#0f172a" }}>{title}</strong>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{subtitle}</div>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ borderRadius: 12, backgroundColor: "#f8fafc", padding: 12 }}>
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.4, color: "#64748b", fontWeight: 700 }}>{label}</div>
      <div style={{ marginTop: 6, color: "#0f172a", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function SimpleTable({ columns, rows, emptyMessage }: { columns: string[]; rows: string[][]; emptyMessage: string }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="table">
        <thead>
          <tr className="th-row">
            {columns.map((column, index) => <th key={column} className={index === 0 ? "round-top-left-corner" : index === columns.length - 1 ? "round-top-right-corner" : undefined}>{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={columns.length} className="no-results">{emptyMessage}</td></tr> : rows.map((row, index) => (
            <tr key={`${row[0]}-${index}`} className="td-row">
              {row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function filterByFund<T extends { fundCode?: string | null }>(rows: T[], fundCode: string) {
  if (!fundCode || fundCode === "ALL") {
    return rows;
  }
  return rows.filter((row) => row.fundCode === fundCode);
}

function formatCurrency(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
}

function formatNumber(value: number | null | undefined, scale = 2) {
  if (value == null) {
    return "-";
  }
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: scale, maximumFractionDigits: scale }).format(value);
}

function formatPercent(value: number | null | undefined) {
  if (value == null) {
    return "-";
  }
  return `${formatNumber(value, 2)}%`;
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleDateString();
}

function exportCsv(rows: RegulatorSubmissionRow[]) {
  const header = ["Fund Code", "Fund Name", "Latest NAV Date", "NAV Per Unit", "Net Assets", "Investor Accounts", "Active Investors", "Subscriptions", "Redemptions", "Open Breaches", "Liquidity Coverage %", "Stale NAV", "Stale Positions", "Open Exceptions", "Filing Status"];
  const body = rows.map((row) => [
    row.fundCode,
    row.fundName,
    row.latestNavDate || "",
    row.navPerUnit ?? "",
    row.netAssets,
    row.investorAccounts,
    row.activeInvestors,
    row.subscriptionsAmount,
    row.redemptionsAmount,
    row.openBreaches,
    row.liquidityCoveragePercent ?? "",
    row.staleNav ? "Yes" : "No",
    row.stalePositions ? "Yes" : "No",
    row.openExceptions,
    row.filingStatus,
  ]);
  const csv = [header, ...body]
    .map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `regulator-pack-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
