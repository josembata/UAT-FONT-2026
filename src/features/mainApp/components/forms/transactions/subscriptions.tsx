import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useSubscriptions from "../../../hooks/transactions/useSubscriptions";
import type { Subscription, CreateSubscriptionDTO } from "../../../hooks/transactions/useSubscriptions";
import useTransactionOptions from "../../../hooks/transactions/useTransactionOptions";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: Subscription[]; pagination: PaginationState; loading: boolean; error: string | null; query: string; setQuery: (value: string) => void; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: Subscription) => void; onApprove: (id: number) => Promise<void>; onUnapprove: (id: number) => Promise<void>; onPost: (id: number) => Promise<void>; onCancel: (id: number) => Promise<void>; onReverse: (id: number, reason?: string) => Promise<void>; onReverseApprove: (id: number) => Promise<void>; onDelete: (id: number) => Promise<void>; onDownloadReceipt: (id: number) => Promise<void>; onDownloadBankStatement: (id: number, fileName?: string) => Promise<void>; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void } }

const initialFormData = {
  transactionReference: "",
  investorAccountId: "",
  fundId: "",
  shareClassId: "",
  dealingDate: "",
  tradeDate: "",
  settlementDate: "",
  amountSubscribed: "",
  paymentMethodId: "",
  receivedAmount: "0",
  remarks: "",
  versionNo: "0",
};

