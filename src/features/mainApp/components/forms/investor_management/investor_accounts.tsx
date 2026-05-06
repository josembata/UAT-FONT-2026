import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestorAccounts from "../../../hooks/investor_management/useInvestorAccounts";
import type { InvestorAccount, CreateInvestorAccountDTO } from "../../../hooks/investor_management/useInvestorAccounts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useFunds from "../../../hooks/funds/useFunds";
import useAccountStatuses from "../../../hooks/investor_config/useAccountStatuses";
import useInvestorBankAccounts from "../../../hooks/investor_management/useInvestorBankAccounts";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorAccount[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorAccount) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorAccountsForm() {
  const { investorAccounts, loading, error, fetchInvestorAccounts, createInvestorAccount, updateInvestorAccount, deleteInvestorAccount } = useInvestorAccounts();
  const { investors, fetchInvestors } = useInvestors();
  const { funds, fetchFunds } = useFunds();
  const { statuses: accountStatuses, fetchStatuses: fetchAccountStatuses } = useAccountStatuses();
  const { investorBankAccounts, fetchInvestorBankAccounts } = useInvestorBankAccounts();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingAccount, setEditingAccount] = useState<InvestorAccount | null>(null);

  useEffect(() => {
    fetchInvestorAccounts();
    fetchInvestors();
    fetchFunds();
    fetchAccountStatuses();
    fetchInvestorBankAccounts();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedAccount = investorAccounts.find((item) => String(item.id) === formRoute.editId);
    if (matchedAccount) setEditingAccount(matchedAccount);
  }, [formRoute.editId, investorAccounts]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this investor account?")) {
      await deleteInvestorAccount(id);
    }
  };

  const handleEdit = (item: InvestorAccount) => {
    setEditingAccount(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingAccount(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: investorAccounts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingAccount={editingAccount} onCreate={createInvestorAccount} onUpdate={updateInvestorAccount} options={{ investors, funds, accountStatuses, investorBankAccounts }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = params.rows.filter((r) => {
    const hay = [r.accountNumber, r.investor?.displayName || "", r.fund?.fundName || "", r.accountStatus?.statusName || "", r.accountStatus?.statusCode || ""].join(" ").toLowerCase();
    return hay.includes(searchTerm.toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: Column<InvestorAccount>[] = [
    { key: "accountNumber", label: "Account #", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value || "-"}</span> },
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorAccount["investor"]) => value?.displayName || "-" },
    { key: "fund", label: "Fund", sortable: true, render: (value: InvestorAccount["fund"]) => value?.fundName || "-" },
    {
      key: "accountStatus",
      label: "Status",
      sortable: true,
      render: (value: InvestorAccount["accountStatus"]) => {
        const status = value?.statusName || value?.statusCode || "-";
        const lowered = status.toLowerCase();
        const variant = lowered.includes("active") ? "success" : lowered.includes("pending") ? "warning" : "default";
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    { key: "openedDate", label: "Opened", sortable: true, render: (value) => value || "-" },
    { key: "closedDate", label: "Closed", sortable: true, render: (value) => value || "-" },
    { key: "taxExempt", label: "Tax Exempt", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Yes" : "No"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Investor Accounts"
        subtitle="Portfolio Management"
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} Accounts</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search investor accounts..." /><CreateButton onClick={() => params.setForm(true)}>New Account</CreateButton></>}
      >
        <DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor accounts found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  editingAccount: InvestorAccount | null;
  onCreate: (data: CreateInvestorAccountDTO) => Promise<InvestorAccount>;
  onUpdate: (id: number, data: Partial<CreateInvestorAccountDTO>) => Promise<InvestorAccount>;
  options: { investors: any[]; funds: any[]; accountStatuses: any[]; investorBankAccounts: any[] };
}

function Form({ params, editingAccount, onCreate, onUpdate, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState({
    accountNumber: "",
    investorId: "",
    fundId: "",
    accountStatusId: "",
    openedDate: "",
    closedDate: "",
    settlementBankAccountId: "",
    taxExempt: false,
    withholdingTaxRate: "0",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingAccount) {
      setFormData({
        accountNumber: editingAccount.accountNumber || "",
        investorId: editingAccount.investor?.id ? String(editingAccount.investor.id) : "",
        fundId: editingAccount.fund?.id ? String(editingAccount.fund.id) : "",
        accountStatusId: editingAccount.accountStatus?.id ? String(editingAccount.accountStatus.id) : "",
        openedDate: editingAccount.openedDate || "",
        closedDate: editingAccount.closedDate || "",
        settlementBankAccountId: editingAccount.settlementBankAccount?.id ? String(editingAccount.settlementBankAccount.id) : "",
        taxExempt: !!editingAccount.taxExempt,
        withholdingTaxRate: String(editingAccount.withholdingTaxRate ?? 0),
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({
        accountNumber: "",
        investorId: "",
        fundId: "",
        accountStatusId: "",
        openedDate: "",
        closedDate: "",
        settlementBankAccountId: "",
        taxExempt: false,
        withholdingTaxRate: "0",
      });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingAccount, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.accountNumber.trim()) v.accountNumber = "Account number required";
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.fundId) v.fundId = "Fund required";
    if (!formData.accountStatusId) v.accountStatusId = "Account status required";
    if (!formData.openedDate) v.openedDate = "Opened date required";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateInvestorAccountDTO = {
        accountNumber: formData.accountNumber,
        investor: { id: Number(formData.investorId) },
        fund: { id: Number(formData.fundId) },
        accountStatus: { id: Number(formData.accountStatusId) },
        openedDate: formData.openedDate,
        closedDate: formData.closedDate || undefined,
        settlementBankAccount: formData.settlementBankAccountId ? { id: Number(formData.settlementBankAccountId) } : undefined,
        taxExempt: formData.taxExempt,
        withholdingTaxRate: Number(formData.withholdingTaxRate || 0),
      };

      if (editingAccount) {
        await onUpdate(editingAccount.id, payload);
      } else {
        await onCreate(payload);
      }
      setFormData({ accountNumber: "", investorId: "", fundId: "", accountStatusId: "", openedDate: "", closedDate: "", settlementBankAccountId: "", taxExempt: false, withholdingTaxRate: "0" });
      setErrors({});
      setFriendlyError(null);
      params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingAccount ? "Failed to update investor account." : "Failed to save investor account.");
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
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 10h18" />
                <path d="M7 15h4" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingAccount ? "Edit Investor Account" : "New Investor Account"}</div>
              <div className="inv-modal-subtitle">{editingAccount ? `Updating ${editingAccount.accountNumber}` : "Open and configure an investor fund account"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Account Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Account Number" req error={errors.accountNumber}>
                <input className={`inv-input${errors.accountNumber ? " inv-input-error" : ""}`} name="accountNumber" value={formData.accountNumber} onChange={handleChange} />
              </F>
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {options.investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Fund" req error={errors.fundId}>
                <select className={`inv-select${errors.fundId ? " inv-input-error" : ""}`} name="fundId" value={formData.fundId} onChange={handleChange}>
                  <option value="">Select fund...</option>
                  {options.funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}
                </select>
              </F>
              <F label="Account Status" req error={errors.accountStatusId}>
                <select className={`inv-select${errors.accountStatusId ? " inv-input-error" : ""}`} name="accountStatusId" value={formData.accountStatusId} onChange={handleChange}>
                  <option value="">Select status...</option>
                  {options.accountStatuses.map((s) => <option key={s.id} value={s.id}>{s.statusName || s.statusCode || `Status ${s.id}`}</option>)}
                </select>
              </F>
              <F label="Opened Date" req error={errors.openedDate}>
                <input type="date" className={`inv-input${errors.openedDate ? " inv-input-error" : ""}`} name="openedDate" value={formData.openedDate} onChange={handleChange} />
              </F>
              <F label="Closed Date">
                <input type="date" className="inv-input" name="closedDate" value={formData.closedDate} onChange={handleChange} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Settlement Bank Account">
                  <select className="inv-select" name="settlementBankAccountId" value={formData.settlementBankAccountId} onChange={handleChange}>
                    <option value="">Select bank account...</option>
                    {options.investorBankAccounts.map((b) => <option key={b.id} value={b.id}>{b.bankName || "Bank"} - {b.accountNumber || `Account ${b.id}`}</option>)}
                  </select>
                </F>
              </div>
              <F label="Withholding Tax Rate">
                <input type="number" min="0" step="0.000001" className="inv-input" name="withholdingTaxRate" value={formData.withholdingTaxRate} onChange={handleChange} />
              </F>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Tax Profile</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label">
                    <input type="checkbox" name="taxExempt" checked={formData.taxExempt} onChange={handleChange} />
                    Tax exempt account
                  </label>
                </div>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingAccount ? "Updating..." : "Saving...") : (editingAccount ? "Update Account" : "Save Account")}
          </button>
        </div>
      </div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
