import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import { MdEdit } from "react-icons/md";
import useAccountingAccounts, { type AccountingAccount, type AccountingAccountType } from "../../../hooks/account_journal/useAccountingAccounts";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, type Column } from "../DataTable";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const [editingAccount, setEditingAccount] = useState<AccountingAccount | null>(null);

  useEffect(() => { fetchAccounts(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedAccount = accounts.find((item) => String(item.id) === formRoute.editId);
    if (matchedAccount) setEditingAccount(matchedAccount);
  }, [formRoute.editId, accounts]);

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: accounts,
          loading,
          error,
          form: formRoute.isOpen,
          setForm: formRoute.setOpen,
          onToggle: toggleAccountStatus,
          onEdit: (account) => {
            setEditingAccount(account);
            formRoute.openEdit(account.id);
          },
        }}
      />
      <Form
        params={{ form: formRoute.isOpen, setForm: (isOpen) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingAccount(null); } }}
        onCreate={createAccount}
        onUpdate={updateAccount}
        editingAccount={editingAccount}
        onClose={() => setEditingAccount(null)}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filtered = params.rows.filter((row) => {
    const matchesSearch = [row.accountCode, row.accountName].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || row.accountType === filterType;
    const matchesStatus = filterStatus === "all" || (filterStatus === "active" ? row.isActive : !row.isActive);
    return matchesSearch && matchesType && matchesStatus;
  });

  const activeCount = params.rows.filter((a) => a.isActive).length;

  const columns: Column<AccountingAccount>[] = [
    { key: "accountCode", label: "Code", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "accountName", label: "Name", sortable: true },
    { key: "accountType", label: "Type", sortable: true },
    { key: "isActive", label: "Status", sortable: true, render: (value) => <Badge variant={value ? "success" : "danger"}>{value ? "Active" : "Inactive"}</Badge> },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="inv-action-rail">
          <button type="button" className="inv-action-btn inv-action-btn-primary" title="Edit account" onClick={() => params.onEdit(row)}><MdEdit /><span>Edit</span></button>
          <button type="button" className="inv-action-btn inv-action-btn-neutral" title={row.isActive ? "Deactivate" : "Activate"} onClick={() => void params.onToggle(row.id)}><span>{row.isActive ? "Deactivate" : "Activate"}</span></button>
        </div>
      ),
      align: "center",
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Chart of Accounts</div>
          <div className="inv-toolbar-sub">Account Journal</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filtered.length} / {params.rows.length}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", padding: "0 16px 16px", flexWrap: "wrap" }}>
        <select className="inv-select" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ width: "auto", minWidth: 160 }}>
          <option value="all">All Types</option>
          {accountTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button onClick={() => setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary">All ({params.rows.length})</button>
        <button onClick={() => setFilterStatus("active")} className="inv-action-btn inv-action-btn-success">Active ({activeCount})</button>
        <button onClick={() => setFilterStatus("inactive")} className="inv-action-btn inv-action-btn-danger">Inactive ({params.rows.length - activeCount})</button>
        <button type="button" className="inv-action-btn inv-action-btn-neutral" onClick={() => void params.onToggle(-1)} disabled>{params.loading ? "Syncing..." : "Synced"}</button>
      </div>

      <DataTable data={filtered} columns={columns} rowKey="id" loading={params.loading} emptyMessage="No results found" />
    </div>
  );
}

function Button({ params }: FormProps) {
  return (
    <CreateButton onClick={() => params.setForm(true)}>New Account</CreateButton>
  );
}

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

  if (!params.form) return null;

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={() => { params.setForm(false); onClose(); }}>
      <div className="inv-modal" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">{editingAccount ? "Edit Account" : "Create Account"}</h3>
              <p className="inv-modal-subtitle">Maintain chart-of-account codes, names, and activation state.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={() => { params.setForm(false); onClose(); }} aria-label="Close">x</button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
            <div className="inv-form-section">
              <div className="inv-form-section-title"><span className="inv-form-section-title-text">Account Details</span><div className="inv-form-section-line" /></div>
              <div className="inv-form-grid">
                <F label="Account Code" req error={errors.accountCode}>
                  <input className={`inv-input${errors.accountCode ? " inv-input-error" : ""}`} name="accountCode" value={formData.accountCode} onChange={handleChange} />
                </F>
                <F label="Account Name" req error={errors.accountName}>
                  <input className={`inv-input${errors.accountName ? " inv-input-error" : ""}`} name="accountName" value={formData.accountName} onChange={handleChange} />
                </F>
                <F label="Account Type" req>
                  <select className="inv-select" name="accountType" value={formData.accountType} onChange={handleChange}>{accountTypes.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                </F>
                <F label="Active">
                  <input type="checkbox" className="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />
                </F>
              </div>
            </div>
            {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>
          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => { params.setForm(false); onClose(); }} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}><span className="inv-btn-submit-accent"></span>{isSubmitting ? (editingAccount ? "Updating..." : "Saving...") : (editingAccount ? "Update Account" : "Save Account")}</button>
          </div>
        </form>
      </div>
    </section>
  );
}
