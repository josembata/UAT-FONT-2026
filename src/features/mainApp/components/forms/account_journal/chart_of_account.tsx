import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { ImStatsBars } from "react-icons/im";
import { MdEdit } from "react-icons/md";
import useAccountingAccounts, { type AccountingAccount, type AccountingAccountType } from "../../../hooks/account_journal/useAccountingAccounts";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: AccountingAccount[];
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: (arg: boolean) => void;
    onToggle: (id: number) => Promise<void>;
    onEdit: (account: AccountingAccount) => void;
  }
}

const accountTypes: AccountingAccountType[] = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];

export default function ChartOfAccount() {
  const { accounts, loading, error, fetchAccounts, createAccount, updateAccount, toggleAccountStatus } = useAccountingAccounts();
  const [form, setForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountingAccount | null>(null);

  useEffect(() => { fetchAccounts(); }, []);

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: accounts,
          loading,
          error,
          form,
          setForm,
          onToggle: toggleAccountStatus,
          onEdit: (account) => {
            setEditingAccount(account);
            setForm(true);
          },
        }}
      />
      <Form
        params={{ form, setForm }}
        onCreate={createAccount}
        onUpdate={updateAccount}
        editingAccount={editingAccount}
        onClose={() => setEditingAccount(null)}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof AccountingAccount>("accountCode");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const SortIcon = ({ field }: { field: keyof AccountingAccount }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = params.rows.filter((row) => {
    const matchesSearch = [row.accountCode, row.accountName].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || row.accountType === filterType;
    const matchesStatus = filterStatus === "all" || (filterStatus === "active" ? row.isActive : !row.isActive);
    return matchesSearch && matchesType && matchesStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  const activeCount = params.rows.filter((a) => a.isActive).length;

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading"><span>Chart of Accounts</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Accounts</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <button className="submit-btn" style={{ marginLeft: "10px", backgroundColor: "#64748b" }} onClick={() => params.onToggle(-1)} disabled>{params.loading ? "Loading..." : "Synced"}</button>
          <div className="table-search"><input type="text" placeholder="Search accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <select className="select dbColor" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Types</option>
          {accountTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>All ({params.rows.length})</button>
        <button onClick={() => setFilterStatus("active")} className={filterStatus === "active" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Active ({activeCount})</button>
        <button onClick={() => setFilterStatus("inactive")} className={filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Inactive ({params.rows.length - activeCount})</button>
      </div>
      <table className="table">
        <thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("accountCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="accountCode" /></th><th onClick={() => { setSortField("accountName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="accountName" /></th><th onClick={() => { setSortField("accountType"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Type <SortIcon field="accountType" /></th><th>Status</th><th className="round-top-right-corner">Actions</th></tr></thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row"><td><strong>{row.accountCode}</strong></td><td>{row.accountName}</td><td>{row.accountType}</td><td><span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span></td><td><div className="actions-column" style={{ gap: "6px" }}><span className="action-button" title="Edit account" onClick={() => params.onEdit(row)}><MdEdit /></span><button type="button" className="submit" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => params.onToggle(row.id)}>{row.isActive ? "Deactivate" : "Activate"}</button></div></td></tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={5} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function Button({ params }: FormProps) { return <button type="button" onClick={() => params.setForm(!params.form)} className="submit-btn">New Account</button>; }

interface ExtendedFormProps extends FormProps {
  onCreate: (data: { accountCode: string; accountName: string; accountType: AccountingAccountType; isActive: boolean }) => Promise<AccountingAccount>;
  onUpdate: (data: { id: number; accountCode: string; accountName: string; accountType: AccountingAccountType; isActive: boolean }) => Promise<AccountingAccount>;
  editingAccount: AccountingAccount | null;
  onClose: () => void;
}
function Form({ params, onCreate, onUpdate, editingAccount, onClose }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ accountCode: "", accountName: "", accountType: "ASSET" as AccountingAccountType, isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingAccount && params.form) {
      setFormData({
        accountCode: editingAccount.accountCode || "",
        accountName: editingAccount.accountName || "",
        accountType: editingAccount.accountType,
        isActive: Boolean(editingAccount.isActive),
      });
      setErrors({});
    }
    if (!params.form && !editingAccount) {
      setFormData({ accountCode: "", accountName: "", accountType: "ASSET", isActive: true });
      setErrors({});
    }
  }, [editingAccount, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.accountCode.trim()) v.accountCode = "Account code required";
    if (!formData.accountName.trim()) v.accountName = "Account name required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }

    setIsSubmitting(true);
    try {
      if (editingAccount?.id) {
        await onUpdate({ id: editingAccount.id, ...formData });
      } else {
        await onCreate(formData);
      }
      setFormData({ accountCode: "", accountName: "", accountType: "ASSET", isActive: true });
      setErrors({});
      params.setForm(false);
      onClose();
    } catch {
      setErrors({ submit: editingAccount ? "Failed to update account" : "Failed to save account" });
    } finally { setIsSubmitting(false); }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingAccount ? "Edit Account" : "Create Account"}</h3><div className="formRow"><label className="label">Account Code *</label><input className="input dbColor" name="accountCode" value={formData.accountCode} onChange={handleChange} /></div>{errors.accountCode && <span className="error">{errors.accountCode}</span>}<div className="formRow"><label className="label">Account Name *</label><input className="input dbColor" name="accountName" value={formData.accountName} onChange={handleChange} /></div>{errors.accountName && <span className="error">{errors.accountName}</span>}<div className="formRow"><label className="label">Account Type *</label><select className="select dbColor" name="accountType" value={formData.accountType} onChange={handleChange}>{accountTypes.map((t) => <option key={t} value={t}>{t}</option>)}</select></div><div className="formRow"><label className="label">Active</label><input type="checkbox" className="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingAccount ? "Updating..." : "Saving...") : (editingAccount ? "Update Account" : "Save Account")}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => { params.setForm(false); onClose(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onClose(); }}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
