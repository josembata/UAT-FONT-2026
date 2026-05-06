import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useInvestmentAssetClasses, {
  type InvestmentAssetClass,
  type SaveInvestmentAssetClassDTO,
} from "../../../hooks/transactions/useInvestmentAssetClasses";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const [editingItem, setEditingItem] = useState<InvestmentAssetClass | null>(null);

  useEffect(() => { void fetchAssetClasses(); }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedItem = assetClasses.find((item) => String(item.id) === formRoute.editId);
    if (matchedItem) setEditingItem(matchedItem);
  }, [formRoute.editId, assetClasses]);

  const handleOpenCreate = () => { setEditingItem(null); formRoute.openCreate(); };
  const handleEdit = (item: InvestmentAssetClass) => { setEditingItem(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingItem(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this asset class?")) await deleteAssetClass(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: assetClasses, loading, onEdit: handleEdit, onDelete: handleDelete, onOpenCreate: handleOpenCreate }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleFormVisibility }} onCreate={createAssetClass} onUpdate={updateAssetClass} editingItem={editingItem} />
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
        subtitle="Reference Data"
        stats={
          <StatsPill>
            <ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" />
            <span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Asset Classes</span>
          </StatsPill>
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
          serialNumberStart={(currentPage - 1) * pageSize + 1}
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

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12h18" />
                <path d="M12 3v18" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingItem ? "Edit Asset Class" : "New Asset Class"}</div>
              <div className="inv-modal-subtitle">{editingItem ? `Updating ${editingItem.assetClassCode}` : "Define a portfolio asset classification"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Asset Class Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Code" req error={errors.assetClassCode}>
                <input className={`inv-input${errors.assetClassCode ? " inv-input-error" : ""}`} name="assetClassCode" value={formData.assetClassCode} onChange={handleChange} />
              </F>
              <F label="Name" req error={errors.assetClassName}>
                <input className={`inv-input${errors.assetClassName ? " inv-input-error" : ""}`} name="assetClassName" value={formData.assetClassName} onChange={handleChange} />
              </F>
              <F label="Sort Order" error={errors.sortOrder}>
                <input className={`inv-input${errors.sortOrder ? " inv-input-error" : ""}`} type="number" min="0" name="sortOrder" value={formData.sortOrder} onChange={handleChange} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Description">
                  <textarea className="inv-textarea" name="description" rows={3} value={formData.description} onChange={handleChange} />
                </F>
              </div>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Record Status</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label">
                    <input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} />
                    Active asset class
                  </label>
                </div>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : editingItem ? "Update Asset Class" : "Save Asset Class"}
          </button>
        </div>
      </div>
    </div>
  );
}
