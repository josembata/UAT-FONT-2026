import { useEffect, useState, useMemo } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton, RefreshButton } from "../CreateButton";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import { FaStar } from "react-icons/fa";
import { CreateButton } from "../CreateButton";
import useFundBankAccounts from "../../../hooks/funds/useFundBankAccounts";
import type { FundBankAccount, CreateFundBankAccountDTO } from "../../../hooks/funds/useFundBankAccounts";
import useFunds from "../../../hooks/funds/useFunds";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";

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
  const [sortField, setSortField] = useState<"bankName" | "accountName" | "isPrimary" | "isActive">("accountName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: "bankName" | "accountName" | "isPrimary" | "isActive") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: "bankName" | "accountName" | "isPrimary" | "isActive" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const normalized = params.accounts.map((a) => ({
    ...a,
    fundName: a.fund?.fundName || "-",
    fundId: a.fund?.id || 0,
    currencyCode: a.currency?.currencyCode || "-",
  }));

  const filteredData = normalized.filter((row) => {
    const text = [row.fundName, row.bankName, row.accountName, row.accountNumber, row.currencyCode].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFund = params.filterFund === "all" || row.fundId.toString() === params.filterFund;
    return matchesSearch && matchesFund;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    return sortDirection === "asc" ? Number(aValue) - Number(bValue) : Number(bValue) - Number(aValue);
  });

  const totalCount = params.accounts.length;
  const visibleCount = filteredData.length;

  const maskAccountNumber = (accountNumber: string) => {
    if (accountNumber.length <= 4) return accountNumber;
    return "****" + accountNumber.slice(-4);
  };

  return (
    <div className="p-0">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Fund Bank Accounts</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Accounts</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <select className="select dbColor" value={params.filterFund} onChange={(e) => params.setFilterFund(e.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Funds</option>
          {Array.from(new Map(normalized.filter((a) => a.fundId).map((a) => [a.fundId, a.fundName])).entries()).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Fund</th>
            <th onClick={() => handleSortClick("bankName")}>Bank <SortIcon field="bankName" /></th>
            <th onClick={() => handleSortClick("accountName")}>Account Name <SortIcon field="accountName" /></th>
            <th>Account Number</th>
            <th>Currency</th>
            <th onClick={() => handleSortClick("isPrimary")}>Primary <SortIcon field="isPrimary" /></th>
            <th onClick={() => handleSortClick("isActive")}>Status <SortIcon field="isActive" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.fundName}</td>
              <td>{row.bankName}</td>
              <td>{row.accountName}</td>
              <td>{maskAccountNumber(row.accountNumber)}</td>
              <td>{row.currencyCode}</td>
              <td style={{ textAlign: "center" }}>{row.isPrimary ? <FaStar style={{ color: "#fbbf24" }} /> : "-"}</td>
              <td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td>
              <td><div className="actions-column" style={{ gap: "6px" }}>{!row.isActive && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onApprove(row.id)}>Approve</button>}<span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td>
            </tr>
          ))}
          {sortedData.length === 0 && (
            <tr>
              <td colSpan={8} className="no-results">{params.loading ? "Loading..." : "No results found"}</td>
            </tr>
          )}
        </tbody>
      </table>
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

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>Add Bank Account</h3>

        <div className="formRow"><label className="label">Fund *</label><select name="fundId" value={formData.fundId} onChange={handleChange} className="select dbColor"><option value="">Select fund</option>{funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.fundId && <span className="error">{errors.fundId}</span>}</div>

        <div className="formRow"><label className="label">Bank Name *</label><input name="bankName" value={formData.bankName} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.bankName && <span className="error">{errors.bankName}</span>}</div>

        <div className="formRow"><label className="label">Account Name *</label><input name="accountName" value={formData.accountName} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.accountName && <span className="error">{errors.accountName}</span>}</div>

        <div className="formRow"><label className="label">Account Number *</label><input name="accountNumber" value={formData.accountNumber} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.accountNumber && <span className="error">{errors.accountNumber}</span>}</div>

        <div className="formRow"><label className="label">Currency *</label><select name="currencyId" value={formData.currencyId} onChange={handleChange} className="select dbColor"><option value="">Select currency</option>{currencies.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.currencyId && <span className="error">{errors.currencyId}</span>}</div>

        <div className="formRow"><label className="label">SWIFT Code</label><input name="swiftCode" value={formData.swiftCode} onChange={handleChange} className="input dbColor" /></div>
        <div className="formRow"><label className="label">IBAN</label><input name="iban" value={formData.iban} onChange={handleChange} className="input dbColor" /></div>
        <div className="formRow"><label className="label">Primary Account</label><input type="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} className="checkbox" /></div>
        <div className="formRow"><label className="label">Active</label><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Add Account"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(!params.form)}>Add Bank Account</CreateButton>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
