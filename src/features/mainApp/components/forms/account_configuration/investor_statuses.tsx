import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useInvestorStatuses from "../../../hooks/investor_config/useInvestorStatuses";
import type { InvestorStatus, CreateInvestorStatusDTO } from "../../../hooks/investor_config/useInvestorStatuses";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorStatus[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: InvestorStatus) => void; onOpenCreate: () => void } }

export default function InvestorStatusesForm() {
  const { investorStatuses, loading, error, fetchInvestorStatuses, createInvestorStatus, deleteInvestorStatus, updateInvestorStatus } = useInvestorStatuses();
  const formRoute = useRouteDrivenForm();
  const [editingItem, setEditingItem] = useState<InvestorStatus | null>(null);
  useEffect(() => { fetchInvestorStatuses(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = investorStatuses.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingItem(matched);
  }, [formRoute.editId, investorStatuses]);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteInvestorStatus(id); };
  const handleEdit = (item: InvestorStatus) => { setEditingItem(item); formRoute.openEdit(item.id); };
  const handleCloseForm = () => { setEditingItem(null); formRoute.close(); };
  const handleOpenCreate = () => { setEditingItem(null); formRoute.openCreate(); };
  return <div style={{ position: "relative" }}><Data params={{ rows: investorStatuses, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onDelete: handleDelete, onEdit: handleEdit, onOpenCreate: handleOpenCreate }} /><Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} onCreate={createInvestorStatus} editingItem={editingItem} onUpdate={updateInvestorStatus} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => 
      [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [params.rows, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  const columns: Column<InvestorStatus>[] = [
    {
      key: 'statusCode',
      label: 'Code',
      sortable: true,
      width: '150px',
      render: (value) => <span className="font-semibold text-gray-900">{value}</span>,
    },
    {
      key: 'statusName',
      label: 'Name',
      sortable: true,
    },
    {
      key: 'description',
      label: 'Description',
      sortable: true,
      render: (value) => value || '-',
    },
  ];

  return (
    <div className="p-0 inv-route-form-hidden">
      <TableContainer
        title="Investor Statuses"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">
              {filtered.length} of {params.rows.length} Statuses
            </span>
          </div>
        }
        actions={
          <>
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search investor statuses..."
            />
            <CreateButton onClick={params.onOpenCreate}>
              New Status
            </CreateButton>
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
          emptyMessage="No statuses found"
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateInvestorStatusDTO) => Promise<InvestorStatus>; editingItem?: InvestorStatus | null; onUpdate?: (id: number, data: CreateInvestorStatusDTO) => Promise<InvestorStatus>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ statusCode: "", statusName: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => {
    if (editingItem) {
      setFormData({ statusCode: editingItem.statusCode, statusName: editingItem.statusName, description: editingItem.description || "" });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ statusCode: "", statusName: "", description: "" });
      setErrors({});
    }
  }, [editingItem, params.form]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.statusCode.trim()) v.statusCode = "Code required"; if (!formData.statusName.trim()) v.statusName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { statusCode: formData.statusCode, statusName: formData.statusName, description: formData.description || undefined }; if (editingItem && onUpdate) { await onUpdate(editingItem.id, payload); } else { await onCreate(payload); } setFormData({ statusCode: "", statusName: "", description: "" }); setErrors({}); params.setForm(false); onCloseForm?.();} catch { setErrors({ submit: "Failed to save status" }); } finally { setIsSubmitting(false); } };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/INV_STATUS"); setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { params.setForm(false); onCloseForm?.(); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingItem ? "Edit Investor Status" : "New Investor Status"}</div>
              <div className="inv-modal-subtitle">Define investor standing labels used across onboarding and servicing.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { params.setForm(false); onCloseForm?.(); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Status Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <FormField label="Status Code" req error={errors.statusCode}>
                <div className="inv-code-wrap">
                  <input name="statusCode" value={formData.statusCode} onChange={handleChange} className={`inv-input${errors.statusCode ? " inv-input-error" : ""}`} placeholder="e.g. VERIFIED" disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
              </FormField>
              <FormField label="Status Name" req error={errors.statusName}>
                <input name="statusName" value={formData.statusName} onChange={handleChange} className={`inv-input${errors.statusName ? " inv-input-error" : ""}`} placeholder="Enter investor status name" disabled={isSubmitting} />
              </FormField>
              <div className="inv-form-col-span-2">
                <FormField label="Description">
                  <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Add guidance for when this status should be used..." rows={4} disabled={isSubmitting} />
                </FormField>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingItem ? "Updating..." : "Creating...") : (editingItem ? "Update Status" : "Create Status")}
          </button>
        </div>
      </div>
    </div>
  );
}
