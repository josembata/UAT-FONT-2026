import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useAccountStatuses from "../../../hooks/investor_config/useAccountStatuses";
import type { AccountStatus, CreateAccountStatusDTO } from "../../../hooks/investor_config/useAccountStatuses";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: AccountStatus[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: AccountStatus) => void; onDelete: (id: number) => Promise<void>; onOpenCreate: () => void } }

export default function AccountStatusesForm() {
  const { statuses, loading, error, fetchStatuses, createStatus, updateStatus, deleteStatus } = useAccountStatuses();
  const formRoute = useRouteDrivenForm();
  const [editingStatus, setEditingStatus] = useState<AccountStatus | null>(null);
  useEffect(() => { fetchStatuses(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = statuses.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingStatus(matched);
  }, [formRoute.editId, statuses]);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteStatus(id); };
  const handleEdit = (item: AccountStatus) => { setEditingStatus(item); formRoute.openEdit(item.id); };
  const handleCloseForm = () => { setEditingStatus(null); formRoute.close(); };
  const handleOpenCreate = () => { setEditingStatus(null); formRoute.openCreate(); };
  return <div style={{ position: "relative" }}><Data params={{ rows: statuses, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onEdit: handleEdit, onDelete: handleDelete, onOpenCreate: handleOpenCreate }} /><Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} editingStatus={editingStatus} onCreate={createStatus} onUpdate={updateStatus} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => params.rows.filter((r) => [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase())), [params.rows, searchTerm]);
  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const columns: Column<AccountStatus>[] = [
    { key: 'statusCode', label: 'Code', sortable: true, width: '150px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'statusName', label: 'Name', sortable: true },
    { key: 'description', label: 'Description', sortable: true, render: (value) => value || '-' },
  ];

  return (
    <div className="p-0 inv-route-form-hidden">
      <TableContainer title="Account Statuses" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Statuses</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search account statuses..." /><CreateButton onClick={params.onOpenCreate}>New Status</CreateButton></>}>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No statuses found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { editingStatus: AccountStatus | null; onCreate: (data: CreateAccountStatusDTO) => Promise<AccountStatus>; onUpdate: (id: number, data: Partial<CreateAccountStatusDTO>) => Promise<AccountStatus> }
function Form({ params, editingStatus, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({ statusCode: "", statusName: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingStatus) {
      setFormData({ statusCode: editingStatus.statusCode || "", statusName: editingStatus.statusName || "", description: editingStatus.description || "" });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ statusCode: "", statusName: "", description: "" });
      setErrors({});
    }
  }, [editingStatus, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/ACCT_STATUS"); setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.statusCode.trim()) v.statusCode = "Code required";
    if (!formData.statusName.trim()) v.statusName = "Name required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      if (editingStatus) {
        await onUpdate(editingStatus.id, { statusCode: formData.statusCode, statusName: formData.statusName, description: formData.description || undefined });
      } else {
        await onCreate({ statusCode: formData.statusCode, statusName: formData.statusName, description: formData.description || undefined });
      }
      setFormData({ statusCode: "", statusName: "", description: "" });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingStatus ? "Failed to update status" : "Failed to save status" });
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
            <div>
              <div className="inv-modal-title">{editingStatus ? "Edit Account Status" : "New Account Status"}</div>
              <div className="inv-modal-subtitle">Define the lifecycle state used by account records.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Status Profile</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <FormField label="Status Code" req error={errors.statusCode}>
                <div className="inv-code-wrap">
                  <input name="statusCode" value={formData.statusCode} onChange={handleChange} className={`inv-input${errors.statusCode ? " inv-input-error" : ""}`} placeholder="e.g. ACTIVE" disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
              </FormField>
              <FormField label="Status Name" req error={errors.statusName}>
                <input name="statusName" value={formData.statusName} onChange={handleChange} className={`inv-input${errors.statusName ? " inv-input-error" : ""}`} placeholder="Enter status name" disabled={isSubmitting} />
              </FormField>
              <div className="inv-form-col-span-2">
                <FormField label="Description">
                  <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Describe when this account status should be used..." rows={4} disabled={isSubmitting} />
                </FormField>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingStatus ? "Updating..." : "Creating...") : (editingStatus ? "Update Status" : "Create Status")}
          </button>
        </div>
      </div>
    </div>
  );
}
