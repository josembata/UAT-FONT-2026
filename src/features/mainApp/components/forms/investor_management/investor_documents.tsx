import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestorDocuments from "../../../hooks/investor_management/useInvestorDocuments";
import type { InvestorDocument, CreateInvestorDocumentDTO } from "../../../hooks/investor_management/useInvestorDocuments";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useDocumentTypes, { type DocumentType } from "../../../hooks/investor_config/useDocumentTypes";
import { useSearchParams } from "react-router-dom";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorDocument[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorDocument) => void; onDownload: (item: InvestorDocument) => Promise<void>; onDelete: (id: number) => Promise<void> } }

export default function InvestorDocumentsForm() {
  const { investorDocuments, loading, error, fetchInvestorDocuments, createInvestorDocument, updateInvestorDocument, downloadInvestorDocument, deleteInvestorDocument } = useInvestorDocuments();
  const { investors, fetchInvestors } = useInvestors();
  const { documentTypes, fetchDocumentTypes } = useDocumentTypes();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingDocument, setEditingDocument] = useState<InvestorDocument | null>(null);
  const [prefillDocumentTypeId, setPrefillDocumentTypeId] = useState("");
  const [searchParams] = useSearchParams();
  const investorIdParam = searchParams.get("investorId");
  const selectedInvestorId = investorIdParam ? Number(investorIdParam) : undefined;
  const selectedInvestor = investors.find((inv) => inv.id === selectedInvestorId);
  const selectedInvestorType = selectedInvestor?.investorType?.investorTypeName || selectedInvestor?.investorType?.investorTypeCode;

  useEffect(() => {
    fetchInvestorDocuments(selectedInvestorId ? { investorId: selectedInvestorId } : undefined);
    fetchInvestors();
    fetchDocumentTypes({ activeOnly: true });
  }, [investorIdParam]);

  useEffect(() => {
    if (!selectedInvestorType) return;
    fetchDocumentTypes({ activeOnly: true, appliesTo: selectedInvestorType });
  }, [selectedInvestorType]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedDocument = investorDocuments.find((item) => String(item.id) === formRoute.editId);
    if (matchedDocument) setEditingDocument(matchedDocument);
  }, [formRoute.editId, investorDocuments]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this document?")) await deleteInvestorDocument(id);
  };

  const handleEdit = (item: InvestorDocument) => {
    setEditingDocument(item);
    setPrefillDocumentTypeId("");
    formRoute.openEdit(item.id);
  };

  const handleQuickUploadForType = (documentTypeId: number) => {
    setEditingDocument(null);
    setPrefillDocumentTypeId(String(documentTypeId));
    formRoute.openCreate();
  };

  const handleDownload = async (item: InvestorDocument) => {
    await downloadInvestorDocument(item.id, item.fileName || item.documentName || undefined);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    if (!isOpen) {
      setEditingDocument(null);
      setPrefillDocumentTypeId("");
      return;
    }
    setEditingDocument(null);
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorDocuments, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDownload: handleDownload, onDelete: handleDelete }} selectedInvestorId={selectedInvestorId} documentTypes={documentTypes} onQuickUploadForType={handleQuickUploadForType} /><Form params={{ form, setForm: handleFormVisibility }} editingDocument={editingDocument} onCreate={createInvestorDocument} onUpdate={updateInvestorDocument} investors={investors} documentTypes={documentTypes} selectedInvestorId={selectedInvestorId} prefillDocumentTypeId={prefillDocumentTypeId} /></div>;
}

