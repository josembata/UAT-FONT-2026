import { useEffect, useMemo, useState } from "react";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";
import { FaFileExcel } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import useFunds from "../../../hooks/funds/useFunds";
import useTreasuryLiquidityForecast, {
  type DailyLiquidityProjectionRow,
  type FundLiquiditySummary,
  type LiquidityLadderRow,
  type PendingCapitalFlowRow,
  type PendingOperationalOutflowRow,
  type PendingTradeSettlementRow,
} from "../../../hooks/transactions/useTreasuryLiquidityForecast";
import "../table.css";

const SEVERITY_STYLE: Record<string, { background: string; color: string }> = {
  HIGH: { background: "#fee2e2", color: "#991b1b" },
  MEDIUM: { background: "#fef3c7", color: "#92400e" },
  LOW: { background: "#dbeafe", color: "#1d4ed8" },
};

interface ExportSheet {
  title: string;
  columns: string[];
  rows: string[][];
}

interface ExportPack {
  fileBaseName: string;
  sheets: ExportSheet[];
}

export default function TreasuryLiquidityForecastForm() {
  const navigate = useNavigate();
  const { funds, fetchFunds } = useFunds();
  const { forecast, loading, error, fetchForecast } = useTreasuryLiquidityForecast();
  const [fundId, setFundId] = useState("all");
  const [asOfDate, setAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [horizonDays, setHorizonDays] = useState("30");
  const [selectedFundSummaryId, setSelectedFundSummaryId] = useState<number | null>(null);

  useEffect(() => {
    void Promise.allSettled([fetchFunds(), fetchForecast({ asOfDate, horizonDays: Number(horizonDays) })]);
  }, []);

  const refreshForecast = async () => {
    const result = await fetchForecast({
      fundId: fundId === "all" ? undefined : Number(fundId),
      asOfDate,
      horizonDays: Number(horizonDays || 30),
    });
    if (selectedFundSummaryId != null && !result.fundSummaries.some((summary) => summary.fundId === selectedFundSummaryId)) {
      setSelectedFundSummaryId(null);
    }
  };

  const selectedSummary = useMemo(() => {
    if (selectedFundSummaryId == null) {
      return null;
    }
    return forecast?.fundSummaries.find((summary) => summary.fundId === selectedFundSummaryId) || null;
  }, [forecast, selectedFundSummaryId]);

  const projectionRows = selectedSummary?.dailyProjection || forecast?.aggregateDailyProjection || [];
  const drilldownOperationalOutflows = useMemo(() => {
    const rows = forecast?.pendingOperationalOutflows || [];
    return selectedFundSummaryId == null ? rows : rows.filter((row) => row.fundId === selectedFundSummaryId);
  }, [forecast, selectedFundSummaryId]);
  const drilldownSettlements = useMemo(() => {
    const rows = forecast?.pendingTradeSettlements || [];
    return selectedFundSummaryId == null ? rows : rows.filter((row) => row.fundId === selectedFundSummaryId);
  }, [forecast, selectedFundSummaryId]);
  const drilldownCapitalFlows = useMemo(() => {
    const rows = forecast?.pendingCapitalFlows || [];
    return selectedFundSummaryId == null ? rows : rows.filter((row) => row.fundId === selectedFundSummaryId);
  }, [forecast, selectedFundSummaryId]);
  const exportPack = useMemo(() => buildExportPack(forecast, projectionRows, selectedSummary), [forecast, projectionRows, selectedSummary]);

  return (
    <div className="table-container" style={{ display: "grid", gap: 18 }}>
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Treasury & Liquidity Forecasting</span>
          <span className="gradient-line"></span>
          <span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{forecast?.fundSummaries.length || 0} Funds in Scope</span></span>
        </h2>
        <div className="top-sub-container-right" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <select className="select dbColor" value={fundId} onChange={(event) => setFundId(event.target.value)}>
            <option value="all">All Funds</option>
            {funds.map((fund) => (
              <option key={fund.id} value={String(fund.id)}>{fund.fundCode} | {fund.fundName}</option>
            ))}
          </select>
          <input className="input dbColor" type="date" value={asOfDate} onChange={(event) => setAsOfDate(event.target.value)} style={{ width: 160 }} />
          <input className="input dbColor" type="number" min="1" max="90" value={horizonDays} onChange={(event) => setHorizonDays(event.target.value)} style={{ width: 120 }} />
          <button type="button" className="submit pbColor lColor1" style={{ width: "auto", padding: "10px 18px" }} onClick={() => void refreshForecast()}>
            Refresh Forecast
          </button>
          <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "10px 14px" }} onClick={() => exportCsv(exportPack)} disabled={!forecast}><FaFileCsv style={{ marginRight: 6 }} />CSV</button>
          <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "10px 14px" }} onClick={() => exportXlsx(exportPack)} disabled={!forecast}><FaFileExcel style={{ marginRight: 6 }} />XLSX</button>
          <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "10px 14px" }} onClick={() => exportPdf(exportPack)} disabled={!forecast}><FaFilePdf style={{ marginRight: 6 }} />PDF</button>
        </div>
      </div>

      {error ? <div className="no-results" style={{ color: "#991b1b" }}>{error}</div> : null}

      <SummaryCards forecast={forecast} loading={loading} />
      <AlertsPanel forecast={forecast} onSelectFund={setSelectedFundSummaryId} />

      <DrilldownPanel
        navigate={navigate}
        selectedSummary={selectedSummary}
        selectedFundSummaryId={selectedFundSummaryId}
        operationalRows={drilldownOperationalOutflows}
        settlementRows={drilldownSettlements}
        capitalFlowRows={drilldownCapitalFlows}
      />

      <section style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1.2fr) minmax(320px, 1fr)", gap: 16 }}>
        <FundSummaryTable
          summaries={forecast?.fundSummaries || []}
          selectedFundSummaryId={selectedFundSummaryId}
          onSelect={setSelectedFundSummaryId}
          loading={loading}
        />
        <ProjectionTable rows={projectionRows} title={selectedSummary ? `${selectedSummary.fundName} Daily Projection` : "Aggregate Daily Projection"} loading={loading} />
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(320px, 1fr)", gap: 16 }}>
        <PendingCapitalFlowsTable rows={forecast?.pendingCapitalFlows || []} loading={loading} />
        <PendingSettlementsTable rows={forecast?.pendingTradeSettlements || []} loading={loading} />
      </section>

      <PendingOperationalOutflowsTable rows={forecast?.pendingOperationalOutflows || []} loading={loading} />
      <LiquidityLadderTable rows={forecast?.liquidityLadder || []} loading={loading} />
    </div>
  );
}

