import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useDocumentTypes from "../../../hooks/investor_config/useDocumentTypes";
import type { DocumentType, CreateDocumentTypeDTO } from "../../../hooks/investor_config/useDocumentTypes";
import { api } from "../../../../../config/api";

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
  const [sortField, setSortField] = useState<keyof DocumentType>("documentName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof DocumentType }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => {
    const text = [r.documentCode, r.documentName, r.appliesTo].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFilter = params.filterAppliesTo === "all" || r.appliesTo === params.filterAppliesTo;
    return matchesSearch && matchesFilter;
  });
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  const appliesToOptions = Array.from(new Set(params.rows.map((r) => r.appliesTo)));
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Document Types</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Types</span></span></h2><div className="top-sub-container-right"><button type="button" onClick={params.onOpenCreate} className="submit-btn">New Document Type</button><div className="table-search"><input type="text" placeholder="Search document types..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}><select className="select dbColor" value={params.filterAppliesTo} onChange={(e) => params.setFilterAppliesTo(e.target.value)}><option value="all">All Applies To</option>{appliesToOptions.map((v) => <option key={v} value={v}>{v}</option>)}</select></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("documentCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="documentCode" /></th><th onClick={() => { setSortField("documentName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="documentName" /></th><th onClick={() => { setSortField("appliesTo"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Applies To <SortIcon field="appliesTo" /></th><th onClick={() => { setSortField("isMandatory"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Mandatory <SortIcon field="isMandatory" /></th><th onClick={() => { setSortField("isActive"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Status <SortIcon field="isActive" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.documentCode}</strong></td><td>{row.documentName}</td><td>{row.appliesTo}</td><td>{row.isMandatory ? "Yes" : "No"}</td><td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={6} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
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
