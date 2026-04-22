import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorBankAccounts from "../../../hooks/investor_management/useInvestorBankAccounts";
import type { InvestorBankAccount, CreateInvestorBankAccountDTO } from "../../../hooks/investor_management/useInvestorBankAccounts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorBankAccount[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorBankAccount) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorBankAccountsForm() {
  const { investorBankAccounts, loading, error, fetchInvestorBankAccounts, createInvestorBankAccount, updateInvestorBankAccount, deleteInvestorBankAccount } = useInvestorBankAccounts();
  const { investors, fetchInvestors } = useInvestors();
  const { currencies, fetchCurrencies } = useCurrencies();
  const [form, setForm] = useState(false);
  const [editingBankAccount, setEditingBankAccount] = useState<InvestorBankAccount | null>(null);

  useEffect(() => {
    fetchInvestorBankAccounts();
    fetchInvestors();
    fetchCurrencies();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this bank account?")) {
      await deleteInvestorBankAccount(id);
    }
  };

  const handleEdit = (item: InvestorBankAccount) => {
    setEditingBankAccount(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) setEditingBankAccount(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: investorBankAccounts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingBankAccount={editingBankAccount} onCreate={createInvestorBankAccount} onUpdate={updateInvestorBankAccount} options={{ investors, currencies }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorBankAccount>("accountName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const SortIcon = ({ field }: { field: keyof InvestorBankAccount }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = params.rows.filter((r) => {
    const hay = [r.investor?.displayName || "", r.bankName || "", r.accountName || "", r.accountNumber || "", r.currency?.currencyCode || ""].join(" ").toLowerCase();
    return hay.includes(searchTerm.toLowerCase());
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading"><span>Investor Bank Accounts</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Accounts</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search bank accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Investor</th>
            <th onClick={() => { setSortField("bankName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Bank <SortIcon field="bankName" /></th>
            <th onClick={() => { setSortField("accountName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Account Name <SortIcon field="accountName" /></th>
            <th onClick={() => { setSortField("accountNumber"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Account Number <SortIcon field="accountNumber" /></th>
            <th>Currency</th>
            <th>Primary</th>
            <th>Status</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.investor?.displayName || "-"}</td>
              <td>{row.bankName}</td>
              <td>{row.accountName}</td>
              <td>{row.accountNumber}</td>
              <td>{row.currency?.currencyCode || row.currency?.currencyName || "-"}</td>
              <td>{row.isPrimary ? "Yes" : "No"}</td>
              <td>{row.isActive ? "Active" : "Inactive"}</td>
              <td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={8} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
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

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingBankAccount ? "Edit Investor Bank Account" : "Add Investor Bank Account"}</h3>

        <div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{options.investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>
        {errors.investorId && <span className="error">{errors.investorId}</span>}

        <div className="formRow"><label className="label">Bank Name *</label><input className="input dbColor" name="bankName" value={formData.bankName} onChange={handleChange} /></div>
        {errors.bankName && <span className="error">{errors.bankName}</span>}

        <div className="formRow"><label className="label">Branch Name</label><input className="input dbColor" name="branchName" value={formData.branchName} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Account Name *</label><input className="input dbColor" name="accountName" value={formData.accountName} onChange={handleChange} /></div>
        {errors.accountName && <span className="error">{errors.accountName}</span>}

        <div className="formRow"><label className="label">Account Number *</label><input className="input dbColor" name="accountNumber" value={formData.accountNumber} onChange={handleChange} /></div>
        {errors.accountNumber && <span className="error">{errors.accountNumber}</span>}

        <div className="formRow"><label className="label">SWIFT Code</label><input className="input dbColor" name="swiftCode" value={formData.swiftCode} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">IBAN</label><input className="input dbColor" name="iban" value={formData.iban} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Currency</label><select className="select dbColor" name="currencyId" value={formData.currencyId} onChange={handleChange}><option value="">Select Currency</option>{options.currencies.map((c) => <option key={c.id} value={c.id}>{c.currencyCode || c.currencyName || `Currency ${c.id}`}</option>)}</select></div>

        <div className="formRow"><label className="label">Primary Account</label><input type="checkbox" className="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Active</label><input type="checkbox" className="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} /></div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingBankAccount ? "Updating..." : "Saving...") : (editingBankAccount ? "Update Bank Account" : "Save Bank Account")}</button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Bank Account</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
