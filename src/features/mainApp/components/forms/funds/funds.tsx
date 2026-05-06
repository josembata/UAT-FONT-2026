import { useEffect, useMemo, useState } from "react";
import { FaFlagCheckered, FaPauseCircle, FaPlayCircle, FaProjectDiagram, FaSkullCrossbones, FaStopCircle } from "react-icons/fa";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { RiDeleteBin5Line } from "react-icons/ri";
import useFunds from "../../../hooks/funds/useFunds";
import type { Fund, CreateFundDTO, FundLifecycleAction, FundLifecycleEvent } from "../../../hooks/funds/useFunds";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import { api } from "../../../../../config/api";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    funds: Fund[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: Fund) => void;
    onDelete: (id: number) => Promise<void>;
    onApprove: (id: number) => Promise<void>;
    onSelect: (item: Fund) => void;
    selectedFundId: number | null;
  };
}

export default function FundsForm() {
  const { funds, loading, error, fetchFunds, createFund, updateFund, deleteFund, approveFund, fetchLifecycleEvents, executeLifecycleAction } = useFunds();
  const { currencies, fetchCurrencies } = useCurrencies();
  const formRoute = useRouteDrivenForm();
  const [editingFund, setEditingFund] = useState<Fund | null>(null);
  const [selectedFundId, setSelectedFundId] = useState<number | null>(null);
  const [lifecycleEvents, setLifecycleEvents] = useState<FundLifecycleEvent[]>([]);

  useEffect(() => {
    fetchFunds();
    fetchCurrencies();
  }, []);

  useEffect(() => {
    if (funds.length === 0) {
      setSelectedFundId(null);
      setLifecycleEvents([]);
      return;
    }
    setSelectedFundId((current) => current && funds.some((fund) => fund.id === current) ? current : funds[0].id);
  }, [funds]);

  useEffect(() => {
    if (selectedFundId == null) {
      return;
    }
    void fetchLifecycleEvents(selectedFundId).then(setLifecycleEvents).catch(() => undefined);
  }, [selectedFundId]);

  const selectedFund = useMemo(
    () => funds.find((fund) => fund.id === selectedFundId) || null,
    [funds, selectedFundId],
  );

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this fund?")) {
      await deleteFund(id);
    }
  };

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedFund = funds.find((item) => String(item.id) === formRoute.editId);
    if (matchedFund) setEditingFund(matchedFund);
  }, [formRoute.editId, funds]);

  const handleEdit = (item: Fund) => {
    setEditingFund(item);
    formRoute.openEdit(item.id);
  };

  const handleSetForm = (value: boolean) => {
    formRoute.setOpen(value);
    setEditingFund(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ funds, loading, error, form: formRoute.isOpen, setForm: handleSetForm, onEdit: handleEdit, onDelete: handleDelete, onApprove: approveFund, onSelect: (item) => setSelectedFundId(item.id), selectedFundId }} />
      {selectedFund ? (
        <LifecyclePanel
          fund={selectedFund}
          funds={funds}
          events={lifecycleEvents}
          loading={loading}
          onSubmit={async (payload) => {
            await executeLifecycleAction(selectedFund.id, payload);
            const refreshed = await fetchLifecycleEvents(selectedFund.id);
            setLifecycleEvents(refreshed);
          }}
        />
      ) : null}
      <Form params={{ form: formRoute.isOpen, setForm: handleSetForm }} editingFund={editingFund} onCreate={createFund} onUpdate={updateFund} currencies={currencies.map((c) => ({ id: c.id, code: c.currencyCode, name: c.currencyName }))} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filteredData = params.funds.filter((row) => {
    const text = [row.fundCode, row.fundName, row.shortName || "", row.fundType, row.fundStatus].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || row.fundStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalCount = params.funds.length;
  const visibleCount = filteredData.length;
  const activeCount = params.funds.filter((f) => f.fundStatus === "ACTIVE").length;
  const rows = filteredData.map((row) => ({
    ...row,
    currencyCode: row.baseCurrency?.currencyCode || "-",
    isSelected: params.selectedFundId === row.id,
  }));

  const columns: Column<typeof rows[number]>[] = [
    {
      key: "fundCode",
      label: "Code",
      sortable: true,
      width: "130px",
      render: (value, row) => (
        <button
          type="button"
          className={`font-semibold ${row.isSelected ? "text-[var(--color-teal-500)]" : "text-[var(--color-ink-950)]"}`}
          onClick={() => params.onSelect(row)}
        >
          {value}
        </button>
      ),
    },
    {
      key: "fundName",
      label: "Fund",
      sortable: true,
      render: (value, row) => (
        <div>
          <button
            type="button"
            className={`text-left font-semibold ${row.isSelected ? "text-[var(--color-teal-500)]" : "text-[var(--color-ink-950)]"}`}
            onClick={() => params.onSelect(row)}
          >
            {value}
          </button>
          <div className="mt-1 text-xs text-[var(--color-slate-500)]">{row.shortName || "No short name"}</div>
        </div>
      ),
    },
    { key: "fundType", label: "Type", sortable: true },
    { key: "currencyCode", label: "Currency", sortable: true, width: "120px" },
    {
      key: "fundStatus",
      label: "Status",
      sortable: true,
      width: "140px",
      render: (value) => <Badge variant={String(value).toUpperCase() === "ACTIVE" ? "success" : "warning"}>{value}</Badge>,
    },
    {
      key: "id",
      label: "Actions",
      width: "210px",
      align: "right",
      render: (_, row) => (
        <div className="flex flex-wrap justify-end gap-2">
          {String(row.fundStatus).toUpperCase() !== "ACTIVE" && (
            <button
              type="button"
              className="rounded-[14px] border border-[rgba(10,110,95,0.14)] bg-[rgba(10,110,95,0.08)] px-3 py-2 text-xs font-semibold text-[#0a6e5f] transition-colors hover:bg-[rgba(10,110,95,0.12)]"
              onClick={() => params.onApprove(row.id)}
            >
              Approve
            </button>
          )}
          <button
            type="button"
            className="rounded-[14px] bg-[linear-gradient(135deg,#0d3b66,#1f7a8c)] p-2.5 text-white shadow-[0_8px_18px_rgba(13,59,102,0.14)] transition-all hover:-translate-y-0.5"
            title="Edit"
            onClick={() => params.onEdit(row)}
          >
            <HiOutlinePencilSquare />
          </button>
          <button
            type="button"
            className="rounded-[14px] bg-[linear-gradient(135deg,#8f2d56,#c73e1d)] p-2.5 text-white shadow-[0_8px_18px_rgba(143,45,86,0.13)] transition-all hover:-translate-y-0.5"
            title="Delete"
            onClick={() => params.onDelete(row.id)}
          >
            <RiDeleteBin5Line />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Funds Database"
        subtitle="Portfolio Management"
        stats={
          <StatsPill>
            <ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" />
            <span className="text-sm font-semibold">{visibleCount} of {totalCount} Funds</span>
          </StatsPill>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search funds..." />
            <CreateButton onClick={() => params.setForm(true)}>New Fund</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ width: "auto", padding: "10px 16px", fontSize: "13px" }}>
            All ({totalCount})
          </button>
          <button onClick={() => setFilterStatus("ACTIVE")} className={filterStatus === "ACTIVE" ? "submit pbColor lColor1" : "submit"} style={{ width: "auto", padding: "10px 16px", fontSize: "13px" }}>
            Active ({activeCount})
          </button>
        </div>
        <DataTable data={rows} columns={columns} rowKey="id" loading={params.loading} emptyMessage="No funds found" />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  editingFund: Fund | null;
  onCreate: (data: CreateFundDTO) => Promise<Fund>;
  onUpdate: (id: number, data: Partial<CreateFundDTO>) => Promise<Fund>;
  currencies: { id: number; code: string; name: string }[];
}

function Form({ params, editingFund, onCreate, onUpdate, currencies }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    fundCode: "",
    fundName: "",
    shortName: "",
    fundType: "",
    baseCurrencyId: "",
    inceptionDate: "",
    fundStatus: "DRAFT",
    isShariahCompliant: false,
    minimumSubscriptionAmount: "0",
    minimumRedemptionUnits: "0",
    navDecimalPlaces: "6",
    unitDecimalPlaces: "6",
    managementFeeRate: "0",
    performanceFeeRate: "0",
    trusteeName: "",
    custodianName: "",
    registrarName: "",
    auditorName: "",
    externalReference: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingFund) {
      setFormData({
        fundCode: editingFund.fundCode || "",
        fundName: editingFund.fundName || "",
        shortName: editingFund.shortName || "",
        fundType: editingFund.fundType || "",
        baseCurrencyId: editingFund.baseCurrency?.id ? String(editingFund.baseCurrency.id) : "",
        inceptionDate: editingFund.inceptionDate || "",
        fundStatus: editingFund.fundStatus || "DRAFT",
        isShariahCompliant: !!editingFund.isShariahCompliant,
        minimumSubscriptionAmount: String(editingFund.minimumSubscriptionAmount ?? 0),
        minimumRedemptionUnits: String(editingFund.minimumRedemptionUnits ?? 0),
        navDecimalPlaces: String(editingFund.navDecimalPlaces ?? 6),
        unitDecimalPlaces: String(editingFund.unitDecimalPlaces ?? 6),
        managementFeeRate: String(editingFund.managementFeeRate ?? 0),
        performanceFeeRate: String(editingFund.performanceFeeRate ?? 0),
        trusteeName: editingFund.trusteeName || "",
        custodianName: editingFund.custodianName || "",
        registrarName: editingFund.registrarName || "",
        auditorName: editingFund.auditorName || "",
        externalReference: editingFund.externalReference || "",
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({
        fundCode: "",
        fundName: "",
        shortName: "",
        fundType: "",
        baseCurrencyId: "",
        inceptionDate: "",
        fundStatus: "DRAFT",
        isShariahCompliant: false,
        minimumSubscriptionAmount: "0",
        minimumRedemptionUnits: "0",
        navDecimalPlaces: "6",
        unitDecimalPlaces: "6",
        managementFeeRate: "0",
        performanceFeeRate: "0",
        trusteeName: "",
        custodianName: "",
        registrarName: "",
        auditorName: "",
        externalReference: "",
      });
      setErrors({});
    }
  }, [editingFund, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleGenerateFundCode = async () => {
    setIsGeneratingCode(true);
    setErrors((prev) => ({ ...prev, submit: "", fundCode: "" }));
    try {
      const response = await api.post<{ value?: string }>("/foundation/number-sequences/generate/FUND");
      const generatedCode = response.data?.value?.trim() || "";
      if (!generatedCode) {
        setErrors((prev) => ({ ...prev, submit: "Failed to generate fund code" }));
        return;
      }
      setFormData((prev) => ({ ...prev, fundCode: generatedCode }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate fund code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!formData.fundCode.trim()) next.fundCode = "Fund code required";
    if (!formData.fundName.trim()) next.fundName = "Fund name required";
    if (!formData.fundType.trim()) next.fundType = "Fund type required";
    if (!formData.baseCurrencyId) next.baseCurrencyId = "Base currency required";
    if (!formData.inceptionDate) next.inceptionDate = "Inception date required";
    return next;
  };

  const handleSubmit = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        fundCode: formData.fundCode,
        fundName: formData.fundName,
        shortName: formData.shortName || undefined,
        fundType: formData.fundType,
        baseCurrency: { id: Number(formData.baseCurrencyId) },
        inceptionDate: formData.inceptionDate,
        isShariahCompliant: formData.isShariahCompliant,
        minimumSubscriptionAmount: Number(formData.minimumSubscriptionAmount),
        minimumRedemptionUnits: Number(formData.minimumRedemptionUnits),
        navDecimalPlaces: Number(formData.navDecimalPlaces),
        unitDecimalPlaces: Number(formData.unitDecimalPlaces),
        managementFeeRate: Number(formData.managementFeeRate),
        performanceFeeRate: Number(formData.performanceFeeRate),
        trusteeName: formData.trusteeName || undefined,
        custodianName: formData.custodianName || undefined,
        registrarName: formData.registrarName || undefined,
        auditorName: formData.auditorName || undefined,
        externalReference: formData.externalReference || undefined,
      };

      if (editingFund) {
        await onUpdate(editingFund.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({
        fundCode: "",
        fundName: "",
        shortName: "",
        fundType: "",
        baseCurrencyId: "",
        inceptionDate: "",
        fundStatus: "ACTIVE",
        isShariahCompliant: false,
        minimumSubscriptionAmount: "0",
        minimumRedemptionUnits: "0",
        navDecimalPlaces: "6",
        unitDecimalPlaces: "6",
        managementFeeRate: "0",
        performanceFeeRate: "0",
        trusteeName: "",
        custodianName: "",
        registrarName: "",
        auditorName: "",
        externalReference: "",
      });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingFund ? "Failed to update fund" : "Failed to create fund" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18" />
                <path d="M5 21V7l7-4 7 4v14" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingFund ? "Edit Fund" : "New Fund"}</div>
              <div className="inv-modal-subtitle">{editingFund ? `Updating ${editingFund.fundCode}` : "Create and configure a fund profile"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Core Identity</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <F label="Fund Code" req error={errors.fundCode}>
                  <div className="inv-code-wrap">
                    <input name="fundCode" value={formData.fundCode} onChange={handleChange} className={`inv-input${errors.fundCode ? " inv-input-error" : ""}`} />
                    <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateFundCode()} disabled={isSubmitting || isGeneratingCode}>
                      {isGeneratingCode ? "..." : "Generate"}
                    </button>
                  </div>
                </F>
              </div>
              <F label="Fund Name" req error={errors.fundName}><input name="fundName" value={formData.fundName} onChange={handleChange} className={`inv-input${errors.fundName ? " inv-input-error" : ""}`} /></F>
              <F label="Short Name"><input name="shortName" value={formData.shortName} onChange={handleChange} className="inv-input" /></F>
              <F label="Fund Type" req error={errors.fundType}><input name="fundType" value={formData.fundType} onChange={handleChange} className={`inv-input${errors.fundType ? " inv-input-error" : ""}`} /></F>
              <F label="Base Currency" req error={errors.baseCurrencyId}><select name="baseCurrencyId" value={formData.baseCurrencyId} onChange={handleChange} className={`inv-select${errors.baseCurrencyId ? " inv-input-error" : ""}`}><option value="">Select currency...</option>{currencies.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select></F>
              <F label="Inception Date" req error={errors.inceptionDate}><input type="date" name="inceptionDate" value={formData.inceptionDate} onChange={handleChange} className={`inv-input${errors.inceptionDate ? " inv-input-error" : ""}`} /></F>
              <F label="Lifecycle Status"><div className="inv-auto-badge"><div className="inv-auto-badge-dot" />{formData.fundStatus}</div></F>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Dealing Rules</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Minimum Subscription"><input type="number" step="0.01" name="minimumSubscriptionAmount" value={formData.minimumSubscriptionAmount} onChange={handleChange} className="inv-input" /></F>
              <F label="Minimum Redemption Units"><input type="number" step="0.000001" name="minimumRedemptionUnits" value={formData.minimumRedemptionUnits} onChange={handleChange} className="inv-input" /></F>
              <F label="NAV Decimal Places"><input type="number" min="0" max="10" name="navDecimalPlaces" value={formData.navDecimalPlaces} onChange={handleChange} className="inv-input" /></F>
              <F label="Unit Decimal Places"><input type="number" min="0" max="10" name="unitDecimalPlaces" value={formData.unitDecimalPlaces} onChange={handleChange} className="inv-input" /></F>
              <F label="Management Fee Rate"><input type="number" step="0.000001" name="managementFeeRate" value={formData.managementFeeRate} onChange={handleChange} className="inv-input" /></F>
              <F label="Performance Fee Rate"><input type="number" step="0.000001" name="performanceFeeRate" value={formData.performanceFeeRate} onChange={handleChange} className="inv-input" /></F>
            </div>
            <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)", marginTop: 12 }}>
              <label className="inv-checkbox-label"><input type="checkbox" name="isShariahCompliant" checked={formData.isShariahCompliant} onChange={handleChange} />Shariah Compliant</label>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Service Providers</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Trustee Name"><input name="trusteeName" value={formData.trusteeName} onChange={handleChange} className="inv-input" /></F>
              <F label="Custodian Name"><input name="custodianName" value={formData.custodianName} onChange={handleChange} className="inv-input" /></F>
              <F label="Registrar Name"><input name="registrarName" value={formData.registrarName} onChange={handleChange} className="inv-input" /></F>
              <F label="Auditor Name"><input name="auditorName" value={formData.auditorName} onChange={handleChange} className="inv-input" /></F>
              <div className="inv-form-col-span-2"><F label="External Reference"><input name="externalReference" value={formData.externalReference} onChange={handleChange} className="inv-input" /></F></div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingFund ? "Updating..." : "Creating...") : (editingFund ? "Update Fund" : "Create Fund")}
          </button>
        </div>
      </div>
    </div>
  );
}

function LifecyclePanel({
  fund,
  funds,
  events,
  loading,
  onSubmit,
}: {
  fund: Fund;
  funds: Fund[];
  events: FundLifecycleEvent[];
  loading: boolean;
  onSubmit: (payload: { action: FundLifecycleAction; effectiveDate?: string; reason?: string; successorFundId?: number; requiredLevel?: number }) => Promise<void>;
}) {
  const [action, setAction] = useState<FundLifecycleAction>("LAUNCH");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [successorFundId, setSuccessorFundId] = useState("");
  const [requiredLevel, setRequiredLevel] = useState("1");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const options = availableLifecycleActions(fund.fundStatus);
    setAction(options[0] || "LAUNCH");
    setSuccessorFundId("");
    setReason("");
    setRequiredLevel("1");
    setMessage(null);
  }, [fund.id, fund.fundStatus]);

  const availableActions = availableLifecycleActions(fund.fundStatus);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit({
        action,
        effectiveDate,
        reason: reason.trim() || undefined,
        successorFundId: action === "MERGE" && successorFundId ? Number(successorFundId) : undefined,
        requiredLevel: Number(requiredLevel || 1),
      });
      setMessage(`Lifecycle action ${action.replaceAll("_", " ")} submitted for approval.`);
      setReason("");
      setSuccessorFundId("");
    } catch {
      setMessage("Lifecycle request failed. Check validation or server response.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={{ marginTop: 20, background: "linear-gradient(180deg, #ffffff, #f8fafc)", border: "1px solid #dbe4f0", borderRadius: 20, padding: 20, boxShadow: "0 20px 44px rgba(15, 23, 42, 0.08)", display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: 0, color: "#0f172a" }}>Fund Lifecycle Control</h3>
          <div style={{ color: "#475569", fontSize: 13, marginTop: 4 }}>{fund.fundCode} · {fund.fundName}</div>
        </div>
        <span className={fund.fundStatus === "ACTIVE" ? "is-active" : "is-deactive"}>{fund.fundStatus}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        <LifecycleMetric title="Launch" value={fund.launchDate || "-"} icon={<FaFlagCheckered />} />
        <LifecycleMetric title="Soft Close" value={fund.softCloseDate || "-"} icon={<FaPauseCircle />} />
        <LifecycleMetric title="Hard Close" value={fund.hardCloseDate || "-"} icon={<FaStopCircle />} />
        <LifecycleMetric title="Reopened" value={fund.reopenedAt || "-"} icon={<FaPlayCircle />} />
        <LifecycleMetric title="Wind-down" value={fund.windDownAt || "-"} icon={<FaProjectDiagram />} />
        <LifecycleMetric title="Termination" value={fund.terminatedAt || "-"} icon={<FaSkullCrossbones />} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 1fr) minmax(360px, 1.2fr)", gap: 16 }}>
        <div style={{ display: "grid", gap: 10 }}>
          {availableActions.length > 0 ? (
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Action</span>
              <select className="select dbColor" value={action} onChange={(event) => setAction(event.target.value as FundLifecycleAction)}>
                {availableActions.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
              </select>
            </label>
          ) : (
            <div style={{ fontSize: 13, color: "#64748b", padding: "10px 12px", border: "1px dashed #cbd5e1", borderRadius: 12 }}>
              This fund is in a final lifecycle state. No further lifecycle actions are available.
            </div>
          )}
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Effective Date</span>
            <input type="date" className="input dbColor" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Approval Levels</span>
            <input type="number" min="1" max="5" className="input dbColor" value={requiredLevel} onChange={(event) => setRequiredLevel(event.target.value)} />
          </label>
          {action === "MERGE" ? (
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Successor Fund</span>
              <select className="select dbColor" value={successorFundId} onChange={(event) => setSuccessorFundId(event.target.value)}>
                <option value="">Select successor fund</option>
                {funds.filter((item) => item.id !== fund.id).map((item) => (
                  <option key={item.id} value={item.id}>{item.fundCode} - {item.fundName}</option>
                ))}
              </select>
            </label>
          ) : null}
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Reason / Notes</span>
            <textarea className="input dbColor" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Operational rationale, committee decision, or capital event notes" />
          </label>
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={availableActions.length === 0 || submitting || loading || (action === "MERGE" && !successorFundId)}>
            {submitting ? "Submitting..." : `Run ${action.replaceAll("_", " ")}`}
          </button>
          {message ? <div style={{ color: message.includes("failed") ? "#b91c1c" : "#166534", fontSize: 13 }}>{message}</div> : null}
        </div>

        <div style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: 14, backgroundColor: "#ffffff", display: "grid", gap: 10, maxHeight: 420, overflowY: "auto" }}>
          <div style={{ fontWeight: 700, color: "#0f172a" }}>Lifecycle Event Trail</div>
          {events.length === 0 ? <div style={{ color: "#64748b", fontSize: 13 }}>No lifecycle events recorded yet.</div> : null}
          {events.map((event) => (
            <article key={event.id} style={{ border: "1px solid #e2e8f0", borderRadius: 14, padding: 12, backgroundColor: "#f8fafc" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <strong>{event.lifecycleAction.replaceAll("_", " ")}</strong>
                <span style={{ fontSize: 12, color: "#475569" }}>{event.effectiveDate}</span>
              </div>
              <div style={{ fontSize: 13, color: "#475569", marginTop: 6 }}>{event.fromStatus} → {event.toStatus}</div>
              {event.approvalStatus ? <div style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>Approval: {event.approvalStatus}{event.approvedLevel != null && event.requiredLevel != null ? ` (${event.approvedLevel}/${event.requiredLevel})` : ""}{event.approvalReference ? ` · ${event.approvalReference}` : ""}</div> : null}
              {event.successorFund ? <div style={{ fontSize: 13, color: "#334155", marginTop: 6 }}>Successor: {event.successorFund.fundCode || event.successorFund.fundName}</div> : null}
              {event.reason ? <div style={{ fontSize: 13, color: "#334155", marginTop: 6 }}>{event.reason}</div> : null}
              {event.decisionComment ? <div style={{ fontSize: 13, color: "#334155", marginTop: 6 }}>Decision: {event.decisionComment}</div> : null}
              <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>Logged {event.createdAt?.replace("T", " ").slice(0, 16)}{event.createdBy?.username ? ` by ${event.createdBy.username}` : ""}{event.appliedAt ? ` · applied ${event.appliedAt.replace("T", " ").slice(0, 16)}` : ""}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function LifecycleMetric({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
  return (
    <article style={{ border: "1px solid #dbe4f0", borderRadius: 16, padding: 14, background: "linear-gradient(180deg, #ffffff, #f8fafc)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#475569", fontSize: 13, marginBottom: 8 }}>
        <span>{title}</span>
        <span>{icon}</span>
      </div>
      <div style={{ fontWeight: 700, color: "#0f172a" }}>{value}</div>
    </article>
  );
}

function availableLifecycleActions(status: string): FundLifecycleAction[] {
  switch ((status || "DRAFT").toUpperCase()) {
    case "ACTIVE":
      return ["SOFT_CLOSE", "HARD_CLOSE", "SUSPEND", "WIND_DOWN", "MERGE"];
    case "SOFT_CLOSED":
      return ["HARD_CLOSE", "SUSPEND", "REOPEN", "WIND_DOWN", "MERGE"];
    case "HARD_CLOSED":
      return ["SUSPEND", "REOPEN", "WIND_DOWN", "TERMINATE", "MERGE"];
    case "SUSPENDED":
      return ["REOPEN", "WIND_DOWN", "MERGE"];
    case "WIND_DOWN":
      return ["REOPEN", "SUSPEND", "TERMINATE"];
    case "MERGED":
    case "TERMINATED":
      return [];
    default:
      return ["LAUNCH"];
  }
}
