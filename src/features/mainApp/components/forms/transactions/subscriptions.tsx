import { useEffect, useState } from "react";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import { FaArrowRotateLeft, FaArrowTrendUp, FaFileArrowDown, FaFileInvoiceDollar, FaRegCircleCheck } from "react-icons/fa6";
import { MdCancel, MdOutlineDoNotDisturbAlt } from "react-icons/md";
import useSubscriptions from "../../../hooks/transactions/useSubscriptions";
import type { Subscription, CreateSubscriptionDTO } from "../../../hooks/transactions/useSubscriptions";
import useTransactionOptions from "../../../hooks/transactions/useTransactionOptions";
import type { PaginationState } from "../../../shared/utils/pagination";
import { Badge, DataTable, Pagination, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchOptions().then((data) => setOptions({ funds: data.funds, shareClasses: data.shareClasses, investorAccounts: data.investorAccounts, paymentMethods: data.paymentMethods }));
  }, []);

  useEffect(() => {
    void fetchSubscriptions({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedSubscription = subscriptions.find((item) => String(item.id) === formRoute.editId);
    if (matchedSubscription) setEditingSubscription(matchedSubscription);
  }, [formRoute.editId, subscriptions]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this subscription?")) {
      await deleteSubscription(id);
    }
  };

  const handleEdit = (item: Subscription) => {
    setEditingSubscription(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingSubscription(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: subscriptions, pagination, loading, error, query, setQuery, form, setForm: handleFormVisibility, onEdit: handleEdit, onApprove: approveSubscription, onUnapprove: unapproveSubscription, onPost: postSubscription, onCancel: cancelSubscription, onReverse: reverseSubscription, onReverseApprove: approveSubscriptionReverse, onDelete: handleDelete, onDownloadReceipt: downloadSubscriptionReceiptPdf, onDownloadBankStatement: downloadSubscriptionBankStatement, onPageChange: (page) => void fetchSubscriptions({ paged: true, page, size: pagination.size, q: query }), onPageSizeChange: (size) => void fetchSubscriptions({ paged: true, page: 0, size, q: query }) }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingSubscription={editingSubscription} onCreate={createSubscription} onUpdate={updateSubscription} onDownloadBankStatement={downloadSubscriptionBankStatement} options={options} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const filtered = params.rows;
  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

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

  const columns: Column<Subscription>[] = [
    { key: "transactionReference", label: "Reference", sortable: true, width: "150px", render: (value) => <strong>{String(value || "-")}</strong> },
    {
      key: "investorAccount",
      label: "Investor Account",
      width: "220px",
      render: (value) => {
        const account = value as Subscription["investorAccount"];
        return (
          <div style={{ display: "grid", gap: 2 }}>
            <span style={{ fontWeight: 500, color: "var(--inv-ink-900)" }}>{account?.investor?.displayName || "-"}</span>
            <span style={{ fontSize: 11, color: "#64748b" }}>{account?.accountNumber || "Account not assigned"}</span>
          </div>
        );
      },
    },
    { key: "fund", label: "Fund", sortable: true, width: "150px", render: (value) => (value as Subscription["fund"])?.fundName || "-" },
    { key: "shareClass", label: "Share Class", width: "130px", render: (value) => (value as Subscription["shareClass"])?.classCode || (value as Subscription["shareClass"])?.className || "Fund default" },
    { key: "amountSubscribed", label: "Amount", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.fund?.baseCurrency?.currencyCode) },
    { key: "receivedAmount", label: "Received", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.fund?.baseCurrency?.currencyCode) },
    { key: "dealingDate", label: "Dealing Date", sortable: true },
    { key: "workflowStatus", label: "Status", sortable: true, render: (_, row) => <Badge variant={getWorkflowStatus(row).includes("APPROVED") || getWorkflowStatus(row) === "POSTED" ? "success" : getWorkflowStatus(row).includes("REVERSED") || getWorkflowStatus(row) === "CANCELLED" ? "danger" : "warning"}>{getWorkflowStatus(row).replaceAll("_", " ")}</Badge> },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="inv-action-rail">
          {!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.approvedAt && <button type="button" className="inv-action-btn inv-action-btn-success" title="Approve" onClick={() => params.onApprove(row.id)}><FaRegCircleCheck /><span>Approve</span></button>}
          {!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.approvedAt && <button type="button" className="inv-action-btn inv-action-btn-secondary" title="Unapprove" onClick={() => params.onUnapprove(row.id)}><MdOutlineDoNotDisturbAlt /><span>Unapprove</span></button>}
          {!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.approvedAt && <button type="button" className="inv-action-btn inv-action-btn-accent" title="Post" onClick={() => params.onPost(row.id)}><FaArrowTrendUp /><span>Post</span></button>}
          {!row.postedAt && !row.cancelledAt && !row.reversedAt && <button type="button" className="inv-action-btn inv-action-btn-danger" title="Cancel" onClick={() => params.onCancel(row.id)}><MdCancel /><span>Cancel</span></button>}
          {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !row.reversalRequestedAt && <button type="button" className="inv-action-btn inv-action-btn-neutral" title="Reverse" onClick={() => void handleReverse(row.id)}><FaArrowRotateLeft /><span>Reverse</span></button>}
          {!!row.postedAt && !row.cancelledAt && !row.reversedAt && !!row.reversalRequestedAt && !row.reversalApprovedAt && <button type="button" className="inv-action-btn inv-action-btn-primary" title="Reverse Approve" onClick={() => params.onReverseApprove(row.id)}><FaRegCircleCheck /><span>Rev. Approve</span></button>}
          {!row.postedAt && !row.cancelledAt && !row.reversedAt && <button type="button" className="inv-action-btn inv-action-btn-primary" title="Edit" onClick={() => params.onEdit(row)}><HiOutlinePencilSquare /><span>Edit</span></button>}
          <button type="button" className="inv-action-btn inv-action-btn-secondary" title="Receipt" onClick={() => void params.onDownloadReceipt(row.id)}><FaFileInvoiceDollar /><span>Receipt</span></button>
          {!!row.bankStatementFileName && <button type="button" className="inv-action-btn inv-action-btn-neutral" title="Bank Statement" onClick={() => void params.onDownloadBankStatement(row.id, row.bankStatementFileName || undefined)}><FaFileArrowDown /><span>Bank Slip</span></button>}
          <button type="button" className="inv-action-btn inv-action-btn-danger" title="Delete" onClick={() => params.onDelete(row.id)}><RiDeleteBin5Line /><span>Delete</span></button>
        </div>
      ),
      align: "center",
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Subscriptions</div>
          <div className="inv-toolbar-sub">Transactions Management</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{params.rows.length} / {params.pagination.totalElements}</span>
          </div>
          <div className="inv-search-wrap">
            <input
              className="inv-search"
              placeholder="Search subscriptions…"
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        emptyMessage="No subscriptions found"
      />

      <Pagination
        currentPage={params.pagination.page + 1}
        totalPages={totalPages}
        pageSize={params.pagination.size}
        totalItems={params.pagination.totalElements}
        onPageChange={(page) => params.onPageChange(page - 1)}
        onPageSizeChange={params.onPageSizeChange}
      />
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

  if (!params.form) return null;

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={() => params.setForm(false)}>
      <div className="inv-modal" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">{editingSubscription ? "Edit Subscription" : "Create Subscription"}</h3>
              <p className="inv-modal-subtitle">Capture investor inflow details, bank evidence, valuation references, and the dealing timeline.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={() => params.setForm(false)} aria-label="Close">x</button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Trade Setup</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label inv-label-req">Reference</label>
                  <input className={`inv-input${errors.transactionReference ? " inv-input-error" : ""}`} name="transactionReference" value={formData.transactionReference} onChange={handleChange} />
                  {errors.transactionReference && <span className="inv-error-msg">{errors.transactionReference}</span>}
                </div>
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label inv-label-req">Investor Account</label>
                  <select className={`inv-select${errors.investorAccountId ? " inv-input-error" : ""}`} name="investorAccountId" value={formData.investorAccountId} onChange={handleChange}>
                    <option value="">Select Account</option>
                    {options.investorAccounts.map((a) => <option key={a.id} value={a.id}>{a.investor?.displayName || "Unknown"} - {a.accountNumber || `Account ${a.id}`}</option>)}
                  </select>
                  {errors.investorAccountId && <span className="inv-error-msg">{errors.investorAccountId}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Fund</label>
                  <select className={`inv-select${errors.fundId ? " inv-input-error" : ""}`} name="fundId" value={formData.fundId} onChange={handleChange}>
                    <option value="">Select Fund</option>
                    {options.funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}
                  </select>
                  {errors.fundId && <span className="inv-error-msg">{errors.fundId}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label">Share Class</label>
                  <select className="inv-select" name="shareClassId" value={formData.shareClassId} onChange={handleChange}>
                    <option value="">Fund Default / Auto-select</option>
                    {availableShareClasses.map((shareClass) => <option key={shareClass.id} value={shareClass.id}>{shareClass.classCode || shareClass.className || `Class ${shareClass.id}`}{shareClass.classType ? ` · ${shareClass.classType}` : ""}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Dates And Funding</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Dealing Date</label>
                  <input type="date" className={`inv-input${errors.dealingDate ? " inv-input-error" : ""}`} name="dealingDate" value={formData.dealingDate} onChange={handleChange} />
                  {errors.dealingDate && <span className="inv-error-msg">{errors.dealingDate}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Trade Date</label>
                  <input type="date" className={`inv-input${errors.tradeDate ? " inv-input-error" : ""}`} name="tradeDate" value={formData.tradeDate} onChange={handleChange} />
                  {errors.tradeDate && <span className="inv-error-msg">{errors.tradeDate}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label">Settlement Date</label>
                  <input type="date" className="inv-input" name="settlementDate" value={formData.settlementDate} onChange={handleChange} />
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Amount Subscribed</label>
                  <input type="number" className={`inv-input${errors.amountSubscribed ? " inv-input-error" : ""}`} name="amountSubscribed" min="0" step="0.01" value={formData.amountSubscribed} onChange={handleChange} />
                  {errors.amountSubscribed && <span className="inv-error-msg">{errors.amountSubscribed}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label">Received Amount</label>
                  <input type="number" className="inv-input" name="receivedAmount" min="0" step="0.01" value={formData.receivedAmount} onChange={handleChange} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Payment Method</label>
                  <select className="inv-select" name="paymentMethodId" value={formData.paymentMethodId} onChange={handleChange}>
                    <option value="">Select Method</option>
                    {options.paymentMethods.map((m) => <option key={m.id} value={m.id}>{m.methodName || m.methodCode || `Method ${m.id}`}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Calculated References</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-field">
                  <label className="inv-label">NAV Per Unit</label>
                  <input type="text" className="inv-input" value={editingSubscription?.navPerUnit != null ? String(editingSubscription.navPerUnit) : ""} placeholder="Auto-fetched from latest NAV on trade date" readOnly />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Units Allocated</label>
                  <input type="text" className="inv-input" value={editingSubscription?.unitsAllocated != null ? String(editingSubscription.unitsAllocated) : ""} placeholder="Calculated on save" readOnly />
                </div>
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Workflow Status</label>
                  <input type="text" className="inv-input" value={editingSubscription?.transactionStatus?.statusName || editingSubscription?.transactionStatus?.statusCode || "Assigned automatically by system workflow"} readOnly />
                </div>
              </div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Notes And Evidence</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Remarks</label>
                  <textarea className="inv-textarea" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} />
                </div>
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Bank Statement</label>
                  <input key={`${editingSubscription?.id ?? "new"}-${params.form ? "open" : "closed"}`} type="file" className="inv-input" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.csv" onChange={handleFileChange} />
                </div>
                {(bankStatement || editingSubscription?.bankStatementFileName) && (
                  <div className="inv-form-col-span-2 inv-field">
                    <label className="inv-label">Current File</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
                      <span>{bankStatement?.name || editingSubscription?.bankStatementFileName}</span>
                      {!!editingSubscription?.id && !!editingSubscription.bankStatementFileName && (
                        <button type="button" className="inv-btn-generate" style={{ width: "fit-content" }} onClick={() => void onDownloadBankStatement(editingSubscription.id, editingSubscription.bankStatementFileName || undefined)}>
                          Download Current File
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>

          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
              <span className="inv-btn-submit-accent"></span>
              {isSubmitting ? (editingSubscription ? "Updating..." : "Saving...") : (editingSubscription ? "Update Subscription" : "Save Subscription")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return (
    <button className="inv-btn-create" onClick={() => params.setForm(true)}>
      <span className="inv-btn-create-icon">+</span>
      New Subscription
    </button>
  );
}
