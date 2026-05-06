import { useEffect, useMemo, useState } from "react";
import { FaBalanceScale, FaCoins, FaRegCalendarAlt, FaSyncAlt } from "react-icons/fa";
import { FiArrowRightCircle, FiRefreshCcw } from "react-icons/fi";
import "../../table.css";
import { StatsPill } from "../../shared/DataTable";
import useFunds from "../../../../hooks/funds/useFunds";
import useInvestmentInstruments from "../../../../hooks/transactions/useInvestmentInstruments";
import useFundPortfolioPositions from "../../../../hooks/transactions/useFundPortfolioPositions";
import useCorporateActions, {
  type CorporateActionLifecycleStatus,
  type CorporateActionStatus,
  type CorporateActionType,
  type SaveCorporateActionDTO,
} from "../../../../hooks/transactions/useCorporateActions";

const today = new Date().toISOString().slice(0, 10);
const actionTypes: CorporateActionType[] = ["COUPON", "BONUS_ISSUE", "STOCK_SPLIT", "RIGHTS_ISSUE", "CALL", "MATURITY", "EARLY_REDEMPTION", "STATUS_CHANGE"];
const lifecycleStatuses: CorporateActionLifecycleStatus[] = ["ACTIVE", "SUSPENDED", "CALLED", "MATURED", "REDEEMED", "INACTIVE"];

const statusColors: Record<CorporateActionStatus, string> = {
  DRAFT: "#475569",
  APPLIED: "#2563eb",
  SETTLED: "#15803d",
  CANCELLED: "#b91c1c",
};

