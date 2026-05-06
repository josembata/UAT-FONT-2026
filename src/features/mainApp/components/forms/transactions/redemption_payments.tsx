import { useEffect, useState } from "react";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useRedemptionPayments from "../../../hooks/transactions/useRedemptionPayments";
import type { RedemptionPayment, CreateRedemptionPaymentDTO } from "../../../hooks/transactions/useRedemptionPayments";
import useRedemptions from "../../../hooks/transactions/useRedemptions";
import useTransactionOptions from "../../../hooks/transactions/useTransactionOptions";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../shared/DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

function getPaymentStatus(row: RedemptionPayment): string {
  if (row.reversedAt) return "Reversed";
  if (row.cancelledAt) return "Cancelled";
  if (row.postedAt) return "Posted";
  if (row.reversalRequestedAt && !row.reversalApprovedAt) return "Reversal Pending";
  if (row.approvedAt) return "Approved";
  if (row.submittedAt) return "Submitted";
  return "Draft";
}

function formatAmount(value?: number | null, currencyCode?: string | null) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode || "USD",
    minimumFractionDigits: 2,
  }).format(value || 0);
}

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }

interface DataProps {
  params: {
    rows: RedemptionPayment[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: RedemptionPayment) => void;
    onApprove: (id: number) => Promise<void>;
    onPost: (id: number) => Promise<void>;
    onCancel: (id: number) => Promise<void>;
    onReverse: (id: number, reason?: string) => Promise<void>;
    onReverseApprove: (id: number) => Promise<void>;
    onDelete: (id: number) => Promise<void>;
  };
}

