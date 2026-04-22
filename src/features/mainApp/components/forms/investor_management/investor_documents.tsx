import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { FiDownload } from "react-icons/fi";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorDocuments from "../../../hooks/investor_management/useInvestorDocuments";
import type { InvestorDocument, CreateInvestorDocumentDTO } from "../../../hooks/investor_management/useInvestorDocuments";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useDocumentTypes, { type DocumentType } from "../../../hooks/investor_config/useDocumentTypes";
import { useSearchParams } from "react-router-dom";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorDocument[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorDocument) => void; onDownload: (item: InvestorDocument) => Promise<void>; onDelete: (id: number) => Promise<void> } }

export default function InvestorDocumentsForm() {
  const { investorDocuments, loading, error, fetchInvestorDocuments, createInvestorDocument, updateInvestorDocument, downloadInvestorDocument, deleteInvestorDocument } = useInvestorDocuments();
  const { investors, fetchInvestors } = useInvestors();
  const { documentTypes, fetchDocumentTypes } = useDocumentTypes();
  const [form, setForm] = useState(false);
  const [editingDocument, setEditingDocument] = useState<InvestorDocument | null>(null);
  const [prefillDocumentTypeId, setPrefillDocumentTypeId] = useState<string>("");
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
    if (!selectedInvestorType) {
      return;
    }
    fetchDocumentTypes({ activeOnly: true, appliesTo: selectedInvestorType });
  }, [selectedInvestorType]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this document?")) {
      await deleteInvestorDocument(id);
    }
  };

  const handleEdit = (item: InvestorDocument) => {
    setEditingDocument(item);
    setPrefillDocumentTypeId("");
    setForm(true);
  };

  const handleQuickUploadForType = (documentTypeId: number) => {
    setEditingDocument(null);
    setPrefillDocumentTypeId(String(documentTypeId));
    setForm(true);
  };

  const handleDownload = async (item: InvestorDocument) => {
    await downloadInvestorDocument(item.id, item.fileName || item.documentName || undefined);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingDocument(null);
      setPrefillDocumentTypeId("");
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: investorDocuments,
          loading,
          error,
          form,
          setForm: handleFormVisibility,
          onEdit: handleEdit,
          onDownload: handleDownload,
          onDelete: handleDelete,
        }}
        selectedInvestorId={selectedInvestorId}
        documentTypes={documentTypes}
        onQuickUploadForType={handleQuickUploadForType}
      />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        editingDocument={editingDocument}
        onCreate={createInvestorDocument}
        onUpdate={updateInvestorDocument}
        investors={investors}
        documentTypes={documentTypes}
        selectedInvestorId={selectedInvestorId}
        prefillDocumentTypeId={prefillDocumentTypeId}
      />
    </div>
  );
}

