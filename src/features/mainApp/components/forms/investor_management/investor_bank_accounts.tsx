import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestorBankAccounts from "../../../hooks/investor_management/useInvestorBankAccounts";
import type { InvestorBankAccount, CreateInvestorBankAccountDTO } from "../../../hooks/investor_management/useInvestorBankAccounts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorBankAccount[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorBankAccount) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorBankAccountsForm() {
  const { investorBankAccounts, loading, error, fetchInvestorBankAccounts, createInvestorBankAccount, updateInvestorBankAccount, deleteInvestorBankAccount } = useInvestorBankAccounts();
  const { investors, fetchInvestors } = useInvestors();
  const { currencies, fetchCurrencies } = useCurrencies();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingBankAccount, setEditingBankAccount] = useState<InvestorBankAccount | null>(null);

  useEffect(() => {
    fetchInvestorBankAccounts();
    fetchInvestors();
    fetchCurrencies();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedBankAccount = investorBankAccounts.find((item) => String(item.id) === formRoute.editId);
    if (matchedBankAccount) setEditingBankAccount(matchedBankAccount);
  }, [formRoute.editId, investorBankAccounts]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this bank account?")) {
      await deleteInvestorBankAccount(id);
    }
  };

  const handleEdit = (item: InvestorBankAccount) => {
    setEditingBankAccount(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingBankAccount(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: investorBankAccounts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingBankAccount={editingBankAccount} onCreate={createInvestorBankAccount} onUpdate={updateInvestorBankAccount} options={{ investors, currencies }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.bankName || "", r.accountName || "", r.accountNumber || "", r.currency?.currencyCode || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: Column<InvestorBankAccount>[] = [
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorBankAccount["investor"]) => value?.displayName || "-" },
    { key: "bankName", label: "Bank", sortable: true },
    { key: "accountName", label: "Account Name", sortable: true },
    { key: "accountNumber", label: "Account Number", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    { key: "currency", label: "Currency", sortable: true, render: (value: InvestorBankAccount["currency"]) => value?.currencyCode || value?.currencyName || "-" },
    { key: "isPrimary", label: "Primary", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Yes" : "No"}</Badge> },
    { key: "isActive", label: "Status", sortable: true, render: (value) => <Badge variant={value ? "success" : "default"}>{value ? "Active" : "Inactive"}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Investor Bank Accounts"
        subtitle="Portfolio Management"
        stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} Accounts</span></StatsPill>}
        actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search bank accounts..." /><CreateButton onClick={() => params.setForm(true)}>New Bank Account</CreateButton></>}
      >
        <DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor bank accounts found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  editingBankAccount: InvestorBankAccount | null;
  onCreate: (data: CreateInvestorBankAccountDTO) => Promise<InvestorBankAccount>;
  onUpdate: (id: number, data: Partial<CreateInvestorBankAccountDTO>) => Promise<InvestorBankAccount>;
  options: { investors: any[]; currencies: any[] };
}

function Form({ params, editingBankAccount, onCreate, onUpdate, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState({
    investorId: "",
    bankName: "",
    branchName: "",
    accountName: "",
    accountNumber: "",
    swiftCode: "",
    iban: "",
    currencyId: "",
    isPrimary: false,
    isActive: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingBankAccount) {
      setFormData({
        investorId: editingBankAccount.investor?.id ? String(editingBankAccount.investor.id) : "",
        bankName: editingBankAccount.bankName || "",
        branchName: editingBankAccount.branchName || "",
        accountName: editingBankAccount.accountName || "",
        accountNumber: editingBankAccount.accountNumber || "",
        swiftCode: editingBankAccount.swiftCode || "",
        iban: editingBankAccount.iban || "",
        currencyId: editingBankAccount.currency?.id ? String(editingBankAccount.currency.id) : "",
        isPrimary: !!editingBankAccount.isPrimary,
        isActive: editingBankAccount.isActive ?? true,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", bankName: "", branchName: "", accountName: "", accountNumber: "", swiftCode: "", iban: "", currencyId: "", isPrimary: false, isActive: true });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingBankAccount, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.bankName.trim()) v.bankName = "Bank name required";
    if (!formData.accountName.trim()) v.accountName = "Account name required";
    if (!formData.accountNumber.trim()) v.accountNumber = "Account number required";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateInvestorBankAccountDTO = {
        investor: { id: Number(formData.investorId) },
        bankName: formData.bankName,
        branchName: formData.branchName || undefined,
        accountName: formData.accountName,
        accountNumber: formData.accountNumber,
        swiftCode: formData.swiftCode || undefined,
        iban: formData.iban || undefined,
        currency: formData.currencyId ? { id: Number(formData.currencyId) } : undefined,
        isPrimary: formData.isPrimary,
        isActive: formData.isActive,
      };

      if (editingBankAccount) {
        await onUpdate(editingBankAccount.id, payload);
      } else {
        await onCreate(payload);
      }
      setFormData({ investorId: "", bankName: "", branchName: "", accountName: "", accountNumber: "", swiftCode: "", iban: "", currencyId: "", isPrimary: false, isActive: true });
      setErrors({});
      setFriendlyError(null);
      params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingBankAccount ? "Failed to update bank account." : "Failed to save bank account.");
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
                <path d="M3 10h18" />
                <path d="M4 10V6l8-3 8 3v4" />
                <path d="M5 10v8" />
                <path d="M9 10v8" />
                <path d="M15 10v8" />
                <path d="M19 10v8" />
                <path d="M3 18h18" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingBankAccount ? "Edit Bank Account" : "New Bank Account"}</div>
              <div className="inv-modal-subtitle">{editingBankAccount ? `Updating ${editingBankAccount.accountNumber}` : "Register an investor settlement bank account"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Bank Account Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {options.investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Bank Name" req error={errors.bankName}>
                <input className={`inv-input${errors.bankName ? " inv-input-error" : ""}`} name="bankName" value={formData.bankName} onChange={handleChange} />
              </F>
              <F label="Branch Name">
                <input className="inv-input" name="branchName" value={formData.branchName} onChange={handleChange} />
              </F>
              <F label="Account Name" req error={errors.accountName}>
                <input className={`inv-input${errors.accountName ? " inv-input-error" : ""}`} name="accountName" value={formData.accountName} onChange={handleChange} />
              </F>
              <F label="Account Number" req error={errors.accountNumber}>
                <input className={`inv-input${errors.accountNumber ? " inv-input-error" : ""}`} name="accountNumber" value={formData.accountNumber} onChange={handleChange} />
              </F>
              <F label="Currency">
                <select className="inv-select" name="currencyId" value={formData.currencyId} onChange={handleChange}>
                  <option value="">Select currency...</option>
                  {options.currencies.map((c) => <option key={c.id} value={c.id}>{c.currencyCode || c.currencyName || `Currency ${c.id}`}</option>)}
                </select>
              </F>
              <F label="SWIFT Code">
                <input className="inv-input" name="swiftCode" value={formData.swiftCode} onChange={handleChange} />
              </F>
              <F label="IBAN">
                <input className="inv-input" name="iban" value={formData.iban} onChange={handleChange} />
              </F>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Record Status</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label">
                    <input type="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} />
                    Primary account
                  </label>
                  <label className="inv-checkbox-label" style={{ marginLeft: 24 }}>
                    <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />
                    Active account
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
            {isSubmitting ? (editingBankAccount ? "Updating..." : "Saving...") : (editingBankAccount ? "Update Bank Account" : "Save Bank Account")}
          </button>
        </div>
      </div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