export default function RedemptionPaymentsForm() {
  const {
    redemptionPayments, loading, error,
    fetchRedemptionPayments, createRedemptionPayment, updateRedemptionPayment,
    approveRedemptionPayment, postRedemptionPayment, cancelRedemptionPayment,
    reverseRedemptionPayment, approveRedemptionPaymentReverse,
    deleteRedemptionPayment,
  } = useRedemptionPayments();
  const { redemptions, fetchRedemptions } = useRedemptions();
  const { fetchOptions } = useTransactionOptions();
  const [options, setOptions] = useState<{ paymentMethods: any[]; investorBankAccounts: any[] }>({ paymentMethods: [], investorBankAccounts: [] });
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingPayment, setEditingPayment] = useState<RedemptionPayment | null>(null);

  useEffect(() => {
    fetchRedemptionPayments();
    fetchRedemptions();
    fetchOptions().then((data) => setOptions({ paymentMethods: data.paymentMethods, investorBankAccounts: data.investorBankAccounts }));
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedPayment = redemptionPayments.find((item) => String(item.id) === formRoute.editId);
    if (matchedPayment) setEditingPayment(matchedPayment);
  }, [formRoute.editId, redemptionPayments]);

  const handleEdit = (item: RedemptionPayment) => {
    setEditingPayment(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingPayment(null);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this payment?")) {
      await deleteRedemptionPayment(id);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{
        rows: redemptionPayments, loading, error, form,
        setForm: handleFormVisibility,
        onEdit: handleEdit,
        onApprove: approveRedemptionPayment,
        onPost: postRedemptionPayment,
        onCancel: cancelRedemptionPayment,
        onReverse: reverseRedemptionPayment,
        onReverseApprove: approveRedemptionPaymentReverse,
        onDelete: handleDelete,
      }} />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        onCreate={createRedemptionPayment}
        onUpdate={updateRedemptionPayment}
        editingPayment={editingPayment}
        redemptions={redemptions}
        options={options}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = params.rows.filter((row) => {
    const hay = [
      row.paymentReference,
      row.redemption?.transactionReference || "",
      row.redemption?.investorAccount?.investor?.displayName || "",
      row.paymentMethod?.methodName || row.paymentMethod?.methodCode || "",
      row.externalReference || "",
      getPaymentStatus(row),
    ].join(" ").toLowerCase();
    return hay.includes(searchTerm.toLowerCase());
  });

  const handleReverse = async (id: number) => {
    const reason = window.prompt("Enter reversal reason (optional):", "") ?? null;
    if (reason === null) {
      return;
    }
    await params.onReverse(id, reason.trim() || undefined);
  };

  const columns: Column<RedemptionPayment>[] = [
    { key: "paymentReference", label: "Payment Ref", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "redemption", label: "Redemption Ref", sortable: true, render: (value) => (value as RedemptionPayment["redemption"])?.transactionReference || "-" },
    { key: "investor", label: "Investor", render: (_, row) => row.redemption?.investorAccount?.investor?.displayName || "-" },
    { key: "paymentDate", label: "Payment Date", sortable: true },
    { key: "amountPaid", label: "Amount Paid", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.redemption?.fund?.baseCurrency?.currencyCode) },
    { key: "paymentMethod", label: "Payment Method", sortable: true, render: (value) => (value as RedemptionPayment["paymentMethod"])?.methodName || (value as RedemptionPayment["paymentMethod"])?.methodCode || "-" },
    { key: "externalReference", label: "External Ref", sortable: true, render: (value) => value || "-" },
    { key: "status", label: "Status", sortable: true, render: (_, row) => {
      const status = getPaymentStatus(row);
      return <Badge variant={status === "Posted" ? "success" : status === "Approved" ? "info" : status === "Cancelled" || status === "Reversed" ? "danger" : "warning"}>{status}</Badge>;
    } },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (_, row) => {
        const editable = !row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt;
        return (
          <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
            {!row.approvedAt && !row.postedAt && !row.cancelledAt && !row.reversedAt && <button type="button" className="inv-icon-btn inv-icon-btn-success" title="Approve" onClick={() => params.onApprove(row.id)}>A</button>}
            {!!row.approvedAt && !row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && <button type="button" className="inv-icon-btn inv-icon-btn-accent" title="Post" onClick={() => params.onPost(row.id)}>P</button>}
            {!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Cancel" onClick={() => params.onCancel(row.id)}>C</button>}
            {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && <button type="button" className="inv-icon-btn inv-icon-btn-neutral" title="Reverse" onClick={() => void handleReverse(row.id)}>R</button>}
            {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.reversalRequestedAt && !row.reversalApprovedAt && <button type="button" className="inv-icon-btn inv-icon-btn-primary" title="Reverse Approve" onClick={() => params.onReverseApprove(row.id)}>RA</button>}
            {editable && <button type="button" className="inv-icon-btn inv-icon-btn-primary" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /></button>}
            <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Delete" onClick={() => params.onDelete(row.id)}><RiDeleteBin5Line /></button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <TableContainer
        title="Redemption Payments"
        subtitle="Settlement register for approved redemption cash movements and reversals."
        stats={<StatsPill><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Payments</span></StatsPill>}
        actions={<div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search payments..." />
        </div>}
      >
      {params.error && <div className="error" style={{ margin: "8px 0" }}>{params.error}</div>}
      <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} emptyMessage="No results found" />
      </TableContainer>
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  onCreate: (data: CreateRedemptionPaymentDTO) => Promise<RedemptionPayment>;
  onUpdate: (id: number, data: CreateRedemptionPaymentDTO) => Promise<RedemptionPayment>;
  editingPayment: RedemptionPayment | null;
  redemptions: any[];
  options: { paymentMethods: any[]; investorBankAccounts: any[] };
}

const emptyForm = { redemptionId: "", paymentMethodId: "", settlementBankAccountId: "", paymentDate: "", amountPaid: "", externalReference: "", remarks: "" };

function Form({ params, onCreate, onUpdate, editingPayment, redemptions, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingPayment) {
      setFormData({
        redemptionId: String(editingPayment.redemption?.id ?? ""),
        paymentMethodId: String(editingPayment.paymentMethod?.id ?? ""),
        settlementBankAccountId: String(editingPayment.settlementBankAccount?.id ?? ""),
        paymentDate: editingPayment.paymentDate || "",
        amountPaid: String(editingPayment.amountPaid ?? ""),
        externalReference: editingPayment.externalReference || "",
        remarks: editingPayment.remarks || "",
      });
      setErrors({});
    } else {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingPayment]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.redemptionId) v.redemptionId = "Redemption required";
    if (!formData.paymentMethodId) v.paymentMethodId = "Payment method required";
    if (!formData.paymentDate) v.paymentDate = "Payment date required";
    if (!formData.amountPaid || Number(formData.amountPaid) <= 0) v.amountPaid = "Amount must be greater than zero";
    if (Object.keys(v).length > 0) { setErrors(v); return; }

    setIsSubmitting(true);
    try {
      const payload: CreateRedemptionPaymentDTO = {
        redemption: { id: Number(formData.redemptionId) },
        paymentMethod: { id: Number(formData.paymentMethodId) },
        settlementBankAccount: formData.settlementBankAccountId ? { id: Number(formData.settlementBankAccountId) } : undefined,
        paymentDate: formData.paymentDate,
        amountPaid: Number(formData.amountPaid),
        externalReference: formData.externalReference || undefined,
        remarks: formData.remarks || undefined,
      };

      if (editingPayment) {
        await onUpdate(editingPayment.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData(emptyForm);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save payment. Please check all fields." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditing = !!editingPayment;

  // Derive selected redemption's net payable for reference
  const selectedRedemption = redemptions.find((r) => String(r.id) === formData.redemptionId);
  const selectedCurrency = selectedRedemption?.fund?.baseCurrency?.currencyCode;

  return params.form ? (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={() => params.setForm(false)}>
      <div className="inv-modal" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">{isEditing ? "Edit Payment" : "Record Redemption Payment"}</h3>
              <p className="inv-modal-subtitle">Capture settlement method, paid amount, bank account, and operational reference for a posted redemption.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={() => params.setForm(false)} aria-label="Close">x</button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
        <div className="inv-field">
          <label className="inv-label inv-label-req">Redemption</label>
          <select className={`inv-select ${errors.redemptionId ? "inv-input-error" : ""}`} name="redemptionId" value={formData.redemptionId} onChange={handleChange}>
            <option value="">Select Redemption</option>
            {redemptions
              .filter((r) => r.postedAt && !r.cancelledAt && !r.reversedAt)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.transactionReference} — {r.investorAccount?.investor?.displayName || "Unknown"} ({r.fund?.baseCurrency?.currencyCode || "?"})
                </option>
              ))}
          </select>
          {errors.redemptionId && <span className="error">{errors.redemptionId}</span>}
        </div>

        {selectedRedemption?.netAmountPayable != null && (
          <div className="inv-field">
            <label className="inv-label">Net Payable</label>
            <input className="inv-input" readOnly value={formatAmount(selectedRedemption.netAmountPayable, selectedCurrency)} />
          </div>
        )}

        <div className="form-grid">
        <div className="inv-field">
          <label className="inv-label inv-label-req">Payment Method</label>
          <select className={`inv-select ${errors.paymentMethodId ? "inv-input-error" : ""}`} name="paymentMethodId" value={formData.paymentMethodId} onChange={handleChange}>
            <option value="">Select Method</option>
            {options.paymentMethods.map((m) => (
              <option key={m.id} value={m.id}>{m.methodName || m.methodCode || `Method ${m.id}`}</option>
            ))}
          </select>
          {errors.paymentMethodId && <span className="error">{errors.paymentMethodId}</span>}
        </div>

        <div className="inv-field">
          <label className="inv-label inv-label-req">Payment Date</label>
          <input type="date" className={`inv-input ${errors.paymentDate ? "inv-input-error" : ""}`} name="paymentDate" value={formData.paymentDate} onChange={handleChange} />
          {errors.paymentDate && <span className="error">{errors.paymentDate}</span>}
        </div>
        </div>

        <div className="form-grid">
        <div className="inv-field">
          <label className="inv-label inv-label-req">Amount Paid {selectedCurrency ? `(${selectedCurrency})` : ""}</label>
          <input type="number" className={`inv-input ${errors.amountPaid ? "inv-input-error" : ""}`} name="amountPaid" min="0" step="0.01" value={formData.amountPaid} onChange={handleChange} />
          {errors.amountPaid && <span className="error">{errors.amountPaid}</span>}
        </div>

        <div className="inv-field">
          <label className="inv-label">Settlement Bank Account</label>
          <select className="inv-select" name="settlementBankAccountId" value={formData.settlementBankAccountId} onChange={handleChange}>
            <option value="">Select Bank Account</option>
            {options.investorBankAccounts.map((b) => (
              <option key={b.id} value={b.id}>{b.bankName || "Bank"} — {b.accountNumber || `Account ${b.id}`}</option>
            ))}
          </select>
        </div>
        </div>

        <div className="inv-field">
          <label className="inv-label">External Reference</label>
          <input className="inv-input" name="externalReference" value={formData.externalReference} onChange={handleChange} />
        </div>

        <div className="inv-field">
          <label className="inv-label">Remarks</label>
          <textarea className="inv-textarea" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} />
        </div>

        {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>
          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
              <span className="inv-btn-submit-accent"></span>
              {isSubmitting ? "Saving..." : isEditing ? "Update Payment" : "Record Payment"}
            </button>
          </div>
        </form>
      </div>
    </section>
  ) : null;
}

function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(true)}>Record Payment</CreateButton>;
}