interface DataWithSelectionProps extends DataProps {
  selectedInvestorId?: number;
  documentTypes: DocumentType[];
  onQuickUploadForType: (documentTypeId: number) => void;
}
function Data({ params, selectedInvestorId, documentTypes, onQuickUploadForType }: DataWithSelectionProps) {
  const [sortField, setSortField] = useState<keyof InvestorDocument>("documentName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorDocument }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.documentType?.documentName || r.documentType?.documentCode || "", r.documentName || "", r.remarks || "", r.fileName || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });

  const mappedChecklist = documentTypes.map((type) => {
    const existing = params.rows.find((doc) => doc.documentType?.id === type.id);
    return { type, existing };
  });

  return (
    <div className="table-container">
      {selectedInvestorId && (
        <section
          style={{
            marginBottom: "16px",
            border: "1px solid rgba(0, 71, 127, 0.2)",
            borderRadius: "10px",
            padding: "12px",
            background: "#f8fcff",
          }}
        >
          <h4 style={{ margin: "0 0 10px", color: "#00477f" }}>Configured Document Types & Upload</h4>
          <div style={{ display: "grid", gap: "8px" }}>
            {mappedChecklist.map(({ type, existing }) => (
              <div
                key={type.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "8px 10px",
                  background: "#fff",
                  border: "1px solid #e4eef6",
                  borderRadius: "8px",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <strong style={{ fontSize: "13px" }}>{type.documentName || type.documentCode}</strong>
                  <span style={{ fontSize: "11px", color: existing ? "#0b7a43" : "#a16207" }}>
                    {existing ? `Uploaded${existing.fileName ? ` (${existing.fileName})` : ""}` : "Not uploaded"}
                  </span>
                </div>
                <button
                  type="button"
                  className="submit pbColor lColor1"
                  style={{ width: "auto", padding: "6px 10px", fontSize: "11px" }}
                  onClick={() => onQuickUploadForType(type.id)}
                >
                  {existing ? "Replace File" : "Upload"}
                </button>
              </div>
            ))}
            {mappedChecklist.length === 0 && (
              <span style={{ fontSize: "12px", color: "#6b7280" }}>
                No active document types configured for this investor type.
              </span>
            )}
          </div>
        </section>
      )}

      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Investor Documents{selectedInvestorId ? ` (Investor #${selectedInvestorId})` : ""}</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filtered.length} of {params.rows.length} Documents</span>
          </span>
        </h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search">
            <input type="text" placeholder="Search documents..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Investor</th>
            <th>Document Type</th>
            <th
              onClick={() => {
                setSortField("documentName");
                setSortDirection(sortDirection === "asc" ? "desc" : "asc");
              }}
            >
              Document Name <SortIcon field="documentName" />
            </th>
            <th>Issue Date</th>
            <th>Expiry Date</th>
            <th>Remarks</th>
            <th>File</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.investor?.displayName || "-"}</td>
              <td>{row.documentType?.documentName || row.documentType?.documentCode || "-"}</td>
              <td>{row.documentName || "-"}</td>
              <td>{row.issueDate || "-"}</td>
              <td>{row.expiryDate || "-"}</td>
              <td>{row.remarks || "-"}</td>
              <td title={row.fileName || "No file uploaded"}>{row.fileName || "No file uploaded"}</td>
              <td>
                <div className="actions-column">
                  <span
                    className="action-button"
                    title={row.fileName ? "Download" : "No file uploaded"}
                    onClick={() => params.onDownload(row)}
                    style={{ cursor: row.fileName ? "pointer" : "not-allowed", opacity: row.fileName ? 1 : 0.5, pointerEvents: row.fileName ? "auto" : "none" }}
                  >
                    <FiDownload />
                  </span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}>
                    <HiOutlinePencilSquare />
                  </span>
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}>
                    <RiDeleteBin5Line />
                  </span>
                </div>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={8} className="no-results">{params.loading ? "Loading..." : "No results found"}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  editingDocument: InvestorDocument | null;
  onCreate: (data: CreateInvestorDocumentDTO) => Promise<InvestorDocument>;
  onUpdate: (id: number, data: Partial<CreateInvestorDocumentDTO>) => Promise<InvestorDocument>;
  investors: any[];
  documentTypes: DocumentType[];
  selectedInvestorId?: number;
  prefillDocumentTypeId?: string;
}

function documentTypeLabelById(documentTypes: DocumentType[], id?: string) {
  if (!id) return "";
  const match = documentTypes.find((d) => String(d.id) === String(id));
  return match?.documentName || match?.documentCode || "";
}

