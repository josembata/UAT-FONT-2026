import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useRedemptionPayments from "../../../hooks/transactions/useRedemptionPayments";
import type { RedemptionPayment, CreateRedemptionPaymentDTO } from "../../../hooks/transactions/useRedemptionPayments";
import useRedemptions from "../../../hooks/transactions/useRedemptions";
import useTransactionOptions from "../../../hooks/transactions/useTransactionOptions";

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
  const [form, setForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState<RedemptionPayment | null>(null);

  useEffect(() => {
    fetchRedemptionPayments();
    fetchRedemptions();
    fetchOptions().then((data) => setOptions({ paymentMethods: data.paymentMethods, investorBankAccounts: data.investorBankAccounts }));
  }, []);

  const handleEdit = (item: RedemptionPayment) => {
    setEditingPayment(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) setEditingPayment(null);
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
  const [sortField, setSortField] = useState<keyof RedemptionPayment>("paymentDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");

  const SortIcon = ({ field }: { field: keyof RedemptionPayment }) =>
    sortField !== field
      ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />
      : sortDirection === "asc"
        ? <FaArrowUpLong style={{ marginLeft: 5 }} />
        : <FaArrowDownLong style={{ marginLeft: 5 }} />;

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

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  const toggleSort = (field: keyof RedemptionPayment) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const handleReverse = async (id: number) => {
    const reason = window.prompt("Enter reversal reason (optional):", "") ?? null;
    if (reason === null) {
      return;
    }
    await params.onReverse(id, reason.trim() || undefined);
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Redemption Payments</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filtered.length} of {params.rows.length} Payments</span>
          </span>
        </h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search">
            <input type="text" placeholder="Search payments..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>
      {params.error && <div className="error" style={{ margin: "8px 0" }}>{params.error}</div>}
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("paymentReference")}>Payment Ref <SortIcon field="paymentReference" /></th>
            <th>Redemption Ref</th>
            <th>Investor</th>
            <th onClick={() => toggleSort("paymentDate")}>Payment Date <SortIcon field="paymentDate" /></th>
            <th onClick={() => toggleSort("amountPaid")}>Amount Paid <SortIcon field="amountPaid" /></th>
            <th>Payment Method</th>
            <th>External Ref</th>
            <th>Status</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const status = getPaymentStatus(row);
            const currency = row.redemption?.fund?.baseCurrency?.currencyCode;
            const editable = !row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt;
            return (
              <tr key={row.id} className="td-row">
                <td><strong>{row.paymentReference}</strong></td>
                <td>{row.redemption?.transactionReference || "-"}</td>
                <td>{row.redemption?.investorAccount?.investor?.displayName || "-"}</td>
                <td>{row.paymentDate}</td>
                <td>{formatAmount(row.amountPaid, currency)}</td>
                <td>{row.paymentMethod?.methodName || row.paymentMethod?.methodCode || "-"}</td>
                <td>{row.externalReference || "-"}</td>
                <td><span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600, background: status === "Posted" ? "#d4edda" : status === "Approved" ? "#cce5ff" : status === "Cancelled" || status === "Reversed" ? "#f8d7da" : status === "Reversal Pending" ? "#fde2b8" : "#fff3cd", color: status === "Posted" ? "#155724" : status === "Approved" ? "#004085" : status === "Cancelled" || status === "Reversed" ? "#721c24" : status === "Reversal Pending" ? "#8a4b08" : "#856404" }}>{status}</span></td>
                <td>
                  <div className="actions-column" style={{ gap: "6px" }}>
                    {!row.approvedAt && !row.postedAt && !row.cancelledAt && !row.reversedAt && (
                      <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onApprove(row.id)}>Approve</button>
                    )}
                    {!!row.approvedAt && !row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && (
                      <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onPost(row.id)}>Post</button>
                    )}
                    {!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && (
                      <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onCancel(row.id)}>Cancel</button>
                    )}
                    {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && (
                      <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => void handleReverse(row.id)}>Reverse</button>
                    )}
                    {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.reversalRequestedAt && !row.reversalApprovedAt && (
                      <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onReverseApprove(row.id)}>Reverse Approve</button>
                    )}
                    {editable && (
                      <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>
                    )}
                    <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                  </div>
                </td>
              </tr>
            );
          })}
          {sorted.length === 0 && (
            <tr><td colSpan={9} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>
          )}
        </tbody>
      </table>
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

  return (
    <section style={params.form
      ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
      : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
    }>
      <form className="form" onSubmit={(e) => e.preventDefault()} style={{ maxHeight: "90vh", overflowY: "auto" }}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>
          {isEditing ? "Edit Payment" : "Record Redemption Payment"}
        </h3>

        <div className="formRow">
          <label className="label">Redemption *</label>
          <select className="select dbColor" name="redemptionId" value={formData.redemptionId} onChange={handleChange}>
            <option value="">Select Redemption</option>
            {redemptions
              .filter((r) => r.postedAt && !r.cancelledAt && !r.reversedAt)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.transactionReference} — {r.investorAccount?.investor?.displayName || "Unknown"} ({r.fund?.baseCurrency?.currencyCode || "?"})
                </option>
              ))}
          </select>
        </div>
        {errors.redemptionId && <span className="error">{errors.redemptionId}</span>}

        {selectedRedemption?.netAmountPayable != null && (
          <div className="formRow">
            <label className="label">Net Payable</label>
            <input className="input dbColor" readOnly value={formatAmount(selectedRedemption.netAmountPayable, selectedCurrency)} />
          </div>
        )}

        <div className="formRow">
          <label className="label">Payment Method *</label>
          <select className="select dbColor" name="paymentMethodId" value={formData.paymentMethodId} onChange={handleChange}>
            <option value="">Select Method</option>
            {options.paymentMethods.map((m) => (
              <option key={m.id} value={m.id}>{m.methodName || m.methodCode || `Method ${m.id}`}</option>
            ))}
          </select>
        </div>
        {errors.paymentMethodId && <span className="error">{errors.paymentMethodId}</span>}

        <div className="formRow">
          <label className="label">Payment Date *</label>
          <input type="date" className="input dbColor" name="paymentDate" value={formData.paymentDate} onChange={handleChange} />
        </div>
        {errors.paymentDate && <span className="error">{errors.paymentDate}</span>}

        <div className="formRow">
          <label className="label">Amount Paid {selectedCurrency ? `(${selectedCurrency})` : ""} *</label>
          <input type="number" className="input dbColor" name="amountPaid" min="0" step="0.01" value={formData.amountPaid} onChange={handleChange} />
        </div>
        {errors.amountPaid && <span className="error">{errors.amountPaid}</span>}

        <div className="formRow">
          <label className="label">Settlement Bank Account</label>
          <select className="select dbColor" name="settlementBankAccountId" value={formData.settlementBankAccountId} onChange={handleChange}>
            <option value="">Select Bank Account</option>
            {options.investorBankAccounts.map((b) => (
              <option key={b.id} value={b.id}>{b.bankName || "Bank"} — {b.accountNumber || `Account ${b.id}`}</option>
            ))}
          </select>
        </div>

        <div className="formRow">
          <label className="label">External Reference</label>
          <input className="input dbColor" name="externalReference" value={formData.externalReference} onChange={handleChange} />
        </div>

        <div className="formRow">
          <label className="label">Remarks</label>
          <textarea className="input dbColor" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} />
        </div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEditing ? "Update Payment" : "Record Payment"}
          </button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(!params.form)} className="submit-btn">Record Payment</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