function SummaryCards({ forecast, loading }: { forecast: ReturnType<typeof useTreasuryLiquidityForecast>["forecast"]; loading: boolean }) {
  const totals = forecast?.totals;
  const cards = [
    { label: "Current Cash", value: totals?.currentCash ?? 0, helper: "Bank-account cash on hand" },
    { label: "7D Redemption Pressure", value: totals?.redemptionOutflows7Day ?? 0, helper: "Upcoming redemption outflows" },
    { label: "7D Pending Settlements", value: (totals?.tradeSettlementOutflows7Day ?? 0) - (totals?.tradeSettlementInflows7Day ?? 0), helper: "Buy less sell settlements" },
    { label: "7D Operational Outflows", value: totals?.operationalOutflows7Day ?? 0, helper: "Fees and distribution payouts due" },
    { label: "Projected Closing", value: totals?.projectedClosingBalance ?? 0, helper: `${forecast?.horizonDays || 0}-day horizon closing cash` },
    { label: "Lowest Projected Cash", value: totals?.lowestProjectedBalance ?? 0, helper: totals?.lowestProjectedDate || "No stress point" },
    { label: "Liquidity Coverage", value: totals?.coverageRatioHorizon ?? 0, helper: `${forecast?.horizonDays || 0}-day liquid assets / cash obligations %`, percent: true },
  ];

  return (
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
      {cards.map((card) => (
        <article key={card.label} style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "#64748b" }}>{card.label}</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>{loading ? "..." : card.percent ? `${formatNumber(card.value, 2)}%` : formatCurrency(card.value)}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>{card.helper}</div>
        </article>
      ))}
    </section>
  );
}

