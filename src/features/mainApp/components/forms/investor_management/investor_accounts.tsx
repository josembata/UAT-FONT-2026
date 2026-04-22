import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorAccounts from "../../../hooks/investor_management/useInvestorAccounts";
import type { InvestorAccount, CreateInvestorAccountDTO } from "../../../hooks/investor_management/useInvestorAccounts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useFunds from "../../../hooks/funds/useFunds";
import useAccountStatuses from "../../../hooks/investor_config/useAccountStatuses";
import useInvestorBankAccounts from "../../../hooks/investor_management/useInvestorBankAccounts";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorAccount[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorAccount) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorAccountsForm() {
  const { investorAccounts, loading, error, fetchInvestorAccounts, createInvestorAccount, updateInvestorAccount, deleteInvestorAccount } = useInvestorAccounts();
  const { investors, fetchInvestors } = useInvestors();
  const { funds, fetchFunds } = useFunds();
  const { statuses: accountStatuses, fetchStatuses: fetchAccountStatuses } = useAccountStatuses();
  const { investorBankAccounts, fetchInvestorBankAccounts } = useInvestorBankAccounts();
  const [form, setForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<InvestorAccount | null>(null);

  useEffect(() => {
    fetchInvestorAccounts();
    fetchInvestors();
    fetchFunds();
    fetchAccountStatuses();
    fetchInvestorBankAccounts();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this investor account?")) {
      await deleteInvestorAccount(id);
    }
  };

  const handleEdit = (item: InvestorAccount) => {
    setEditingAccount(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingAccount(null);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: investorAccounts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingAccount={editingAccount} onCreate={createInvestorAccount} onUpdate={updateInvestorAccount} options={{ investors, funds, accountStatuses, investorBankAccounts }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorAccount>("accountNumber");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const SortIcon = ({ field }: { field: keyof InvestorAccount }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = params.rows.filter((r) => {
    const hay = [r.accountNumber, r.investor?.displayName || "", r.fund?.fundName || "", r.accountStatus?.statusName || "", r.accountStatus?.statusCode || ""].join(" ").toLowerCase();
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
        <h2 className="heading"><span>Investor Accounts</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Accounts</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search investor accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => { setSortField("accountNumber"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Account # <SortIcon field="accountNumber" /></th>
            <th>Investor</th>
            <th>Fund</th>
            <th>Status</th>
            <th>Opened</th>
            <th>Closed</th>
            <th>Tax Exempt</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.accountNumber}</strong></td>
              <td>{row.investor?.displayName || "-"}</td>
              <td>{row.fund?.fundName || "-"}</td>
              <td>{row.accountStatus?.statusName || row.accountStatus?.statusCode || "-"}</td>
              <td>{row.openedDate || "-"}</td>
              <td>{row.closedDate || "-"}</td>
              <td>{row.taxExempt ? "Yes" : "No"}</td>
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
      setErrors({
        ...(parsed.field ? { [parsed.field]: parsed.message } : {}),
        submit: parsed.message,
      });
      setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingAccount ? "Edit Investor Account" : "Add Investor Account"}</h3>

        <div className="formRow"><label className="label">Account Number *</label><input className="input dbColor" name="accountNumber" value={formData.accountNumber} onChange={handleChange} /></div>
        {errors.accountNumber && <span className="error">{errors.accountNumber}</span>}

        <div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{options.investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>
        {errors.investorId && <span className="error">{errors.investorId}</span>}

        <div className="formRow"><label className="label">Fund *</label><select className="select dbColor" name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select Fund</option>{options.funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}</select></div>
        {errors.fundId && <span className="error">{errors.fundId}</span>}

        <div className="formRow"><label className="label">Account Status *</label><select className="select dbColor" name="accountStatusId" value={formData.accountStatusId} onChange={handleChange}><option value="">Select Status</option>{options.accountStatuses.map((s) => <option key={s.id} value={s.id}>{s.statusName || s.statusCode || `Status ${s.id}`}</option>)}</select></div>
        {errors.accountStatusId && <span className="error">{errors.accountStatusId}</span>}

        <div className="formRow"><label className="label">Opened Date *</label><input type="date" className="input dbColor" name="openedDate" value={formData.openedDate} onChange={handleChange} /></div>
        {errors.openedDate && <span className="error">{errors.openedDate}</span>}

        <div className="formRow"><label className="label">Closed Date</label><input type="date" className="input dbColor" name="closedDate" value={formData.closedDate} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Settlement Bank Account</label><select className="select dbColor" name="settlementBankAccountId" value={formData.settlementBankAccountId} onChange={handleChange}><option value="">Select Bank Account</option>{options.investorBankAccounts.map((b) => <option key={b.id} value={b.id}>{b.bankName || "Bank"} - {b.accountNumber || `Account ${b.id}`}</option>)}</select></div>

        <div className="formRow"><label className="label">Tax Exempt</label><input type="checkbox" className="checkbox" name="taxExempt" checked={formData.taxExempt} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Withholding Tax Rate</label><input type="number" min="0" step="0.000001" className="input dbColor" name="withholdingTaxRate" value={formData.withholdingTaxRate} onChange={handleChange} /></div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingAccount ? "Updating..." : "Saving...") : (editingAccount ? "Update Account" : "Save Account")}</button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Account</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
