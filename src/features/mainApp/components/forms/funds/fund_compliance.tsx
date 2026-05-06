import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { FaArrowDownLong, FaArrowUpLong, FaPenToSquare } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import { RiDeleteBin5Line } from "react-icons/ri";
import useFunds, { type Fund } from "../../../hooks/funds/useFunds";
import useInvestmentAssetClasses from "../../../hooks/transactions/useInvestmentAssetClasses";
import useInvestmentInstruments from "../../../hooks/transactions/useInvestmentInstruments";
import useFundCompliance, {
  type FundComplianceBreach,
  type FundComplianceRule,
  type FundComplianceRuleType,
  type SaveFundComplianceRuleDTO,
} from "../../../hooks/transactions/useFundCompliance";
import { CreateButton } from "../shared/CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface RuleFormState {
  id?: number;
  ruleType: FundComplianceRuleType;
  ruleName: string;
  scopeCode: string;
  scopeLabel: string;
  limitPercent: string;
  liquidityDays: string;
  hardStop: boolean;
  active: boolean;
  notes: string;
}

const defaultRuleForm: RuleFormState = {
  ruleType: "ISSUER_CONCENTRATION",
  ruleName: "",
  scopeCode: "",
  scopeLabel: "",
  limitPercent: "",
  liquidityDays: "7",
  hardStop: true,
  active: true,
  notes: "",
};

const ruleTypeOptions: Array<{ value: FundComplianceRuleType; label: string }> = [
  { value: "ISSUER_CONCENTRATION", label: "Issuer concentration" },
  { value: "ASSET_ALLOCATION_MAX", label: "Asset allocation max" },
  { value: "LIQUIDITY_MINIMUM", label: "Liquidity minimum" },
  { value: "SHARIAH_NON_COMPLIANT_MAX", label: "Shariah non-compliant max" },
  { value: "RELATED_PARTY_MAX", label: "Related-party max" },
];