export default function CorporateActionsForm() {
  const { funds, fetchFunds } = useFunds();
  const { instruments, fetchInstruments } = useInvestmentInstruments();
  const { positions, fetchPositions } = useFundPortfolioPositions();
  const { actions, loading, error, fetchActions, saveAction, applyAction, settleAction, cancelAction } = useCorporateActions();

  const [selectedFundId, setSelectedFundId] = useState("");
  const [selectedActionId, setSelectedActionId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [settlementDate, setSettlementDate] = useState(today);
  const [form, setForm] = useState({
    instrumentId: "",
    actionType: "COUPON" as CorporateActionType,
    effectiveDate: today,
    recordDate: today,
    paymentDate: today,
    resultingLifecycleStatus: "ACTIVE" as CorporateActionLifecycleStatus,
    ratioNumerator: "1",
    ratioDenominator: "1",
    electionPercent: "100",
    affectedQuantity: "",
    subscriptionPrice: "",
    cashAmount: "",
    notes: "",
  });

  useEffect(() => {
    void fetchFunds().catch(() => undefined);
    void fetchInstruments().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedFundId && funds.length > 0) {
      setSelectedFundId(String(funds[0].id));
    }
  }, [funds, selectedFundId]);

  useEffect(() => {
    if (!selectedFundId) {
      return;
    }
    void Promise.all([
      fetchActions(Number(selectedFundId)),
      fetchPositions({ fundId: Number(selectedFundId), asOfDate: today }),
    ]).then(([items]) => {
      setSelectedActionId((current) => (current && items.some((item) => item.id === current) ? current : (items[0]?.id ?? null)));
    }).catch(() => undefined);
  }, [selectedFundId]);

  const selectedAction = useMemo(
    () => actions.find((item) => item.id === selectedActionId) ?? null,
    [actions, selectedActionId]
  );

  const relevantInstruments = useMemo(() => {
    const activePositionIds = new Set(positions.filter((position) => position.instrument?.id != null).map((position) => position.instrument?.id));
    return instruments.filter((instrument) => activePositionIds.has(instrument.id));
  }, [instruments, positions]);

  const metrics = useMemo(() => {
    const pending = actions.filter((item) => item.status === "DRAFT" || item.status === "APPLIED").length;
    const settlementQueue = actions.filter((item) => item.status === "APPLIED").length;
    const eventsThisFund = actions.length;
    return { pending, settlementQueue, eventsThisFund };
  }, [actions]);

  const moneyFormatter = useMemo(
    () => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    []
  );

  const handleRefresh = async () => {
    if (!selectedFundId) {
      return;
    }
    setStatusMessage(null);
    await fetchActions(Number(selectedFundId));
    await fetchPositions({ fundId: Number(selectedFundId), asOfDate: today });
  };

  const handleCreate = async () => {
    if (!selectedFundId || !form.instrumentId) {
      return;
    }
    const payload: SaveCorporateActionDTO = {
      fundId: Number(selectedFundId),
      instrumentId: Number(form.instrumentId),
      actionType: form.actionType,
      effectiveDate: form.effectiveDate,
      recordDate: form.recordDate || undefined,
      paymentDate: form.paymentDate || undefined,
      resultingLifecycleStatus: form.actionType === "STATUS_CHANGE" ? form.resultingLifecycleStatus : undefined,
      ratioNumerator: form.ratioNumerator === "" ? null : Number(form.ratioNumerator),
      ratioDenominator: form.ratioDenominator === "" ? null : Number(form.ratioDenominator),
      electionPercent: form.electionPercent === "" ? null : Number(form.electionPercent),
      affectedQuantity: form.affectedQuantity === "" ? null : Number(form.affectedQuantity),
      subscriptionPrice: form.subscriptionPrice === "" ? null : Number(form.subscriptionPrice),
      cashAmount: form.cashAmount === "" ? null : Number(form.cashAmount),
      notes: form.notes,
    };
    const created = await saveAction(payload);
    setSelectedActionId(created.id);
    setStatusMessage(`Corporate action ${created.actionReference} created.`);
    setForm((current) => ({ ...current, cashAmount: "", affectedQuantity: "", subscriptionPrice: "", notes: "" }));
  };

  const handleApply = async () => {
    if (!selectedAction || !selectedFundId) {
      return;
    }
    const applied = await applyAction(selectedAction.id, Number(selectedFundId));
    setSelectedActionId(applied.id);
    setStatusMessage(`Applied ${applied.actionReference} to the dated portfolio snapshot.`);
    await fetchPositions({ fundId: Number(selectedFundId), asOfDate: applied.effectiveDate });
  };

  const handleSettle = async () => {
    if (!selectedAction || !selectedFundId) {
      return;
    }
    const settled = await settleAction(selectedAction.id, Number(selectedFundId), settlementDate);
    setSelectedActionId(settled.id);
    setStatusMessage(`Settled cash movement for ${settled.actionReference}.`);
    await fetchPositions({ fundId: Number(selectedFundId), asOfDate: settlementDate });
  };

  const handleCancel = async () => {
    if (!selectedAction || !selectedFundId) {
      return;
    }
    await cancelAction(selectedAction.id, Number(selectedFundId));
    setStatusMessage(`Cancelled draft event ${selectedAction.actionReference}.`);
  };

  return (
    <div className="inv-table-wrap inv-mobile-workspace" style={{ display: "grid", gap: 20, padding: 16 }}>
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Corporate Actions Desk</div>
          <div className="inv-toolbar-sub">Capture, apply, and settle lifecycle events</div>
        </div>
        <div className="inv-toolbar-right inv-mobile-toolbar-actions" style={{ gap: 12 }}>
          <StatsPill><FaCoins />{metrics.eventsThisFund} Events</StatsPill>
          <select className="select dbColor" value={selectedFundId} onChange={(event) => setSelectedFundId(event.target.value)} style={{ width: 280 }}>
            {funds.map((fund) => (
              <option key={fund.id} value={fund.id}>{fund.fundCode} - {fund.fundName}</option>
            ))}
          </select>
          <button className="submit-btn" disabled={loading} onClick={() => void handleRefresh().catch(() => undefined)} style={{ backgroundColor: "#475569" }}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <MetricCard title="Open Actions" value={String(metrics.pending)} note="Draft and awaiting settlement" icon={<FaBalanceScale />} />
        <MetricCard title="Settlement Queue" value={String(metrics.settlementQueue)} note="Applied events still receivable" icon={<FaRegCalendarAlt />} />
        <MetricCard title="Event Register" value={String(metrics.eventsThisFund)} note="Total lifecycle events for the fund" icon={<FaCoins />} />
      </div>

      {error ? <div style={bannerStyle("#fef2f2", "#b91c1c")}>{error}</div> : null}
      {statusMessage ? <div style={bannerStyle("#eff6ff", "#1d4ed8")}>{statusMessage}</div> : null}

      <div className="inv-mobile-two-pane" style={{ display: "grid", gridTemplateColumns: "minmax(340px, 1fr) minmax(460px, 1.35fr)", gap: 20, alignItems: "start" }}>
        <section style={panelStyle}>
          <PanelHeader title="Event Capture" icon={<FaSyncAlt />} />
          <div className="inv-mobile-form-grid-two" style={formGridStyle}>
            <label>
              Instrument
              <select className="input" value={form.instrumentId} onChange={(event) => setForm((current) => ({ ...current, instrumentId: event.target.value }))}>
                <option value="">Select instrument</option>
                {relevantInstruments.map((instrument) => (
                  <option key={instrument.id} value={instrument.id}>{instrument.instrumentCode} - {instrument.instrumentName}</option>
                ))}
              </select>
            </label>
            <label>
              Action Type
              <select className="input" value={form.actionType} onChange={(event) => setForm((current) => ({ ...current, actionType: event.target.value as CorporateActionType }))}>
                {actionTypes.map((actionType) => <option key={actionType} value={actionType}>{formatLabel(actionType)}</option>)}
              </select>
            </label>
            <label>
              Effective Date
              <input className="input" type="date" value={form.effectiveDate} onChange={(event) => setForm((current) => ({ ...current, effectiveDate: event.target.value }))} />
            </label>
            <label>
              Record Date
              <input className="input" type="date" value={form.recordDate} onChange={(event) => setForm((current) => ({ ...current, recordDate: event.target.value }))} />
            </label>
            <label>
              Payment Date
              <input className="input" type="date" value={form.paymentDate} onChange={(event) => setForm((current) => ({ ...current, paymentDate: event.target.value }))} />
            </label>
            <label>
              Lifecycle Result
              <select className="input" value={form.resultingLifecycleStatus} onChange={(event) => setForm((current) => ({ ...current, resultingLifecycleStatus: event.target.value as CorporateActionLifecycleStatus }))}>
                {lifecycleStatuses.map((status) => <option key={status} value={status}>{formatLabel(status)}</option>)}
              </select>
            </label>
            <label>
              Ratio Numerator
              <input className="input" type="number" min="0" step="0.0001" value={form.ratioNumerator} onChange={(event) => setForm((current) => ({ ...current, ratioNumerator: event.target.value }))} />
            </label>
            <label>
              Ratio Denominator
              <input className="input" type="number" min="0" step="0.0001" value={form.ratioDenominator} onChange={(event) => setForm((current) => ({ ...current, ratioDenominator: event.target.value }))} />
            </label>
            <label>
              Election %
              <input className="input" type="number" min="0" step="0.0001" value={form.electionPercent} onChange={(event) => setForm((current) => ({ ...current, electionPercent: event.target.value }))} />
            </label>
            <label>
              Affected Quantity
              <input className="input" type="number" min="0" step="0.0001" value={form.affectedQuantity} onChange={(event) => setForm((current) => ({ ...current, affectedQuantity: event.target.value }))} />
            </label>
            <label>
              Action Price
              <input className="input" type="number" min="0" step="0.0001" value={form.subscriptionPrice} onChange={(event) => setForm((current) => ({ ...current, subscriptionPrice: event.target.value }))} />
            </label>
            <label>
              Cash Amount
              <input className="input" type="number" step="0.01" value={form.cashAmount} onChange={(event) => setForm((current) => ({ ...current, cashAmount: event.target.value }))} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Notes
              <textarea className="input" rows={3} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            </label>
          </div>
          <button className="submit-btn" disabled={loading || !selectedFundId || !form.instrumentId} onClick={() => void handleCreate().catch(() => undefined)}>
            {loading ? "Saving..." : "Create Corporate Action"}
          </button>
        </section>

        <section style={panelStyle}>
          <PanelHeader title="Lifecycle Register" icon={<FiRefreshCcw />} />
          <div style={{ display: "grid", gap: 12 }}>
            {actions.length === 0 ? <EmptyState text="No corporate actions exist for the selected fund yet." /> : null}
            {actions.map((action) => (
              <article key={action.id} style={{ ...cardStyle, borderColor: action.id === selectedActionId ? "#2563eb" : "#e2e8f0" }} onClick={() => setSelectedActionId(action.id)}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{action.actionReference}</div>
                    <div style={{ color: "#475569", fontSize: 13 }}>{formatLabel(action.actionType)} • {action.instrument?.instrumentCode || "Instrument"}</div>
                  </div>
                  <span style={{ ...pillStyle, backgroundColor: `${statusColors[action.status]}15`, color: statusColors[action.status] }}>{action.status}</span>
                </div>
                <div className="inv-mobile-compact-grid inv-mobile-card-stats" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
                  <DataPoint label="Effective" value={action.effectiveDate} />
                  <DataPoint label="Cash" value={moneyFormatter.format(Number(action.cashAmount || 0))} />
                  <DataPoint label="Lifecycle" value={action.resultingLifecycleStatus ? formatLabel(action.resultingLifecycleStatus) : "Active"} />
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {selectedAction ? (
        <section style={panelStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
            <PanelHeader title={`Workflow: ${selectedAction.actionReference}`} icon={<FiArrowRightCircle />} />
            <span style={{ ...pillStyle, backgroundColor: `${statusColors[selectedAction.status]}15`, color: statusColors[selectedAction.status] }}>{selectedAction.status}</span>
          </div>

          <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 20 }}>
            <MetricCard title="Quantity Before" value={formatNumber(selectedAction.quantityBefore ?? 0, 4)} note="Snapshot quantity before processing" icon={<FaCoins />} />
            <MetricCard title="Quantity After" value={formatNumber(selectedAction.quantityAfter ?? 0, 4)} note="Result after applying the event" icon={<FaBalanceScale />} />
            <MetricCard title="Cash Impact" value={moneyFormatter.format(Number(selectedAction.cashAmount || 0))} note="Cash or receivable amount" icon={<FaRegCalendarAlt />} />
          </div>

          <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <WorkflowPanel title="Apply Event" accent="#2563eb" disabled={selectedAction.status !== "DRAFT"}>
              <p style={helperTextStyle}>Apply the event to the fund portfolio snapshot on the effective date. Quantity, price, receivable, and cash positions update automatically.</p>
              <button className="submit-btn" disabled={loading || selectedAction.status !== "DRAFT"} onClick={() => void handleApply().catch(() => undefined)}>Apply Action</button>
            </WorkflowPanel>

            <WorkflowPanel title="Settle Receivable" accent="#0f766e" disabled={selectedAction.status !== "APPLIED"}>
              <label>
                Settlement Date
                <input className="input" type="date" value={settlementDate} onChange={(event) => setSettlementDate(event.target.value)} />
              </label>
              <button className="submit-btn" disabled={loading || selectedAction.status !== "APPLIED"} onClick={() => void handleSettle().catch(() => undefined)}>Settle Cash</button>
            </WorkflowPanel>

            <WorkflowPanel title="Cancel Draft" accent="#b91c1c" disabled={selectedAction.status !== "DRAFT"}>
              <p style={helperTextStyle}>Only draft events can be cancelled. Applied events remain part of portfolio history.</p>
              <button className="submit-btn" disabled={loading || selectedAction.status !== "DRAFT"} onClick={() => void handleCancel().catch(() => undefined)} style={{ backgroundColor: "#b91c1c" }}>Cancel Action</button>
            </WorkflowPanel>
          </div>

          <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 20 }}>
            <DataPoint label="Instrument" value={`${selectedAction.instrument?.instrumentCode || ""} ${selectedAction.instrument?.instrumentName || ""}`.trim() || "-"} />
            <DataPoint label="Application Journal" value={selectedAction.applicationJournalReference || "-"} />
            <DataPoint label="Settlement Journal" value={selectedAction.settlementJournalReference || "-"} />
            <DataPoint label="Notes" value={selectedAction.notes || "-"} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function MetricCard({ title, value, note, icon }: { title: string; value: string; note: string; icon: React.ReactNode }) {
  return (
    <div style={{ ...panelStyle, padding: 18, gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#334155" }}>
        <span style={{ fontWeight: 700 }}>{title}</span>
        <span>{icon}</span>
      </div>
      <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>{value}</div>
      <div style={{ fontSize: 13, color: "#64748b" }}>{note}</div>
    </div>
  );
}

function PanelHeader({ title, icon }: { title: string; icon: React.ReactNode }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 800, color: "#0f172a", marginBottom: 16 }}>{icon}<span>{title}</span></div>;
}

function WorkflowPanel({ title, accent, disabled, children }: { title: string; accent: string; disabled: boolean; children: React.ReactNode }) {
  return (
    <div style={{ border: `1px solid ${accent}25`, borderLeft: `4px solid ${accent}`, borderRadius: 16, padding: 16, display: "grid", gap: 12, opacity: disabled ? 0.65 : 1 }}>
      <div style={{ fontWeight: 700, color: "#0f172a" }}>{title}</div>
      {children}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div style={{ border: "1px dashed #cbd5e1", borderRadius: 16, padding: 20, color: "#64748b", textAlign: "center" }}>{text}</div>;
}

function DataPoint({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ borderRadius: 14, backgroundColor: "#f8fafc", padding: 14 }}>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>{label}</div>
      <div style={{ fontWeight: 700, color: "#0f172a" }}>{value}</div>
    </div>
  );
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

function formatNumber(value: number, fractionDigits: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(value || 0);
}

const panelStyle: React.CSSProperties = {
  backgroundColor: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 20,
  padding: 20,
  boxShadow: "0 20px 45px rgba(15, 23, 42, 0.06)",
};

const cardStyle: React.CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 16,
  cursor: "pointer",
  backgroundColor: "#fff",
  boxShadow: "0 8px 20px rgba(15, 23, 42, 0.04)",
};

const pillStyle: React.CSSProperties = {
  borderRadius: 999,
  padding: "6px 12px",
  fontSize: 12,
  fontWeight: 700,
};

const formGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 14,
  marginBottom: 16,
};

const helperTextStyle: React.CSSProperties = {
  margin: 0,
  color: "#64748b",
  fontSize: 13,
  lineHeight: 1.5,
};

function bannerStyle(backgroundColor: string, color: string): React.CSSProperties {
  return {
    borderRadius: 16,
    border: `1px solid ${color}20`,
    backgroundColor,
    color,
    padding: "14px 16px",
    fontWeight: 600,
  };
}
