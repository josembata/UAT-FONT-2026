import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useInvestmentAssetClasses, {
  type InvestmentAssetClass,
  type SaveInvestmentAssetClassDTO,
} from "../../../hooks/transactions/useInvestmentAssetClasses";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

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
      <Data params={{ rows: assetClasses, loading, onEdit: handleEdit, onDelete: handleDelete, onOpenCreate: handleOpenCreate }} />
      <Form params={{ form, setForm: handleFormVisibility }} onCreate={createAssetClass} onUpdate={updateAssetClass} editingItem={editingItem} />
    </div>
  );
}

function Data({ params }: { params: { rows: InvestmentAssetClass[]; loading: boolean; onEdit: (item: InvestmentAssetClass) => void; onDelete: (id: number) => Promise<void>; onOpenCreate: () => void; } }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((row) => [row.assetClassCode, row.assetClassName, row.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  }, [params.rows, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  const columns: Column<InvestmentAssetClass>[] = [
    { key: 'assetClassCode', label: 'Code', sortable: true, width: '120px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'assetClassName', label: 'Name', sortable: true },
    { key: 'sortOrder', label: 'Sort', sortable: true, width: '100px', render: (value) => value ?? "-" },
    { key: 'description', label: 'Description', sortable: false, render: (value) => value || "-" },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Investment Asset Classes"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Asset Classes</span>
          </div>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search asset classes..." />
            <CreateButton onClick={params.onOpenCreate}>New Asset Class</CreateButton>
          </>
        }
      >
        <DataTable
          data={paginatedData}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          onEdit={params.onEdit}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No asset classes found"
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
        />
      </TableContainer>
    </div>
  );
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