export default function FundComplianceForm() {
  const { funds, fetchFunds } = useFunds();
  const { assetClasses, fetchAssetClasses } = useInvestmentAssetClasses();
  const { instruments, fetchInstruments } = useInvestmentInstruments();
  const { rules, breaches, loading, error, fetchRules, saveRule, deleteRule, fetchBreaches, evaluateFund, updateBreachStatus } = useFundCompliance();
  const [selectedFundId, setSelectedFundId] = useState("");
  const formRoute = useRouteDrivenForm();
  const [editingRule, setEditingRule] = useState<FundComplianceRule | null>(null);
  const [breachStatusFilter, setBreachStatusFilter] = useState<"ALL" | "OPEN" | "WAIVED" | "RESOLVED">("OPEN");
  const [evaluationMessage, setEvaluationMessage] = useState<{ tone: "neutral" | "success" | "warning"; text: string } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    void Promise.allSettled([fetchFunds(), fetchAssetClasses(), fetchInstruments()]);
  }, []);

  useEffect(() => {
    if (funds.length > 0 && !selectedFundId) {
      setSelectedFundId(String(funds[0].id));
    }
  }, [funds, selectedFundId]);

  useEffect(() => {
    if (!selectedFundId) {
      return;
    }
    void Promise.allSettled([
      fetchRules(Number(selectedFundId)),
      fetchBreaches(Number(selectedFundId), breachStatusFilter === "ALL" ? undefined : breachStatusFilter),
    ]);
  }, [selectedFundId, breachStatusFilter]);

  const selectedFund = useMemo(() => funds.find((fund) => String(fund.id) === selectedFundId) ?? null, [funds, selectedFundId]);
  const issuerOptions = useMemo(() => {
    const values = Array.from(new Set(instruments.map((item) => item.issuerName?.trim()).filter(Boolean) as string[]));
    return values.sort((left, right) => left.localeCompare(right));
  }, [instruments]);
  const metrics = useMemo(() => ({
    open: breaches.filter((item) => item.status === "OPEN").length,
    waived: breaches.filter((item) => item.status === "WAIVED").length,
    resolved: breaches.filter((item) => item.status === "RESOLVED").length,
    hardStops: rules.filter((item) => item.hardStop && item.active).length,
  }), [breaches, rules]);

  const handleDelete = async (ruleId: number) => {
    if (!selectedFundId || !window.confirm("Delete this compliance rule?")) return;
    await deleteRule(ruleId, Number(selectedFundId));
  };

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedRule = rules.find((item) => String(item.id) === formRoute.editId);
    if (matchedRule) setEditingRule(matchedRule);
  }, [formRoute.editId, rules]);

  const handleEvaluate = async () => {
    if (!selectedFundId) {
      return;
    }

    const activeRules = rules.filter((rule) => rule.active);
    if (activeRules.length === 0) {
      setEvaluationMessage({
        tone: "warning",
        text: "No active compliance rules are configured for the selected fund.",
      });
      return;
    }

    setIsEvaluating(true);
    setEvaluationMessage({ tone: "neutral", text: "Running portfolio compliance evaluation..." });
    try {
      const createdOrUpdatedBreaches = await evaluateFund(Number(selectedFundId));
      await fetchBreaches(Number(selectedFundId), breachStatusFilter === "ALL" ? undefined : breachStatusFilter);

      if (createdOrUpdatedBreaches.length === 0) {
        setEvaluationMessage({
          tone: "success",
          text: "Evaluation completed. No new breaches were triggered by the current portfolio snapshot.",
        });
        return;
      }

      setEvaluationMessage({
        tone: "warning",
        text: `Evaluation completed. ${createdOrUpdatedBreaches.length} breach case${createdOrUpdatedBreaches.length === 1 ? " was" : "s were"} triggered or refreshed.`,
      });
    } catch {
      setEvaluationMessage({
        tone: "warning",
        text: "Evaluation failed. Review the error banner below for the backend response.",
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleBreachAction = async (breach: FundComplianceBreach, action: "waive" | "resolve") => {
    const comment = window.prompt(`Add a ${action} comment for ${breach.breachReference}`, breach.resolutionComment || "") || undefined;
    await updateBreachStatus(breach.id, action, comment, selectedFundId ? Number(selectedFundId) : undefined);
  };

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <section className="p-0" style={{ overflow: "visible" }}>
        <div className="top-sub-container-left">
          <h2 className="heading">
            <span>Fund Compliance Control Board</span>
            <span className="gradient-line"></span>
            <span className="data-stats">
              <ImStatsBars style={{ fontSize: "15px" }} />
              <span>{rules.length} rules | {breaches.length} tracked cases</span>
            </span>
          </h2>
        </div>

        <div className="inv-mobile-detail-grid inv-mobile-compliance-top-grid" style={{ display: "grid", gridTemplateColumns: "minmax(220px, 280px) repeat(4, minmax(120px, 1fr))", gap: "12px", marginTop: "12px", alignItems: "stretch" }}>
          <div style={panelStyle}>
            <label style={labelStyle}>Fund</label>
            <select className="select dbColor" value={selectedFundId} onChange={(event) => setSelectedFundId(event.target.value)}>
              {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundCode} - {fund.fundName}</option>)}
            </select>
            {selectedFund && <div style={{ marginTop: "10px", fontSize: "12px", color: "#64748b" }}>{selectedFund.isShariahCompliant ? "Shariah mandate enabled" : "Conventional fund mandate"}</div>}
          </div>
          <MetricCard title="Open Breaches" value={metrics.open} tone="#991b1b" />
          <MetricCard title="Waived Cases" value={metrics.waived} tone="#92400e" />
          <MetricCard title="Resolved Cases" value={metrics.resolved} tone="#166534" />
          <MetricCard title="Hard Stops" value={metrics.hardStops} tone="#1d4ed8" />
        </div>

        <div className="inv-mobile-card-head" style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
          <div className="inv-mobile-filter-row" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <CreateButton onClick={() => { setEditingRule(null); formRoute.openCreate(); }} disabled={!selectedFundId}>New Rule</CreateButton>
            <CreateButton variant="success" onClick={() => void handleEvaluate()} disabled={!selectedFundId || loading || isEvaluating}>
              {isEvaluating ? "Evaluating..." : "Evaluate Portfolio"}
            </CreateButton>
          </div>
          <select className="select dbColor" value={breachStatusFilter} onChange={(event) => setBreachStatusFilter(event.target.value as "ALL" | "OPEN" | "WAIVED" | "RESOLVED")} style={{ width: "220px" }}>
            <option value="OPEN">Open breaches</option>
            <option value="WAIVED">Waived breaches</option>
            <option value="RESOLVED">Resolved breaches</option>
            <option value="ALL">All breaches</option>
          </select>
        </div>

        {error && <div style={errorStyle}>{error}</div>}
        {evaluationMessage && <div style={evaluationToneStyle[evaluationMessage.tone]}>{evaluationMessage.text}</div>}
      </section>

      <section className="p-0">
        <div className="top-sub-container-left">
          <h2 className="heading"><span>Rules</span><span className="gradient-line"></span></h2>
        </div>
        <RulesTable rules={rules} onEdit={(rule) => { setEditingRule(rule); formRoute.openEdit(rule.id); }} onDelete={(id) => void handleDelete(id)} />
      </section>

      <section className="p-0">
        <div className="top-sub-container-left">
          <h2 className="heading"><span>Breach Workflow</span><span className="gradient-line"></span></h2>
        </div>
        <BreachesTable breaches={breaches} onWaive={(breach) => void handleBreachAction(breach, "waive")} onResolve={(breach) => void handleBreachAction(breach, "resolve")} />
      </section>

      <RuleModal
        open={formRoute.isOpen}
        onClose={() => { formRoute.close(); setEditingRule(null); }}
        onSave={saveRule}
        fund={selectedFund}
        editingRule={editingRule}
        assetClasses={assetClasses.map((item) => ({ code: item.assetClassCode, name: item.assetClassName }))}
        issuers={issuerOptions}
      />
    </div>
  );
}

