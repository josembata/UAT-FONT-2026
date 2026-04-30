import { useEffect, useMemo, useState } from "react";
import { CreateButton } from "../CreateButton";
import { ImStatsBars } from "react-icons/im";
import { FaStar } from "react-icons/fa";
import useFundBankAccounts from "../../../hooks/funds/useFundBankAccounts";
import type { FundBankAccount, CreateFundBankAccountDTO } from "../../../hooks/funds/useFundBankAccounts";
import useFunds from "../../../hooks/funds/useFunds";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import { RiDeleteBin5Line } from "react-icons/ri";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../DataTable";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    accounts: FundBankAccount[];
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: (arg: boolean) => void;
    filterFund: string;
    setFilterFund: (val: string) => void;
    onDelete: (id: number) => Promise<void>;
    onApprove: (id: number) => Promise<void>;
  };
}

export default function FundBankAccountsForm() {
  const { accounts, loading, error, fetchAccounts, createAccount, deleteAccount, approveAccount } = useFundBankAccounts();
  const { funds, fetchFunds } = useFunds();
  const { currencies, fetchCurrencies } = useCurrencies();
  const [form, setForm] = useState<boolean>(false);
  const [filterFund, setFilterFund] = useState<string>("all");

  useEffect(() => {
    fetchAccounts();
    fetchFunds();
    fetchCurrencies();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this bank account?")) {
      await deleteAccount(id);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ accounts, loading, error, form, setForm, filterFund, setFilterFund, onDelete: handleDelete, onApprove: approveAccount }} />
      <Form
        params={{ form, setForm }}
        funds={funds.map((f) => ({ id: f.id, name: f.fundName }))}
        currencies={currencies.map((c) => ({ id: c.id, code: c.currencyCode, name: c.currencyName }))}
        onCreate={createAccount}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const normalized = useMemo(() => params.accounts.map((a) => ({
    ...a,
    fundName: a.fund?.fundName || "-",
    fundId: a.fund?.id || 0,
    currencyCode: a.currency?.currencyCode || "-",
  })), [params.accounts]);

  const filteredData = useMemo(() => normalized.filter((row) => {
    const text = [row.fundName, row.bankName, row.accountName, row.accountNumber, row.currencyCode].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFund = params.filterFund === "all" || row.fundId.toString() === params.filterFund;
    return matchesSearch && matchesFund;
  }), [normalized, params.filterFund, searchTerm]);

  const totalCount = params.accounts.length;
  const visibleCount = filteredData.length;

  const maskAccountNumber = (accountNumber: string) => {
    if (accountNumber.length <= 4) return accountNumber;
    return "****" + accountNumber.slice(-4);
  };

  const columns: Column<typeof filteredData[number]>[] = [
    { key: "fundName", label: "Fund", sortable: true },
    { key: "bankName", label: "Bank", sortable: true },
    { key: "accountName", label: "Account Name", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value}</span> },
    { key: "accountNumber", label: "Account Number", render: (value) => maskAccountNumber(String(value)) },
    { key: "currencyCode", label: "Currency", sortable: true, width: "120px" },
    { key: "isPrimary", label: "Primary", sortable: true, width: "120px", align: "center", render: (value) => value ? <FaStar className="mx-auto text-[#c98932]" /> : <span className="text-[var(--color-slate-400)]">-</span> },
    { key: "isActive", label: "Status", sortable: true, width: "130px", render: (value) => <Badge variant={value ? "success" : "danger"}>{value ? "Active" : "Inactive"}</Badge> },
    {
      key: "id",
      label: "Actions",
      width: "180px",
      align: "right",
      render: (_, row) => (
        <div className="flex flex-wrap justify-end gap-2">
          {!row.isActive && (
            <button
              type="button"
              className="rounded-[14px] border border-[rgba(10,110,95,0.14)] bg-[rgba(10,110,95,0.08)] px-3 py-2 text-xs font-semibold text-[#0a6e5f] transition-colors hover:bg-[rgba(10,110,95,0.12)]"
              onClick={() => params.onApprove(row.id)}
            >
              Approve
            </button>
          )}
          <button
            type="button"
            className="rounded-[14px] bg-[linear-gradient(135deg,#8f2d56,#c73e1d)] p-2.5 text-white shadow-[0_8px_18px_rgba(143,45,86,0.13)] transition-all hover:-translate-y-0.5"
            title="Delete"
            onClick={() => params.onDelete(row.id)}
          >
            <RiDeleteBin5Line />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Fund Bank Accounts"
        subtitle="Cash Settlement"
        stats={
          <StatsPill>
            <ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" />
            <span className="text-sm font-semibold">{visibleCount} of {totalCount} Accounts</span>
          </StatsPill>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search accounts..." />
            <CreateButton onClick={() => params.setForm(true)}>Add Bank Account</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <select className="select dbColor min-w-[220px]" value={params.filterFund} onChange={(e) => params.setFilterFund(e.target.value)}>
            <option value="all">All Funds</option>
            {Array.from(new Map(normalized.filter((a) => a.fundId).map((a) => [a.fundId, a.fundName])).entries()).map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
        <DataTable data={filteredData} columns={columns} rowKey="id" loading={params.loading} emptyMessage="No bank accounts found" />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  funds: { id: number; name: string }[];
  currencies: { id: number; code: string; name: string }[];
  onCreate: (data: CreateFundBankAccountDTO) => Promise<FundBankAccount>;
}

function Form({ params, funds, currencies, onCreate }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    fundId: "",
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const validate = () => {
    const v: Record<string, string> = {};
    if (!formData.fundId) v.fundId = "Fund is required";
    if (!formData.bankName.trim()) v.bankName = "Bank name is required";
    if (!formData.accountName.trim()) v.accountName = "Account name is required";
    if (!formData.accountNumber.trim()) v.accountNumber = "Account number is required";
    if (!formData.currencyId) v.currencyId = "Currency is required";
    return v;
  };

  const handleSubmit = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreate({
        fund: { id: Number(formData.fundId) },
        bankName: formData.bankName,
        branchName: formData.branchName || undefined,
        accountName: formData.accountName,
        accountNumber: formData.accountNumber,
        swiftCode: formData.swiftCode || undefined,
        iban: formData.iban || undefined,
        currency: { id: Number(formData.currencyId) },
        isPrimary: formData.isPrimary,
        isActive: formData.isActive,
      });
      setFormData({ fundId: "", bankName: "", branchName: "", accountName: "", accountNumber: "", swiftCode: "", iban: "", currencyId: "", isPrimary: false, isActive: true });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to create bank account" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;

  const F = ({ label, req, error, children }: { label: string; req?: boolean; error?: string; children: React.ReactNode }) => (
    <div className="inv-field">
      <label className={`inv-label${req ? " inv-label-req" : ""}`}>{label}</label>
      {children}
      {error && <span className="inv-error-msg">{error}</span>}
    </div>
  );

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10h18" />
                <path d="M4 10V6l8-3 8 3v4" />
                <path d="M3 18h18" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">New Fund Bank Account</div>
              <div className="inv-modal-subtitle">Register a settlement account for the fund</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Account Setup</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Fund" req error={errors.fundId}>
                <select name="fundId" value={formData.fundId} onChange={handleChange} className={`inv-select${errors.fundId ? " inv-input-error" : ""}`}>
                  <option value="">Select fund...</option>
                  {funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </F>
              <F label="Currency" req error={errors.currencyId}>
                <select name="currencyId" value={formData.currencyId} onChange={handleChange} className={`inv-select${errors.currencyId ? " inv-input-error" : ""}`}>
                  <option value="">Select currency...</option>
                  {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
              </F>
              <F label="Bank Name" req error={errors.bankName}>
                <input name="bankName" value={formData.bankName} onChange={handleChange} className={`inv-input${errors.bankName ? " inv-input-error" : ""}`} />
              </F>
              <F label="Account Name" req error={errors.accountName}>
                <input name="accountName" value={formData.accountName} onChange={handleChange} className={`inv-input${errors.accountName ? " inv-input-error" : ""}`} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Account Number" req error={errors.accountNumber}>
                  <input name="accountNumber" value={formData.accountNumber} onChange={handleChange} className={`inv-input${errors.accountNumber ? " inv-input-error" : ""}`} />
                </F>
              </div>
              <F label="SWIFT Code">
                <input name="swiftCode" value={formData.swiftCode} onChange={handleChange} className="inv-input" />
              </F>
              <F label="IBAN">
                <input name="iban" value={formData.iban} onChange={handleChange} className="inv-input" />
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
                  <label className="inv-checkbox-label"><input type="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} />Primary Account</label>
                  <label className="inv-checkbox-label" style={{ marginLeft: 24 }}><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />Active</label>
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
            {isSubmitting ? "Creating..." : "Add Account"}
          </button>
        </div>
      </div>
    </div>
  );
}
