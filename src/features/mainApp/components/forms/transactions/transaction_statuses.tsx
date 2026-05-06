import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useTransactionStatuses from "../../../hooks/transactions/useTransactionStatuses";
import type { TransactionStatus, CreateTransactionStatusDTO } from "../../../hooks/transactions/useTransactionStatuses";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: TransactionStatus[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    onEdit: (item: TransactionStatus) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

const emptyForm = { statusCode: "", statusName: "", description: "", isFinal: false, isActive: true };

export default function TransactionStatusesForm() {
  const { transactionStatuses, loading, fetchTransactionStatuses, createTransactionStatus, updateTransactionStatus, deleteTransactionStatus } = useTransactionStatuses();
  const formRoute = useRouteDrivenForm();
  const [editingStatus, setEditingStatus] = useState<TransactionStatus | null>(null);

  useEffect(() => { fetchTransactionStatuses(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedStatus = transactionStatuses.find((item) => String(item.id) === formRoute.editId);
    if (matchedStatus) setEditingStatus(matchedStatus);
  }, [formRoute.editId, transactionStatuses]);

  const handleEdit = (item: TransactionStatus) => { setEditingStatus(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingStatus(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteTransactionStatus(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: transactionStatuses, loading, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleFormVisibility }} onCreate={createTransactionStatus} onUpdate={updateTransactionStatus} editingStatus={editingStatus} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const filtered = params.rows.filter((row) => [row.statusCode, row.statusName, row.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));

  const columns: Column<TransactionStatus>[] = [
    { key: "statusCode", label: "Code", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    { key: "statusName", label: "Status Name", sortable: true },
    { key: "description", label: "Description", sortable: true, render: (value) => value || "-" },
    { key: "isFinal", label: "Final", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Yes" : "No"}</Badge> },
    { key: "isActive", label: "Active", sortable: true, render: (value) => <Badge variant={value ? "success" : "default"}>{value ? "Active" : "Inactive"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Transaction Statuses"
        subtitle="Transactions Configuration"
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} statuses</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search transaction statuses..." /><CreateButton onClick={() => params.setForm(true)}>New Status</CreateButton></>}
      >
        <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No transaction statuses found" />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreateTransactionStatusDTO) => Promise<TransactionStatus>;
  onUpdate: (id: number, data: CreateTransactionStatusDTO) => Promise<TransactionStatus>;
  editingStatus: TransactionStatus | null;
}

function Form({ params, onCreate, onUpdate, editingStatus }: FormExtendedProps) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingStatus) {
      setFormData({
        statusCode: editingStatus.statusCode || "",
        statusName: editingStatus.statusName || "",
        description: editingStatus.description || "",
        isFinal: editingStatus.isFinal,
        isActive: editingStatus.isActive,
      });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingStatus, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/TXN_STATUS");
      setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, statusCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.statusCode.trim()) nextErrors.statusCode = "Code required";
    if (!formData.statusName.trim()) nextErrors.statusName = "Name required";
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }
    setIsSubmitting(true);
    try {
      const payload = { ...formData, statusCode: formData.statusCode.trim().toUpperCase(), statusName: formData.statusName.trim(), description: formData.description || undefined };
      if (editingStatus) await onUpdate(editingStatus.id, payload);
      else await onCreate(payload);
      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save status" });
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
                <circle cx="12" cy="12" r="9" /><path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingStatus ? "Edit Transaction Status" : "New Transaction Status"}</div>
              <div className="inv-modal-subtitle">{editingStatus ? `Updating ${editingStatus.statusCode}` : "Define lifecycle statuses used by transaction processing"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Status Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <F label="Status Code" req error={errors.statusCode}>
                  <div className="inv-code-wrap">
                    <input className={`inv-input${errors.statusCode ? " inv-input-error" : ""}`} name="statusCode" value={formData.statusCode} onChange={handleChange} />
                    <button className="inv-btn-generate" type="button" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "..." : "Generate"}</button>
                  </div>
                </F>
              </div>
              <div className="inv-form-col-span-2">
                <F label="Status Name" req error={errors.statusName}>
                  <input className={`inv-input${errors.statusName ? " inv-input-error" : ""}`} name="statusName" value={formData.statusName} onChange={handleChange} />
                </F>
              </div>
              <div className="inv-form-col-span-2">
                <F label="Description">
                  <textarea className="inv-textarea" name="description" value={formData.description} onChange={handleChange} rows={3} />
                </F>
              </div>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Workflow Flags</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label"><input name="isFinal" type="checkbox" checked={formData.isFinal} onChange={handleChange} />Final status</label>
                  <label className="inv-checkbox-label" style={{ marginLeft: 24 }}><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} />Active status</label>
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
            {isSubmitting ? "Saving..." : editingStatus ? "Update Status" : "Save Status"}
          </button>
        </div>
      </div>
    </div>
  );
}
