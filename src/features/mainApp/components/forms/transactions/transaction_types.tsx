import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useTransactionTypes from "../../../hooks/transactions/useTransactionTypes";
import type { TransactionType, CreateTransactionTypeDTO } from "../../../hooks/transactions/useTransactionTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: TransactionType[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    onEdit: (item: TransactionType) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

const emptyForm = { typeCode: "", typeName: "", description: "", isActive: true };

export default function TransactionTypesForm() {
  const { transactionTypes, loading, fetchTransactionTypes, createTransactionType, updateTransactionType, deleteTransactionType } = useTransactionTypes();
  const formRoute = useRouteDrivenForm();
  const [editingType, setEditingType] = useState<TransactionType | null>(null);

  useEffect(() => { fetchTransactionTypes(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedType = transactionTypes.find((item) => String(item.id) === formRoute.editId);
    if (matchedType) setEditingType(matchedType);
  }, [formRoute.editId, transactionTypes]);

  const handleEdit = (item: TransactionType) => { setEditingType(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingType(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteTransactionType(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: transactionTypes, loading, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleFormVisibility }} onCreate={createTransactionType} onUpdate={updateTransactionType} editingType={editingType} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const filtered = params.rows.filter((row) => [row.typeCode, row.typeName, row.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));

  const columns: Column<TransactionType>[] = [
    { key: "typeCode", label: "Code", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    { key: "typeName", label: "Type Name", sortable: true },
    { key: "description", label: "Description", sortable: true, render: (value) => value || "-" },
    { key: "isActive", label: "Status", sortable: true, render: (value) => <Badge variant={value ? "success" : "default"}>{value ? "Active" : "Inactive"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Transaction Types"
        subtitle="Transactions Configuration"
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} types</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search transaction types..." /><CreateButton onClick={() => params.setForm(true)}>New Type</CreateButton></>}
      >
        <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No transaction types found" />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreateTransactionTypeDTO) => Promise<TransactionType>;
  onUpdate: (id: number, data: CreateTransactionTypeDTO) => Promise<TransactionType>;
  editingType: TransactionType | null;
}

function Form({ params, onCreate, onUpdate, editingType }: FormExtendedProps) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingType) {
      setFormData({
        typeCode: editingType.typeCode || "",
        typeName: editingType.typeName || "",
        description: editingType.description || "",
        isActive: editingType.isActive,
      });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingType, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/TXN_TYPE");
      setFormData((prev) => ({ ...prev, typeCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, typeCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.typeCode.trim()) nextErrors.typeCode = "Code required";
    if (!formData.typeName.trim()) nextErrors.typeName = "Name required";
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }
    setIsSubmitting(true);
    try {
      const payload = { ...formData, typeCode: formData.typeCode.trim().toUpperCase(), typeName: formData.typeName.trim(), description: formData.description || undefined };
      if (editingType) await onUpdate(editingType.id, payload);
      else await onCreate(payload);
      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save type" });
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
                <path d="M4 7h16" /><path d="M4 12h10" /><path d="M4 17h7" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingType ? "Edit Transaction Type" : "New Transaction Type"}</div>
              <div className="inv-modal-subtitle">{editingType ? `Updating ${editingType.typeCode}` : "Define a transaction classification used across workflows"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Type Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <F label="Type Code" req error={errors.typeCode}>
                  <div className="inv-code-wrap">
                    <input className={`inv-input${errors.typeCode ? " inv-input-error" : ""}`} name="typeCode" value={formData.typeCode} onChange={handleChange} />
                    <button className="inv-btn-generate" type="button" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "..." : "Generate"}</button>
                  </div>
                </F>
              </div>
              <div className="inv-form-col-span-2">
                <F label="Type Name" req error={errors.typeName}>
                  <input className={`inv-input${errors.typeName ? " inv-input-error" : ""}`} name="typeName" value={formData.typeName} onChange={handleChange} />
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
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Record Status</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label"><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} />Active type</label>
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
            {isSubmitting ? "Saving..." : editingType ? "Update Type" : "Save Type"}
          </button>
        </div>
      </div>
    </div>
  );
}
