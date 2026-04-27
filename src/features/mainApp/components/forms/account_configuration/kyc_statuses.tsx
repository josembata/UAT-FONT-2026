import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useKycStatuses from "../../../hooks/investor_config/useKycStatuses";
import type { KycStatus, CreateKycStatusDTO } from "../../../hooks/investor_config/useKycStatuses";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: KycStatus[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: KycStatus) => void } }

export default function KycStatusesForm() {
  const { kycStatuses, loading, error, fetchKycStatuses, createKycStatus, deleteKycStatus, updateKycStatus } = useKycStatuses();
  const [form, setForm] = useState(false);
  const [editingItem, setEditingItem] = useState<KycStatus | null>(null);
  useEffect(() => { fetchKycStatuses(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteKycStatus(id); };
  const handleEdit = (item: KycStatus) => { setEditingItem(item); setForm(true); };
  const handleCloseForm = () => { setEditingItem(null); setForm(false); };
  return <div style={{ position: "relative" }}><Data params={{ rows: kycStatuses, loading, error, form, setForm, onDelete: handleDelete, onEdit: handleEdit }} /><Form params={{ form, setForm }} onCreate={createKycStatus} editingItem={editingItem} onUpdate={updateKycStatus} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => params.rows.filter((r) => [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase())), [params.rows, searchTerm]);
  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const columns: Column<KycStatus>[] = [
    { key: 'statusCode', label: 'Code', sortable: true, width: '150px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'statusName', label: 'Name', sortable: true },
    { key: 'description', label: 'Description', sortable: true, render: (value) => value || '-' },
  ];

  return (
    <div className="p-0">
      <TableContainer title="KYC Statuses" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Statuses</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search KYC statuses..." /><CreateButton onClick={() => params.setForm(true)}>New Status</CreateButton></>}>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No statuses found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateKycStatusDTO) => Promise<KycStatus>; editingItem?: KycStatus | null; onUpdate?: (id: number, data: CreateKycStatusDTO) => Promise<KycStatus>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ statusCode: "", statusName: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => { if (editingItem) { setFormData({ statusCode: editingItem.statusCode, statusName: editingItem.statusName, description: editingItem.description || "" }); } }, [editingItem]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/KYC_STATUS"); setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.statusCode.trim()) v.statusCode = "Code required"; if (!formData.statusName.trim()) v.statusName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { statusCode: formData.statusCode, statusName: formData.statusName, description: formData.description || undefined }; if (editingItem && onUpdate) { await onUpdate(editingItem.id, payload); } else { await onCreate(payload); } setFormData({ statusCode: "", statusName: "", description: "" }); setErrors({}); params.setForm(false); onCloseForm?.();} catch { setErrors({ submit: "Failed to save status" }); } finally { setIsSubmitting(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit KYC Status" : "Add KYC Status"}</h3><div className="formRow"><label className="label">Status Code *</label><input name="statusCode" value={formData.statusCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusCode && <span className="error">{errors.statusCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Status Name *</label><input name="statusName" value={formData.statusName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusName && <span className="error">{errors.statusName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" rows={3} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Status" : "Save Status"}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onCloseForm?.(); }}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