interface DataWithSelectionProps extends DataProps { selectedInvestorId?: number; documentTypes: DocumentType[]; onQuickUploadForType: (documentTypeId: number) => void }
function Data({ params, selectedInvestorId, documentTypes, onQuickUploadForType }: DataWithSelectionProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.documentType?.documentName || r.documentType?.documentCode || "", r.documentName || "", r.remarks || "", r.fileName || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const mappedChecklist = documentTypes.map((type) => ({ type, existing: params.rows.find((doc) => doc.documentType?.id === type.id) }));

  const columns: Column<InvestorDocument>[] = [
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorDocument["investor"]) => value?.displayName || "-" },
    { key: "documentType", label: "Document Type", sortable: true, render: (value: InvestorDocument["documentType"]) => value?.documentName || value?.documentCode || "-" },
    { key: "documentName", label: "Document Name", sortable: true, render: (value) => value || "-" },
    { key: "issueDate", label: "Issue Date", sortable: true, render: (value) => value || "-" },
    { key: "expiryDate", label: "Expiry Date", sortable: true, render: (value) => value || "-" },
    { key: "remarks", label: "Remarks", sortable: true, render: (value) => value || "-" },
    { key: "fileName", label: "File", sortable: true, render: (value, row) => value ? <button type="button" onClick={() => void params.onDownload(row)} className="rounded-2xl bg-[linear-gradient(135deg,#0f6b82,#1b9aaa)] px-3 py-2 text-xs font-semibold text-white shadow-[0_14px_24px_rgba(15,107,130,0.18)] transition-all hover:-translate-y-0.5 hover:brightness-110">{value}</button> : <Badge variant="default">No file</Badge> },
  ];

  return <div className="p-0">
    {selectedInvestorId && <section className="mb-4 rounded-[24px] border border-[rgba(10,50,79,0.08)] bg-[linear-gradient(180deg,rgba(248,250,252,0.94),rgba(241,246,249,0.98))] p-5 shadow-[0_18px_36px_rgba(12,26,46,0.06)]"><div className="mb-4"><h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--color-slate-500)]">Document checklist</h3><p className="mt-1 text-sm text-[var(--color-ink-800)]">Configured document types for this investor and their current upload state.</p></div><div className="grid gap-3">{mappedChecklist.map(({ type, existing }) => <div key={type.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[rgba(10,50,79,0.08)] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(12,26,46,0.04)]"><div><div className="text-sm font-semibold text-[var(--color-ink-950)]">{type.documentName || type.documentCode}</div><div className="mt-1 text-xs text-[var(--color-slate-500)]">{existing ? `Uploaded${existing.fileName ? ` (${existing.fileName})` : ""}` : "Not uploaded"}</div></div><button type="button" className="rounded-2xl bg-[linear-gradient(135deg,var(--color-ink-950),var(--color-teal-500))] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_14px_24px_rgba(8,20,37,0.18)] transition-all hover:-translate-y-0.5 hover:brightness-110" onClick={() => onQuickUploadForType(type.id)}>{existing ? "Replace File" : "Upload"}</button></div>)}{mappedChecklist.length === 0 && <span className="text-sm text-[var(--color-slate-500)]">No active document types configured for this investor type.</span>}</div></section>}
    <TableContainer title={`Investor Documents${selectedInvestorId ? ` (Investor #${selectedInvestorId})` : ""}`} subtitle="Portfolio Management" stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} Documents</span></StatsPill>} actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search documents..." /><CreateButton onClick={() => params.setForm(true)}>New Document</CreateButton></>}><DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor documents found" /><Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} /></TableContainer></div>;
}

interface ExtendedFormProps extends FormProps { editingDocument: InvestorDocument | null; onCreate: (data: CreateInvestorDocumentDTO) => Promise<InvestorDocument>; onUpdate: (id: number, data: Partial<CreateInvestorDocumentDTO>) => Promise<InvestorDocument>; investors: any[]; documentTypes: DocumentType[]; selectedInvestorId?: number; prefillDocumentTypeId?: string }
function Form({ params, editingDocument, onCreate, onUpdate, investors, documentTypes, selectedInvestorId, prefillDocumentTypeId }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: selectedInvestorId ? String(selectedInvestorId) : "", documentTypeId: "", documentName: "", issueDate: "", expiryDate: "", remarks: "", file: null as File | null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingDocument) {
      setFormData({ investorId: editingDocument.investor?.id ? String(editingDocument.investor.id) : "", documentTypeId: editingDocument.documentType?.id ? String(editingDocument.documentType.id) : "", documentName: editingDocument.documentName || "", issueDate: editingDocument.issueDate || "", expiryDate: editingDocument.expiryDate || "", remarks: editingDocument.remarks || "", file: null });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ investorId: selectedInvestorId ? String(selectedInvestorId) : "", documentTypeId: prefillDocumentTypeId || "", documentName: "", issueDate: "", expiryDate: "", remarks: "", file: null });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingDocument, params.form, selectedInvestorId, prefillDocumentTypeId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (e.target instanceof HTMLInputElement && e.target.type === "file") {
      setFormData({ ...formData, file: e.target.files?.[0] || null });
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.documentTypeId) v.documentTypeId = "Document type required";
    if (!formData.documentName.trim()) v.documentName = "Document name required";
    if (!editingDocument && !formData.file) v.file = "Document file required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investorId: Number(formData.investorId), documentTypeId: Number(formData.documentTypeId), investor: { id: Number(formData.investorId) }, documentType: { id: Number(formData.documentTypeId) }, documentName: formData.documentName, issueDate: formData.issueDate || undefined, expiryDate: formData.expiryDate || undefined, remarks: formData.remarks || undefined, file: formData.file || undefined };
      if (editingDocument) await onUpdate(editingDocument.id, payload); else await onCreate(payload);
      params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingDocument ? "Failed to update document." : "Failed to save document.");
      setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message });
      setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details });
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
                <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <path d="M14 3v6h6" />
                <path d="M9 13h6" />
                <path d="M9 17h4" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingDocument ? "Edit Document" : "New Document"}</div>
              <div className="inv-modal-subtitle">{editingDocument ? `Updating ${editingDocument.documentName}` : "Register an investor document and upload source file"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Document Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Document Type" req error={errors.documentTypeId}>
                <select className={`inv-select${errors.documentTypeId ? " inv-input-error" : ""}`} name="documentTypeId" value={formData.documentTypeId} onChange={handleChange}>
                  <option value="">Select type...</option>
                  {documentTypes.map((d) => <option key={d.id} value={d.id}>{d.documentName || d.documentCode}</option>)}
                </select>
              </F>
              <div className="inv-form-col-span-2">
                <F label="Document Name" req error={errors.documentName}>
                  <input className={`inv-input${errors.documentName ? " inv-input-error" : ""}`} name="documentName" value={formData.documentName} onChange={handleChange} />
                </F>
              </div>
              <F label="Issue Date">
                <input type="date" className="inv-input" name="issueDate" value={formData.issueDate} onChange={handleChange} />
              </F>
              <F label="Expiry Date">
                <input type="date" className="inv-input" name="expiryDate" value={formData.expiryDate} onChange={handleChange} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Remarks">
                  <textarea className="inv-textarea" name="remarks" value={formData.remarks} onChange={handleChange} rows={4} />
                </F>
              </div>
              <div className="inv-form-col-span-2">
                <F label={`Document File${editingDocument ? "" : " *"}`} error={errors.file}>
                  <input type="file" className={`inv-input${errors.file ? " inv-input-error" : ""}`} name="file" onChange={handleChange} />
                </F>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingDocument ? "Updating..." : "Saving...") : (editingDocument ? "Update Document" : "Save Document")}
          </button>
        </div>
      </div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
