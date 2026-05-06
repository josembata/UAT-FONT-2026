import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import usePaymentMethods from "../../../hooks/transactions/usePaymentMethods";
import type { PaymentMethod, CreatePaymentMethodDTO } from "../../../hooks/transactions/usePaymentMethods";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Badge, StatsPill, type Column } from "../shared/DataTable";
import { CreateButton } from "../shared/CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: PaymentMethod[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    onEdit: (item: PaymentMethod) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

const emptyForm = { methodCode: "", methodName: "", description: "", isActive: true, requiresReference: false };

export default function PaymentMethodsForm() {
  const { paymentMethods, loading, fetchPaymentMethods, createPaymentMethod, updatePaymentMethod, deletePaymentMethod } = usePaymentMethods();
  const formRoute = useRouteDrivenForm();
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);

  useEffect(() => { fetchPaymentMethods(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedMethod = paymentMethods.find((item) => String(item.id) === formRoute.editId);
    if (matchedMethod) setEditingMethod(matchedMethod);
  }, [formRoute.editId, paymentMethods]);

  const handleEdit = (item: PaymentMethod) => { setEditingMethod(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingMethod(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this method?")) await deletePaymentMethod(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: paymentMethods, loading, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleFormVisibility }} onCreate={createPaymentMethod} onUpdate={updatePaymentMethod} editingMethod={editingMethod} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const filtered = params.rows.filter((row) => [row.methodCode, row.methodName, row.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));

  const columns: Column<PaymentMethod>[] = [
    { key: "methodCode", label: "Code", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    { key: "methodName", label: "Method Name", sortable: true },
    { key: "description", label: "Description", sortable: true, render: (value) => value || "-" },
    { key: "requiresReference", label: "Reference", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Required" : "Optional"}</Badge> },
    { key: "isActive", label: "Status", sortable: true, render: (value) => <Badge variant={value ? "success" : "default"}>{value ? "Active" : "Inactive"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Payment Methods"
        subtitle="Cash rails and settlement channels used across transaction workflows."
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} methods in scope</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search payment methods..." /><CreateButton onClick={() => params.setForm(true)}>New Method</CreateButton></>}
      >
        <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No payment methods found" />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreatePaymentMethodDTO) => Promise<PaymentMethod>;
  onUpdate: (id: number, data: CreatePaymentMethodDTO) => Promise<PaymentMethod>;
  editingMethod: PaymentMethod | null;
}

function Form({ params, onCreate, onUpdate, editingMethod }: FormExtendedProps) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingMethod) {
      setFormData({
        methodCode: editingMethod.methodCode || "",
        methodName: editingMethod.methodName || "",
        description: editingMethod.description || "",
        isActive: editingMethod.isActive,
        requiresReference: editingMethod.requiresReference,
      });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingMethod, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/PAY_METHOD");
      setFormData((prev) => ({ ...prev, methodCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, methodCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.methodCode.trim()) nextErrors.methodCode = "Code required";
    if (!formData.methodName.trim()) nextErrors.methodName = "Name required";
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }
    setIsSubmitting(true);
    try {
      const payload = { ...formData, methodCode: formData.methodCode.trim().toUpperCase(), methodName: formData.methodName.trim(), description: formData.description || undefined };
      if (editingMethod) await onUpdate(editingMethod.id, payload);
      else await onCreate(payload);
      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save method" });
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
                <path d="M3 7h18" /><path d="M6 12h12" /><path d="M10 17h4" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingMethod ? "Edit Payment Method" : "New Payment Method"}</div>
              <div className="inv-modal-subtitle">{editingMethod ? `Updating ${editingMethod.methodCode}` : "Configure how transaction cash can be received or paid"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Method Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <F label="Method Code" req error={errors.methodCode}>
                  <div className="inv-code-wrap">
                    <input className={`inv-input${errors.methodCode ? " inv-input-error" : ""}`} name="methodCode" value={formData.methodCode} onChange={handleChange} />
                    <button className="inv-btn-generate" type="button" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "..." : "Generate"}</button>
                  </div>
                </F>
              </div>
              <div className="inv-form-col-span-2">
                <F label="Method Name" req error={errors.methodName}>
                  <input className={`inv-input${errors.methodName ? " inv-input-error" : ""}`} name="methodName" value={formData.methodName} onChange={handleChange} />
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
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Behavior</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label"><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} />Active method</label>
                  <label className="inv-checkbox-label" style={{ marginLeft: 24 }}><input name="requiresReference" type="checkbox" checked={formData.requiresReference} onChange={handleChange} />Requires reference</label>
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
            {isSubmitting ? "Saving..." : editingMethod ? "Update Method" : "Save Method"}
          </button>
        </div>
      </div>
    </div>
  );
}
