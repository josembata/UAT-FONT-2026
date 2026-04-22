import { useEffect, useState } from "react";
import axios from "axios";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useTransactionApprovals from "../../../hooks/transactions/useTransactionApprovals";
import type { TransactionApproval, CreateTransactionApprovalDTO } from "../../../hooks/transactions/useTransactionApprovals";

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  PENDING:            { bg: "#fff3cd", color: "#856404" },
  PARTIALLY_APPROVED: { bg: "#cce5ff", color: "#004085" },
  APPROVED:           { bg: "#d4edda", color: "#155724" },
  REJECTED:           { bg: "#f8d7da", color: "#721c24" },
  CANCELLED:          { bg: "#e2e3e5", color: "#383d41" },
};

function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toUpperCase();
  const style = STATUS_COLORS[s] || { bg: "#e9ecef", color: "#495057" };
  return (
    <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600, background: style.bg, color: style.color }}>
      {s.replace("_", " ")}
    </span>
  );
}

function isFinal(status: string) {
  const s = (status || "").toUpperCase();
  return s === "APPROVED" || s === "REJECTED" || s === "CANCELLED";
}

function isPending(status: string) {
  const s = (status || "").toUpperCase();
  return s === "PENDING" || s === "PARTIALLY_APPROVED";
}

function userName(user?: { username?: string; firstName?: string; lastName?: string } | null) {
  if (!user) return "-";
  if (user.firstName || user.lastName) return [user.firstName, user.lastName].filter(Boolean).join(" ");
  return user.username || "-";
}

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }

function getErrorMessage(err: unknown, fallback: string) {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || fallback;
  }
  return fallback;
}

interface DataProps {
  params: {
    rows: TransactionApproval[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: TransactionApproval) => void;
    onApprove: (id: number) => Promise<void>;
    onReject: (id: number) => Promise<void>;
    onCancel: (id: number) => Promise<void>;
    onDelete: (id: number) => Promise<void>;
  };
}

