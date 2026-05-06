import { useEffect, useState } from "react";
import axios from "axios";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useTransactionApprovals from "../../../hooks/transactions/useTransactionApprovals";
import type { TransactionApproval, CreateTransactionApprovalDTO } from "../../../hooks/transactions/useTransactionApprovals";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../shared/DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const [editingApproval, setEditingApproval] = useState<TransactionApproval | null>(null);

  useEffect(() => { fetchTransactionApprovals(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedApproval = transactionApprovals.find((item) => String(item.id) === formRoute.editId);
    if (matchedApproval) setEditingApproval(matchedApproval);
  }, [formRoute.editId, transactionApprovals]);

  const handleEdit = (item: TransactionApproval) => { setEditingApproval(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingApproval(null); };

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
        rows: transactionApprovals, loading, error, form: formRoute.isOpen,
        setForm: handleFormVisibility,
        onEdit: handleEdit,
        onApprove: handleApprove,
        onReject: handleReject,
        onCancel: handleCancel,
        onDelete: handleDelete,
      }} />
      <Form
        params={{ form: formRoute.isOpen, setForm: handleFormVisibility }}
        onCreate={createTransactionApproval}
        onUpdate={updateTransactionApproval}
        editingApproval={editingApproval}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const filtered = params.rows.filter((row) => {
    const matchSearch = [row.approvalReference, row.transactionType, row.transactionReference, row.actionCode, row.approvalStatus, userName(row.requestedBy)].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = !statusFilter || (row.approvalStatus || "").toUpperCase() === statusFilter;
    return matchSearch && matchStatus;
  });

  const columns: Column<TransactionApproval>[] = [
    { key: "approvalReference", label: "Approval Ref", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "transactionType", label: "Type", sortable: true },
    { key: "transactionReference", label: "Transaction Ref", sortable: true },
    { key: "actionCode", label: "Action", sortable: true, render: (value) => <Badge variant="default">{String(value || "-")}</Badge> },
    { key: "approvalStatus", label: "Status", sortable: true, render: (value) => <StatusBadge status={String(value || "")} /> },
    { key: "levels", label: "Levels", render: (_, row) => `${row.approvedLevel}/${row.requiredLevel}`, align: "center" },
    { key: "requestedAt", label: "Requested", sortable: true, render: (value) => value ? new Date(String(value)).toLocaleDateString() : "-" },
    { key: "requestedBy", label: "Requested By", render: (value) => userName(value as TransactionApproval["requestedBy"]) },
    { key: "decidedAt", label: "Decided", sortable: true, render: (value) => value ? new Date(String(value)).toLocaleDateString() : "-" },
    { key: "decidedBy", label: "Decided By", render: (value) => userName(value as TransactionApproval["decidedBy"]) },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (_, row) => {
        const pending = isPending(row.approvalStatus);
        const final = isFinal(row.approvalStatus);
        return (
          <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
            {pending && <button type="button" className="inv-icon-btn inv-icon-btn-success" title="Approve" onClick={() => params.onApprove(row.id)}>A</button>}
            {pending && <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Reject" onClick={() => params.onReject(row.id)}>Rj</button>}
            {!final && <button type="button" className="inv-icon-btn inv-icon-btn-secondary" title="Cancel" onClick={() => params.onCancel(row.id)}>C</button>}
            {!final && <button type="button" className="inv-icon-btn inv-icon-btn-primary" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /></button>}
            <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Delete" onClick={() => params.onDelete(row.id)}><RiDeleteBin5Line /></button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <TableContainer
        title="Transaction Approvals"
        subtitle="Maker-checker queue for pending transaction actions and approval levels."
        stats={<StatsPill><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Records</span></StatsPill>}
        actions={<div className="top-sub-container-right">
          <select className="select dbColor" style={{ height: "36px", marginRight: "8px", fontSize: "13px" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIALLY_APPROVED">Partially Approved</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search approvals..." />
          <CreateButton onClick={() => params.setForm(true)}>New Approval</CreateButton>
        </div>}
      >
      <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} emptyMessage="No results found" />
      </TableContainer>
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

  return params.form ? (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={() => params.setForm(false)}>
      <div className="inv-modal" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">{isEditing ? "Edit Transaction Approval" : "New Transaction Approval"}</h3>
              <p className="inv-modal-subtitle">Configure the approval action, workflow depth, and reference that enters the maker-checker queue.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={() => params.setForm(false)} aria-label="Close">x</button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
            {isEditing && (
              <div className="inv-field">
                <label className="inv-label">Approval Reference</label>
                <input className="inv-input" readOnly value={editingApproval?.approvalReference || ""} />
              </div>
            )}

            <div className="inv-field">
              <label className="inv-label inv-label-req">Transaction Type</label>
              <select className={`inv-select ${errors.transactionType ? "inv-input-error" : ""}`} name="transactionType" value={formData.transactionType} onChange={handleChange}>
                <option value="">Select Type</option>
                <option value="SUBSCRIPTION">SUBSCRIPTION</option>
                <option value="REDEMPTION">REDEMPTION</option>
                <option value="PAYMENT">PAYMENT</option>
                <option value="ALLOCATION">ALLOCATION</option>
              </select>
              {errors.transactionType && <span className="error">{errors.transactionType}</span>}
            </div>

            <div className="inv-field">
              <label className="inv-label inv-label-req">Transaction Reference</label>
              <input className={`inv-input ${errors.transactionReference ? "inv-input-error" : ""}`} name="transactionReference" value={formData.transactionReference} onChange={handleChange} placeholder="e.g. SUB-000123" />
              {errors.transactionReference && <span className="error">{errors.transactionReference}</span>}
            </div>

            <div className="form-grid">
              <div className="inv-field">
                <label className="inv-label">Action Code</label>
                <select className="inv-select" name="actionCode" value={formData.actionCode} onChange={handleChange}>
                  <option value="APPROVE">APPROVE</option>
                  <option value="POST">POST</option>
                  <option value="CANCEL">CANCEL</option>
                  <option value="REVERSE">REVERSE</option>
                  <option value="REJECT">REJECT</option>
                </select>
              </div>

              <div className="inv-field">
                <label className="inv-label">Required Approval Levels</label>
                <input type="number" min="1" max="5" className="inv-input" name="requiredLevel" value={formData.requiredLevel} onChange={handleChange} />
              </div>
            </div>

            <div className="inv-field">
              <label className="inv-label">Request Comment</label>
              <textarea className="inv-textarea" name="requestComment" value={formData.requestComment} onChange={handleChange} rows={3} placeholder="Optional comment..." />
            </div>

            {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>
          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
              <span className="inv-btn-submit-accent"></span>
              {isSubmitting ? "Saving..." : isEditing ? "Update Approval" : "Save Approval"}
            </button>
          </div>
        </form>
      </div>
    </section>
  ) : null;
}
