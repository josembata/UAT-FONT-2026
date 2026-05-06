import { useEffect, useState } from "react";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { FaArrowRotateLeft, FaArrowTrendUp, FaFileInvoiceDollar, FaRegCircleCheck } from "react-icons/fa6";
import { MdCancel, MdOutlineDoNotDisturbAlt } from "react-icons/md";
import useRedemptions from "../../../hooks/transactions/useRedemptions";
import type { Redemption, CreateRedemptionDTO } from "../../../hooks/transactions/useRedemptions";
import useTransactionOptions from "../../../hooks/transactions/useTransactionOptions";
import type { PaginationState } from "../../../shared/utils/pagination";
import { Badge, DataTable, Pagination, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: Redemption[]; pagination: PaginationState; loading: boolean; error: string | null; query: string; setQuery: (value: string) => void; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: Redemption) => void; onApprove: (id: number) => Promise<void>; onUnapprove: (id: number) => Promise<void>; onPost: (id: number) => Promise<void>; onCancel: (id: number) => Promise<void>; onReverse: (id: number, reason?: string) => Promise<void>; onReverseApprove: (id: number) => Promise<void>; onDownloadReceipt: (id: number) => Promise<void>; onDelete: (id: number) => Promise<void>; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void } }

const initialFormData = {
  transactionReference: "",
  investorAccountId: "",
  fundId: "",
  shareClassId: "",
  dealingDate: "",
  tradeDate: "",
  settlementDate: "",
  unitsRedeemed: "",
  withholdingTaxAmount: "0",
  otherChargesAmount: "0",
  settlementBankAccountId: "",
  remarks: "",
  versionNo: "0",
};

export default function RedemptionsForm() {
  const { redemptions, loading, error, pagination, fetchRedemptions, createRedemption, updateRedemption, approveRedemption, unapproveRedemption, postRedemption, cancelRedemption, reverseRedemption, approveRedemptionReverse, downloadRedemptionReceiptPdf, deleteRedemption } = useRedemptions();
  const { fetchOptions } = useTransactionOptions();
  const [options, setOptions] = useState<{ funds: any[]; shareClasses: any[]; investorAccounts: any[]; investorBankAccounts: any[] }>({ funds: [], shareClasses: [], investorAccounts: [], investorBankAccounts: [] });
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingRedemption, setEditingRedemption] = useState<Redemption | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchOptions().then((data) => setOptions({ funds: data.funds, shareClasses: data.shareClasses, investorAccounts: data.investorAccounts, investorBankAccounts: data.investorBankAccounts }));
  }, []);

  useEffect(() => {
    void fetchRedemptions({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedRedemption = redemptions.find((item) => String(item.id) === formRoute.editId);
    if (matchedRedemption) setEditingRedemption(matchedRedemption);
  }, [formRoute.editId, redemptions]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this redemption?")) {
      await deleteRedemption(id);
    }
  };

  const handleEdit = (item: Redemption) => {
    setEditingRedemption(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingRedemption(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: redemptions, pagination, loading, error, query, setQuery, form, setForm: handleFormVisibility, onEdit: handleEdit, onApprove: approveRedemption, onUnapprove: unapproveRedemption, onPost: postRedemption, onCancel: cancelRedemption, onReverse: reverseRedemption, onReverseApprove: approveRedemptionReverse, onDownloadReceipt: downloadRedemptionReceiptPdf, onDelete: handleDelete, onPageChange: (page) => void fetchRedemptions({ paged: true, page, size: pagination.size, q: query }), onPageSizeChange: (size) => void fetchRedemptions({ paged: true, page: 0, size, q: query }) }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingRedemption={editingRedemption} onCreate={createRedemption} onUpdate={updateRedemption} options={options} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const filtered = params.rows;
  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

  const formatAmount = (value?: number | null, currencyCode?: string | null) => new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode || "USD", minimumFractionDigits: 2 }).format(value || 0);
  const getWorkflowStatus = (row: Redemption) => {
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

  const columns: Column<Redemption>[] = [
    { key: "transactionReference", label: "Reference", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    {
      key: "investorAccount",
      label: "Investor Account",
      render: (value) => {
        const account = value as Redemption["investorAccount"];
        return (
          <div style={{ display: "grid", gap: 2 }}>
            <span>{account?.investor?.displayName || "-"}</span>
            <span style={{ fontSize: 11, color: "#64748b" }}>{account?.accountNumber || "Account not assigned"}</span>
          </div>
        );
      },
    },
    { key: "fund", label: "Fund", sortable: true, render: (value) => (value as Redemption["fund"])?.fundName || "-" },
    { key: "shareClass", label: "Share Class", render: (value) => (value as Redemption["shareClass"])?.classCode || (value as Redemption["shareClass"])?.className || "Fund default" },
    { key: "unitsRedeemed", label: "Units", sortable: true, align: "right", render: (value) => Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 }) },
    { key: "netAmountPayable", label: "Net Amount", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.fund?.baseCurrency?.currencyCode) },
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
          <div className="inv-toolbar-title">Redemptions</div>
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
              placeholder="Search redemptions…"
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>

      {params.error && <div className="error" style={{ margin: "12px 16px 0" }}>{params.error}</div>}

      <DataTable
        data={filtered}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        emptyMessage="No redemptions found"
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
  editingRedemption: Redemption | null;
  onCreate: (data: CreateRedemptionDTO) => Promise<Redemption>;
  onUpdate: (id: number, data: CreateRedemptionDTO) => Promise<Redemption>;
  options: { funds: any[]; shareClasses: any[]; investorAccounts: any[]; investorBankAccounts: any[] };
}

