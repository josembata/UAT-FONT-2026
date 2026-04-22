import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useAccountStatuses from "../../../hooks/investor_config/useAccountStatuses";
import type { AccountStatus, CreateAccountStatusDTO } from "../../../hooks/investor_config/useAccountStatuses";
import { api } from "../../../../../config/api";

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
  const [sortField, setSortField] = useState<keyof AccountStatus>("statusName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof AccountStatus }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });

  return <div className="table-container">
    <div className="top-sub-container-left">
      <h2 className="heading"><span>Account Statuses</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Statuses</span></span></h2>
      <div className="top-sub-container-right"><button type="button" onClick={params.onOpenCreate} className="submit-btn">New Status</button><div className="table-search"><input type="text" placeholder="Search account statuses..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div>
    </div>
    <table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("statusCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="statusCode" /></th><th onClick={() => { setSortField("statusName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="statusName" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead>
      <tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.statusCode}</strong></td><td>{row.statusName}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody>
    </table>
  </div>;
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
