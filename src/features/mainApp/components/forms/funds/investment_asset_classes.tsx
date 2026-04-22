import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useInvestmentAssetClasses, {
  type InvestmentAssetClass,
  type SaveInvestmentAssetClassDTO,
} from "../../../hooks/transactions/useInvestmentAssetClasses";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }

const emptyForm = {
  assetClassCode: "",
  assetClassName: "",
  description: "",
  sortOrder: "",
  isActive: true,
};

export default function InvestmentAssetClassesForm() {
  const { assetClasses, loading, fetchAssetClasses, createAssetClass, updateAssetClass, deleteAssetClass } = useInvestmentAssetClasses();
  const [form, setForm] = useState(false);
  const [editingItem, setEditingItem] = useState<InvestmentAssetClass | null>(null);

  useEffect(() => { void fetchAssetClasses(); }, []);

  const handleOpenCreate = () => { setEditingItem(null); setForm(true); };
  const handleEdit = (item: InvestmentAssetClass) => { setEditingItem(item); setForm(true); };
  const handleFormVisibility = (isOpen: boolean) => { setForm(isOpen); if (!isOpen) setEditingItem(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this asset class?")) await deleteAssetClass(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: assetClasses, loading, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleFormVisibility }} onCreate={createAssetClass} onUpdate={updateAssetClass} editingItem={editingItem} />
      {!form && <button type="button" onClick={handleOpenCreate} className="submit-btn">New Asset Class</button>}
    </div>
  );
}

function Data({ params }: { params: { rows: InvestmentAssetClass[]; loading: boolean; onEdit: (item: InvestmentAssetClass) => void; onDelete: (id: number) => Promise<void>; } }) {
  const [sortField, setSortField] = useState<keyof InvestmentAssetClass>("sortOrder");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestmentAssetClass }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((row) => [row.assetClassCode, row.assetClassName, row.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    if (typeof av === "number" && typeof bv === "number") {
      return sortDirection === "asc" ? av - bv : bv - av;
    }
    return sortDirection === "asc" ? String(av ?? "").localeCompare(String(bv ?? "")) : String(bv ?? "").localeCompare(String(av ?? ""));
  });

  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investment Asset Classes</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Asset Classes</span></span></h2><div className="top-sub-container-right"><div className="table-search"><input type="text" placeholder="Search asset classes..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("assetClassCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="assetClassCode" /></th><th onClick={() => { setSortField("assetClassName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="assetClassName" /></th><th onClick={() => { setSortField("sortOrder"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Sort <SortIcon field="sortOrder" /></th><th>Description</th><th>Status</th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.assetClassCode}</strong></td><td>{row.assetClassName}</td><td>{row.sortOrder ?? "-"}</td><td>{row.description || "-"}</td><td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => void params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={6} className="no-results">{params.loading ? "Loading..." : "No asset classes found"}</td></tr>}</tbody></table></div>;
}

function Form({ params, onCreate, onUpdate, editingItem }: FormProps & { onCreate: (data: SaveInvestmentAssetClassDTO) => Promise<InvestmentAssetClass>; onUpdate: (id: number, data: SaveInvestmentAssetClassDTO) => Promise<InvestmentAssetClass>; editingItem: InvestmentAssetClass | null; }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setFormData({
        assetClassCode: editingItem.assetClassCode || "",
        assetClassName: editingItem.assetClassName || "",
        description: editingItem.description || "",
        sortOrder: editingItem.sortOrder == null ? "" : String(editingItem.sortOrder),
        isActive: editingItem.isActive,
      });
      setErrors({});
      return;
    }
    setFormData(emptyForm);
    setErrors({});
  }, [editingItem]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async () => {
    const validationErrors: Record<string, string> = {};
    if (!formData.assetClassCode.trim()) validationErrors.assetClassCode = "Code required";
    if (!formData.assetClassName.trim()) validationErrors.assetClassName = "Name required";
    if (formData.sortOrder && Number(formData.sortOrder) < 0) validationErrors.sortOrder = "Sort order cannot be negative";
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        assetClassCode: formData.assetClassCode.trim().toUpperCase(),
        assetClassName: formData.assetClassName.trim(),
        description: formData.description.trim() || undefined,
        sortOrder: formData.sortOrder === "" ? undefined : Number(formData.sortOrder),
        isActive: formData.isActive,
      };
      if (editingItem) await onUpdate(editingItem.id, payload);
      else await onCreate(payload);
      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save asset class" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit Asset Class" : "Add Asset Class"}</h3><div className="formRow"><label className="label">Code *</label><input className="input dbColor" name="assetClassCode" value={formData.assetClassCode} onChange={handleChange} /></div>{errors.assetClassCode && <span className="error">{errors.assetClassCode}</span>}<div className="formRow"><label className="label">Name *</label><input className="input dbColor" name="assetClassName" value={formData.assetClassName} onChange={handleChange} /></div>{errors.assetClassName && <span className="error">{errors.assetClassName}</span>}<div className="formRow"><label className="label">Sort Order</label><input className="input dbColor" type="number" min="0" name="sortOrder" value={formData.sortOrder} onChange={handleChange} /></div>{errors.sortOrder && <span className="error">{errors.sortOrder}</span>}<div className="formRow"><label className="label">Description</label><textarea className="input dbColor" name="description" rows={3} value={formData.description} onChange={handleChange} /></div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Asset Class" : "Save Asset Class"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };