import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useIdentificationTypes from "../../../hooks/investor_config/useIdentificationTypes";
import type { IdentificationType, CreateIdentificationTypeDTO } from "../../../hooks/investor_config/useIdentificationTypes";
import { api } from "../../../../../config/api";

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
  const [sortField, setSortField] = useState<keyof IdentificationType>("idTypeName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof IdentificationType }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => {
    const text = [r.idTypeCode, r.idTypeName].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFilter = params.filterStatus === "all" || (params.filterStatus === "active" ? r.isActive : !r.isActive);
    return matchesSearch && matchesFilter;
  });
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  const activeCount = params.rows.filter((r) => r.isActive).length;
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Identification Types</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Types</span></span></h2><div className="top-sub-container-right"><button type="button" onClick={params.onOpenCreate} className="submit-btn">New Identification Type</button><div className="table-search"><input type="text" placeholder="Search identification types..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}><button onClick={() => params.setFilterStatus("all")} className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"}>All ({params.rows.length})</button><button onClick={() => params.setFilterStatus("active")} className={params.filterStatus === "active" ? "submit pbColor lColor1" : "submit"}>Active ({activeCount})</button><button onClick={() => params.setFilterStatus("inactive")} className={params.filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"}>Inactive ({params.rows.length - activeCount})</button></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("idTypeCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="idTypeCode" /></th><th onClick={() => { setSortField("idTypeName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="idTypeName" /></th><th onClick={() => { setSortField("isActive"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Status <SortIcon field="isActive" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.idTypeCode}</strong></td><td>{row.idTypeName}</td><td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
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
