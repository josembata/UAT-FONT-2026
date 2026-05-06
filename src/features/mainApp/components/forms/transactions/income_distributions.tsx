import { useEffect, useMemo, useState } from "react";
import { FaCalculator, FaCoins, FaLandmark, FaSyncAlt } from "react-icons/fa";
import { FiArrowRightCircle, FiTrendingUp } from "react-icons/fi";
import { ImStatsBars } from "react-icons/im";
import { useSearchParams } from "react-router-dom";
import "../table.css";
import useFunds from "../../../hooks/funds/useFunds";
import useFundShareClasses from "../../../hooks/funds/useFundShareClasses";
import useIncomeDistributions, {
  type IncomeAccrualDTO,
  type IncomeDistributionLine,
  type IncomeDistributionStatus,
  type IncomeDistributionType,
} from "../../../hooks/transactions/useIncomeDistributions";

const today = new Date().toISOString().slice(0, 10);

const statusTone: Record<IncomeDistributionStatus, string> = {
  ACCRUED: "#f59e0b",
  RECEIVED: "#0f766e",
  DECLARED: "#2563eb",
  PROCESSING: "#7c3aed",
  COMPLETED: "#16a34a",
  CANCELLED: "#dc2626",
};

const incomeTypeOptions: IncomeDistributionType[] = ["DIVIDEND", "PROFIT_DISTRIBUTION", "COUPON", "OTHER"];

