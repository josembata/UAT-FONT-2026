import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useRiskCategories from "../../../hooks/investor_config/useRiskCategories";
import type { RiskCategory, CreateRiskCategoryDTO } from "../../../hooks/investor_config/useRiskCategories";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: RiskCategory[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: RiskCategory) => void } }

export default function RiskCategoriesForm() {
  const { riskCategories, loading, error, fetchRiskCategories, createRiskCategory, deleteRiskCategory, updateRiskCategory } = useRiskCategories();
  const [form, setForm] = useState(false);
  const [editingItem, setEditingItem] = useState<RiskCategory | null>(null);
  useEffect(() => { fetchRiskCategories(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this risk category?")) await deleteRiskCategory(id); };
  const handleEdit = (item: RiskCategory) => { setEditingItem(item); setForm(true); };
  const handleCloseForm = () => { setEditingItem(null); setForm(false); };
  return <div style={{ position: "relative" }}><Data params={{ rows: riskCategories, loading, error, form, setForm, onDelete: handleDelete, onEdit: handleEdit }} /><Form params={{ form, setForm }} onCreate={createRiskCategory} editingItem={editingItem} onUpdate={updateRiskCategory} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof RiskCategory>("riskName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof RiskCategory }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.riskCode, r.riskName, String(r.riskRank ?? ""), r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Risk Categories</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Categories</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search risk categories..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("riskCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="riskCode" /></th><th onClick={() => { setSortField("riskName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="riskName" /></th><th onClick={() => { setSortField("riskRank"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Rank <SortIcon field="riskRank" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.riskCode}</strong></td><td>{row.riskName}</td><td>{row.riskRank ?? "-"}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={5} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateRiskCategoryDTO) => Promise<RiskCategory>; editingItem?: RiskCategory | null; onUpdate?: (id: number, data: CreateRiskCategoryDTO) => Promise<RiskCategory>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ riskCode: "", riskName: "", riskRank: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => { if (editingItem) { setFormData({ riskCode: editingItem.riskCode, riskName: editingItem.riskName, riskRank: editingItem.riskRank ? String(editingItem.riskRank) : "", description: editingItem.description || "" }); } }, [editingItem]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/RISK_CAT"); setFormData((prev) => ({ ...prev, riskCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.riskCode.trim()) v.riskCode = "Code required"; if (!formData.riskName.trim()) v.riskName = "Name required"; if (formData.riskRank && Number(formData.riskRank) < 1) v.riskRank = "Must be positive"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { riskCode: formData.riskCode, riskName: formData.riskName, riskRank: formData.riskRank ? Number(formData.riskRank) : undefined, description: formData.description || undefined }; if (editingItem && onUpdate) { await onUpdate(editingItem.id, payload); } else { await onCreate(payload); } setFormData({ riskCode: "", riskName: "", riskRank: "", description: "" }); setErrors({}); params.setForm(false); onCloseForm?.(); } catch { setErrors({ submit: "Failed to save category" }); } finally { setIsSubmitting(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit Risk Category" : "Add Risk Category"}</h3><div className="formRow"><label className="label">Code *</label><input name="riskCode" value={formData.riskCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.riskCode && <span className="error">{errors.riskCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Name *</label><input name="riskName" value={formData.riskName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.riskName && <span className="error">{errors.riskName}</span>}</div><div className="formRow"><label className="label">Rank</label><input name="riskRank" type="number" min="1" value={formData.riskRank} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.riskRank && <span className="error">{errors.riskRank}</span>}</div><div className="formRow"><label className="label">Description</label><textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" rows={3} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Category" : "Save Category"}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onCloseForm?.(); }}><Overlay /></div></section>;
}

function Button({ params }: FormProps) { return <button onClick={() => params.setForm(true)} className="submit-btn">New Category</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
