import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestorNominees from "../../../hooks/investor_management/useInvestorNominees";
import type { InvestorNominee, CreateInvestorNomineeDTO } from "../../../hooks/investor_management/useInvestorNominees";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorNominee[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorNominee) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorNomineesForm() {
  const { investorNominees, loading, error, fetchInvestorNominees, createInvestorNominee, updateInvestorNominee, deleteInvestorNominee } = useInvestorNominees();
  const { investors, fetchInvestors } = useInvestors();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingNominee, setEditingNominee] = useState<InvestorNominee | null>(null);

  useEffect(() => {
    fetchInvestorNominees();
    fetchInvestors();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedNominee = investorNominees.find((item) => String(item.id) === formRoute.editId);
    if (matchedNominee) setEditingNominee(matchedNominee);
  }, [formRoute.editId, investorNominees]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this nominee?")) {
      await deleteInvestorNominee(id);
    }
  };

  const handleEdit = (item: InvestorNominee) => {
    setEditingNominee(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingNominee(null);
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorNominees, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingNominee={editingNominee} onCreate={createInvestorNominee} onUpdate={updateInvestorNominee} investors={investors} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.fullName || "", r.relationship || "", r.phoneNumber || "", r.email || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: Column<InvestorNominee>[] = [
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorNominee["investor"]) => value?.displayName || "-" },
    { key: "fullName", label: "Nominee", sortable: true },
    { key: "relationship", label: "Relation", sortable: true, render: (value) => value || "-" },
    { key: "allocationPercent", label: "Allocation %", sortable: true, render: (value) => value ?? 0 },
    { key: "phoneNumber", label: "Phone", sortable: true, render: (value) => value || "-" },
    { key: "isMinor", label: "Minor", sortable: true, render: (value) => <Badge variant={value ? "warning" : "default"}>{value ? "Yes" : "No"}</Badge> },
  ];

  return <div className="p-0"><TableContainer title="Investor Nominees" subtitle="Portfolio Management" stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} Nominees</span></StatsPill>} actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search nominees..." /><CreateButton onClick={() => params.setForm(true)}>New Nominee</CreateButton></>}><DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor nominees found" /><Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} /></TableContainer></div>;
}

interface ExtendedFormProps extends FormProps { editingNominee: InvestorNominee | null; onCreate: (data: CreateInvestorNomineeDTO) => Promise<InvestorNominee>; onUpdate: (id: number, data: Partial<CreateInvestorNomineeDTO>) => Promise<InvestorNominee>; investors: any[] }
function Form({ params, editingNominee, onCreate, onUpdate, investors }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingNominee) {
      setFormData({
        investorId: editingNominee.investor?.id ? String(editingNominee.investor.id) : "",
        fullName: editingNominee.fullName || "",
        relationship: editingNominee.relationship || "",
        allocationPercent: String(editingNominee.allocationPercent ?? ""),
        phoneNumber: editingNominee.phoneNumber || "",
        email: editingNominee.email || "",
        isMinor: !!editingNominee.isMinor,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingNominee, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.fullName.trim()) v.fullName = "Nominee name required";
    if (!formData.allocationPercent || Number(formData.allocationPercent) <= 0) v.allocationPercent = "Allocation must be greater than 0";
    if (formData.allocationPercent && Number(formData.allocationPercent) > 100) v.allocationPercent = "Allocation cannot exceed 100";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, fullName: formData.fullName, relationship: formData.relationship || undefined, allocationPercent: formData.allocationPercent ? Number(formData.allocationPercent) : undefined, phoneNumber: formData.phoneNumber || undefined, email: formData.email || undefined, isMinor: formData.isMinor };

      if (editingNominee) {
        await onUpdate(editingNominee.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false }); setErrors({}); setFriendlyError(null); params.setForm(false);
    } catch (error) { markApiErrorHandled(error); const parsed = formatApiError(error, editingNominee ? "Failed to update nominee." : "Failed to save nominee."); setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message }); setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details }); } finally { setIsSubmitting(false); }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingNominee ? "Edit Nominee" : "New Nominee"}</div>
              <div className="inv-modal-subtitle">{editingNominee ? `Updating ${editingNominee.fullName}` : "Capture beneficiary details and allocation"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Nominee Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Nominee Name" req error={errors.fullName}>
                <input className={`inv-input${errors.fullName ? " inv-input-error" : ""}`} name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Enter full name" />
              </F>
              <F label="Relation">
                <input className="inv-input" name="relationship" value={formData.relationship} onChange={handleChange} />
              </F>
              <F label="Allocation %" error={errors.allocationPercent}>
                <input type="number" min="0" max="100" step="0.01" className={`inv-input${errors.allocationPercent ? " inv-input-error" : ""}`} name="allocationPercent" value={formData.allocationPercent} onChange={handleChange} />
              </F>
              <F label="Phone">
                <input className="inv-input" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
              </F>
              <F label="Email">
                <input className="inv-input" name="email" type="email" value={formData.email} onChange={handleChange} />
              </F>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Record Status</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label">
                    <input type="checkbox" name="isMinor" checked={formData.isMinor} onChange={handleChange} />
                    Minor beneficiary
                  </label>
                </div>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingNominee ? "Updating..." : "Saving...") : (editingNominee ? "Update Nominee" : "Save Nominee")}
          </button>
        </div>
      </div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