function Form({ params, editingDocument, onCreate, onUpdate, investors, documentTypes, selectedInvestorId, prefillDocumentTypeId }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: selectedInvestorId ? String(selectedInvestorId) : "", documentTypeId: "", documentName: "", issueDate: "", expiryDate: "", remarks: "" });
  const [selectedFile, setSelectedFile] = useState<File | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingDocument) {
      setFormData({
        investorId: editingDocument.investor?.id ? String(editingDocument.investor.id) : (selectedInvestorId ? String(selectedInvestorId) : ""),
        documentTypeId: editingDocument.documentType?.id ? String(editingDocument.documentType.id) : "",
        documentName: editingDocument.documentName || "",
        issueDate: editingDocument.issueDate || "",
        expiryDate: editingDocument.expiryDate || "",
        remarks: editingDocument.remarks || "",
      });
      setSelectedFile(undefined);
      setErrors({});
      return;
    }

    if (params.form) {
      const prefillName = documentTypeLabelById(documentTypes, prefillDocumentTypeId);
      setFormData({
        investorId: selectedInvestorId ? String(selectedInvestorId) : "",
        documentTypeId: prefillDocumentTypeId || "",
        documentName: prefillName,
        issueDate: "",
        expiryDate: "",
        remarks: "",
      });
      setSelectedFile(undefined);
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingDocument, params.form, selectedInvestorId, prefillDocumentTypeId, documentTypes]);

  useEffect(() => {
    if (selectedInvestorId) {
      setFormData((prev) => ({ ...prev, investorId: String(selectedInvestorId) }));
    }
  }, [selectedInvestorId]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name !== "documentTypeId") {
      setFormData({ ...formData, [name]: value });
      return;
    }

    setFormData((prev) => {
      const previousTypeLabel = documentTypeLabelById(documentTypes, prev.documentTypeId);
      const nextTypeLabel = documentTypeLabelById(documentTypes, value);
      const shouldAutoFillName = !editingDocument && (!prev.documentName || prev.documentName === previousTypeLabel);

      return {
        ...prev,
        documentTypeId: value,
        documentName: shouldAutoFillName ? nextTypeLabel : prev.documentName,
      };
    });
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { setSelectedFile(e.target.files?.[0]); };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.documentTypeId) v.documentTypeId = "Document type required";
    if (!formData.documentName.trim()) v.documentName = "Document name required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investorId: Number(formData.investorId), documentTypeId: Number(formData.documentTypeId), documentName: formData.documentName.trim(), issueDate: formData.issueDate || undefined, expiryDate: formData.expiryDate || undefined, remarks: formData.remarks || undefined, file: selectedFile };
      if (editingDocument) {
        await onUpdate(editingDocument.id, payload);
      } else {
        await onCreate(payload);
      }
      setFormData({ investorId: selectedInvestorId ? String(selectedInvestorId) : "", documentTypeId: "", documentName: "", issueDate: "", expiryDate: "", remarks: "" });
      setSelectedFile(undefined);
      setErrors({});
      setFriendlyError(null);
      params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingDocument ? "Failed to update document." : "Failed to save document.");
      setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message });
      setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details });
    } finally { setIsSubmitting(false); }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingDocument ? "Edit Investor Document" : "Add Investor Document"}</h3><div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>{errors.investorId && <span className="error">{errors.investorId}</span>}<div className="formRow"><label className="label">Document Type *</label><select className="select dbColor" name="documentTypeId" value={formData.documentTypeId} onChange={handleChange}><option value="">Select Type</option>{documentTypes.map((d) => <option key={d.id} value={d.id}>{d.documentName || d.documentCode || `Type ${d.id}`}</option>)}</select></div>{errors.documentTypeId && <span className="error">{errors.documentTypeId}</span>}<div className="formRow"><label className="label">Document Name *</label><input className="input dbColor" name="documentName" value={formData.documentName} onChange={handleChange} /></div>{errors.documentName && <span className="error">{errors.documentName}</span>}<div className="formRow"><label className="label">Issue Date</label><input type="date" className="input dbColor" name="issueDate" value={formData.issueDate} onChange={handleChange} /></div><div className="formRow"><label className="label">Expiry Date</label><input type="date" className="input dbColor" name="expiryDate" value={formData.expiryDate} onChange={handleChange} /></div><div className="formRow"><label className="label">Remarks</label><input className="input dbColor" name="remarks" value={formData.remarks} onChange={handleChange} /></div><div className="formRow"><label className="label">File{editingDocument ? " (optional for replace)" : ""}</label><input type="file" className="input dbColor" onChange={handleFileChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingDocument ? "Updating..." : "Saving...") : (editingDocument ? "Update Document" : "Save Document")}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div><FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} /></section>;
}

function Button({ params }: FormProps) { return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Document</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
