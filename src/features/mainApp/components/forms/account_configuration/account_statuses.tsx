import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useAccountStatuses from "../../../hooks/investor_config/useAccountStatuses";
import type { AccountStatus, CreateAccountStatusDTO } from "../../../hooks/investor_config/useAccountStatuses";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: AccountStatus[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: AccountStatus) => void; onDelete: (id: number) => Promise<void>; onOpenCreate: () => void } }

export default function AccountStatusesForm() {
  const { statuses, loading, error, fetchStatuses, createStatus, updateStatus, deleteStatus } = useAccountStatuses();
  const [form, setForm] = useState(false);
  const [editingStatus, setEditingStatus] = useState<AccountStatus | null>(null);
  useEffect(() => { fetchStatuses(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteStatus(id); };
  const handleEdit = (item: AccountStatus) => { setEditingStatus(item); setForm(true); };
  const handleCloseForm = () => { setEditingStatus(null); setForm(false); };
  const handleOpenCreate = () => { setEditingStatus(null); setForm(true); };
  return <div style={{ position: "relative" }}><Data params={{ rows: statuses, loading, error, form, setForm, onEdit: handleEdit, onDelete: handleDelete, onOpenCreate: handleOpenCreate }} /><Form params={{ form, setForm: handleCloseForm }} editingStatus={editingStatus} onCreate={createStatus} onUpdate={updateStatus} /></div>;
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
    <div className="p-0">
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

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingStatus ? "Edit Account Status" : "Add Account Status"}</h3><div className="formRow"><label className="label">Status Code *</label><input name="statusCode" value={formData.statusCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusCode && <span className="error">{errors.statusCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Status Name *</label><input name="statusName" value={formData.statusName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusName && <span className="error">{errors.statusName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" rows={3} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingStatus ? "Updating..." : "Saving...") : (editingStatus ? "Update Status" : "Save Status")}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