export default function SubscriptionsForm() {
  const { subscriptions, loading, error, pagination, fetchSubscriptions, createSubscription, updateSubscription, approveSubscription, unapproveSubscription, postSubscription, cancelSubscription, reverseSubscription, approveSubscriptionReverse, downloadSubscriptionReceiptPdf, downloadSubscriptionBankStatement, deleteSubscription } = useSubscriptions();
  const { fetchOptions } = useTransactionOptions();
  const [options, setOptions] = useState<{ funds: any[]; shareClasses: any[]; investorAccounts: any[]; paymentMethods: any[] }>({ funds: [], shareClasses: [], investorAccounts: [], paymentMethods: [] });
  const [form, setForm] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchOptions().then((data) => setOptions({ funds: data.funds, shareClasses: data.shareClasses, investorAccounts: data.investorAccounts, paymentMethods: data.paymentMethods }));
  }, []);

  useEffect(() => {
    void fetchSubscriptions({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this subscription?")) {
      await deleteSubscription(id);
    }
  };

  const handleEdit = (item: Subscription) => {
    setEditingSubscription(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingSubscription(null);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: subscriptions, pagination, loading, error, query, setQuery, form, setForm: handleFormVisibility, onEdit: handleEdit, onApprove: approveSubscription, onUnapprove: unapproveSubscription, onPost: postSubscription, onCancel: cancelSubscription, onReverse: reverseSubscription, onReverseApprove: approveSubscriptionReverse, onDelete: handleDelete, onDownloadReceipt: downloadSubscriptionReceiptPdf, onDownloadBankStatement: downloadSubscriptionBankStatement, onPageChange: (page) => void fetchSubscriptions({ paged: true, page, size: pagination.size, q: query }), onPageSizeChange: (size) => void fetchSubscriptions({ paged: true, page: 0, size, q: query }) }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingSubscription={editingSubscription} onCreate={createSubscription} onUpdate={updateSubscription} onDownloadBankStatement={downloadSubscriptionBankStatement} options={options} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof Subscription>("dealingDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const SortIcon = ({ field }: { field: keyof Subscription }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = params.rows;

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  const formatAmount = (value?: number | null, currencyCode?: string | null) => new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode || "USD", minimumFractionDigits: 2 }).format(value || 0);
  const getWorkflowStatus = (row: Subscription) => {
    if (row.reversedAt) return "REVERSED";
    if (row.cancelledAt) return "CANCELLED";
    if (row.postedAt) return "POSTED";
    if (row.reversalRequestedAt && !row.reversalApprovedAt) return "REVERSAL_PENDING";
    if (row.approvedAt) return "APPROVED";
    if (row.submittedAt) return "PENDING_APPROVAL";
    return row.transactionStatus?.statusCode || row.transactionStatus?.statusName || "DRAFT";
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
        <h2 className="heading"><span>Subscriptions</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{params.rows.length} on this page of {params.pagination.totalElements} Subscriptions</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search subscriptions..." value={params.query} onChange={(e) => params.setQuery(e.target.value)} /></div>
        </div>
      </div>
      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => { setSortField("transactionReference"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Reference <SortIcon field="transactionReference" /></th>
            <th>Investor Account</th>
            <th>Fund</th>
            <th>Share Class</th>
            <th onClick={() => { setSortField("amountSubscribed"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Amount <SortIcon field="amountSubscribed" /></th>
            <th>Received</th>
            <th onClick={() => { setSortField("dealingDate"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Dealing Date <SortIcon field="dealingDate" /></th>
            <th>Status</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.transactionReference}</strong></td>
              <td>{row.investorAccount?.investor?.displayName || "-"} {row.investorAccount?.accountNumber ? `(${row.investorAccount.accountNumber})` : ""}</td>
              <td>{row.fund?.fundName || "-"}</td>
              <td>{row.shareClass?.classCode || row.shareClass?.className || "Fund default"}</td>
              <td>{formatAmount(row.amountSubscribed, row.fund?.baseCurrency?.currencyCode)}</td>
              <td>{formatAmount(row.receivedAmount, row.fund?.baseCurrency?.currencyCode)}</td>
              <td>{row.dealingDate}</td>
              <td>{getWorkflowStatus(row)}</td>
              <td>
                <div className="actions-column" style={{ gap: "6px" }}>
                  {!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.approvedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onApprove(row.id)}>Approve</button>}
                  {!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.approvedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onUnapprove(row.id)}>Unapprove</button>}
                  {!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.approvedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onPost(row.id)}>Post</button>}
                  {!row.postedAt && !row.cancelledAt && !row.reversedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onCancel(row.id)}>Cancel</button>}
                  {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => void handleReverse(row.id)}>Reverse</button>}
                  {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.reversalRequestedAt && !row.reversalApprovedAt && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onReverseApprove(row.id)}>Reverse Approve</button>}
                  {!row.postedAt && !row.cancelledAt && !row.reversedAt && <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>}
                  <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => void params.onDownloadReceipt(row.id)}>Receipt</button>
                  {!!row.bankStatementFileName && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => void params.onDownloadBankStatement(row.id, row.bankStatementFileName || undefined)}>Bank Stmt</button>}
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={9} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  editingSubscription: Subscription | null;
  onCreate: (data: CreateSubscriptionDTO) => Promise<Subscription>;
  onUpdate: (id: number, data: CreateSubscriptionDTO) => Promise<Subscription>;
  onDownloadBankStatement: (id: number, preferredFileName?: string) => Promise<void>;
  options: { funds: any[]; shareClasses: any[]; investorAccounts: any[]; paymentMethods: any[] };
}

function Form({ params, editingSubscription, onCreate, onUpdate, onDownloadBankStatement, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bankStatement, setBankStatement] = useState<File | null>(null);

  const availableShareClasses = options.shareClasses.filter((shareClass) => {
    if (!formData.fundId) {
      return true;
    }
    return String(shareClass.fund?.id ?? "") === formData.fundId;
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === "fundId" ? { shareClassId: "" } : {}),
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBankStatement(e.target.files?.[0] || null);
  };

  useEffect(() => {
    if (editingSubscription) {
      setFormData({
        transactionReference: editingSubscription.transactionReference || "",
        investorAccountId: editingSubscription.investorAccount?.id ? String(editingSubscription.investorAccount.id) : "",
        fundId: editingSubscription.fund?.id ? String(editingSubscription.fund.id) : "",
        shareClassId: editingSubscription.shareClass?.id ? String(editingSubscription.shareClass.id) : "",
        dealingDate: editingSubscription.dealingDate || "",
        tradeDate: editingSubscription.tradeDate || "",
        settlementDate: editingSubscription.settlementDate || "",
        amountSubscribed: String(editingSubscription.amountSubscribed ?? ""),
        paymentMethodId: editingSubscription.paymentMethod?.id ? String(editingSubscription.paymentMethod.id) : "",
        receivedAmount: String(editingSubscription.receivedAmount ?? 0),
        remarks: editingSubscription.remarks || "",
        versionNo: String(editingSubscription.versionNo ?? 0),
      });
      setBankStatement(null);
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData(initialFormData);
      setBankStatement(null);
      setErrors({});
    }
  }, [editingSubscription, params.form]);

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.transactionReference.trim()) v.transactionReference = "Reference required";
    if (!formData.investorAccountId) v.investorAccountId = "Investor account required";
    if (!formData.fundId) v.fundId = "Fund required";
    if (!formData.dealingDate) v.dealingDate = "Dealing date required";
    if (!formData.tradeDate) v.tradeDate = "Trade date required";
    if (!formData.amountSubscribed || Number(formData.amountSubscribed) <= 0) v.amountSubscribed = "Amount must be greater than zero";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateSubscriptionDTO = {
        transactionReference: formData.transactionReference,
        investorAccount: { id: Number(formData.investorAccountId) },
        fund: { id: Number(formData.fundId) },
        shareClass: formData.shareClassId ? { id: Number(formData.shareClassId) } : undefined,
        dealingDate: formData.dealingDate,
        tradeDate: formData.tradeDate,
        settlementDate: formData.settlementDate || undefined,
        amountSubscribed: Number(formData.amountSubscribed),
        paymentMethod: formData.paymentMethodId ? { id: Number(formData.paymentMethodId) } : undefined,
        receivedAmount: formData.receivedAmount ? Number(formData.receivedAmount) : 0,
        remarks: formData.remarks || undefined,
        versionNo: formData.versionNo ? Number(formData.versionNo) : 0,
        bankStatement: bankStatement || undefined,
      };

      if (editingSubscription) {
        await onUpdate(editingSubscription.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData(initialFormData);
      setBankStatement(null);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingSubscription ? "Failed to update subscription" : "Failed to save subscription" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()} style={{ maxHeight: "90vh", overflowY: "auto" }}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingSubscription ? "Edit Subscription" : "Create Subscription"}</h3>

        <div className="formRow"><label className="label">Reference *</label><input className="input dbColor" name="transactionReference" value={formData.transactionReference} onChange={handleChange} /></div>
        {errors.transactionReference && <span className="error">{errors.transactionReference}</span>}

        <div className="formRow"><label className="label">Investor Account *</label><select className="select dbColor" name="investorAccountId" value={formData.investorAccountId} onChange={handleChange}><option value="">Select Account</option>{options.investorAccounts.map((a) => <option key={a.id} value={a.id}>{a.investor?.displayName || "Unknown"} - {a.accountNumber || `Account ${a.id}`}</option>)}</select></div>
        {errors.investorAccountId && <span className="error">{errors.investorAccountId}</span>}

        <div className="formRow"><label className="label">Fund *</label><select className="select dbColor" name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select Fund</option>{options.funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}</select></div>
        {errors.fundId && <span className="error">{errors.fundId}</span>}

        <div className="formRow"><label className="label">Share Class</label><select className="select dbColor" name="shareClassId" value={formData.shareClassId} onChange={handleChange}><option value="">Fund Default / Auto-select</option>{availableShareClasses.map((shareClass) => <option key={shareClass.id} value={shareClass.id}>{shareClass.classCode || shareClass.className || `Class ${shareClass.id}`}{shareClass.classType ? ` · ${shareClass.classType}` : ""}</option>)}</select></div>

        <div className="formRow"><label className="label">Dealing Date *</label><input type="date" className="input dbColor" name="dealingDate" value={formData.dealingDate} onChange={handleChange} /></div>
        {errors.dealingDate && <span className="error">{errors.dealingDate}</span>}

        <div className="formRow"><label className="label">Trade Date *</label><input type="date" className="input dbColor" name="tradeDate" value={formData.tradeDate} onChange={handleChange} /></div>
        {errors.tradeDate && <span className="error">{errors.tradeDate}</span>}

        <div className="formRow"><label className="label">Settlement Date</label><input type="date" className="input dbColor" name="settlementDate" value={formData.settlementDate} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Amount Subscribed *</label><input type="number" className="input dbColor" name="amountSubscribed" min="0" step="0.01" value={formData.amountSubscribed} onChange={handleChange} /></div>
        {errors.amountSubscribed && <span className="error">{errors.amountSubscribed}</span>}

        <div className="formRow"><label className="label">NAV Per Unit</label><input type="text" className="input dbColor" value={editingSubscription?.navPerUnit != null ? String(editingSubscription.navPerUnit) : ""} placeholder="Auto-fetched from latest NAV on trade date" readOnly /></div>

        <div className="formRow"><label className="label">Units Allocated</label><input type="text" className="input dbColor" value={editingSubscription?.unitsAllocated != null ? String(editingSubscription.unitsAllocated) : ""} placeholder="Calculated on save" readOnly /></div>

        <div className="formRow"><label className="label">Received Amount</label><input type="number" className="input dbColor" name="receivedAmount" min="0" step="0.01" value={formData.receivedAmount} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Payment Method</label><select className="select dbColor" name="paymentMethodId" value={formData.paymentMethodId} onChange={handleChange}><option value="">Select Method</option>{options.paymentMethods.map((m) => <option key={m.id} value={m.id}>{m.methodName || m.methodCode || `Method ${m.id}`}</option>)}</select></div>

        <div className="formRow"><label className="label">Workflow Status</label><input type="text" className="input dbColor" value={editingSubscription?.transactionStatus?.statusName || editingSubscription?.transactionStatus?.statusCode || "Assigned automatically by system workflow"} readOnly /></div>

        <div className="formRow"><label className="label">Remarks</label><textarea className="input dbColor" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} /></div>

        <div className="formRow"><label className="label">Bank Statement</label><input key={`${editingSubscription?.id ?? "new"}-${params.form ? "open" : "closed"}`} type="file" className="input dbColor" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.csv" onChange={handleFileChange} /></div>

        {(bankStatement || editingSubscription?.bankStatementFileName) && (
          <div className="formRow" style={{ alignItems: "center" }}>
            <label className="label">Current File</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", width: "100%" }}>
              <span>{bankStatement?.name || editingSubscription?.bankStatementFileName}</span>
              {!!editingSubscription?.id && !!editingSubscription.bankStatementFileName && (
                <button
                  type="button"
                  className="submit pbColor lColor1"
                  style={{ width: "fit-content", padding: "8px 12px" }}
                  onClick={() => void onDownloadBankStatement(editingSubscription.id, editingSubscription.bankStatementFileName || undefined)}
                >
                  Download Current File
                </button>
              )}
            </div>
          </div>
        )}

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingSubscription ? "Updating..." : "Saving...") : (editingSubscription ? "Update Subscription" : "Save Subscription")}</button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Subscription</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };
