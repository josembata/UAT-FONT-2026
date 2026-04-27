import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useIdentificationTypes from "../../../hooks/investor_config/useIdentificationTypes";
import type { IdentificationType, CreateIdentificationTypeDTO } from "../../../hooks/investor_config/useIdentificationTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: IdentificationType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: IdentificationType) => void; onDelete: (id: number) => Promise<void>; filterStatus: string; setFilterStatus: (v: string) => void; onOpenCreate: () => void } }

export default function IdentificationTypesForm() {
  const { identificationTypes, loading, error, fetchIdentificationTypes, createIdentificationType, updateIdentificationType, deleteIdentificationType } = useIdentificationTypes();
  const [form, setForm] = useState(false);
  const [editingIdType, setEditingIdType] = useState<IdentificationType | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  useEffect(() => { fetchIdentificationTypes(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteIdentificationType(id); };
  const handleEdit = (item: IdentificationType) => { setEditingIdType(item); setForm(true); };
  const handleCloseForm = () => { setEditingIdType(null); setForm(false); };
  const handleOpenCreate = () => { setEditingIdType(null); setForm(true); };
  return <div style={{ position: "relative" }}><Data params={{ rows: identificationTypes, loading, error, form, setForm, onEdit: handleEdit, onDelete: handleDelete, filterStatus, setFilterStatus, onOpenCreate: handleOpenCreate }} /><Form params={{ form, setForm: handleCloseForm }} editingIdType={editingIdType} onCreate={createIdentificationType} onUpdate={updateIdentificationType} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => {
      const text = [r.idTypeCode, r.idTypeName].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFilter = params.filterStatus === "all" || (params.filterStatus === "active" ? r.isActive : !r.isActive);
      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, params.filterStatus]);

  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const activeCount = params.rows.filter((r) => r.isActive).length;

  const columns: Column<IdentificationType>[] = [
    { key: 'idTypeCode', label: 'Code', sortable: true, width: '150px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'idTypeName', label: 'Name', sortable: true },
    { key: 'isActive', label: 'Status', sortable: true, render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];
  return (
    <div className="p-0">
      <TableContainer title="Identification Types" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Types</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search identification types..." /><CreateButton onClick={params.onOpenCreate}>New Identification Type</CreateButton></>}>
        <div className="mb-4 flex gap-2">
          <button onClick={() => params.setFilterStatus("all")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "all" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>All ({params.rows.length})</button>
          <button onClick={() => params.setFilterStatus("active")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "active" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Active ({activeCount})</button>
          <button onClick={() => params.setFilterStatus("inactive")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "inactive" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Inactive ({params.rows.length - activeCount})</button>
        </div>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No types found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { editingIdType: IdentificationType | null; onCreate: (data: CreateIdentificationTypeDTO) => Promise<IdentificationType>; onUpdate: (id: number, data: Partial<CreateIdentificationTypeDTO>) => Promise<IdentificationType> }
function Form({ params, editingIdType, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({ idTypeCode: "", idTypeName: "", isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => {
    if (editingIdType) {
      setFormData({ idTypeCode: editingIdType.idTypeCode || "", idTypeName: editingIdType.idTypeName || "", isActive: !!editingIdType.isActive });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ idTypeCode: "", idTypeName: "", isActive: true });
      setErrors({});
    }
  }, [editingIdType, params.form]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { const { name, value, type, checked } = e.target; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/ID_TYPE"); setFormData((prev) => ({ ...prev, idTypeCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.idTypeCode.trim()) v.idTypeCode = "Code required"; if (!formData.idTypeName.trim()) v.idTypeName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingIdType) { await onUpdate(editingIdType.id, formData); } else { await onCreate(formData); } setFormData({ idTypeCode: "", idTypeName: "", isActive: true }); setErrors({}); params.setForm(false); } catch { setErrors({ submit: editingIdType ? "Failed to update type" : "Failed to save type" }); } finally { setIsSubmitting(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingIdType ? "Edit Identification Type" : "Add Identification Type"}</h3><div className="formRow"><label className="label">Code *</label><input name="idTypeCode" value={formData.idTypeCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.idTypeCode && <span className="error">{errors.idTypeCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Name *</label><input name="idTypeName" value={formData.idTypeName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.idTypeName && <span className="error">{errors.idTypeName}</span>}</div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingIdType ? "Updating..." : "Saving...") : (editingIdType ? "Update Type" : "Save Type")}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
