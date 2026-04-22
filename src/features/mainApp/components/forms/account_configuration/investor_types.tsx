import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useInvestorTypes from "../../../hooks/investor_config/useInvestorTypes";
import type { InvestorType, CreateInvestorTypeDTO } from "../../../hooks/investor_config/useInvestorTypes";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: InvestorType) => void; filterStatus: string; setFilterStatus: (v: string) => void } }

export default function InvestorTypesForm() {
  const { investorTypes, loading, error, fetchInvestorTypes, createInvestorType, deleteInvestorType, updateInvestorType } = useInvestorTypes();
  const [form, setForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [editingItem, setEditingItem] = useState<InvestorType | null>(null);
  useEffect(() => { fetchInvestorTypes(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteInvestorType(id); };
  const handleEdit = (item: InvestorType) => { setEditingItem(item); setForm(true); };
  const handleCloseForm = () => { setEditingItem(null); setForm(false); };
  return <div style={{ position: "relative" }}><Data params={{ rows: investorTypes, loading, error, form, setForm, onDelete: handleDelete, onEdit: handleEdit, filterStatus, setFilterStatus }} /><Form params={{ form, setForm }} onCreate={createInvestorType} editingItem={editingItem} onUpdate={updateInvestorType} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorType>("investorTypeName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorType }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => {
    const text = [r.investorTypeCode, r.investorTypeName].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFilter = params.filterStatus === "all" || (params.filterStatus === "active" ? r.isActive : !r.isActive);
    return matchesSearch && matchesFilter;
  });
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  const activeCount = params.rows.filter((r) => r.isActive).length;
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investor Types</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Types</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search investor types..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}><button onClick={() => params.setFilterStatus("all")} className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"}>All ({params.rows.length})</button><button onClick={() => params.setFilterStatus("active")} className={params.filterStatus === "active" ? "submit pbColor lColor1" : "submit"}>Active ({activeCount})</button><button onClick={() => params.setFilterStatus("inactive")} className={params.filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"}>Inactive ({params.rows.length - activeCount})</button></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("investorTypeCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="investorTypeCode" /></th><th onClick={() => { setSortField("investorTypeName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="investorTypeName" /></th><th onClick={() => { setSortField("isActive"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Status <SortIcon field="isActive" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.investorTypeCode}</strong></td><td>{row.investorTypeName}</td><td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateInvestorTypeDTO) => Promise<InvestorType>; editingItem?: InvestorType | null; onUpdate?: (id: number, data: CreateInvestorTypeDTO) => Promise<InvestorType>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ investorTypeCode: "", investorTypeName: "", isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => { if (editingItem) { setFormData({ investorTypeCode: editingItem.investorTypeCode, investorTypeName: editingItem.investorTypeName, isActive: editingItem.isActive }); } }, [editingItem]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { const { name, value, type, checked } = e.target; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.investorTypeCode.trim()) v.investorTypeCode = "Code required"; if (!formData.investorTypeName.trim()) v.investorTypeName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingItem && onUpdate) { await onUpdate(editingItem.id, formData); } else { await onCreate(formData); } setFormData({ investorTypeCode: "", investorTypeName: "", isActive: true }); setErrors({}); params.setForm(false); onCloseForm?.();} catch { setErrors({ submit: "Failed to save type" }); } finally { setIsSubmitting(false); } };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/INVESTOR_TYPE"); setFormData((prev) => ({ ...prev, investorTypeCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit Investor Type" : "Add Investor Type"}</h3><div className="formRow"><label className="label">Code *</label><input name="investorTypeCode" value={formData.investorTypeCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.investorTypeCode && <span className="error">{errors.investorTypeCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Name *</label><input name="investorTypeName" value={formData.investorTypeName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.investorTypeName && <span className="error">{errors.investorTypeName}</span>}</div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Type" : "Save Type"}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onCloseForm?.(); }}><Overlay /></div></section>;
}

function Button({ params }: FormProps) { return <button onClick={() => params.setForm(true)} className="submit-btn">New Type</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