function RulesTable({ rules, onEdit, onDelete }: { rules: FundComplianceRule[]; onEdit: (rule: FundComplianceRule) => void; onDelete: (id: number) => void }) {
  const [sortField, setSortField] = useState<keyof FundComplianceRule>("ruleType");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const sortedRules = useMemo(() => [...rules].sort((left, right) => {
    const leftValue = String(left[sortField] ?? "");
    const rightValue = String(right[sortField] ?? "");
    return sortDirection === "asc" ? leftValue.localeCompare(rightValue) : rightValue.localeCompare(leftValue);
  }), [rules, sortField, sortDirection]);

  const toggleSort = (field: keyof FundComplianceRule) => {
    if (sortField === field) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
      return;
    }
    setSortField(field);
    setSortDirection("asc");
  };

  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <SortableHead label="Rule Type" field="ruleType" sortField={sortField} sortDirection={sortDirection} onClick={toggleSort} rounded="left" />
          <SortableHead label="Rule Name" field="ruleName" sortField={sortField} sortDirection={sortDirection} onClick={toggleSort} />
          <th>Scope</th>
          <SortableHead label="Limit %" field="limitPercent" sortField={sortField} sortDirection={sortDirection} onClick={toggleSort} />
          <th>Mode</th>
          <th>Status</th>
          <th className="round-top-right-corner">Actions</th>
        </tr>
      </thead>
      <tbody>
        {sortedRules.map((rule) => (
          <tr key={rule.id} className="td-row">
            <td>{formatRuleType(rule.ruleType)}</td>
            <td>
              <div style={{ fontWeight: 700 }}>{rule.ruleName}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{rule.notes || "No rule notes"}</div>
            </td>
            <td>{rule.scopeLabel || rule.scopeCode || "Portfolio-wide"}</td>
            <td>{Number(rule.limitPercent).toFixed(2)}%</td>
            <td><span className={rule.hardStop ? "is-deactive" : "is-pending"}>{rule.hardStop ? "Hard stop" : "Soft warning"}</span></td>
            <td><span className={rule.active ? "is-active" : "is-deactive"}>{rule.active ? "Active" : "Inactive"}</span></td>
            <td>
              <div className="actions-column">
                <span className="action-button" title="Edit" onClick={() => onEdit(rule)} style={{ cursor: "pointer", color: "#2563eb" }}><FaPenToSquare /></span>
                <span className="action-button" title="Delete" onClick={() => onDelete(rule.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
              </div>
            </td>
          </tr>
        ))}
        {sortedRules.length === 0 && <tr><td colSpan={7} className="no-results">No compliance rules configured for this fund</td></tr>}
      </tbody>
    </table>
  );
}

