import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestorContacts from "../../../hooks/investor_management/useInvestorContacts";
import type { InvestorContact, CreateInvestorContactDTO } from "../../../hooks/investor_management/useInvestorContacts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorContact[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorContact) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorContactsForm() {
  const { investorContacts, loading, error, fetchInvestorContacts, createInvestorContact, updateInvestorContact, deleteInvestorContact } = useInvestorContacts();
  const { investors, fetchInvestors } = useInvestors();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingContact, setEditingContact] = useState<InvestorContact | null>(null);

  useEffect(() => {
    fetchInvestorContacts();
    fetchInvestors();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedContact = investorContacts.find((item) => String(item.id) === formRoute.editId);
    if (matchedContact) setEditingContact(matchedContact);
  }, [formRoute.editId, investorContacts]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this contact?")) {
      await deleteInvestorContact(id);
    }
  };

  const handleEdit = (item: InvestorContact) => {
    setEditingContact(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingContact(null);
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorContacts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingContact={editingContact} onCreate={createInvestorContact} onUpdate={updateInvestorContact} investors={investors} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.contactName || "", r.designation || "", r.phoneNumber || "", r.email || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: Column<InvestorContact>[] = [
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorContact["investor"]) => value?.displayName || "-" },
    { key: "contactName", label: "Contact Name", sortable: true },
    { key: "designation", label: "Relation", sortable: true, render: (value) => value || "-" },
    { key: "phoneNumber", label: "Phone", sortable: true, render: (value) => value || "-" },
    { key: "email", label: "Email", sortable: true, render: (value) => value || "-" },
    { key: "isPrimary", label: "Primary", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Yes" : "No"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Investor Contacts"
        subtitle="Portfolio Management"
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} Contacts</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search contacts..." /><CreateButton onClick={() => params.setForm(true)}>New Contact</CreateButton></>}
      >
        <DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor contacts found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface ExtendedFormProps extends FormProps { editingContact: InvestorContact | null; onCreate: (data: CreateInvestorContactDTO) => Promise<InvestorContact>; onUpdate: (id: number, data: Partial<CreateInvestorContactDTO>) => Promise<InvestorContact>; investors: any[] }
function Form({ params, editingContact, onCreate, onUpdate, investors }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingContact) {
      setFormData({
        investorId: editingContact.investor?.id ? String(editingContact.investor.id) : "",
        contactName: editingContact.contactName || "",
        designation: editingContact.designation || "",
        phoneNumber: editingContact.phoneNumber || "",
        email: editingContact.email || "",
        isPrimary: !!editingContact.isPrimary,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingContact, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.contactName.trim()) v.contactName = "Contact name required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, contactName: formData.contactName, designation: formData.designation || undefined, phoneNumber: formData.phoneNumber || undefined, email: formData.email || undefined, isPrimary: formData.isPrimary };

      if (editingContact) {
        await onUpdate(editingContact.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false }); setErrors({}); setFriendlyError(null); params.setForm(false);
    } catch (error) { markApiErrorHandled(error); const parsed = formatApiError(error, editingContact ? "Failed to update contact." : "Failed to save contact."); setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message }); setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details }); } finally { setIsSubmitting(false); }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2Z" />
                <path d="M7 12h10" />
                <path d="M8 16h3" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingContact ? "Edit Contact" : "New Contact"}</div>
              <div className="inv-modal-subtitle">{editingContact ? `Updating ${editingContact.contactName}` : "Add an investor relationship contact"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Contact Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Contact Name" req error={errors.contactName}>
                <input className={`inv-input${errors.contactName ? " inv-input-error" : ""}`} name="contactName" value={formData.contactName} onChange={handleChange} placeholder="Enter full name" />
              </F>
              <F label="Relation">
                <input className="inv-input" name="designation" value={formData.designation} onChange={handleChange} placeholder="e.g. Spouse, Adviser" />
              </F>
              <F label="Phone">
                <input className="inv-input" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Email">
                  <input className="inv-input" name="email" type="email" value={formData.email} onChange={handleChange} />
                </F>
              </div>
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
                    <input type="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} />
                    Mark as primary contact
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
            {isSubmitting ? (editingContact ? "Updating..." : "Saving...") : (editingContact ? "Update Contact" : "Save Contact")}
          </button>
        </div>
      </div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
