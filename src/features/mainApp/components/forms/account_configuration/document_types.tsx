import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useDocumentTypes from "../../../hooks/investor_config/useDocumentTypes";
import type { DocumentType, CreateDocumentTypeDTO } from "../../../hooks/investor_config/useDocumentTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: DocumentType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: DocumentType) => void; onDelete: (id: number) => Promise<void>; filterAppliesTo: string; setFilterAppliesTo: (v: string) => void; onOpenCreate: () => void } }

export default function DocumentTypesForm() {
  const { documentTypes, loading, error, fetchDocumentTypes, createDocumentType, updateDocumentType, deleteDocumentType } = useDocumentTypes();
  const [form, setForm] = useState(false);
  const [editingDocType, setEditingDocType] = useState<DocumentType | null>(null);
  const [filterAppliesTo, setFilterAppliesTo] = useState("all");
  useEffect(() => { fetchDocumentTypes(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this document type?")) await deleteDocumentType(id); };
  const handleEdit = (item: DocumentType) => { setEditingDocType(item); setForm(true); };
  const handleCloseForm = () => { setEditingDocType(null); setForm(false); };
  const handleOpenCreate = () => { setEditingDocType(null); setForm(true); };
  return <div style={{ position: "relative" }}><Data params={{ rows: documentTypes, loading, error, form, setForm, onEdit: handleEdit, onDelete: handleDelete, filterAppliesTo, setFilterAppliesTo, onOpenCreate: handleOpenCreate }} /><Form params={{ form, setForm: handleCloseForm }} editingDocType={editingDocType} onCreate={createDocumentType} onUpdate={updateDocumentType} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => {
      const text = [r.documentCode, r.documentName, r.appliesTo].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFilter = params.filterAppliesTo === "all" || r.appliesTo === params.filterAppliesTo;
      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, params.filterAppliesTo]);

  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const appliesToOptions = Array.from(new Set(params.rows.map((r) => r.appliesTo)));

  const columns: Column<DocumentType>[] = [
    { key: 'documentCode', label: 'Code', sortable: true, width: '120px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'documentName', label: 'Name', sortable: true },
    { key: 'appliesTo', label: 'Applies To', sortable: true, width: '150px' },
    { key: 'isMandatory', label: 'Mandatory', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'warning' : 'default'}>{value ? 'Yes' : 'No'}</Badge> },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];
  return (
    <div className="p-0">
      <TableContainer title="Document Types" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Types</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search document types..." /><CreateButton onClick={params.onOpenCreate}>New Document Type</CreateButton></>}>
        <div className="mb-4">
          <select className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500" value={params.filterAppliesTo} onChange={(e) => params.setFilterAppliesTo(e.target.value)}>
            <option value="all">All Applies To</option>
            {appliesToOptions.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No document types found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { editingDocType: DocumentType | null; onCreate: (data: CreateDocumentTypeDTO) => Promise<DocumentType>; onUpdate: (id: number, data: Partial<CreateDocumentTypeDTO>) => Promise<DocumentType> }
function Form({ params, editingDocType, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingDocType) {
      setFormData({ documentCode: editingDocType.documentCode || "", documentName: editingDocType.documentName || "", appliesTo: editingDocType.appliesTo || "", isMandatory: !!editingDocType.isMandatory, isActive: !!editingDocType.isActive });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true });
      setErrors({});
    }
  }, [editingDocType, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/DOC_TYPE"); setFormData((prev) => ({ ...prev, documentCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.documentCode.trim()) v.documentCode = "Code required"; if (!formData.documentName.trim()) v.documentName = "Name required"; if (!formData.appliesTo.trim()) v.appliesTo = "Applies To required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingDocType) { await onUpdate(editingDocType.id, formData); } else { await onCreate(formData); } setFormData({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true }); setErrors({}); params.setForm(false);} catch { setErrors({ submit: editingDocType ? "Failed to update type" : "Failed to save type" }); } finally { setIsSubmitting(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingDocType ? "Edit Document Type" : "Add Document Type"}</h3><div className="formRow"><label className="label">Code *</label><input name="documentCode" value={formData.documentCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.documentCode && <span className="error">{errors.documentCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Name *</label><input name="documentName" value={formData.documentName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.documentName && <span className="error">{errors.documentName}</span>}</div><div className="formRow"><label className="label">Applies To *</label><select name="appliesTo" value={formData.appliesTo} onChange={handleChange} className="select dbColor"><option value="">Select...</option><option value="Individual">Individual</option><option value="Company">Company</option><option value="Both">Both</option></select></div><div style={{ width: "100%", display: "flex" }}>{errors.appliesTo && <span className="error">{errors.appliesTo}</span>}</div><div className="formRow"><label className="label">Mandatory</label><input name="isMandatory" type="checkbox" checked={formData.isMandatory} onChange={handleChange} className="checkbox" /></div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingDocType ? "Updating..." : "Saving...") : (editingDocType ? "Update Type" : "Save Type")}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