function BreachesTable({ breaches, onWaive, onResolve }: { breaches: FundComplianceBreach[]; onWaive: (breach: FundComplianceBreach) => void; onResolve: (breach: FundComplianceBreach) => void }) {
  return (
    <table className="table">
      <thead>
        <tr className="th-row">
          <th className="round-top-left-corner">Reference</th>
          <th>Summary</th>
          <th>Stage</th>
          <th>Measured</th>
          <th>Status</th>
          <th className="round-top-right-corner">Workflow</th>
        </tr>
      </thead>
      <tbody>
        {breaches.map((breach) => (
          <tr key={breach.id} className="td-row">
            <td>
              <div style={{ fontWeight: 700 }}>{breach.breachReference}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{breach.sourceType}{breach.sourceReference ? ` | ${breach.sourceReference}` : ""}</div>
            </td>
            <td>
              <div style={{ fontWeight: 700 }}>{breach.summary}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{breach.scopeLabel || breach.details || "No additional context"}</div>
            </td>
            <td>{breach.breachStage.replace("_", " ")}</td>
            <td>
              <div>{breach.measuredPercent != null ? `${Number(breach.measuredPercent).toFixed(2)}%` : "-"}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Limit {breach.limitPercent != null ? `${Number(breach.limitPercent).toFixed(2)}%` : "-"}</div>
            </td>
            <td><span className={breach.status === "OPEN" ? "is-deactive" : breach.status === "WAIVED" ? "is-pending" : "is-active"}>{breach.status}</span></td>
            <td>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="submit-btn" style={{ padding: "6px 10px", background: "#b45309" }} onClick={() => onWaive(breach)} disabled={breach.status !== "OPEN"}>Waive</button>
                <button type="button" className="submit-btn" style={{ padding: "6px 10px", background: "#166534" }} onClick={() => onResolve(breach)} disabled={breach.status !== "OPEN" && breach.status !== "WAIVED"}>Resolve</button>
              </div>
            </td>
          </tr>
        ))}
        {breaches.length === 0 && <tr><td colSpan={6} className="no-results">No breaches found for the selected filter</td></tr>}
      </tbody>
    </table>
  );
}

