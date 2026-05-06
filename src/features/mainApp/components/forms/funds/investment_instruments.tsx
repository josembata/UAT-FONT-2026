import { useEffect, useMemo, useState } from "react";
import { FaPenToSquare } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import { RiDeleteBin5Line } from "react-icons/ri";
import useInvestmentInstruments, { type InvestmentInstrument, type SaveInvestmentInstrumentDTO } from "../../../hooks/transactions/useInvestmentInstruments";
import useInvestmentAssetClasses, { type InvestmentAssetClass } from "../../../hooks/transactions/useInvestmentAssetClasses";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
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

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedInstrument = instruments.find((item) => String(item.id) === formRoute.editId);
    if (matchedInstrument) setEditingInstrument(matchedInstrument);
  }, [formRoute.editId, instruments]);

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
          formRoute.openCreate();
        }}
        onEdit={(instrument) => {
          setEditingInstrument(instrument);
          formRoute.openEdit(instrument.id);
        }}
        onDelete={(id) => void handleDelete(id)}
      />
      <InstrumentModal
        params={{ form: formRoute.isOpen, setForm: (isOpen) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingInstrument(null); } }}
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
  const filteredRows = useMemo(() => rows.filter((row) => {
    const assetClassLabel = assetClassNameByCode[row.assetClass] || row.assetClass;
    const haystack = [row.instrumentCode, row.instrumentName, row.assetClass, assetClassLabel, row.issuerName || "", row.marketName || "", row.shariahStatus, row.riskBucket || "", row.valuationMethod].join(" ").toLowerCase();
    const matchesSearch = haystack.includes(searchTerm.toLowerCase());
    const matchesAssetClass = assetClassFilter === "all" || row.assetClass === assetClassFilter;
    return matchesSearch && matchesAssetClass;
  }), [rows, searchTerm, assetClassFilter, assetClassNameByCode]);
  const columns: Column<InvestmentInstrument>[] = [
    { key: "instrumentCode", label: "Code", sortable: true, width: "140px", render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    {
      key: "instrumentName",
      label: "Instrument",
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-semibold text-[var(--color-ink-950)]">{value}</div>
          <div className="mt-1 text-xs text-[var(--color-slate-500)]">
            {(row.couponRate != null ? `Coupon ${row.couponRate}%` : row.yieldRate != null ? `Yield ${row.yieldRate}%` : "No coupon/yield")}
            {row.maturityDate ? ` | Matures ${row.maturityDate}` : ""}
          </div>
        </div>
      ),
    },
    { key: "assetClass", label: "Asset Class", sortable: true, render: (value) => assetClassNameByCode[String(value)] || value },
    { key: "issuerName", label: "Issuer", sortable: true, render: (value) => value || "-" },
    { key: "marketName", label: "Market", render: (value) => value || "-" },
    { key: "shariahStatus", label: "Shariah", sortable: true, render: (value) => <Badge variant={value === "COMPLIANT" ? "success" : value === "NON_COMPLIANT" ? "danger" : "warning"}>{String(value)}</Badge> },
    { key: "relatedParty", label: "Related Party", sortable: true, render: (value) => <Badge variant={value ? "warning" : "info"}>{value ? "Tagged" : "Independent"}</Badge> },
    { key: "valuationMethod", label: "Valuation", sortable: true },
    { key: "isActive", label: "Status", sortable: true, render: (value) => <Badge variant={value ? "success" : "danger"}>{value ? "Active" : "Inactive"}</Badge> },
    {
      key: "id",
      label: "Actions",
      width: "120px",
      align: "right",
      render: (_, row) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="rounded-[14px] bg-[linear-gradient(135deg,#0d3b66,#1f7a8c)] p-2.5 text-white shadow-[0_8px_18px_rgba(13,59,102,0.14)] transition-all hover:-translate-y-0.5"
            title="Edit"
            onClick={() => onEdit(row)}
          >
            <FaPenToSquare />
          </button>
          <button
            type="button"
            className="rounded-[14px] bg-[linear-gradient(135deg,#8f2d56,#c73e1d)] p-2.5 text-white shadow-[0_8px_18px_rgba(143,45,86,0.13)] transition-all hover:-translate-y-0.5"
            title="Delete"
            onClick={() => onDelete(row.id)}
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
        title="Investment Instrument Master"
        subtitle="Security Catalog"
        stats={
          <StatsPill>
            <ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" />
            <span className="text-sm font-semibold">{filteredRows.length} of {rows.length} Instruments</span>
          </StatsPill>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search instruments..." />
            <CreateButton onClick={onCreate}>New Instrument</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex flex-wrap gap-3">
          <select className="select dbColor min-w-[240px]" value={assetClassFilter} onChange={(event) => setAssetClassFilter(event.target.value)}>
            <option value="all">All Asset Classes</option>
            {assetClasses.map((option) => <option key={option.id} value={option.assetClassCode}>{option.assetClassName}</option>)}
          </select>
          {assetClassesLoading && <span className="self-center text-sm text-[var(--color-slate-500)]">Loading asset classes...</span>}
        </div>
        {error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{error}</div>}
        <DataTable data={filteredRows} columns={columns} rowKey="id" loading={loading} emptyMessage="No investment instruments found" />
      </TableContainer>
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

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19h16" />
                <path d="M4 15l4-4 4 3 6-8" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingInstrument ? "Edit Investment Instrument" : "New Investment Instrument"}</div>
              <div className="inv-modal-subtitle">{editingInstrument ? `Updating ${editingInstrument.instrumentCode}` : "Capture investment instrument identity and pricing rules"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={closeForm}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Identity</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Instrument Code" req error={errors.instrumentCode}><input className={`inv-input${errors.instrumentCode ? " inv-input-error" : ""}`} name="instrumentCode" value={formData.instrumentCode} onChange={handleChange} /></F>
              <F label="Instrument Name" req error={errors.instrumentName}><input className={`inv-input${errors.instrumentName ? " inv-input-error" : ""}`} name="instrumentName" value={formData.instrumentName} onChange={handleChange} /></F>
              <F label="Asset Class" req error={assetClasses.length === 0 ? "Create an active investment asset class before saving instruments" : undefined}>
                <select className="inv-select" name="assetClass" value={formData.assetClass} onChange={handleChange} disabled={assetClasses.length === 0}>
                  <option value="">Select asset class...</option>
                  {assetClasses.map((option) => <option key={option.id} value={option.assetClassCode}>{option.assetClassName}</option>)}
                </select>
              </F>
              <F label="Issuer"><input className="inv-input" name="issuerName" value={formData.issuerName} onChange={handleChange} /></F>
              <F label="Maturity Date"><input type="date" className="inv-input" name="maturityDate" value={formData.maturityDate} onChange={handleChange} /></F>
              <F label="Market"><input className="inv-input" name="marketName" value={formData.marketName} onChange={handleChange} /></F>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Pricing & Risk</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Coupon %"><input type="number" min="0" step="0.0001" className="inv-input" name="couponRate" value={formData.couponRate} onChange={handleChange} /></F>
              <F label="Yield %"><input type="number" min="0" step="0.0001" className="inv-input" name="yieldRate" value={formData.yieldRate} onChange={handleChange} /></F>
              <F label="Shariah Status" req><select className="inv-select" name="shariahStatus" value={formData.shariahStatus} onChange={handleChange}>{shariahStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></F>
              <F label="Risk Bucket"><select className="inv-select" name="riskBucket" value={formData.riskBucket} onChange={handleChange}><option value="">Select risk bucket...</option>{riskBucketOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></F>
              <F label="Valuation Method" req><select className="inv-select" name="valuationMethod" value={formData.valuationMethod} onChange={handleChange}>{valuationMethodOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></F>
              <F label="Settlement Rule"><select className="inv-select" name="settlementRule" value={formData.settlementRule} onChange={handleChange}><option value="">Select settlement rule...</option>{settlementRuleOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></F>
              <F label="Settlement Cycle Days" error={errors.settlementCycleDays}><input type="number" min="0" className={`inv-input${errors.settlementCycleDays ? " inv-input-error" : ""}`} name="settlementCycleDays" value={formData.settlementCycleDays} onChange={handleChange} /></F>
            </div>
            <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)", marginTop: 12 }}>
              <label className="inv-checkbox-label"><input type="checkbox" name="relatedParty" checked={formData.relatedParty} onChange={handleChange} />Related Party</label>
              <label className="inv-checkbox-label" style={{ marginLeft: 24 }}><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />Active</label>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Notes</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <F label="Notes"><textarea className="inv-textarea" rows={3} name="notes" value={formData.notes} onChange={handleChange} /></F>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={closeForm} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : editingInstrument ? "Update Instrument" : "Save Instrument"}
          </button>
        </div>
      </div>
    </div>
  );
}