export default function TransactionApprovals() {
  const {
    transactionApprovals, loading, error,
    fetchTransactionApprovals,
    createTransactionApproval, updateTransactionApproval,
    approveTransactionApproval, rejectTransactionApproval,
    cancelTransactionApproval, deleteTransactionApproval,
  } = useTransactionApprovals();
  const [form, setForm] = useState(false);
  const [editingApproval, setEditingApproval] = useState<TransactionApproval | null>(null);

  useEffect(() => { fetchTransactionApprovals(); }, []);

  const handleOpenCreate = () => {
    setEditingApproval(null);
    setForm(true);
  };

  const handleEdit = (item: TransactionApproval) => { setEditingApproval(item); setForm(true); };
  const handleFormVisibility = (isOpen: boolean) => { setForm(isOpen); if (!isOpen) setEditingApproval(null); };

  const handleApprove = async (id: number) => {
    try {
      const comment = window.prompt("Approval comment (optional):") ?? undefined;
      await approveTransactionApproval(id, comment || undefined);
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to approve transaction"));
    }
  };

  const handleReject = async (id: number) => {
    try {
      const comment = window.prompt("Rejection reason (optional):") ?? undefined;
      await rejectTransactionApproval(id, comment || undefined);
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to reject transaction"));
    }
  };

  const handleCancel = async (id: number) => {
    try {
      const comment = window.prompt("Cancellation reason (optional):") ?? undefined;
      await cancelTransactionApproval(id, comment || undefined);
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to cancel transaction"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      if (window.confirm("Delete this approval record?")) {
        await deleteTransactionApproval(id);
      }
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to delete transaction approval"));
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{
        rows: transactionApprovals, loading, error, form,
        setForm: handleFormVisibility,
        onEdit: handleEdit,
        onApprove: handleApprove,
        onReject: handleReject,
        onCancel: handleCancel,
        onDelete: handleDelete,
      }} />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        onCreate={createTransactionApproval}
        onUpdate={updateTransactionApproval}
        editingApproval={editingApproval}
      />
      {!form && <Button onClick={handleOpenCreate} />}
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof TransactionApproval>("requestedAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const SortIcon = ({ field }: { field: keyof TransactionApproval }) =>
    sortField !== field
      ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />
      : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const toggleSort = (field: keyof TransactionApproval) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const filtered = params.rows.filter((row) => {
    const matchSearch = [row.approvalReference, row.transactionType, row.transactionReference, row.actionCode, row.approvalStatus, userName(row.requestedBy)].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = !statusFilter || (row.approvalStatus || "").toUpperCase() === statusFilter;
    return matchSearch && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Transaction Approvals</span>
          <span className="gradient-line"></span>
          <span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Records</span></span>
        </h2>
        <div className="top-sub-container-right">
          <select className="select dbColor" style={{ height: "36px", marginRight: "8px", fontSize: "13px" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIALLY_APPROVED">Partially Approved</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <div className="table-search"><input type="text" placeholder="Search approvals..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("approvalReference")}>Approval Ref <SortIcon field="approvalReference" /></th>
            <th onClick={() => toggleSort("transactionType")}>Type <SortIcon field="transactionType" /></th>
            <th onClick={() => toggleSort("transactionReference")}>Transaction Ref <SortIcon field="transactionReference" /></th>
            <th onClick={() => toggleSort("actionCode")}>Action <SortIcon field="actionCode" /></th>
            <th onClick={() => toggleSort("approvalStatus")}>Status <SortIcon field="approvalStatus" /></th>
            <th>Levels</th>
            <th onClick={() => toggleSort("requestedAt")}>Requested <SortIcon field="requestedAt" /></th>
            <th>Requested By</th>
            <th onClick={() => toggleSort("decidedAt")}>Decided <SortIcon field="decidedAt" /></th>
            <th>Decided By</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const pending = isPending(row.approvalStatus);
            const final = isFinal(row.approvalStatus);
            return (
              <tr key={row.id} className="td-row">
                <td><strong>{row.approvalReference}</strong></td>
                <td>{row.transactionType}</td>
                <td>{row.transactionReference}</td>
                <td><code style={{ fontSize: "11px" }}>{row.actionCode}</code></td>
                <td><StatusBadge status={row.approvalStatus} /></td>
                <td style={{ textAlign: "center" }}>{row.approvedLevel}/{row.requiredLevel}</td>
                <td style={{ fontSize: "12px" }}>{row.requestedAt ? new Date(row.requestedAt).toLocaleDateString() : "-"}</td>
                <td style={{ fontSize: "12px" }}>{userName(row.requestedBy)}</td>
                <td style={{ fontSize: "12px" }}>{row.decidedAt ? new Date(row.decidedAt).toLocaleDateString() : "-"}</td>
                <td style={{ fontSize: "12px" }}>{userName(row.decidedBy)}</td>
                <td>
                  <div className="actions-column" style={{ gap: "6px" }}>
                    {pending && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onApprove(row.id)}>Approve</button>}
                    {pending && <button type="button" className="submit lColor1 cancel-button" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onReject(row.id)}>Reject</button>}
                    {!final && <button type="button" className="submit lColor1 cancel-button" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onCancel(row.id)}>Cancel</button>}
                    {!final && <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>}
                    <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                  </div>
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && <tr><td colSpan={11} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  onCreate: (data: CreateTransactionApprovalDTO) => Promise<TransactionApproval>;
  onUpdate: (id: number, data: CreateTransactionApprovalDTO) => Promise<TransactionApproval>;
  editingApproval: TransactionApproval | null;
}

const emptyForm = { transactionType: "", transactionReference: "", actionCode: "APPROVE", requiredLevel: "1", requestComment: "" };

function Form({ params, onCreate, onUpdate, editingApproval }: ExtendedFormProps) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingApproval) {
      setFormData({
        transactionType: editingApproval.transactionType || "",
        transactionReference: editingApproval.transactionReference || "",
        actionCode: editingApproval.actionCode || "APPROVE",
        requiredLevel: String(editingApproval.requiredLevel ?? 1),
        requestComment: editingApproval.requestComment || "",
      });
      setErrors({});
    } else {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingApproval]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.transactionType.trim()) v.transactionType = "Transaction type required";
    if (!formData.transactionReference.trim()) v.transactionReference = "Transaction reference required";
    if (!formData.actionCode.trim()) v.actionCode = "Action required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }

    setIsSubmitting(true);
    try {
      const payload: CreateTransactionApprovalDTO = {
        transactionType: formData.transactionType.trim().toUpperCase(),
        transactionReference: formData.transactionReference.trim(),
        actionCode: formData.actionCode.trim().toUpperCase(),
        requiredLevel: Number(formData.requiredLevel || 1),
        requestComment: formData.requestComment || undefined,
      };

      if (editingApproval) {
        await onUpdate(editingApproval.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save approval. Please check all fields." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditing = !!editingApproval;

  return (
    <section style={params.form
      ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
      : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
    }>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>
          {isEditing ? "Edit Transaction Approval" : "New Transaction Approval"}
        </h3>

        {isEditing && (
          <div className="formRow">
            <label className="label">Approval Reference</label>
            <input className="input dbColor" readOnly value={editingApproval?.approvalReference || ""} />
          </div>
        )}

        <div className="formRow">
          <label className="label">Transaction Type *</label>
          <select className="select dbColor" name="transactionType" value={formData.transactionType} onChange={handleChange}>
            <option value="">Select Type</option>
            <option value="SUBSCRIPTION">SUBSCRIPTION</option>
            <option value="REDEMPTION">REDEMPTION</option>
            <option value="PAYMENT">PAYMENT</option>
            <option value="ALLOCATION">ALLOCATION</option>
          </select>
        </div>
        {errors.transactionType && <span className="error">{errors.transactionType}</span>}

        <div className="formRow">
          <label className="label">Transaction Reference *</label>
          <input className="input dbColor" name="transactionReference" value={formData.transactionReference} onChange={handleChange} placeholder="e.g. SUB-000123" />
        </div>
        {errors.transactionReference && <span className="error">{errors.transactionReference}</span>}

        <div className="formRow">
          <label className="label">Action Code *</label>
          <select className="select dbColor" name="actionCode" value={formData.actionCode} onChange={handleChange}>
            <option value="APPROVE">APPROVE</option>
            <option value="POST">POST</option>
            <option value="CANCEL">CANCEL</option>
            <option value="REVERSE">REVERSE</option>
            <option value="REJECT">REJECT</option>
          </select>
        </div>

        <div className="formRow">
          <label className="label">Required Approval Levels</label>
          <input type="number" min="1" max="5" className="input dbColor" name="requiredLevel" value={formData.requiredLevel} onChange={handleChange} />
        </div>

        <div className="formRow">
          <label className="label">Request Comment</label>
          <textarea className="input dbColor" name="requestComment" value={formData.requestComment} onChange={handleChange} rows={3} placeholder="Optional comment..." />
        </div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEditing ? "Update Approval" : "Save Approval"}
          </button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="submit-btn">New Approval</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
