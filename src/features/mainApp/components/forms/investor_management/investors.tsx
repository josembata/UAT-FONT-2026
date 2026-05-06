import { useEffect, useState } from "react";
import FriendlyErrorModal from "../friendlyErrorModal";
import { ImStatsBars } from "react-icons/im";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import type { Investor, CreateInvestorDTO } from "../../../hooks/investor_management/useInvestors";
import useInvestorTypes from "../../../hooks/investor_config/useInvestorTypes";
import useRiskCategories from "../../../hooks/investor_config/useRiskCategories";
import { api } from "../../../../../config/api";
import { useNavigate } from "react-router-dom";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, Pagination, Badge, type Column } from "../DataTable";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

/* ── Types ── */
interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: Investor[]; pagination: PaginationState; loading: boolean; error: string | null; query: string; setQuery: (value: string) => void; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: Investor) => void; onDelete: (id: number) => Promise<void>; onApprove: (id: number) => Promise<void>; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void } }
interface KycProgress { completionPercent: number; requiredMandatory: number; submittedMandatory: number; completed: boolean }
type RawKycProgress = Partial<KycProgress> & { completion_percent?: number | string; required_mandatory?: number | string; submitted_mandatory?: number | string; completion?: number | string; required?: number | string; submitted?: number | string };

const toNumber = (value: unknown): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : 0; }
  return 0;
};

const normalizeKycProgress = (input: unknown): KycProgress | null => {
  if (!input || typeof input !== "object") return null;
  const raw = input as RawKycProgress;
  const requiredMandatory = Math.max(0, toNumber(raw.requiredMandatory ?? raw.required_mandatory ?? raw.required));
  const submittedMandatory = Math.max(0, toNumber(raw.submittedMandatory ?? raw.submitted_mandatory ?? raw.submitted));
  const completionPercent = Math.max(0, Math.min(100, toNumber(raw.completionPercent ?? raw.completion_percent ?? raw.completion)));
  const completedFromRatio = requiredMandatory === 0 ? true : submittedMandatory >= requiredMandatory;
  return { completionPercent, requiredMandatory, submittedMandatory, completed: typeof raw.completed === "boolean" ? raw.completed : completedFromRatio };
};

/* ═══════════════════════════════════════════
   ROOT COMPONENT
═══════════════════════════════════════════ */
export default function InvestorsForm() {
  const { investors, loading, error, pagination, fetchInvestors, createInvestor, updateInvestor, deleteInvestor, approveInvestor } = useInvestors();
  const { investorTypes, fetchInvestorTypes } = useInvestorTypes();
  const { riskCategories, fetchRiskCategories } = useRiskCategories();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingInvestor, setEditingInvestor] = useState<Investor | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => { fetchInvestorTypes(); fetchRiskCategories(); }, []);
  useEffect(() => { void fetchInvestors({ paged: true, page: 0, size: pagination.size, q: query }); }, [query]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedInvestor = investors.find((item) => String(item.id) === formRoute.editId);
    if (matchedInvestor) setEditingInvestor(matchedInvestor);
  }, [formRoute.editId, investors]);

  const handleDelete = async (id: number) => { if (window.confirm("Delete this investor?")) await deleteInvestor(id); };
  const handleEdit = (item: Investor) => { setEditingInvestor(item); formRoute.openEdit(item.id); };
  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingInvestor(null);
  };

  return (
    <div style={{ position: "relative", fontFamily: "var(--inv-font-body)" }}>
      <Data params={{ rows: investors, pagination, loading, error, query, setQuery, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete, onApprove: approveInvestor, onPageChange: (page) => void fetchInvestors({ paged: true, page, size: pagination.size, q: query }), onPageSizeChange: (size) => void fetchInvestors({ paged: true, page: 0, size, q: query }) }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingInvestor={editingInvestor} onCreate={createInvestor} onUpdate={updateInvestor} options={{ investorTypes, riskCategories }} />
    </div>
  );
}