function AlertsPanel({ forecast, onSelectFund }: { forecast: ReturnType<typeof useTreasuryLiquidityForecast>["forecast"]; onSelectFund: (id: number | null) => void }) {
  const alerts = forecast?.alerts || [];
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, backgroundColor: "#ffffff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 12 }}>
        <strong style={{ fontSize: 16, color: "#0f172a" }}>Liquidity Alerts</strong>
        <span style={{ fontSize: 12, color: "#64748b" }}>{alerts.length} alert(s)</span>
      </div>
      {alerts.length === 0 ? <div className="no-results">No liquidity stress signals in the selected horizon.</div> : (
        <div style={{ display: "grid", gap: 10 }}>
          {alerts.map((alert, index) => {
            const style = SEVERITY_STYLE[(alert.severity || "").toUpperCase()] || { background: "#e2e8f0", color: "#334155" };
            return (
              <article key={`${alert.fundId || "all"}-${index}`} style={{ borderRadius: 14, padding: 14, backgroundColor: style.background, color: style.color }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                  <strong>{alert.title}</strong>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {alert.fundId != null ? (
                      <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "6px 12px", fontSize: 11 }} onClick={() => onSelectFund(alert.fundId ?? null)}>
                        Focus Fund
                      </button>
                    ) : null}
                    <span style={{ fontSize: 11, fontWeight: 700 }}>{alert.severity}</span>
                  </div>
                </div>
                <div style={{ fontSize: 13, marginTop: 6 }}>{alert.message}</div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function DrilldownPanel({
  navigate,
  selectedSummary,
  selectedFundSummaryId,
  operationalRows,
  settlementRows,
  capitalFlowRows,
}: {
  navigate: ReturnType<typeof useNavigate>;
  selectedSummary: FundLiquiditySummary | null;
  selectedFundSummaryId: number | null;
  operationalRows: PendingOperationalOutflowRow[];
  settlementRows: PendingTradeSettlementRow[];
  capitalFlowRows: PendingCapitalFlowRow[];
}) {
  const payoutRows = operationalRows.filter((row) => row.obligationType === "DISTRIBUTION_PAYOUT");
  const feeRows = operationalRows.filter((row) => row.obligationType === "FEE_PAYMENT");
  const scopeLabel = selectedSummary?.fundName || (selectedFundSummaryId == null ? "All funds" : "Selected fund");

  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <strong>Treasury Drilldown</strong>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Exact items driving the current forecast for {scopeLabel}.</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className="data-stats">Fees {feeRows.length}</span>
          <span className="data-stats">Distribution lines {payoutRows.length}</span>
          <span className="data-stats">Settlements {settlementRows.length}</span>
          <span className="data-stats">Capital flows {capitalFlowRows.length}</span>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(320px, 1fr)", gap: 16, padding: 16 }}>
        <DrilldownOperationalTable title="Fee and Distribution Obligations" rows={operationalRows} navigate={navigate} />
        <DrilldownSettlementTable rows={settlementRows} navigate={navigate} />
      </div>
    </section>
  );
}

function FundSummaryTable({ summaries, selectedFundSummaryId, onSelect, loading }: { summaries: FundLiquiditySummary[]; selectedFundSummaryId: number | null; onSelect: (id: number | null) => void; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", gap: 12 }}>
        <strong>Fund Liquidity View</strong>
        <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "8px 14px" }} onClick={() => onSelect(null)}>Show Aggregate</button>
      </div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Fund</th>
            <th>Current Cash</th>
            <th>7D Obligations</th>
            <th>Lowest Cash</th>
            <th className="round-top-right-corner">Coverage %</th>
          </tr>
        </thead>
        <tbody>
          {summaries.map((summary) => (
            <tr key={summary.fundId} className="td-row" onClick={() => onSelect(summary.fundId)} style={{ cursor: "pointer", backgroundColor: selectedFundSummaryId === summary.fundId ? "#eff6ff" : undefined }}>
              <td><strong>{summary.fundCode}</strong><div style={{ fontSize: 12, color: "#64748b" }}>{summary.fundName}</div></td>
              <td>{formatCurrency(summary.currentCash)}</td>
              <td>{formatCurrency(summary.redemptionOutflows7Day + summary.tradeSettlementOutflows7Day + summary.operationalOutflows7Day)}</td>
              <td>{formatCurrency(summary.lowestProjectedBalance)}<div style={{ fontSize: 11, color: "#64748b" }}>{summary.lowestProjectedDate || "-"}</div></td>
              <td>{formatNumber(summary.coverageRatioHorizon, 2)}%</td>
            </tr>
          ))}
          {summaries.length === 0 && <tr><td colSpan={5} className="no-results">{loading ? "Loading..." : "No fund forecasts available"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function ProjectionTable({ rows, title, loading }: { rows: DailyLiquidityProjectionRow[]; title: string; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0" }}><strong>{title}</strong></div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Date</th>
            <th>Opening</th>
            <th>Inflows</th>
            <th>Outflows</th>
            <th className="round-top-right-corner">Closing</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.fundId || "all"}-${row.projectionDate}`} className="td-row">
              <td>{row.projectionDate}</td>
              <td>{formatCurrency(row.openingBalance)}</td>
              <td>
                <div>{formatCurrency(row.totalInflows)}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Subs {formatCurrency(row.subscriptionInflows)} | Settle {formatCurrency(row.tradeSettlementInflows)}</div>
              </td>
              <td>
                <div>{formatCurrency(row.totalOutflows)}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Redeem {formatCurrency(row.redemptionOutflows)} | Settle {formatCurrency(row.tradeSettlementOutflows)} | Ops {formatCurrency(row.operationalOutflows)}</div>
              </td>
              <td style={{ color: row.closingBalance < 0 ? "#b91c1c" : undefined, fontWeight: 700 }}>{formatCurrency(row.closingBalance)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={5} className="no-results">{loading ? "Loading..." : "No projection rows available"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function PendingCapitalFlowsTable({ rows, loading }: { rows: PendingCapitalFlowRow[]; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0" }}><strong>Pending Capital Flows</strong></div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Type</th>
            <th>Fund</th>
            <th>Reference</th>
            <th>Investor</th>
            <th>Expected</th>
            <th className="round-top-right-corner">Outstanding</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.flowType}-${row.reference}`} className="td-row">
              <td>{row.flowType}</td>
              <td>{row.fundCode}<div style={{ fontSize: 11, color: "#64748b" }}>{row.shareClassName || row.fundName}</div></td>
              <td>{row.reference}<div style={{ fontSize: 11, color: "#64748b" }}>{row.status || "-"}</div></td>
              <td>{row.investorName || "-"}</td>
              <td>{row.expectedDate}</td>
              <td style={{ color: row.flowType === "REDEMPTION" ? "#b91c1c" : "#166534", fontWeight: 700 }}>{formatCurrency(row.outstandingAmount)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="no-results">{loading ? "Loading..." : "No pending capital flows in horizon"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function PendingSettlementsTable({ rows, loading }: { rows: PendingTradeSettlementRow[]; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0" }}><strong>Pending Settlement Cash Impact</strong></div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Fund</th>
            <th>Order</th>
            <th>Instrument</th>
            <th>Settlement Date</th>
            <th>Status</th>
            <th className="round-top-right-corner">Cash Impact</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const cashImpact = row.inflowAmount - row.outflowAmount;
            return (
              <tr key={`${row.orderReference}-${row.dealTicketNumber}`} className="td-row">
                <td>{row.fundCode}<div style={{ fontSize: 11, color: "#64748b" }}>{row.fundName}</div></td>
                <td>{row.orderReference}<div style={{ fontSize: 11, color: "#64748b" }}>{row.dealTicketNumber} | {row.side}</div></td>
                <td>{row.instrumentCode || "-"}<div style={{ fontSize: 11, color: "#64748b" }}>{row.instrumentName || row.counterpartyName || "-"}</div></td>
                <td>{row.expectedSettlementDate}</td>
                <td>{row.settlementStatus || "-"}</td>
                <td style={{ color: cashImpact < 0 ? "#b91c1c" : "#166534", fontWeight: 700 }}>{formatCurrency(cashImpact)}</td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={6} className="no-results">{loading ? "Loading..." : "No pending settlements in horizon"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function DrilldownOperationalTable({ title, rows, navigate }: { title: string; rows: PendingOperationalOutflowRow[]; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
      <div style={{ padding: 14, borderBottom: "1px solid #e2e8f0" }}><strong>{title}</strong></div>
      <div style={{ maxHeight: 360, overflow: "auto" }}>
        <table className="table">
          <thead>
            <tr className="th-row">
              <th className="round-top-left-corner">Type</th>
              <th>Reference</th>
              <th>Counterparty</th>
              <th>Expected</th>
              <th>Outstanding</th>
              <th className="round-top-right-corner">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.obligationType}-${row.feeAccrualId || row.distributionLineId || row.reference}-${row.expectedDate}`} className="td-row">
                <td>{row.obligationType}<div style={{ fontSize: 11, color: "#64748b" }}>{row.subtype || row.obligationName || "-"}</div></td>
                <td>
                  <div>{row.reference}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>
                    {row.feeAccrualId != null ? `Accrual #${row.feeAccrualId}` : row.distributionLineId != null ? `Line #${row.distributionLineId}` : "-"}
                    {row.settlementReference ? ` | Settle ${row.settlementReference}` : ""}
                  </div>
                </td>
                <td>{row.investorName || row.fundCode || "-"}<div style={{ fontSize: 11, color: "#64748b" }}>{row.shareClassName || row.status || "-"}</div></td>
                <td>{row.expectedDate}</td>
                <td style={{ color: "#b91c1c", fontWeight: 700 }}>{formatCurrency(row.outstandingAmount)}</td>
                <td>
                  {row.obligationType === "FEE_PAYMENT" ? (
                    <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "6px 10px", fontSize: 11 }} onClick={() => navigate(`/main-app/transactions_management/fee-engine?fundId=${row.fundId}&accrualId=${row.feeAccrualId || ""}&search=${encodeURIComponent(row.reference)}`)}>
                      Open Fee Engine
                    </button>
                  ) : (
                    <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "6px 10px", fontSize: 11 }} onClick={() => navigate(`/main-app/transactions_management/income-distributions?fundId=${row.fundId}&distributionId=${row.distributionId || ""}&lineId=${row.distributionLineId || ""}`)}>
                      Open Distribution
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="no-results">No operational obligation rows in scope</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DrilldownSettlementTable({ rows, navigate }: { rows: PendingTradeSettlementRow[]; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
      <div style={{ padding: 14, borderBottom: "1px solid #e2e8f0" }}><strong>Settlement Drilldown</strong></div>
      <div style={{ maxHeight: 360, overflow: "auto" }}>
        <table className="table">
          <thead>
            <tr className="th-row">
              <th className="round-top-left-corner">Order</th>
              <th>Settlement Ref</th>
              <th>Workflow</th>
              <th>Expected</th>
              <th>Cash Impact</th>
              <th className="round-top-right-corner">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const cashImpact = row.inflowAmount - row.outflowAmount;
              return (
                <tr key={`${row.settlementId || row.dealTicketNumber}-${row.expectedSettlementDate}`} className="td-row">
                  <td>{row.orderReference}<div style={{ fontSize: 11, color: "#64748b" }}>{row.instrumentCode || "-"} | {row.side || "-"}</div></td>
                  <td>{row.settlementReference || `Settlement #${row.settlementId || "-"}`}<div style={{ fontSize: 11, color: "#64748b" }}>{row.custodianName || row.counterpartyName || "-"}</div></td>
                  <td>{row.settlementStatus || "-"}<div style={{ fontSize: 11, color: "#64748b" }}>{row.instructionStatus || "-"} / {row.confirmationStatus || "-"}</div></td>
                  <td>{row.expectedSettlementDate}{row.failReason ? <div style={{ fontSize: 11, color: "#b91c1c" }}>{row.failReason}</div> : null}</td>
                  <td style={{ color: cashImpact < 0 ? "#b91c1c" : "#166534", fontWeight: 700 }}>{formatCurrency(cashImpact)}</td>
                  <td>
                    <button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "6px 10px", fontSize: 11 }} onClick={() => navigate(`/main-app/transactions_management/trade-orders?orderReference=${encodeURIComponent(row.orderReference)}&settlementId=${row.settlementId || ""}`)}>
                      Open Settlement
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="no-results">No settlement rows in scope</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PendingOperationalOutflowsTable({ rows, loading }: { rows: PendingOperationalOutflowRow[]; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0" }}><strong>Pending Operational Outflows</strong></div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Type</th>
            <th>Fund</th>
            <th>Reference</th>
            <th>Expected</th>
            <th>Status</th>
            <th className="round-top-right-corner">Outstanding</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.obligationType}-${row.reference}-${row.expectedDate}`} className="td-row">
              <td>{row.obligationType}</td>
              <td>{row.fundCode}<div style={{ fontSize: 11, color: "#64748b" }}>{row.fundName}</div></td>
              <td>{row.reference}<div style={{ fontSize: 11, color: "#64748b" }}>{row.obligationName || row.subtype || row.notes || "-"}</div></td>
              <td>{row.expectedDate}</td>
              <td>{row.status || "-"}<div style={{ fontSize: 11, color: "#64748b" }}>{row.investorName || row.shareClassName || row.settlementReference || "-"}</div></td>
              <td style={{ color: "#b91c1c", fontWeight: 700 }}>{formatCurrency(row.outstandingAmount)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="no-results">{loading ? "Loading..." : "No pending operational outflows in horizon"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function LiquidityLadderTable({ rows, loading }: { rows: LiquidityLadderRow[]; loading: boolean }) {
  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" }}>
      <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0" }}><strong>Liquidity Ladder</strong></div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Fund</th>
            <th>Snapshot</th>
            <th>Bucket</th>
            <th className="round-top-right-corner">Market Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.fundId}-${row.bucketLabel}`} className="td-row">
              <td>{row.fundCode}<div style={{ fontSize: 11, color: "#64748b" }}>{row.fundName}</div></td>
              <td>{row.valuationDate}</td>
              <td>{row.bucketLabel}</td>
              <td style={{ fontWeight: 700 }}>{formatCurrency(row.marketValue)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="no-results">{loading ? "Loading..." : "No liquidity ladder data available"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function buildExportPack(forecast: ReturnType<typeof useTreasuryLiquidityForecast>["forecast"], projectionRows: DailyLiquidityProjectionRow[], selectedSummary: FundLiquiditySummary | null): ExportPack {
  const scope = selectedSummary?.fundCode || "all-funds";
  const fileBaseName = `treasury-liquidity-${scope}-${forecast?.asOfDate || new Date().toISOString().slice(0, 10)}`;
  const sheets: ExportSheet[] = [];

  if (forecast) {
    sheets.push({
      title: "Summary",
      columns: ["Metric", "Value"],
      rows: [
        ["As Of Date", forecast.asOfDate],
        ["Horizon Days", String(forecast.horizonDays)],
        ["Current Cash", formatCurrency(forecast.totals.currentCash)],
        ["7D Redemptions", formatCurrency(forecast.totals.redemptionOutflows7Day)],
        ["7D Pending Settlements", formatCurrency(forecast.totals.tradeSettlementOutflows7Day - forecast.totals.tradeSettlementInflows7Day)],
        ["7D Operational Outflows", formatCurrency(forecast.totals.operationalOutflows7Day)],
        ["Projected Closing", formatCurrency(forecast.totals.projectedClosingBalance)],
        ["Lowest Projected Cash", `${formatCurrency(forecast.totals.lowestProjectedBalance)}${forecast.totals.lowestProjectedDate ? ` on ${forecast.totals.lowestProjectedDate}` : ""}`],
        ["Coverage Ratio", `${formatNumber(forecast.totals.coverageRatioHorizon, 2)}%`],
      ],
    });
    sheets.push({
      title: "Daily Projection",
      columns: ["Date", "Opening", "Total Inflows", "Redemptions", "Settlement Outflows", "Operational Outflows", "Total Outflows", "Net Movement", "Closing"],
      rows: projectionRows.map((row) => [
        row.projectionDate,
        formatCurrency(row.openingBalance),
        formatCurrency(row.totalInflows),
        formatCurrency(row.redemptionOutflows),
        formatCurrency(row.tradeSettlementOutflows),
        formatCurrency(row.operationalOutflows),
        formatCurrency(row.totalOutflows),
        formatCurrency(row.netMovement),
        formatCurrency(row.closingBalance),
      ]),
    });
    sheets.push({
      title: "Capital Flows",
      columns: ["Type", "Fund", "Reference", "Investor", "Expected Date", "Outstanding", "Status"],
      rows: forecast.pendingCapitalFlows.map((row) => [row.flowType, row.fundCode || row.fundName || "-", row.reference, row.investorName || "-", row.expectedDate, formatCurrency(row.outstandingAmount), row.status || "-"]),
    });
    sheets.push({
      title: "Settlements",
      columns: ["Fund", "Order", "Deal Ticket", "Side", "Expected Settlement", "Inflow", "Outflow", "Status"],
      rows: forecast.pendingTradeSettlements.map((row) => [row.fundCode || row.fundName || "-", row.orderReference, row.dealTicketNumber, row.side || "-", row.expectedSettlementDate, formatCurrency(row.inflowAmount), formatCurrency(row.outflowAmount), row.settlementStatus || "-"]),
    });
    sheets.push({
      title: "Operational Outflows",
      columns: ["Type", "Fund", "Reference", "Obligation", "Expected Date", "Outstanding", "Status"],
      rows: forecast.pendingOperationalOutflows.map((row) => [row.obligationType, row.fundCode || row.fundName || "-", row.reference, row.obligationName || row.notes || "-", row.expectedDate, formatCurrency(row.outstandingAmount), row.status || "-"]),
    });
    sheets.push({
      title: "Liquidity Ladder",
      columns: ["Fund", "Snapshot Date", "Bucket", "Market Value"],
      rows: forecast.liquidityLadder.map((row) => [row.fundCode || row.fundName || "-", row.valuationDate, row.bucketLabel, formatCurrency(row.marketValue)]),
    });
  }

  return { fileBaseName, sheets };
}

function exportCsv(pack: ExportPack) {
  const csvContent = pack.sheets.map((sheet) => [sheet.title, sheet.columns.join(","), ...sheet.rows.map((row) => row.map(escapeCsv).join(","))].join("\n")).join("\n\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${pack.fileBaseName}.csv`);
}

function exportXlsx(pack: ExportPack) {
  const workbook = XLSX.utils.book_new();
  pack.sheets.forEach((sheet) => {
    const worksheet = XLSX.utils.aoa_to_sheet([sheet.columns, ...sheet.rows]);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.title.slice(0, 31));
  });
  XLSX.writeFile(workbook, `${pack.fileBaseName}.xlsx`);
}

function exportPdf(pack: ExportPack) {
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  let first = true;
  pack.sheets.forEach((sheet) => {
    if (!first) {
      pdf.addPage();
    }
    first = false;
    pdf.setFontSize(14);
    pdf.text(sheet.title, 40, 40);
    autoTable(pdf, {
      startY: 55,
      head: [sheet.columns],
      body: sheet.rows,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 23, 42] },
      margin: { left: 24, right: 24 },
    });
  });
  pdf.save(`${pack.fileBaseName}.pdf`);
}

function escapeCsv(value: string) {
  const normalized = String(value ?? "");
  if (normalized.includes(",") || normalized.includes("\"") || normalized.includes("\n")) {
    return `"${normalized.replaceAll("\"", "\"\"")}"`;
  }
  return normalized;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
}

function formatNumber(value: number, digits = 2) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(value || 0));
}