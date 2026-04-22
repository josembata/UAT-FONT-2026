import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { FaFlagCheckered, FaPauseCircle, FaPlayCircle, FaProjectDiagram, FaSkullCrossbones, FaStopCircle } from "react-icons/fa";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useFunds from "../../../hooks/funds/useFunds";
import type { Fund, CreateFundDTO, FundLifecycleAction, FundLifecycleEvent } from "../../../hooks/funds/useFunds";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import { api } from "../../../../../config/api";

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
  const [form, setForm] = useState<boolean>(false);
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

  const handleEdit = (item: Fund) => {
    setEditingFund(item);
    setForm(true);
  };

  const handleSetForm = (value: boolean) => {
    if (!value) {
      setEditingFund(null);
    }
    setForm(value);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ funds, loading, error, form, setForm: handleSetForm, onEdit: handleEdit, onDelete: handleDelete, onApprove: approveFund, onSelect: (item) => setSelectedFundId(item.id), selectedFundId }} />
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
      <Form params={{ form, setForm: handleSetForm }} editingFund={editingFund} onCreate={createFund} onUpdate={updateFund} currencies={currencies.map((c) => ({ id: c.id, code: c.currencyCode, name: c.currencyName }))} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<"fundCode" | "fundName" | "fundType" | "fundStatus">("fundName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const handleSortClick = (field: "fundCode" | "fundName" | "fundType" | "fundStatus") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: "fundCode" | "fundName" | "fundType" | "fundStatus" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.funds.filter((row) => {
    const text = [row.fundCode, row.fundName, row.shortName || "", row.fundType, row.fundStatus].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || row.fundStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
  });

  const totalCount = params.funds.length;
  const visibleCount = filteredData.length;
  const activeCount = params.funds.filter((f) => f.fundStatus === "ACTIVE").length;

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Funds Database</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Funds</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search">
            <input type="text" placeholder="Search funds..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>
          All ({totalCount})
        </button>
        <button onClick={() => setFilterStatus("ACTIVE")} className={filterStatus === "ACTIVE" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>
          Active ({activeCount})
        </button>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("fundCode")}>Code <SortIcon field="fundCode" /></th>
            <th onClick={() => handleSortClick("fundName")}>Name <SortIcon field="fundName" /></th>
            <th onClick={() => handleSortClick("fundType")}>Type <SortIcon field="fundType" /></th>
            <th>Currency</th>
            <th onClick={() => handleSortClick("fundStatus")}>Status <SortIcon field="fundStatus" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row" onClick={() => params.onSelect(row)} style={params.selectedFundId === row.id ? { backgroundColor: "#eff6ff" } : undefined}>
              <td><strong>{row.fundCode}</strong></td>
              <td>{row.fundName}</td>
              <td>{row.fundType}</td>
              <td>{row.baseCurrency?.currencyCode || "-"}</td>
              <td><span className={row.fundStatus === "ACTIVE" ? "is-active" : "is-deactive"}>{row.fundStatus}</span></td>
              <td>
                <div className="actions-column" style={{ gap: "6px" }}>
                  {String(row.fundStatus).toUpperCase() !== "ACTIVE" && (
                    <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onApprove(row.id)}>Approve</button>
                  )}
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && (
            <tr>
              <td colSpan={6} className="no-results">{params.loading ? "Loading..." : "No results found"}</td>
            </tr>
          )}
        </tbody>
      </table>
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

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingFund ? "Edit Fund" : "Create New Fund"}</h3>

        <div className="formRow">
          <label className="label">Fund Code *</label>
          <input name="fundCode" value={formData.fundCode} onChange={handleChange} className="input dbColor" />
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleGenerateFundCode()} disabled={isSubmitting || isGeneratingCode} style={{ marginLeft: "10px", minWidth: "140px" }}>
            {isGeneratingCode ? "Generating..." : "Generate Code"}
          </button>
        </div>
        <div style={{ width: "100%", display: "flex" }}>{errors.fundCode && <span className="error">{errors.fundCode}</span>}</div>

        <div className="formRow"><label className="label">Fund Name *</label><input name="fundName" value={formData.fundName} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.fundName && <span className="error">{errors.fundName}</span>}</div>

        <div className="formRow"><label className="label">Short Name</label><input name="shortName" value={formData.shortName} onChange={handleChange} className="input dbColor" /></div>

        <div className="formRow"><label className="label">Fund Type *</label><input name="fundType" value={formData.fundType} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.fundType && <span className="error">{errors.fundType}</span>}</div>

        <div className="formRow">
          <label className="label">Base Currency *</label>
          <select name="baseCurrencyId" value={formData.baseCurrencyId} onChange={handleChange} className="select dbColor">
            <option value="">Select currency</option>
            {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
          </select>
        </div>
        <div style={{ width: "100%", display: "flex" }}>{errors.baseCurrencyId && <span className="error">{errors.baseCurrencyId}</span>}</div>

        <div className="formRow"><label className="label">Inception Date *</label><input type="date" name="inceptionDate" value={formData.inceptionDate} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.inceptionDate && <span className="error">{errors.inceptionDate}</span>}</div>

        <div className="formRow"><label className="label">Lifecycle Status</label><input name="fundStatus" value={formData.fundStatus} onChange={handleChange} className="input dbColor" disabled /></div>

        <div className="formRow"><label className="label">Minimum Subscription</label><input type="number" step="0.01" name="minimumSubscriptionAmount" value={formData.minimumSubscriptionAmount} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">Minimum Redemption Units</label><input type="number" step="0.000001" name="minimumRedemptionUnits" value={formData.minimumRedemptionUnits} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">NAV Decimal Places</label><input type="number" min="0" max="10" name="navDecimalPlaces" value={formData.navDecimalPlaces} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">Unit Decimal Places</label><input type="number" min="0" max="10" name="unitDecimalPlaces" value={formData.unitDecimalPlaces} onChange={handleChange} className="input dbColor" /></div>
        <div className="formRow"><label className="label">Management Fee Rate</label><input type="number" step="0.000001" name="managementFeeRate" value={formData.managementFeeRate} onChange={handleChange} className="input dbColor" /></div>
        <div className="formRow"><label className="label">Performance Fee Rate</label><input type="number" step="0.000001" name="performanceFeeRate" value={formData.performanceFeeRate} onChange={handleChange} className="input dbColor" /></div>
        <div className="formRow"><label className="label">Shariah Compliant</label><input type="checkbox" name="isShariahCompliant" checked={formData.isShariahCompliant} onChange={handleChange} className="checkbox" /></div>

  <div className="formRow"><label className="label">Trustee Name</label><input name="trusteeName" value={formData.trusteeName} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">Custodian Name</label><input name="custodianName" value={formData.custodianName} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">Registrar Name</label><input name="registrarName" value={formData.registrarName} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">Auditor Name</label><input name="auditorName" value={formData.auditorName} onChange={handleChange} className="input dbColor" /></div>
  <div className="formRow"><label className="label">External Reference</label><input name="externalReference" value={formData.externalReference} onChange={handleChange} className="input dbColor" /></div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingFund ? "Updating..." : "Creating...") : (editingFund ? "Update Fund" : "Create Fund")}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(true)} className="submit-btn">Create Fund</button>;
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

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
