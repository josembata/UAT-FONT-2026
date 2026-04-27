import { useEffect, useMemo, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton, RefreshButton } from "../CreateButton";
import { FaArrowDownLong, FaArrowUpLong, FaPenToSquare, FaPlus } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import Overlay from "../overlay";
import useInvestmentInstruments, { type InvestmentInstrument, type SaveInvestmentInstrumentDTO } from "../../../hooks/transactions/useInvestmentInstruments";
import useInvestmentAssetClasses, { type InvestmentAssetClass } from "../../../hooks/transactions/useInvestmentAssetClasses";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface InstrumentFormState {
  id?: number;
  instrumentCode: string;
  instrumentName: string;
  assetClass: string;
  issuerName: string;
  maturityDate: string;
  couponRate: string;
  yieldRate: string;
  marketName: string;
  shariahStatus: string;
  riskBucket: string;
  valuationMethod: string;
  settlementRule: string;
  settlementCycleDays: string;
  relatedParty: boolean;
  isActive: boolean;
  notes: string;
}

const defaultFormState: InstrumentFormState = {
  instrumentCode: "",
  instrumentName: "",
  assetClass: "",
  issuerName: "",
  maturityDate: "",
  couponRate: "",
  yieldRate: "",
  marketName: "",
  shariahStatus: "COMPLIANT",
  riskBucket: "MEDIUM",
  valuationMethod: "MARK_TO_MARKET",
  settlementRule: "T_PLUS_2",
  settlementCycleDays: "2",
  relatedParty: false,
  isActive: true,
  notes: "",
};

const shariahStatusOptions = ["COMPLIANT", "RESTRICTED", "REVIEW_REQUIRED", "NON_COMPLIANT"];
const riskBucketOptions = ["LOW", "MEDIUM", "HIGH", "VERY_HIGH"];
const valuationMethodOptions = ["MARK_TO_MARKET", "AMORTIZED_COST", "DISCOUNTED_CASH_FLOW", "MODEL_BASED", "MANUAL"];
const settlementRuleOptions = ["T_PLUS_0", "T_PLUS_1", "T_PLUS_2", "T_PLUS_3", "CUSTOM"];

export default function InvestmentInstrumentsForm() {
  const { instruments, loading, error, fetchInstruments, saveInstrument, deleteInstrument } = useInvestmentInstruments();
  const { assetClasses, loading: assetClassesLoading, fetchAssetClasses } = useInvestmentAssetClasses();
  const [form, setForm] = useState(false);
  const [editingInstrument, setEditingInstrument] = useState<InvestmentInstrument | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [assetClassFilter, setAssetClassFilter] = useState("all");

  useEffect(() => {
    void fetchInstruments();
    void fetchAssetClasses();
  }, []);

  const assetClassNameByCode = useMemo(
    () => Object.fromEntries(assetClasses.map((item) => [item.assetClassCode, item.assetClassName])),
    [assetClasses],
  );
  const activeAssetClasses = useMemo(() => assetClasses.filter((item) => item.isActive), [assetClasses]);
  const formAssetClasses = useMemo(() => {
    if (!editingInstrument) {
      return activeAssetClasses;
    }
    const editingAssetClass = assetClasses.find((item) => item.assetClassCode === editingInstrument.assetClass);
    if (!editingAssetClass || activeAssetClasses.some((item) => item.assetClassCode === editingAssetClass.assetClassCode)) {
      return activeAssetClasses;
    }
    return [editingAssetClass, ...activeAssetClasses];
  }, [activeAssetClasses, assetClasses, editingInstrument]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this investment instrument?")) return;
    await deleteInstrument(id);
  };

  return (
    <div style={{ position: "relative" }}>
      <InstrumentTable
        rows={instruments}
        loading={loading}
        error={error}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        assetClassFilter={assetClassFilter}
        setAssetClassFilter={setAssetClassFilter}
        assetClasses={assetClasses}
        assetClassNameByCode={assetClassNameByCode}
        assetClassesLoading={assetClassesLoading}
        onCreate={() => {
          setEditingInstrument(null);
          setForm(true);
        }}
        onEdit={(instrument) => {
          setEditingInstrument(instrument);
          setForm(true);
        }}
        onDelete={(id) => void handleDelete(id)}
      />
      <InstrumentModal
        params={{ form, setForm }}
        editingInstrument={editingInstrument}
        clearEditing={() => setEditingInstrument(null)}
        assetClasses={formAssetClasses}
        onSave={saveInstrument}
      />
    </div>
  );
}