function RuleModal({
  open,
  onClose,
  onSave,
  fund,
  editingRule,
  assetClasses,
  issuers,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (payload: SaveFundComplianceRuleDTO) => Promise<FundComplianceRule>;
  fund: Fund | null;
  editingRule: FundComplianceRule | null;
  assetClasses: Array<{ code: string; name: string }>;
  issuers: string[];
}) {
  const [formState, setFormState] = useState<RuleFormState>(defaultRuleForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setFormState(defaultRuleForm);
      setErrors({});
      return;
    }
    if (!editingRule) {
      setFormState(defaultRuleForm);
      return;
    }
    setFormState({
      id: editingRule.id,
      ruleType: editingRule.ruleType,
      ruleName: editingRule.ruleName,
      scopeCode: editingRule.scopeCode || "",
      scopeLabel: editingRule.scopeLabel || "",
      limitPercent: String(editingRule.limitPercent),
      liquidityDays: editingRule.liquidityDays == null ? "7" : String(editingRule.liquidityDays),
      hardStop: editingRule.hardStop,
      active: editingRule.active,
      notes: editingRule.notes || "",
    });
  }, [open, editingRule]);

  if (!open) {
    return null;
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = event.target;
    const checked = (event.target as HTMLInputElement).checked;
    setFormState((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async () => {
    if (!fund) {
      return;
    }
    const validationErrors: Record<string, string> = {};
    if (!formState.ruleName.trim()) validationErrors.ruleName = "Rule name is required";
    if (formState.limitPercent === "" || Number(formState.limitPercent) < 0 || Number(formState.limitPercent) > 100) {
      validationErrors.limitPercent = "Limit percent must be between 0 and 100";
    }
    if (formState.ruleType === "ASSET_ALLOCATION_MAX" && !formState.scopeCode) {
      validationErrors.scopeCode = "Asset class is required";
    }
    if (formState.ruleType === "LIQUIDITY_MINIMUM" && (formState.liquidityDays === "" || Number(formState.liquidityDays) < 0)) {
      validationErrors.liquidityDays = "Liquidity days must be zero or greater";
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        id: formState.id,
        fundId: fund.id,
        ruleType: formState.ruleType,
        ruleName: formState.ruleName.trim(),
        scopeCode: formState.scopeCode || undefined,
        scopeLabel: formState.scopeLabel || undefined,
        limitPercent: Number(formState.limitPercent),
        liquidityDays: formState.ruleType === "LIQUIDITY_MINIMUM" ? Number(formState.liquidityDays) : undefined,
        hardStop: formState.hardStop,
        active: formState.active,
        notes: formState.notes.trim() || undefined,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" />
                <path d="M2 12h20" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingRule ? "Edit Compliance Rule" : "New Compliance Rule"}</div>
              <div className="inv-modal-subtitle">{fund ? `${fund.fundCode} · ${fund.fundName}` : "Configure fund compliance thresholds"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Rule Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Rule Type" error={errors.ruleType}>
                <select className="inv-select" name="ruleType" value={formState.ruleType} onChange={handleChange}>
                  {ruleTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </F>
              <F label="Rule Name" error={errors.ruleName}><input className="inv-input" name="ruleName" value={formState.ruleName} onChange={handleChange} /></F>
              {formState.ruleType === "ASSET_ALLOCATION_MAX" && (
                <F label="Asset Class Scope" error={errors.scopeCode}>
                  <select className="inv-select" name="scopeCode" value={formState.scopeCode} onChange={handleChange}>
                    <option value="">Select asset class...</option>
                    {assetClasses.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
                  </select>
                </F>
              )}
              {formState.ruleType === "ISSUER_CONCENTRATION" && (
                <F label="Issuer Scope">
                  <select className="inv-select" name="scopeLabel" value={formState.scopeLabel} onChange={handleChange}>
                    <option value="">All issuers</option>
                    {issuers.map((issuer) => <option key={issuer} value={issuer}>{issuer}</option>)}
                  </select>
                </F>
              )}
              {formState.ruleType !== "ASSET_ALLOCATION_MAX" && formState.ruleType !== "ISSUER_CONCENTRATION" && <div />}
              <F label="Limit Percent" error={errors.limitPercent}><input className="inv-input" name="limitPercent" type="number" min="0" max="100" step="0.01" value={formState.limitPercent} onChange={handleChange} /></F>
              {formState.ruleType === "LIQUIDITY_MINIMUM" ? (
                <F label="Liquidity Days" error={errors.liquidityDays}><input className="inv-input" name="liquidityDays" type="number" min="0" step="1" value={formState.liquidityDays} onChange={handleChange} /></F>
              ) : <div />}
              <div className="inv-form-col-span-2">
                <F label="Notes"><textarea className="inv-textarea" name="notes" rows={4} value={formState.notes} onChange={handleChange} /></F>
              </div>
            </div>
            <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)", marginTop: 12 }}>
              <label className="inv-checkbox-label"><input type="checkbox" name="hardStop" checked={formState.hardStop} onChange={handleChange} />Enforce as hard stop</label>
              <label className="inv-checkbox-label" style={{ marginLeft: 24 }}><input type="checkbox" name="active" checked={formState.active} onChange={handleChange} />Rule active</label>
            </div>
            {fund && <div className="inv-auto-badge" style={{ marginTop: 14 }}><div className="inv-auto-badge-dot" />Target fund: <strong>{fund.fundCode}</strong>&nbsp;{fund.fundName}</div>}
          </div>
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={submitting || !fund}>
            <span className="inv-btn-submit-accent">✓</span>
            {submitting ? "Saving..." : "Save Rule"}
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, tone }: { title: string; value: number; tone: string }) {
  return (
    <div style={{ ...panelStyle, background: `linear-gradient(145deg, ${tone}18, #ffffff)`, borderColor: `${tone}33` }}>
      <div style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b" }}>{title}</div>
      <div style={{ fontSize: "28px", fontWeight: 800, color: tone }}>{value}</div>
    </div>
  );
}

function SortableHead({
  label,
  field,
  sortField,
  sortDirection,
  onClick,
  rounded,
}: {
  label: string;
  field: keyof FundComplianceRule;
  sortField: keyof FundComplianceRule;
  sortDirection: "asc" | "desc";
  onClick: (field: keyof FundComplianceRule) => void;
  rounded?: "left" | "right";
}) {
  return (
    <th className={rounded === "left" ? "round-top-left-corner" : rounded === "right" ? "round-top-right-corner" : undefined} onClick={() => onClick(field)}>
      {label}
      {sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />}
    </th>
  );
}

function formatRuleType(value: FundComplianceRuleType) {
  return value.replaceAll("_", " ");
}

const panelStyle: CSSProperties = {
  border: "1px solid rgba(10,50,79,0.08)",
  borderRadius: "20px",
  padding: "14px 16px",
  background: "rgba(255,255,255,0.94)",
};

const labelStyle: CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "#64748b",
};

const errorStyle: CSSProperties = {
  marginTop: "14px",
  color: "#b91c1c",
  backgroundColor: "#fee2e2",
  border: "1px solid #fecaca",
  borderRadius: "10px",
  padding: "10px 12px",
};

const evaluationToneStyle: Record<"neutral" | "success" | "warning", CSSProperties> = {
  neutral: {
    marginTop: "14px",
    color: "#0f172a",
    backgroundColor: "#e0f2fe",
    border: "1px solid #7dd3fc",
    borderRadius: "10px",
    padding: "10px 12px",
  },
  success: {
    marginTop: "14px",
    color: "#166534",
    backgroundColor: "#dcfce7",
    border: "1px solid #86efac",
    borderRadius: "10px",
    padding: "10px 12px",
  },
  warning: {
    marginTop: "14px",
    color: "#92400e",
    backgroundColor: "#fef3c7",
    border: "1px solid #fcd34d",
    borderRadius: "10px",
    padding: "10px 12px",
  },
};