/* ═══════════════════════════════════════════
   DATA TABLE PANEL
═══════════════════════════════════════════ */
function Data({ params }: DataProps) {
  const navigate = useNavigate();
  const [kycProgressByInvestor, setKycProgressByInvestor] = useState<Record<number, KycProgress>>({});

  useEffect(() => {
    if (!params.rows.length) { setKycProgressByInvestor({}); return; }
    let isMounted = true;
    const fetchProgress = async () => {
      try {
        const entries = await Promise.all(params.rows.map(async (row) => {
          const response = await api.get<unknown>(`/investor/investors/${row.id}/kyc-progress`);
          return [row.id, normalizeKycProgress(response.data)] as const;
        }));
        if (!isMounted) return;
        setKycProgressByInvestor(Object.fromEntries(entries.filter((entry): entry is readonly [number, KycProgress] => Boolean(entry[1]))));
      } catch {
        if (!isMounted) return;
        setKycProgressByInvestor({});
      }
    };
    fetchProgress();
    return () => { isMounted = false; };
  }, [params.rows]);

  const handleApprove = async (id: number) => {
    const progress = kycProgressByInvestor[id];
    if (!progress || !progress.completed) {
      const percent = progress?.completionPercent ?? 0;
      const submitted = progress?.submittedMandatory ?? 0;
      const required = progress?.requiredMandatory ?? 0;
      window.alert(`Cannot approve investor. KYC completion is ${percent}% (${submitted}/${required} mandatory).`);
      return;
    }
    try { await params.onApprove(id); } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      window.alert(message || "Failed to approve investor.");
    }
  };

  const openKyc = (investorId: number) => navigate(`/main-app/investor_management/investor-documents?investorId=${investorId}`);

  /* ── KYC Completion bar cell ── */
  const KycBar = ({ investorId }: { investorId: number }) => {
    const progress = kycProgressByInvestor[investorId];
    if (!progress) return <span style={{ color: "var(--inv-ink-300)", fontSize: 12 }}>—</span>;
    const pct = progress.completionPercent;
    const barColor = pct >= 100 ? "var(--inv-teal-400)" : pct >= 60 ? "var(--inv-gold-500)" : "#e74c3c";
    return (
      <div className="inv-kyc-bar-wrap">
        <div className="inv-kyc-bar-track">
          <div className="inv-kyc-bar-fill" style={{ width: `${pct}%`, background: barColor }} />
        </div>
        <div className="inv-kyc-bar-label">
          <span style={{ color: barColor }}>{pct}%</span>
          <span style={{ color: "var(--inv-ink-300)" }}>{progress.submittedMandatory}/{progress.requiredMandatory}</span>
        </div>
      </div>
    );
  };

  const columns: Column<Investor>[] = [
    { key: "investorCode", label: "Code", sortable: true, width: "110px", render: (v) => <span style={{ fontFamily: "var(--inv-font-display)", fontWeight: 700, fontSize: 12, color: "var(--inv-ink-700)", letterSpacing: "0.04em" }}>{v}</span> },
    { key: "displayName", label: "Name", sortable: true, width: "150px", render: (v) => <span style={{ fontWeight: 500, color: "var(--inv-ink-900)" }}>{v}</span> },
    { key: "email", label: "Email", sortable: true, render: (v) => v ? <span style={{ color: "var(--inv-ink-500)", fontSize: 12 }}>{v}</span> : "—" },
    { key: "mobileNumber", label: "Mobile", sortable: true, render: (v) => v || "—" },
    { key: "investorType", label: "Type", sortable: true, render: (v: any) => v?.investorTypeName || v?.investorTypeCode || "—" },
    {
      key: "kycStatus", label: "KYC", sortable: true,
      render: (v: any) => {
        const status = v?.statusName || v?.statusCode || "—";
        const variant = status.toLowerCase().includes("complete") ? "success" : "warning";
        return <Badge variant={variant}>{status}</Badge>;
      }
    },
    { key: "id", label: "KYC Progress", render: (v) => <KycBar investorId={v as number} /> },
    {
      key: "investorStatus", label: "Status", sortable: true,
      render: (v: any) => {
        const status = v?.statusName || v?.statusCode || "—";
        const variant = status.toLowerCase().includes("active") ? "success" : status.toLowerCase().includes("pending") ? "warning" : "default";
        return <Badge variant={variant}>{status}</Badge>;
      }
    },
    { key: "riskCategory", label: "Risk", render: (v: any) => v?.riskName || v?.riskCode || "—" },
    { key: "linkedUser", label: "Linked User", render: (v: any) => v?.username || "—" },
    { key: "approvedBy", label: "Approved By", render: (v: any) => v?.username || "—" },
    { key: "approvedAt", label: "Approved At", sortable: true, render: (v) => v ? new Date(v).toLocaleString("en-US", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—" },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);
  const pendingApprovals = params.rows.filter(r => !r.approvedAt && !r.approvedBy && kycProgressByInvestor[r.id]?.completed);

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      {/* ── Toolbar ── */}
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Investors</div>
          <div className="inv-toolbar-sub">Portfolio Management</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{params.rows.length} / {params.pagination.totalElements}</span>
          </div>
          <div className="inv-search-wrap">
            <input
              className="inv-search"
              placeholder="Search investors…"
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
          <button className="inv-btn-create" onClick={() => params.setForm(true)}>
            <span className="inv-btn-create-icon">+</span>
            New Investor
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <DataTable
        data={params.rows}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        onView={(row) => openKyc(row.id)}
        emptyMessage="No investors found"
      />

      {/* ── Approval Lane ── */}
      {pendingApprovals.length > 0 && (
        <div className="inv-approval-lane">
          <div className="inv-approval-lane-header">
            <div className="inv-approval-lane-dot" />
            <div className="inv-approval-lane-title">Approval Lane</div>
            <div className="inv-approval-lane-desc">{pendingApprovals.length} ready for approval</div>
          </div>
          <div className="inv-approve-chips">
            {pendingApprovals.map((row) => (
              <button key={row.id} className="inv-approve-chip" onClick={() => handleApprove(row.id)}>
                <span className="inv-approve-chip-code">{row.investorCode}</span>
                Approve
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Pagination ── */}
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

/* ═══════════════════════════════════════════
   FORM MODAL
═══════════════════════════════════════════ */
interface ExtendedFormProps extends FormProps {
  editingInvestor: Investor | null;
  onCreate: (data: CreateInvestorDTO) => Promise<Investor>;
  onUpdate: (id: number, data: Partial<CreateInvestorDTO>) => Promise<Investor>;
  options: { investorTypes: any[]; riskCategories: any[] };
}
type CountryOption = { id: number; countryName?: string };
type UserOption = { id: number; username?: string; email?: string };

const initialFormData = { investorCode: "", displayName: "", firstName: "", middleName: "", lastName: "", companyName: "", gender: "", dateOfBirth: "", dateOfIncorporation: "", countryOfResidenceId: "", nationalityId: "", taxIdentificationNo: "", email: "", mobileNumber: "", alternatePhone: "", linkedUserId: "", website: "", physicalAddress: "", postalAddress: "", city: "", postalCode: "", riskCategoryId: "", sourceOfFunds: "", occupation: "", employerName: "", isPep: false, isSanctioned: false, investorTypeId: "" };

function Form({ params, editingInvestor, onCreate, onUpdate, options }: ExtendedFormProps) {
  const [formData, setFormData] = useState(initialFormData);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (!params.form) return;
    const fetchLookups = async () => {
      setLookupLoading(true);
      try {
        const [countriesRes, usersRes] = await Promise.all([api.get<CountryOption[]>("/foundation/countries"), api.get<UserOption[]>("/foundation/users")]);
        setCountries(Array.isArray(countriesRes.data) ? countriesRes.data : []);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      } catch { setErrors((prev) => ({ ...prev, submit: "Failed to load countries/users" })); }
      finally { setLookupLoading(false); }
    };
    fetchLookups();
  }, [params.form]);

  useEffect(() => {
    if (editingInvestor) {
      const inv = editingInvestor as any;
      setFormData({ investorCode: inv.investorCode || "", displayName: inv.displayName || "", firstName: inv.firstName || "", middleName: inv.middleName || "", lastName: inv.lastName || "", companyName: inv.companyName || "", gender: inv.gender || "", dateOfBirth: inv.dateOfBirth || "", dateOfIncorporation: inv.dateOfIncorporation || "", countryOfResidenceId: inv.countryOfResidence?.id ? String(inv.countryOfResidence.id) : "", nationalityId: inv.nationality?.id ? String(inv.nationality.id) : "", taxIdentificationNo: inv.taxIdentificationNo || "", email: inv.email || "", mobileNumber: inv.mobileNumber || "", alternatePhone: inv.alternatePhone || "", linkedUserId: inv.linkedUser?.id ? String(inv.linkedUser.id) : "", website: inv.website || "", physicalAddress: inv.physicalAddress || "", postalAddress: inv.postalAddress || "", city: inv.city || "", postalCode: inv.postalCode || "", riskCategoryId: inv.riskCategory?.id ? String(inv.riskCategory.id) : "", sourceOfFunds: inv.sourceOfFunds || "", occupation: inv.occupation || "", employerName: inv.employerName || "", isPep: !!inv.isPep, isSanctioned: !!inv.isSanctioned, investorTypeId: inv.investorType?.id ? String(inv.investorType.id) : "" });
      setErrors({}); return;
    }
    if (params.form) { setFormData(initialFormData); setErrors({}); setFriendlyError(null); }
  }, [editingInvestor, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const handleGenerateInvestorCode = async () => {
    setIsGeneratingCode(true);
    setErrors((prev) => ({ ...prev, submit: "" }));
    try {
      const response = await api.get<string>("/investor/investors/generate-code/INVESTOR");
      const generatedCode = typeof response.data === "string" ? response.data : "";
      if (!generatedCode.trim()) { setErrors((prev) => ({ ...prev, submit: "Failed to generate investor code" })); return; }
      setFormData((prev) => ({ ...prev, investorCode: generatedCode.trim() }));
    } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate investor code" })); }
    finally { setIsGeneratingCode(false); }
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorCode.trim()) v.investorCode = "Investor code is required";
    if (!formData.displayName.trim()) v.displayName = "Display name is required";
    if (!formData.investorTypeId) v.investorTypeId = "Investor type is required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload: CreateInvestorDTO = { investorCode: formData.investorCode.trim(), displayName: formData.displayName.trim(), firstName: formData.firstName || undefined, middleName: formData.middleName || undefined, lastName: formData.lastName || undefined, companyName: formData.companyName || undefined, gender: formData.gender || undefined, dateOfBirth: formData.dateOfBirth || undefined, dateOfIncorporation: formData.dateOfIncorporation || undefined, countryOfResidence: formData.countryOfResidenceId ? { id: Number(formData.countryOfResidenceId) } : undefined, nationality: formData.nationalityId ? { id: Number(formData.nationalityId) } : undefined, taxIdentificationNo: formData.taxIdentificationNo || undefined, email: formData.email || undefined, mobileNumber: formData.mobileNumber || undefined, alternatePhone: formData.alternatePhone || undefined, linkedUser: formData.linkedUserId ? { id: Number(formData.linkedUserId) } : undefined, website: formData.website || undefined, physicalAddress: formData.physicalAddress || undefined, postalAddress: formData.postalAddress || undefined, city: formData.city || undefined, postalCode: formData.postalCode || undefined, investorType: { id: Number(formData.investorTypeId) }, riskCategory: formData.riskCategoryId ? { id: Number(formData.riskCategoryId) } : undefined, sourceOfFunds: formData.sourceOfFunds || undefined, occupation: formData.occupation || undefined, employerName: formData.employerName || undefined, isPep: formData.isPep, isSanctioned: formData.isSanctioned };
      if (editingInvestor) { await onUpdate(editingInvestor.id, payload); } else { await onCreate(payload); }
      setFormData(initialFormData); setErrors({}); setFriendlyError(null); params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingInvestor ? "Failed to update investor." : "Failed to save investor.");
      setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message });
      setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details });
    } finally { setIsSubmitting(false); }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingInvestor ? "Edit Investor" : "New Investor"}</div>
              <div className="inv-modal-subtitle">{editingInvestor ? `Editing ${editingInvestor.investorCode}` : "Complete the profile to onboard"}</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>

        {/* Body */}
        <div className="inv-modal-body">

          {/* ── Core Identity ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Core Identity</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor Type" req error={errors.investorTypeId}>
                <select className={`inv-select${errors.investorTypeId ? " inv-input-error" : ""}`} name="investorTypeId" value={formData.investorTypeId} onChange={handleChange}>
                  <option value="">Select type…</option>
                  {options.investorTypes.map((t) => <option key={t.id} value={t.id}>{t.investorTypeName || t.investorTypeCode || `Type ${t.id}`}</option>)}
                </select>
              </F>
              <F label="Investor Code" req error={errors.investorCode}>
                <div className="inv-code-wrap">
                  <input className={`inv-input${errors.investorCode ? " inv-input-error" : ""}`} name="investorCode" value={formData.investorCode} onChange={handleChange} placeholder="e.g. INV-0001" />
                  <button className="inv-btn-generate" type="button" onClick={handleGenerateInvestorCode} disabled={isSubmitting || isGeneratingCode}>
                    {isGeneratingCode ? "…" : "Generate"}
                  </button>
                </div>
              </F>
              <div className="inv-form-col-span-2">
                <F label="Display Name" req error={errors.displayName}>
                  <input className={`inv-input${errors.displayName ? " inv-input-error" : ""}`} name="displayName" value={formData.displayName} onChange={handleChange} placeholder="Full name or company name" />
                </F>
              </div>
            </div>
          </div>

          {/* ── Personal Details ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Personal Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="First Name"><input className="inv-input" name="firstName" value={formData.firstName} onChange={handleChange} /></F>
              <F label="Middle Name"><input className="inv-input" name="middleName" value={formData.middleName} onChange={handleChange} /></F>
              <F label="Last Name"><input className="inv-input" name="lastName" value={formData.lastName} onChange={handleChange} /></F>
              <F label="Company Name"><input className="inv-input" name="companyName" value={formData.companyName} onChange={handleChange} /></F>
              <F label="Gender">
                <select className="inv-select" name="gender" value={formData.gender} onChange={handleChange}>
                  <option value="">Select…</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </F>
              <F label="Tax ID No"><input className="inv-input" name="taxIdentificationNo" value={formData.taxIdentificationNo} onChange={handleChange} /></F>
              <F label="Date of Birth"><input type="date" className="inv-input" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} /></F>
              <F label="Date of Incorporation"><input type="date" className="inv-input" name="dateOfIncorporation" value={formData.dateOfIncorporation} onChange={handleChange} /></F>
            </div>
          </div>

          {/* ── Contact Info ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Contact Information</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Email"><input className="inv-input" name="email" type="email" value={formData.email} onChange={handleChange} /></F>
              <F label="Mobile"><input className="inv-input" name="mobileNumber" value={formData.mobileNumber} onChange={handleChange} /></F>
              <F label="Alternate Phone"><input className="inv-input" name="alternatePhone" value={formData.alternatePhone} onChange={handleChange} /></F>
              <F label="Website"><input className="inv-input" name="website" value={formData.website} onChange={handleChange} /></F>
            </div>
          </div>

          {/* ── Location ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Location</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Country of Residence">
                <select className="inv-select" name="countryOfResidenceId" value={formData.countryOfResidenceId} onChange={handleChange}>
                  <option value="">Select country…</option>
                  {countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || `Country ${c.id}`}</option>)}
                </select>
              </F>
              <F label="Nationality">
                <select className="inv-select" name="nationalityId" value={formData.nationalityId} onChange={handleChange}>
                  <option value="">Select country…</option>
                  {countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || `Country ${c.id}`}</option>)}
                </select>
              </F>
              <F label="City"><input className="inv-input" name="city" value={formData.city} onChange={handleChange} /></F>
              <F label="Postal Code"><input className="inv-input" name="postalCode" value={formData.postalCode} onChange={handleChange} /></F>
              <F label="Physical Address">
                <textarea className="inv-textarea" name="physicalAddress" value={formData.physicalAddress} onChange={handleChange} />
              </F>
              <F label="Postal Address">
                <textarea className="inv-textarea" name="postalAddress" value={formData.postalAddress} onChange={handleChange} />
              </F>
            </div>
          </div>

          {/* ── Investment Profile ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Investment Profile</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Risk Category">
                <select className="inv-select" name="riskCategoryId" value={formData.riskCategoryId} onChange={handleChange}>
                  <option value="">Select risk…</option>
                  {options.riskCategories.map((r) => <option key={r.id} value={r.id}>{r.riskName || r.riskCode || `Risk ${r.id}`}</option>)}
                </select>
              </F>
              <F label="Linked User">
                <select className="inv-select" name="linkedUserId" value={formData.linkedUserId} onChange={handleChange}>
                  <option value="">Optional…</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.username ? `${u.username}${u.email ? ` (${u.email})` : ""}` : `User ${u.id}`}</option>)}
                </select>
              </F>
              <F label="Occupation"><input className="inv-input" name="occupation" value={formData.occupation} onChange={handleChange} /></F>
              <F label="Employer Name"><input className="inv-input" name="employerName" value={formData.employerName} onChange={handleChange} /></F>
              <div className="inv-form-col-span-2">
                <F label="Source of Funds">
                  <textarea className="inv-textarea" name="sourceOfFunds" value={formData.sourceOfFunds} onChange={handleChange} />
                </F>
              </div>
            </div>
          </div>

          {/* ── Auto-assigned & Compliance ── */}
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Compliance & Status</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="KYC Status">
                <div className="inv-auto-badge"><div className="inv-auto-badge-dot" />Incomplete — assigned automatically</div>
              </F>
              <F label="Investor Status">
                <div className="inv-auto-badge"><div className="inv-auto-badge-dot" />Pending Approval — assigned automatically</div>
              </F>
              <div className="inv-form-col-span-2">
                <div className="inv-checkbox-group" style={{ padding: "10px 14px", background: "var(--inv-ink-50)", borderRadius: "var(--inv-r-sm)", border: "1px solid var(--inv-border)" }}>
                  <label className="inv-checkbox-label">
                    <input type="checkbox" name="isPep" checked={formData.isPep} onChange={handleChange} />
                    Politically Exposed Person (PEP)
                  </label>
                  <label className="inv-checkbox-label" style={{ marginLeft: 24 }}>
                    <input type="checkbox" name="isSanctioned" checked={formData.isSanctioned} onChange={handleChange} />
                    Sanctioned Entity
                  </label>
                </div>
              </div>
            </div>
          </div>

          {lookupLoading && (
            <div className="inv-lookup-loading">
              <div className="inv-lookup-spinner" />
              Loading countries and users…
            </div>
          )}

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        {/* Footer */}
        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingInvestor ? "Updating…" : "Saving…") : (editingInvestor ? "Update Investor" : "Save Investor")}
          </button>
        </div>
      </div>

      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </div>
  );
}