function InstrumentTable({
  rows,
  loading,
  error,
  searchTerm,
  setSearchTerm,
  assetClassFilter,
  setAssetClassFilter,
  assetClasses,
  assetClassNameByCode,
  assetClassesLoading,
  onCreate,
  onEdit,
  onDelete,
}: {
  rows: InvestmentInstrument[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  assetClassFilter: string;
  setAssetClassFilter: (value: string) => void;
  assetClasses: InvestmentAssetClass[];
  assetClassNameByCode: Record<string, string>;
  assetClassesLoading: boolean;
  onCreate: () => void;
  onEdit: (instrument: InvestmentInstrument) => void;
  onDelete: (id: number) => void;
}) {
  const [sortField, setSortField] = useState<keyof InvestmentInstrument>("instrumentCode");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const filteredRows = useMemo(() => rows.filter((row) => {
    const assetClassLabel = assetClassNameByCode[row.assetClass] || row.assetClass;
    const haystack = [row.instrumentCode, row.instrumentName, row.assetClass, assetClassLabel, row.issuerName || "", row.marketName || "", row.shariahStatus, row.riskBucket || "", row.valuationMethod].join(" ").toLowerCase();
    const matchesSearch = haystack.includes(searchTerm.toLowerCase());
    const matchesAssetClass = assetClassFilter === "all" || row.assetClass === assetClassFilter;
    return matchesSearch && matchesAssetClass;
  }), [rows, searchTerm, assetClassFilter, assetClassNameByCode]);

  const sortedRows = useMemo(() => [...filteredRows].sort((left, right) => {
    const leftValue = String(left[sortField] ?? "");
    const rightValue = String(right[sortField] ?? "");
    return sortDirection === "asc" ? leftValue.localeCompare(rightValue) : rightValue.localeCompare(leftValue);
  }), [filteredRows, sortField, sortDirection]);

  const toggleSort = (field: keyof InvestmentInstrument) => {
    if (sortField === field) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
      return;
    }
    setSortField(field);
    setSortDirection("asc");
  };

  const SortIcon = ({ field }: { field: keyof InvestmentInstrument }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  return (
    <div className="p-0">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Investment Instrument Master</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filteredRows.length} of {rows.length} Instruments</span>
          </span>
        </h2>

        <div className="top-sub-container-right" style={{ gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={onCreate} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />New Instrument</button>
          <div className="table-search"><input type="text" placeholder="Search instruments..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <select className="select dbColor" value={assetClassFilter} onChange={(event) => setAssetClassFilter(event.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Asset Classes</option>
          {assetClasses.map((option) => <option key={option.id} value={option.assetClassCode}>{option.assetClassName}</option>)}
        </select>
        {assetClassesLoading && <span style={{ fontSize: "12px", color: "#64748b", alignSelf: "center" }}>Loading asset classes...</span>}
      </div>

      {error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{error}</div>}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("instrumentCode")}>Code <SortIcon field="instrumentCode" /></th>
            <th onClick={() => toggleSort("instrumentName")}>Instrument <SortIcon field="instrumentName" /></th>
            <th onClick={() => toggleSort("assetClass")}>Asset Class <SortIcon field="assetClass" /></th>
            <th onClick={() => toggleSort("issuerName")}>Issuer <SortIcon field="issuerName" /></th>
            <th>Market</th>
            <th>Shariah</th>
            <th>Related Party</th>
            <th>Valuation</th>
            <th>Status</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.instrumentCode}</td>
              <td>
                <div style={{ fontWeight: 700 }}>{row.instrumentName}</div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  {(row.couponRate != null ? `Coupon ${row.couponRate}%` : row.yieldRate != null ? `Yield ${row.yieldRate}%` : "No coupon/yield")} {row.maturityDate ? `| Matures ${row.maturityDate}` : ""}
                </div>
              </td>
              <td>{assetClassNameByCode[row.assetClass] || row.assetClass}</td>
              <td>{row.issuerName || "-"}</td>
              <td>{row.marketName || "-"}</td>
              <td><span className={row.shariahStatus === "COMPLIANT" ? "is-active" : row.shariahStatus === "NON_COMPLIANT" ? "is-deactive" : "is-pending"}>{row.shariahStatus}</span></td>
              <td><span className={row.relatedParty ? "is-pending" : "is-active"}>{row.relatedParty ? "Tagged" : "Independent"}</span></td>
              <td>{row.valuationMethod}</td>
              <td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Edit" onClick={() => onEdit(row)} style={{ cursor: "pointer", color: "#2563eb" }}><FaPenToSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => onDelete(row.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedRows.length === 0 && <tr><td colSpan={10} className="no-results">{loading ? "Loading..." : "No investment instruments found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function InstrumentModal({
  params,
  editingInstrument,
  clearEditing,
  assetClasses,
  onSave,
}: FormProps & {
  editingInstrument: InvestmentInstrument | null;
  clearEditing: () => void;
  assetClasses: InvestmentAssetClass[];
  onSave: (payload: SaveInvestmentInstrumentDTO) => Promise<InvestmentInstrument>;
}) {
  const [formData, setFormData] = useState<InstrumentFormState>(defaultFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingInstrument) {
      setFormData({
        id: editingInstrument.id,
        instrumentCode: editingInstrument.instrumentCode,
        instrumentName: editingInstrument.instrumentName,
        assetClass: editingInstrument.assetClass,
        issuerName: editingInstrument.issuerName || "",
        maturityDate: editingInstrument.maturityDate || "",
        couponRate: editingInstrument.couponRate == null ? "" : String(editingInstrument.couponRate),
        yieldRate: editingInstrument.yieldRate == null ? "" : String(editingInstrument.yieldRate),
        marketName: editingInstrument.marketName || "",
        shariahStatus: editingInstrument.shariahStatus,
        riskBucket: editingInstrument.riskBucket || "",
        valuationMethod: editingInstrument.valuationMethod,
        settlementRule: editingInstrument.settlementRule || "",
        settlementCycleDays: editingInstrument.settlementCycleDays == null ? "" : String(editingInstrument.settlementCycleDays),
        relatedParty: editingInstrument.relatedParty,
        isActive: editingInstrument.isActive,
        notes: editingInstrument.notes || "",
      });
      return;
    }
    setFormData(defaultFormState);
  }, [editingInstrument, params.form]);

  useEffect(() => {
    if (editingInstrument || !params.form || formData.assetClass || assetClasses.length === 0) {
      return;
    }
    setFormData((current) => ({ ...current, assetClass: assetClasses[0].assetClassCode }));
  }, [editingInstrument, params.form, formData.assetClass, assetClasses]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = event.target;
    const checked = (event.target as HTMLInputElement).checked;
    setFormData((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const closeForm = () => {
    params.setForm(false);
    clearEditing();
    setErrors({});
  };

  const handleSubmit = async () => {
    const validationErrors: Record<string, string> = {};
    if (!formData.instrumentCode.trim()) validationErrors.instrumentCode = "Instrument code is required";
    if (!formData.instrumentName.trim()) validationErrors.instrumentName = "Instrument name is required";
    if (!formData.assetClass) validationErrors.assetClass = "Asset class is required";
    if (!formData.shariahStatus) validationErrors.shariahStatus = "Shariah status is required";
    if (!formData.valuationMethod) validationErrors.valuationMethod = "Valuation method is required";
    if (formData.settlementCycleDays && Number(formData.settlementCycleDays) < 0) validationErrors.settlementCycleDays = "Settlement cycle days cannot be negative";

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: formData.id,
        instrumentCode: formData.instrumentCode.trim(),
        instrumentName: formData.instrumentName.trim(),
        assetClass: formData.assetClass,
        issuerName: formData.issuerName.trim() || undefined,
        maturityDate: formData.maturityDate || undefined,
        couponRate: formData.couponRate === "" ? undefined : Number(formData.couponRate),
        yieldRate: formData.yieldRate === "" ? undefined : Number(formData.yieldRate),
        marketName: formData.marketName.trim() || undefined,
        shariahStatus: formData.shariahStatus,
        riskBucket: formData.riskBucket.trim() || undefined,
        valuationMethod: formData.valuationMethod,
        settlementRule: formData.settlementRule.trim() || undefined,
        settlementCycleDays: formData.settlementCycleDays === "" ? undefined : Number(formData.settlementCycleDays),
        relatedParty: formData.relatedParty,
        isActive: formData.isActive,
        notes: formData.notes.trim() || undefined,
      });
      setFormData(defaultFormState);
      setErrors({});
      closeForm();
    } catch {
      setErrors({ submit: "Failed to save investment instrument" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1 } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(event) => event.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingInstrument ? "Edit Investment Instrument" : "New Investment Instrument"}</h3>

        <div className="formRow"><label className="label">Instrument Code *</label><input className="input dbColor" name="instrumentCode" value={formData.instrumentCode} onChange={handleChange} /></div>
        {errors.instrumentCode && <span className="error">{errors.instrumentCode}</span>}

        <div className="formRow"><label className="label">Instrument Name *</label><input className="input dbColor" name="instrumentName" value={formData.instrumentName} onChange={handleChange} /></div>
        {errors.instrumentName && <span className="error">{errors.instrumentName}</span>}

        <div className="formRow"><label className="label">Asset Class *</label><select className="select dbColor" name="assetClass" value={formData.assetClass} onChange={handleChange} disabled={assetClasses.length === 0}><option value="">Select Asset Class</option>{assetClasses.map((option) => <option key={option.id} value={option.assetClassCode}>{option.assetClassName}</option>)}</select></div>
        {assetClasses.length === 0 && <span className="error">Create an active investment asset class before saving instruments</span>}
        <div className="formRow"><label className="label">Issuer</label><input className="input dbColor" name="issuerName" value={formData.issuerName} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Maturity Date</label><input type="date" className="input dbColor" name="maturityDate" value={formData.maturityDate} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Market</label><input className="input dbColor" name="marketName" value={formData.marketName} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Coupon %</label><input type="number" min="0" step="0.0001" className="input dbColor" name="couponRate" value={formData.couponRate} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Yield %</label><input type="number" min="0" step="0.0001" className="input dbColor" name="yieldRate" value={formData.yieldRate} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Shariah Status *</label><select className="select dbColor" name="shariahStatus" value={formData.shariahStatus} onChange={handleChange}>{shariahStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>
        <div className="formRow"><label className="label">Risk Bucket</label><select className="select dbColor" name="riskBucket" value={formData.riskBucket} onChange={handleChange}><option value="">Select Risk Bucket</option>{riskBucketOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>

        <div className="formRow"><label className="label">Valuation Method *</label><select className="select dbColor" name="valuationMethod" value={formData.valuationMethod} onChange={handleChange}>{valuationMethodOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>
        <div className="formRow"><label className="label">Settlement Rule</label><select className="select dbColor" name="settlementRule" value={formData.settlementRule} onChange={handleChange}><option value="">Select Settlement Rule</option>{settlementRuleOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>

        <div className="formRow"><label className="label">Settlement Cycle Days</label><input type="number" min="0" className="input dbColor" name="settlementCycleDays" value={formData.settlementCycleDays} onChange={handleChange} /></div>
        {errors.settlementCycleDays && <span className="error">{errors.settlementCycleDays}</span>}

        <div className="formRow"><label className="label">Related Party</label><input type="checkbox" className="checkbox" name="relatedParty" checked={formData.relatedParty} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Active</label><input type="checkbox" className="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Notes</label><textarea className="input dbColor" rows={3} name="notes" value={formData.notes} onChange={handleChange} /></div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingInstrument ? "Update Instrument" : "Save Instrument"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={closeForm} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={closeForm}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };