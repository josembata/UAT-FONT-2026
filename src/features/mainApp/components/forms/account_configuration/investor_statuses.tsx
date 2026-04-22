import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useInvestorStatuses from "../../../hooks/investor_config/useInvestorStatuses";
import type { InvestorStatus, CreateInvestorStatusDTO } from "../../../hooks/investor_config/useInvestorStatuses";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorStatus[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: InvestorStatus) => void } }

export default function InvestorStatusesForm() {
  const { investorStatuses, loading, error, fetchInvestorStatuses, createInvestorStatus, deleteInvestorStatus, updateInvestorStatus } = useInvestorStatuses();
  const [form, setForm] = useState(false);
  const [editingItem, setEditingItem] = useState<InvestorStatus | null>(null);
  useEffect(() => { fetchInvestorStatuses(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteInvestorStatus(id); };
  const handleEdit = (item: InvestorStatus) => { setEditingItem(item); setForm(true); };
  const handleCloseForm = () => { setEditingItem(null); setForm(false); };
  return <div style={{ position: "relative" }}><Data params={{ rows: investorStatuses, loading, error, form, setForm, onDelete: handleDelete, onEdit: handleEdit }} /><Form params={{ form, setForm }} onCreate={createInvestorStatus} editingItem={editingItem} onUpdate={updateInvestorStatus} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorStatus>("statusName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorStatus }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investor Statuses</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Statuses</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search investor statuses..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("statusCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="statusCode" /></th><th onClick={() => { setSortField("statusName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="statusName" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.statusCode}</strong></td><td>{row.statusName}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateInvestorStatusDTO) => Promise<InvestorStatus>; editingItem?: InvestorStatus | null; onUpdate?: (id: number, data: CreateInvestorStatusDTO) => Promise<InvestorStatus>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ statusCode: "", statusName: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => { if (editingItem) { setFormData({ statusCode: editingItem.statusCode, statusName: editingItem.statusName, description: editingItem.description || "" }); } }, [editingItem]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.statusCode.trim()) v.statusCode = "Code required"; if (!formData.statusName.trim()) v.statusName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { statusCode: formData.statusCode, statusName: formData.statusName, description: formData.description || undefined }; if (editingItem && onUpdate) { await onUpdate(editingItem.id, payload); } else { await onCreate(payload); } setFormData({ statusCode: "", statusName: "", description: "" }); setErrors({}); params.setForm(false); onCloseForm?.();} catch { setErrors({ submit: "Failed to save status" }); } finally { setIsSubmitting(false); } };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/INV_STATUS"); setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit Investor Status" : "Add Investor Status"}</h3><div className="formRow"><label className="label">Status Code *</label><input name="statusCode" value={formData.statusCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusCode && <span className="error">{errors.statusCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Status Name *</label><input name="statusName" value={formData.statusName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusName && <span className="error">{errors.statusName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" rows={3} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Status" : "Save Status"}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onCloseForm?.(); }}><Overlay /></div></section>;
}

function Button({ params }: FormProps) { return <button onClick={() => params.setForm(true)} className="submit-btn">New Status</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