export default function IncomeDistributionsForm() {
  const [searchParams] = useSearchParams();
  const { funds, fetchFunds } = useFunds();
  const { shareClasses, fetchShareClasses } = useFundShareClasses();
  const {
    distributions,
    lines,
    loading,
    error,
    fetchDistributions,
    fetchLines,
    accrueIncome,
    receiveIncome,
    declareDistribution,
    updateLine,
    processDistribution,
  } = useIncomeDistributions();

  const [selectedFundId, setSelectedFundId] = useState<string>("");
  const [selectedShareClassFilter, setSelectedShareClassFilter] = useState<string>("");
  const [selectedDistributionId, setSelectedDistributionId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lineDrafts, setLineDrafts] = useState<Record<number, { reinvest: boolean; withholdingTaxRate: string; reinvestNavPerUnit: string; notes: string }>>({});
  const [accrualForm, setAccrualForm] = useState({
    shareClassId: "",
    incomeType: "DIVIDEND" as IncomeDistributionType,
    accrualDate: today,
    grossAmount: "",
    recordDate: today,
    paymentDate: today,
    notes: "",
  });
  const [receiptForm, setReceiptForm] = useState({ receiptDate: today, amount: "" });
  const [declarationForm, setDeclarationForm] = useState({
    declarationDate: today,
    recordDate: today,
    paymentDate: today,
    reinvestmentNavDate: today,
    defaultReinvest: false,
    notes: "",
  });
  const focusFundId = searchParams.get("fundId") || "";
  const focusDistributionId = searchParams.get("distributionId");
  const focusLineId = searchParams.get("lineId");

  useEffect(() => {
    void fetchFunds().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedFundId && focusFundId && funds.some((fund) => String(fund.id) === focusFundId)) {
      setSelectedFundId(focusFundId);
      return;
    }
    if (!selectedFundId && funds.length > 0) {
      setSelectedFundId(String(funds[0].id));
    }
  }, [focusFundId, funds, selectedFundId]);

  useEffect(() => {
    if (!selectedFundId) {
      return;
    }
    void fetchShareClasses(Number(selectedFundId)).catch(() => undefined);
  }, [selectedFundId]);

  useEffect(() => {
    if (selectedShareClassFilter && !shareClasses.some((shareClass) => String(shareClass.id) === selectedShareClassFilter)) {
      setSelectedShareClassFilter("");
    }
    setAccrualForm((current) => current.shareClassId && !shareClasses.some((shareClass) => String(shareClass.id) === current.shareClassId)
      ? { ...current, shareClassId: "" }
      : current);
  }, [selectedShareClassFilter, shareClasses]);

  useEffect(() => {
    if (!selectedFundId) {
      return;
    }
    void fetchDistributions(Number(selectedFundId), selectedShareClassFilter ? Number(selectedShareClassFilter) : undefined)
      .then((items) => {
        if (!items.length) {
          setSelectedDistributionId(null);
          return;
        }
        if (focusDistributionId && items.some((item) => String(item.id) === focusDistributionId)) {
          setSelectedDistributionId(Number(focusDistributionId));
          return;
        }
        setSelectedDistributionId((current) => (current && items.some((item) => item.id === current) ? current : items[0].id));
      })
      .catch(() => undefined);
  }, [focusDistributionId, selectedFundId, selectedShareClassFilter]);

  useEffect(() => {
    if (selectedDistributionId == null) {
      return;
    }
    void fetchLines(selectedDistributionId)
      .then((items) => {
        const drafts = items.reduce<Record<number, { reinvest: boolean; withholdingTaxRate: string; reinvestNavPerUnit: string; notes: string }>>((accumulator, item) => {
          accumulator[item.id] = {
            reinvest: item.reinvest,
            withholdingTaxRate: String(item.withholdingTaxRate ?? 0),
            reinvestNavPerUnit: item.reinvestNavPerUnit == null ? "" : String(item.reinvestNavPerUnit),
            notes: item.notes || "",
          };
          return accumulator;
        }, {});
        setLineDrafts(drafts);
      })
      .catch(() => undefined);
  }, [selectedDistributionId]);

  const selectedDistribution = useMemo(
    () => distributions.find((item) => item.id === selectedDistributionId) || null,
    [distributions, selectedDistributionId]
  );

  const shareClassOptions = useMemo(
    () => shareClasses.map((shareClass) => ({
      value: String(shareClass.id),
      label: `${shareClass.classCode || shareClass.className || `Class ${shareClass.id}`}${shareClass.classType ? ` · ${shareClass.classType}` : ""}`,
    })),
    [shareClasses],
  );

  const moneyFormatter = useMemo(
    () => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    []
  );

  const canReceive = selectedDistribution?.status === "ACCRUED" || selectedDistribution?.status === "RECEIVED";
  const canDeclare = selectedDistribution?.status === "ACCRUED" || selectedDistribution?.status === "RECEIVED";
  const canProcess = selectedDistribution?.status === "DECLARED" || selectedDistribution?.status === "PROCESSING";

  const metrics = useMemo(() => {
    const gross = distributions.reduce((sum, item) => sum + Number(item.grossAmount || 0), 0);
    const net = distributions.reduce((sum, item) => sum + Number(item.totalNetAmount || 0), 0);
    const pending = distributions.filter((item) => item.status !== "COMPLETED" && item.status !== "CANCELLED").length;
    return { gross, net, pending };
  }, [distributions]);

  const handleRefresh = async () => {
    if (!selectedFundId) {
      return;
    }
    setStatusMessage(null);
    await fetchDistributions(Number(selectedFundId), selectedShareClassFilter ? Number(selectedShareClassFilter) : undefined);
    if (selectedDistributionId != null) {
      await fetchLines(selectedDistributionId);
    }
  };

  const handleAccrue = async () => {
    if (!selectedFundId) {
      return;
    }
    const payload: IncomeAccrualDTO = {
      fundId: Number(selectedFundId),
      shareClassId: accrualForm.shareClassId ? Number(accrualForm.shareClassId) : undefined,
      incomeType: accrualForm.incomeType,
      accrualDate: accrualForm.accrualDate,
      grossAmount: Number(accrualForm.grossAmount || 0),
      recordDate: accrualForm.recordDate,
      paymentDate: accrualForm.paymentDate,
      notes: accrualForm.notes,
    };
    const created = await accrueIncome(payload);
    setSelectedDistributionId(created.id);
    setStatusMessage(`Income accrued under ${created.distributionReference}.`);
    setAccrualForm({ ...accrualForm, grossAmount: "", notes: "" });
  };

  const handleReceive = async () => {
    if (!selectedDistribution || !selectedFundId) {
      return;
    }
    await receiveIncome(selectedDistribution.id, Number(selectedFundId), {
      receiptDate: receiptForm.receiptDate,
      amount: receiptForm.amount ? Number(receiptForm.amount) : null,
    });
    setStatusMessage(`Receivable posted to cash for ${selectedDistribution.distributionReference}.`);
  };

  const handleDeclare = async () => {
    if (!selectedDistribution || !selectedFundId) {
      return;
    }
    await declareDistribution(selectedDistribution.id, Number(selectedFundId), declarationForm);
    setStatusMessage(`Entitlements generated for ${selectedDistribution.distributionReference}.`);
  };

  const handleProcess = async () => {
    if (!selectedDistribution || !selectedFundId) {
      return;
    }
    await processDistribution(selectedDistribution.id, Number(selectedFundId), declarationForm.paymentDate || today);
    setStatusMessage(`Distribution processing completed for ${selectedDistribution.distributionReference}.`);
  };

  const handleSaveLine = async (line: IncomeDistributionLine) => {
    const draft = lineDrafts[line.id];
    if (!selectedDistribution || !draft) {
      return;
    }
    await updateLine(line.id, selectedDistribution.id, {
      reinvest: draft.reinvest,
      withholdingTaxRate: draft.withholdingTaxRate === "" ? null : Number(draft.withholdingTaxRate),
      reinvestNavPerUnit: draft.reinvestNavPerUnit === "" ? null : Number(draft.reinvestNavPerUnit),
      notes: draft.notes,
    });
    setStatusMessage(`Updated entitlement line for ${line.investorAccount.accountNumber || `account ${line.investorAccount.id}`}.`);
  };

  return (
    <div className="inv-table-wrap inv-mobile-workspace" style={{ display: "grid", gap: 20, padding: 16 }}>
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Income Accruals & Distribution Desk</div>
          <div className="inv-toolbar-sub">Transactions Workflow</div>
        </div>
        <div className="inv-toolbar-right inv-mobile-toolbar-actions" style={{ gap: 12 }}>
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{distributions.length} distributions | {lines.length} lines</span>
          </div>
          <select className="select dbColor" value={selectedFundId} onChange={(event) => setSelectedFundId(event.target.value)} style={{ width: 280 }}>
            {funds.map((fund) => (
              <option key={fund.id} value={fund.id}>{fund.fundCode} - {fund.fundName}</option>
            ))}
          </select>
          <select className="select dbColor" value={selectedShareClassFilter} onChange={(event) => setSelectedShareClassFilter(event.target.value)} style={{ width: 260 }}>
            <option value="">All Share Classes / Fund-wide</option>
            {shareClassOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button className="submit-btn" onClick={() => void handleRefresh().catch(() => undefined)} disabled={loading} style={{ backgroundColor: "#475569" }}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <MetricCard title="Gross Income Events" value={moneyFormatter.format(metrics.gross)} note="Accrued and declared income captured" icon={<FaCoins />} />
        <MetricCard title="Net Distributable" value={moneyFormatter.format(metrics.net)} note="After withholding across active distributions" icon={<FiTrendingUp />} />
        <MetricCard title="Open Work Items" value={String(metrics.pending)} note="Events not yet fully processed" icon={<FaLandmark />} />
      </div>

      {error ? <div style={bannerStyle("#fef2f2", "#b91c1c")}>{error}</div> : null}
      {statusMessage ? <div style={bannerStyle("#eff6ff", "#1d4ed8")}>{statusMessage}</div> : null}

      <div className="inv-mobile-two-pane" style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(460px, 1.4fr)", gap: 20, alignItems: "start" }}>
        <section style={panelStyle}>
          <PanelHeader title="Accrual Intake" icon={<FaCalculator />} />
          <FormGrid>
            <label>
              Share Class Scope
              <select className="input" value={accrualForm.shareClassId} onChange={(event) => setAccrualForm((current) => ({ ...current, shareClassId: event.target.value }))}>
                <option value="">Fund-wide / all eligible classes</option>
                {shareClassOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label>
              Income Type
              <select className="input" value={accrualForm.incomeType} onChange={(event) => setAccrualForm((current) => ({ ...current, incomeType: event.target.value as IncomeDistributionType }))}>
                {incomeTypeOptions.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}
              </select>
            </label>
            <label>
              Accrual Date
              <input className="input" type="date" value={accrualForm.accrualDate} onChange={(event) => setAccrualForm((current) => ({ ...current, accrualDate: event.target.value }))} />
            </label>
            <label>
              Record Date
              <input className="input" type="date" value={accrualForm.recordDate} onChange={(event) => setAccrualForm((current) => ({ ...current, recordDate: event.target.value }))} />
            </label>
            <label>
              Payment Date
              <input className="input" type="date" value={accrualForm.paymentDate} onChange={(event) => setAccrualForm((current) => ({ ...current, paymentDate: event.target.value }))} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Gross Amount
              <input className="input" type="number" min="0" step="0.01" value={accrualForm.grossAmount} onChange={(event) => setAccrualForm((current) => ({ ...current, grossAmount: event.target.value }))} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Notes
              <textarea className="input" rows={3} value={accrualForm.notes} onChange={(event) => setAccrualForm((current) => ({ ...current, notes: event.target.value }))} />
            </label>
          </FormGrid>
          <button className="submit-btn" disabled={loading || !selectedFundId} onClick={() => void handleAccrue().catch(() => undefined)}>
            {loading ? "Posting..." : "Accrue Income"}
          </button>
        </section>

        <section style={panelStyle}>
          <PanelHeader title="Distribution Register" icon={<FaSyncAlt />} />
          <div style={{ display: "grid", gap: 12 }}>
            {distributions.length === 0 ? <EmptyState text="No income events exist for the selected fund yet." /> : null}
            {distributions.map((distribution) => (
              <article key={distribution.id} style={{ ...cardStyle, borderColor: distribution.id === selectedDistributionId ? "#2563eb" : "#e2e8f0", boxShadow: focusDistributionId === String(distribution.id) ? "0 0 0 2px rgba(37, 99, 235, 0.2)" : cardStyle.boxShadow }} onClick={() => setSelectedDistributionId(distribution.id)}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{distribution.distributionReference}</div>
                    <div style={{ color: "#475569", fontSize: 13 }}>{distribution.incomeType.replaceAll("_", " ")} • {distribution.shareClass?.classCode || distribution.shareClass?.className || "Fund-wide"} • Accrued {distribution.accrualDate}</div>
                  </div>
                  <span style={{ ...pillStyle, backgroundColor: `${statusTone[distribution.status]}15`, color: statusTone[distribution.status] }}>{distribution.status}</span>
                </div>
                <div className="inv-mobile-compact-grid inv-mobile-card-stats" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
                  <DataPoint label="Gross" value={moneyFormatter.format(distribution.grossAmount)} />
                  <DataPoint label="Received" value={moneyFormatter.format(distribution.receivedAmount)} />
                  <DataPoint label="Net" value={moneyFormatter.format(distribution.totalNetAmount)} />
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {selectedDistribution ? (
        <section style={panelStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
            <PanelHeader title={`Workflow: ${selectedDistribution.distributionReference}`} icon={<FiArrowRightCircle />} />
            <span style={{ ...pillStyle, backgroundColor: `${statusTone[selectedDistribution.status]}15`, color: statusTone[selectedDistribution.status] }}>{selectedDistribution.status}</span>
          </div>

          <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 20 }}>
            <MetricCard title="Eligible Units" value={formatNumber(selectedDistribution.totalUnitsEligible, 4)} note="Units at record date" icon={<FaCoins />} />
            <MetricCard title="Distribution / Unit" value={formatNumber(selectedDistribution.distributionPerUnit, 6)} note="Gross entitlement rate" icon={<FiTrendingUp />} />
            <MetricCard title="Withholding" value={moneyFormatter.format(selectedDistribution.totalWithholdingTax)} note="Tax to remit from the event" icon={<FaLandmark />} />
            <MetricCard title="Scope" value={selectedDistribution.shareClass?.classCode || selectedDistribution.shareClass?.className || "Fund-wide"} note="Eligible class population" icon={<FaSyncAlt />} />
          </div>

          <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 20 }}>
            <WorkflowPanel title="Receive Receivable" accent="#0f766e" disabled={!canReceive}>
              <label>
                Receipt Date
                <input className="input" type="date" value={receiptForm.receiptDate} onChange={(event) => setReceiptForm((current) => ({ ...current, receiptDate: event.target.value }))} />
              </label>
              <label>
                Amount
                <input className="input" type="number" min="0" step="0.01" value={receiptForm.amount} onChange={(event) => setReceiptForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Leave blank for remaining balance" />
              </label>
              <button className="submit-btn" disabled={loading || !canReceive} onClick={() => void handleReceive().catch(() => undefined)}>Receive Cash</button>
            </WorkflowPanel>

            <WorkflowPanel title="Declare Entitlements" accent="#2563eb" disabled={!canDeclare}>
              <label>
                Declaration Date
                <input className="input" type="date" value={declarationForm.declarationDate} onChange={(event) => setDeclarationForm((current) => ({ ...current, declarationDate: event.target.value }))} />
              </label>
              <label>
                Record Date
                <input className="input" type="date" value={declarationForm.recordDate} onChange={(event) => setDeclarationForm((current) => ({ ...current, recordDate: event.target.value }))} />
              </label>
              <label>
                Payment Date
                <input className="input" type="date" value={declarationForm.paymentDate} onChange={(event) => setDeclarationForm((current) => ({ ...current, paymentDate: event.target.value }))} />
              </label>
              <label>
                Reinvestment NAV Date
                <input className="input" type="date" value={declarationForm.reinvestmentNavDate} onChange={(event) => setDeclarationForm((current) => ({ ...current, reinvestmentNavDate: event.target.value }))} />
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={declarationForm.defaultReinvest} onChange={(event) => setDeclarationForm((current) => ({ ...current, defaultReinvest: event.target.checked }))} />
                Default all entitlements to reinvestment
              </label>
              <button className="submit-btn" disabled={loading || !canDeclare} onClick={() => void handleDeclare().catch(() => undefined)}>Generate Entitlements</button>
            </WorkflowPanel>

            <WorkflowPanel title="Process Payouts / Reinvestment" accent="#7c3aed" disabled={!canProcess}>
              <div style={{ color: "#475569", fontSize: 13, lineHeight: 1.5 }}>
                Cash lines settle out of distribution payable into cash. Reinvestment lines credit units using the selected reinvestment NAV.
              </div>
              <button className="submit-btn" disabled={loading || !canProcess} onClick={() => void handleProcess().catch(() => undefined)}>
                {loading ? "Processing..." : "Process Distribution"}
              </button>
            </WorkflowPanel>
          </div>

          <div className="inv-mobile-table-frame" style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr className="th-row">
                  <th className="round-top-left-corner">Account</th>
                  <th>Investor</th>
                  <th>Share Class</th>
                  <th style={{ textAlign: "right" }}>Units</th>
                  <th style={{ textAlign: "right" }}>Gross</th>
                  <th style={{ textAlign: "right" }}>Tax Rate</th>
                  <th style={{ textAlign: "right" }}>Tax</th>
                  <th style={{ textAlign: "right" }}>Net</th>
                  <th>Reinvest</th>
                  <th style={{ textAlign: "right" }}>Reinvest NAV</th>
                  <th>Status</th>
                  <th className="round-top-right-corner">Action</th>
                </tr>
              </thead>
              <tbody>
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={12} style={{ textAlign: "center", padding: 18, color: "#64748b" }}>Declare the distribution to generate entitlement lines.</td>
                  </tr>
                ) : (
                  lines.map((line) => {
                    const draft = lineDrafts[line.id] || { reinvest: line.reinvest, withholdingTaxRate: String(line.withholdingTaxRate ?? 0), reinvestNavPerUnit: line.reinvestNavPerUnit == null ? "" : String(line.reinvestNavPerUnit), notes: line.notes || "" };
                    return (
                      <tr key={line.id} className="white-bg-row" style={focusLineId === String(line.id) ? { backgroundColor: "#eff6ff" } : undefined}>
                        <td>{line.investorAccount.accountNumber || `Account ${line.investorAccount.id}`}</td>
                        <td>{investorName(line)}</td>
                        <td>{line.shareClass?.classCode || line.shareClass?.className || selectedDistribution.shareClass?.classCode || selectedDistribution.shareClass?.className || "Fund default"}</td>
                        <td style={{ textAlign: "right" }}>{formatNumber(line.unitsEligible, 4)}</td>
                        <td style={{ textAlign: "right" }}>{moneyFormatter.format(line.grossAmount)}</td>
                        <td style={{ textAlign: "right" }}>
                          <input className="input" type="number" min="0" step="0.0001" value={draft.withholdingTaxRate} onChange={(event) => setLineDrafts((current) => ({ ...current, [line.id]: { ...draft, withholdingTaxRate: event.target.value } }))} disabled={selectedDistribution.status !== "DECLARED"} style={{ width: 90, marginLeft: "auto" }} />
                        </td>
                        <td style={{ textAlign: "right" }}>{moneyFormatter.format(line.withholdingTaxAmount)}</td>
                        <td style={{ textAlign: "right" }}>{moneyFormatter.format(line.netAmount)}</td>
                        <td>
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <input type="checkbox" checked={draft.reinvest} onChange={(event) => setLineDrafts((current) => ({ ...current, [line.id]: { ...draft, reinvest: event.target.checked } }))} disabled={selectedDistribution.status !== "DECLARED"} />
                            {draft.reinvest ? "Reinvest" : "Cash"}
                          </label>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <input className="input" type="number" min="0" step="0.000001" value={draft.reinvestNavPerUnit} onChange={(event) => setLineDrafts((current) => ({ ...current, [line.id]: { ...draft, reinvestNavPerUnit: event.target.value } }))} disabled={selectedDistribution.status !== "DECLARED"} style={{ width: 110, marginLeft: "auto" }} />
                        </td>
                        <td>{line.status}</td>
                        <td>
                          <button className="action-button edit" disabled={loading || selectedDistribution.status !== "DECLARED"} onClick={() => void handleSaveLine(line).catch(() => undefined)}>Save</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function PanelHeader({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
      <div style={{ width: 36, height: 36, borderRadius: 12, display: "grid", placeItems: "center", background: "linear-gradient(135deg, #dbeafe, #e0f2fe)", color: "#1d4ed8" }}>{icon}</div>
      <div style={{ fontSize: 18, fontWeight: 700 }}>{title}</div>
    </div>
  );
}

function MetricCard({ title, value, note, icon }: { title: string; value: string; note: string; icon: React.ReactNode }) {
  return (
    <article style={{ background: "linear-gradient(180deg, #ffffff, #f8fafc)", border: "1px solid #dbe4f0", borderRadius: 18, padding: 18, boxShadow: "0 12px 30px rgba(15, 23, 42, 0.06)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, color: "#475569" }}>
        <span style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: 0.6 }}>{title}</span>
        <span>{icon}</span>
      </div>
      <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>{value}</div>
      <div style={{ color: "#64748b", fontSize: 13 }}>{note}</div>
    </article>
  );
}

function WorkflowPanel({ title, accent, disabled, children }: { title: string; accent: string; disabled: boolean; children: React.ReactNode }) {
  return (
    <section style={{ border: `1px solid ${accent}30`, borderRadius: 18, padding: 16, background: disabled ? "#f8fafc" : "#ffffff", opacity: disabled ? 0.7 : 1, display: "grid", gap: 12 }}>
      <div style={{ fontWeight: 700, color: accent }}>{title}</div>
      {children}
    </section>
  );
}

function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="inv-mobile-form-grid-two" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, marginBottom: 16 }}>{children}</div>;
}

function DataPoint({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 14, padding: 12 }}>
      <div style={{ color: "#64748b", fontSize: 12, marginBottom: 6 }}>{label}</div>
      <div style={{ fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div style={{ padding: 18, border: "1px dashed #cbd5e1", borderRadius: 16, color: "#64748b", textAlign: "center" }}>{text}</div>;
}

function investorName(line: IncomeDistributionLine) {
  const investor = line.investorAccount.investor;
  if (!investor) {
    return "Investor not loaded";
  }
  return investor.displayName || [investor.firstName, investor.lastName].filter(Boolean).join(" ") || "Investor";
}

function formatNumber(value: number, maximumFractionDigits = 2) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits }).format(Number(value || 0));
}

function bannerStyle(backgroundColor: string, color: string) {
  return {
    backgroundColor,
    color,
    border: `1px solid ${color}20`,
    borderRadius: 16,
    padding: "12px 14px",
  } satisfies React.CSSProperties;
}

const panelStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, #ffffff, #f8fafc)",
  border: "1px solid #dbe4f0",
  borderRadius: 20,
  padding: 20,
  boxShadow: "0 20px 44px rgba(15, 23, 42, 0.08)",
};

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 16,
  cursor: "pointer",
  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
};

const pillStyle: React.CSSProperties = {
  borderRadius: 999,
  padding: "6px 10px",
  fontSize: 12,
  fontWeight: 700,
};