function Form({ params, editingRedemption, onCreate, onUpdate, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableShareClasses = options.shareClasses.filter((shareClass) => {
    if (!formData.fundId) {
      return true;
    }
    return String(shareClass.fund?.id ?? "") === formData.fundId;
  });

  useEffect(() => {
    if (editingRedemption) {
      setFormData({
        transactionReference: editingRedemption.transactionReference || "",
        investorAccountId: editingRedemption.investorAccount?.id ? String(editingRedemption.investorAccount.id) : "",
        fundId: editingRedemption.fund?.id ? String(editingRedemption.fund.id) : "",
        shareClassId: editingRedemption.shareClass?.id ? String(editingRedemption.shareClass.id) : "",
        dealingDate: editingRedemption.dealingDate || "",
        tradeDate: editingRedemption.tradeDate || "",
        settlementDate: editingRedemption.settlementDate || "",
        unitsRedeemed: String(editingRedemption.unitsRedeemed ?? ""),
        withholdingTaxAmount: String(editingRedemption.withholdingTaxAmount ?? 0),
        otherChargesAmount: String(editingRedemption.otherChargesAmount ?? 0),
        settlementBankAccountId: editingRedemption.settlementBankAccount?.id ? String(editingRedemption.settlementBankAccount.id) : "",
        remarks: editingRedemption.remarks || "",
        versionNo: String(editingRedemption.versionNo ?? 0),
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData(initialFormData);
      setErrors({});
    }
  }, [editingRedemption, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === "fundId" ? { shareClassId: "" } : {}),
    }));
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.transactionReference.trim()) v.transactionReference = "Reference required";
    if (!formData.investorAccountId) v.investorAccountId = "Investor account required";
    if (!formData.fundId) v.fundId = "Fund required";
    if (!formData.dealingDate) v.dealingDate = "Dealing date required";
    if (!formData.tradeDate) v.tradeDate = "Trade date required";
    if (!formData.unitsRedeemed || Number(formData.unitsRedeemed) <= 0) v.unitsRedeemed = "Units must be greater than zero";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateRedemptionDTO = {
        transactionReference: formData.transactionReference,
        investorAccount: { id: Number(formData.investorAccountId) },
        fund: { id: Number(formData.fundId) },
        shareClass: formData.shareClassId ? { id: Number(formData.shareClassId) } : undefined,
        dealingDate: formData.dealingDate,
        tradeDate: formData.tradeDate,
        settlementDate: formData.settlementDate || undefined,
        unitsRedeemed: Number(formData.unitsRedeemed),
        withholdingTaxAmount: Number(formData.withholdingTaxAmount || 0),
        otherChargesAmount: Number(formData.otherChargesAmount || 0),
        settlementBankAccount: formData.settlementBankAccountId ? { id: Number(formData.settlementBankAccountId) } : undefined,
        remarks: formData.remarks || undefined,
        versionNo: formData.versionNo ? Number(formData.versionNo) : 0,
      };

      if (editingRedemption) {
        await onUpdate(editingRedemption.id, payload);
      } else {
        await onCreate(payload);
      }
      setFormData(initialFormData);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingRedemption ? "Failed to update redemption" : "Failed to save redemption" });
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
              <h3 className="inv-modal-title">{editingRedemption ? "Edit Redemption" : "Create Redemption"}</h3>
              <p className="inv-modal-subtitle">Configure the investor exit, settlement account, fees, and calculated redemption proceeds.</p>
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
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Units Redeemed</label>
                  <input type="number" className={`inv-input${errors.unitsRedeemed ? " inv-input-error" : ""}`} name="unitsRedeemed" min="0" step="0.000001" value={formData.unitsRedeemed} onChange={handleChange} />
                  {errors.unitsRedeemed && <span className="inv-error-msg">{errors.unitsRedeemed}</span>}
                </div>
              </div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Dates And Charges</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Trade Date</label>
                  <input type="date" className={`inv-input${errors.tradeDate ? " inv-input-error" : ""}`} name="tradeDate" value={formData.tradeDate} onChange={handleChange} />
                  {errors.tradeDate && <span className="inv-error-msg">{errors.tradeDate}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Dealing Date</label>
                  <input type="date" className={`inv-input${errors.dealingDate ? " inv-input-error" : ""}`} name="dealingDate" value={formData.dealingDate} onChange={handleChange} />
                  {errors.dealingDate && <span className="inv-error-msg">{errors.dealingDate}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label">Settlement Date</label>
                  <input type="date" className="inv-input" name="settlementDate" value={formData.settlementDate} onChange={handleChange} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Withholding Tax</label>
                  <input type="number" className="inv-input" name="withholdingTaxAmount" min="0" step="0.01" value={formData.withholdingTaxAmount} onChange={handleChange} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Other Charges</label>
                  <input type="number" className="inv-input" name="otherChargesAmount" min="0" step="0.01" value={formData.otherChargesAmount} onChange={handleChange} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Settlement Bank Account</label>
                  <select className="inv-select" name="settlementBankAccountId" value={formData.settlementBankAccountId} onChange={handleChange}>
                    <option value="">Select Bank Account</option>
                    {options.investorBankAccounts.map((b) => <option key={b.id} value={b.id}>{b.bankName || "Bank"} - {b.accountNumber || `Account ${b.id}`}</option>)}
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
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Workflow Status</label>
                  <input type="text" className="inv-input" value={editingRedemption?.transactionStatus?.statusName || editingRedemption?.transactionStatus?.statusCode || "Assigned automatically by system workflow"} readOnly />
                </div>
                <div className="inv-field">
                  <label className="inv-label">NAV Per Unit</label>
                  <input type="text" className="inv-input" value={editingRedemption?.navPerUnit != null ? String(editingRedemption.navPerUnit) : "Calculated automatically on save"} readOnly />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Gross Amount</label>
                  <input type="text" className="inv-input" value={editingRedemption?.grossAmount != null ? String(editingRedemption.grossAmount) : "Calculated automatically on save"} readOnly />
                </div>
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Net Amount Payable</label>
                  <input type="text" className="inv-input" value={editingRedemption?.netAmountPayable != null ? String(editingRedemption.netAmountPayable) : "Calculated automatically on save"} readOnly />
                </div>
              </div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Notes</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-form-col-span-2 inv-field">
                  <label className="inv-label">Remarks</label>
                  <textarea className="inv-textarea" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} />
                </div>
              </div>
            </div>

            {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>

          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
              <span className="inv-btn-submit-accent"></span>
              {isSubmitting ? (editingRedemption ? "Updating..." : "Saving...") : (editingRedemption ? "Update Redemption" : "Save Redemption")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(!params.form)} className="inv-btn-create"><span className="inv-btn-create-icon">+</span>New Redemption</button>;
}
