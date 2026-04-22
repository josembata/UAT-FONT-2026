import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import type { Investor, CreateInvestorDTO } from "../../../hooks/investor_management/useInvestors";
import useInvestorTypes from "../../../hooks/investor_config/useInvestorTypes";
import useRiskCategories from "../../../hooks/investor_config/useRiskCategories";
import { api } from "../../../../../config/api";
import { useNavigate } from "react-router-dom";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: Investor[]; pagination: PaginationState; loading: boolean; error: string | null; query: string; setQuery: (value: string) => void; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: Investor) => void; onDelete: (id: number) => Promise<void>; onApprove: (id: number) => Promise<void>; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void } }
interface KycProgress { completionPercent: number; requiredMandatory: number; submittedMandatory: number; completed: boolean }

type RawKycProgress = Partial<KycProgress> & {
  completion_percent?: number | string;
  required_mandatory?: number | string;
  submitted_mandatory?: number | string;
  completion?: number | string;
  required?: number | string;
  submitted?: number | string;
};

const toNumber = (value: unknown): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const normalizeKycProgress = (input: unknown): KycProgress | null => {
  if (!input || typeof input !== "object") return null;

  const raw = input as RawKycProgress;
  const requiredMandatory = Math.max(0, toNumber(raw.requiredMandatory ?? raw.required_mandatory ?? raw.required));
  const submittedMandatory = Math.max(0, toNumber(raw.submittedMandatory ?? raw.submitted_mandatory ?? raw.submitted));
  const completionPercent = Math.max(0, Math.min(100, toNumber(raw.completionPercent ?? raw.completion_percent ?? raw.completion)));
  const completedFromRatio = requiredMandatory === 0 ? true : submittedMandatory >= requiredMandatory;

  return {
    completionPercent,
    requiredMandatory,
    submittedMandatory,
    completed: typeof raw.completed === "boolean" ? raw.completed : completedFromRatio,
  };
};

export default function InvestorsForm() {
  const { investors, loading, error, pagination, fetchInvestors, createInvestor, updateInvestor, deleteInvestor, approveInvestor } = useInvestors();
  const { investorTypes, fetchInvestorTypes } = useInvestorTypes();
  const { riskCategories, fetchRiskCategories } = useRiskCategories();
  const [form, setForm] = useState(false);
  const [editingInvestor, setEditingInvestor] = useState<Investor | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchInvestorTypes();
    fetchRiskCategories();
  }, []);

  useEffect(() => {
    void fetchInvestors({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this investor?")) {
      await deleteInvestor(id);
    }
  };

  const handleEdit = (item: Investor) => {
    setEditingInvestor(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) setEditingInvestor(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: investors, pagination, loading, error, query, setQuery, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete, onApprove: approveInvestor, onPageChange: (page) => void fetchInvestors({ paged: true, page, size: pagination.size, q: query }), onPageSizeChange: (size) => void fetchInvestors({ paged: true, page: 0, size, q: query }) }} />
      <Form params={{ form, setForm: handleFormVisibility }} editingInvestor={editingInvestor} onCreate={createInvestor} onUpdate={updateInvestor} options={{ investorTypes, riskCategories }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const navigate = useNavigate();
  const [sortField, setSortField] = useState<keyof Investor>("displayName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [kycProgressByInvestor, setKycProgressByInvestor] = useState<Record<number, KycProgress>>({});

  useEffect(() => {
    if (!params.rows.length) {
      setKycProgressByInvestor({});
      return;
    }

    let isMounted = true;
    const fetchProgress = async () => {
      try {
        const entries = await Promise.all(
          params.rows.map(async (row) => {
            const response = await api.get<unknown>(`/investor/investors/${row.id}/kyc-progress`);
            return [row.id, normalizeKycProgress(response.data)] as const;
          })
        );

        if (!isMounted) return;
        setKycProgressByInvestor(
          Object.fromEntries(entries.filter((entry): entry is readonly [number, KycProgress] => Boolean(entry[1])))
        );
      } catch {
        if (!isMounted) return;
        setKycProgressByInvestor({});
      }
    };

    fetchProgress();
    return () => {
      isMounted = false;
    };
  }, [params.rows]);

  const SortIcon = ({ field }: { field: keyof Investor }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = params.rows;

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  const handleApprove = async (id: number) => {
    const progress = kycProgressByInvestor[id];
    if (!progress || !progress.completed) {
      const percent = progress?.completionPercent ?? 0;
      const submitted = progress?.submittedMandatory ?? 0;
      const required = progress?.requiredMandatory ?? 0;
      window.alert(`Cannot approve investor. KYC completion is ${percent}% (${submitted}/${required} mandatory).`);
      return;
    }
    try {
      await params.onApprove(id);
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      window.alert(message || "Failed to approve investor.");
    }
  };

  const openKyc = (investorId: number) => {
    navigate(`/main-app/investor_management/investor-documents?investorId=${investorId}`);
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading"><span>Investors</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{params.rows.length} on this page of {params.pagination.totalElements} Investors</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search investors..." value={params.query} onChange={(e) => params.setQuery(e.target.value)} /></div>
        </div>
      </div>
      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => { setSortField("investorCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Code <SortIcon field="investorCode" /></th>
            <th onClick={() => { setSortField("displayName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="displayName" /></th>
            <th>Email</th>
            <th>Mobile</th>
            <th>Type</th>
            <th>KYC Status</th>
            <th>KYC Completion</th>
            <th>Investor Status</th>
            <th>Risk Category</th>
            <th>Linked User</th>
            <th>Approved By</th>
            <th>Approved At</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.investorCode}</strong></td>
              <td>{row.displayName}</td>
              <td>{row.email || "-"}</td>
              <td>{row.mobileNumber || "-"}</td>
              <td>{row.investorType?.investorTypeName || row.investorType?.investorTypeCode || "-"}</td>
              <td>{row.kycStatus?.statusName || row.kycStatus?.statusCode || "-"}</td>
              <td>
                {kycProgressByInvestor[row.id]
                  ? `${kycProgressByInvestor[row.id].completionPercent}% (${kycProgressByInvestor[row.id].submittedMandatory}/${kycProgressByInvestor[row.id].requiredMandatory})`
                  : "-"}
              </td>
              <td>{row.investorStatus?.statusName || row.investorStatus?.statusCode || "-"}</td>
              <td>{row.riskCategory?.riskName || row.riskCategory?.riskCode || "-"}</td>
              <td>{row.linkedUser?.username || "-"}</td>
              <td>{row.approvedBy?.username || "-"}</td>
              <td>{row.approvedAt ? row.approvedAt.replace("T", " ").substring(0, 16) : "-"}</td>
              <td>
                <div className="actions-column" style={{ gap: "6px" }}>
                  <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => openKyc(row.id)}>KYC</button>
                  {!row.approvedAt && !row.approvedBy && kycProgressByInvestor[row.id]?.completed && (
                    <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => handleApprove(row.id)}>Approve</button>
                  )}
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={13} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
    </div>
  );
}

interface ExtendedFormProps extends FormProps {
  editingInvestor: Investor | null;
  onCreate: (data: CreateInvestorDTO) => Promise<Investor>;
  onUpdate: (id: number, data: Partial<CreateInvestorDTO>) => Promise<Investor>;
  options: { investorTypes: any[]; riskCategories: any[] };
}

type CountryOption = { id: number; countryName?: string };
type UserOption = { id: number; username?: string; email?: string };

const initialFormData = {
  investorCode: "",
  displayName: "",
  firstName: "",
  middleName: "",
  lastName: "",
  companyName: "",
  gender: "",
  dateOfBirth: "",
  dateOfIncorporation: "",
  countryOfResidenceId: "",
  nationalityId: "",
  taxIdentificationNo: "",
  email: "",
  mobileNumber: "",
  alternatePhone: "",
  linkedUserId: "",
  website: "",
  physicalAddress: "",
  postalAddress: "",
  city: "",
  postalCode: "",
  riskCategoryId: "",
  sourceOfFunds: "",
  occupation: "",
  employerName: "",
  isPep: false,
  isSanctioned: false,
  investorTypeId: "",
};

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
        const [countriesRes, usersRes] = await Promise.all([
          api.get<CountryOption[]>("/foundation/countries"),
          api.get<UserOption[]>("/foundation/users"),
        ]);
        setCountries(Array.isArray(countriesRes.data) ? countriesRes.data : []);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      } catch {
        setErrors((prev) => ({ ...prev, submit: "Failed to load countries/users" }));
      } finally {
        setLookupLoading(false);
      }
    };

    fetchLookups();
  }, [params.form]);

  useEffect(() => {
    if (editingInvestor) {
      const investorAny = editingInvestor as any;
      setFormData({
        investorCode: investorAny.investorCode || "",
        displayName: investorAny.displayName || "",
        firstName: investorAny.firstName || "",
        middleName: investorAny.middleName || "",
        lastName: investorAny.lastName || "",
        companyName: investorAny.companyName || "",
        gender: investorAny.gender || "",
        dateOfBirth: investorAny.dateOfBirth || "",
        dateOfIncorporation: investorAny.dateOfIncorporation || "",
        countryOfResidenceId: investorAny.countryOfResidence?.id ? String(investorAny.countryOfResidence.id) : "",
        nationalityId: investorAny.nationality?.id ? String(investorAny.nationality.id) : "",
        taxIdentificationNo: investorAny.taxIdentificationNo || "",
        email: investorAny.email || "",
        mobileNumber: investorAny.mobileNumber || "",
        alternatePhone: investorAny.alternatePhone || "",
        linkedUserId: investorAny.linkedUser?.id ? String(investorAny.linkedUser.id) : "",
        website: investorAny.website || "",
        physicalAddress: investorAny.physicalAddress || "",
        postalAddress: investorAny.postalAddress || "",
        city: investorAny.city || "",
        postalCode: investorAny.postalCode || "",
        riskCategoryId: investorAny.riskCategory?.id ? String(investorAny.riskCategory.id) : "",
        sourceOfFunds: investorAny.sourceOfFunds || "",
        occupation: investorAny.occupation || "",
        employerName: investorAny.employerName || "",
        isPep: !!investorAny.isPep,
        isSanctioned: !!investorAny.isSanctioned,
        investorTypeId: investorAny.investorType?.id ? String(investorAny.investorType.id) : "",
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData(initialFormData);
      setErrors({});
      setFriendlyError(null);
    }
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
      if (!generatedCode.trim()) {
        setErrors((prev) => ({ ...prev, submit: "Failed to generate investor code" }));
        return;
      }
      setFormData((prev) => ({ ...prev, investorCode: generatedCode.trim() }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate investor code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorCode.trim()) v.investorCode = "Investor code required";
    if (!formData.displayName.trim()) v.displayName = "Display name required";
    if (!formData.investorTypeId) v.investorTypeId = "Investor type required";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateInvestorDTO = {
        investorCode: formData.investorCode.trim(),
        displayName: formData.displayName.trim(),
        firstName: formData.firstName || undefined,
        middleName: formData.middleName || undefined,
        lastName: formData.lastName || undefined,
        companyName: formData.companyName || undefined,
        gender: formData.gender || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        dateOfIncorporation: formData.dateOfIncorporation || undefined,
        countryOfResidence: formData.countryOfResidenceId ? { id: Number(formData.countryOfResidenceId) } : undefined,
        nationality: formData.nationalityId ? { id: Number(formData.nationalityId) } : undefined,
        taxIdentificationNo: formData.taxIdentificationNo || undefined,
        email: formData.email || undefined,
        mobileNumber: formData.mobileNumber || undefined,
        alternatePhone: formData.alternatePhone || undefined,
        linkedUser: formData.linkedUserId ? { id: Number(formData.linkedUserId) } : undefined,
        website: formData.website || undefined,
        physicalAddress: formData.physicalAddress || undefined,
        postalAddress: formData.postalAddress || undefined,
        city: formData.city || undefined,
        postalCode: formData.postalCode || undefined,
        investorType: { id: Number(formData.investorTypeId) },
        riskCategory: formData.riskCategoryId ? { id: Number(formData.riskCategoryId) } : undefined,
        sourceOfFunds: formData.sourceOfFunds || undefined,
        occupation: formData.occupation || undefined,
        employerName: formData.employerName || undefined,
        isPep: formData.isPep,
        isSanctioned: formData.isSanctioned,
      };

      if (editingInvestor) {
        await onUpdate(editingInvestor.id, payload);
      } else {
        await onCreate(payload);
      }
      setFormData(initialFormData);
      setErrors({});
      setFriendlyError(null);
      params.setForm(false);
    } catch (error) {
      markApiErrorHandled(error);
      const parsed = formatApiError(error, editingInvestor ? "Failed to update investor." : "Failed to save investor.");
      setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message });
      setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingInvestor ? "Edit Investor" : "Add Investor"}</h3>

        <div className="formRow"><label className="label">Investor Type *</label><select className="select dbColor" name="investorTypeId" value={formData.investorTypeId} onChange={handleChange}><option value="">Select Type</option>{options.investorTypes.map((t) => <option key={t.id} value={t.id}>{t.investorTypeName || t.investorTypeCode || `Type ${t.id}`}</option>)}</select></div>
        {errors.investorTypeId && <span className="error">{errors.investorTypeId}</span>}

        <div className="formRow" style={{ alignItems: "center", gap: "8px" }}>
          <label className="label">Investor Code *</label>
          <input className="input dbColor" name="investorCode" value={formData.investorCode} onChange={handleChange} />
          <button
            type="button"
            className="submit pbColor lColor1"
            style={{ width: "auto", padding: "6px 10px", fontSize: "12px" }}
            onClick={handleGenerateInvestorCode}
            disabled={isSubmitting || isGeneratingCode}
          >
            {isGeneratingCode ? "Generating..." : "Generate"}
          </button>
        </div>
        {errors.investorCode && <span className="error">{errors.investorCode}</span>}

        <div className="formRow"><label className="label">Display Name *</label><input className="input dbColor" name="displayName" value={formData.displayName} onChange={handleChange} /></div>
        {errors.displayName && <span className="error">{errors.displayName}</span>}

        <div className="formRow"><label className="label">First Name</label><input className="input dbColor" name="firstName" value={formData.firstName} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Middle Name</label><input className="input dbColor" name="middleName" value={formData.middleName} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Last Name</label><input className="input dbColor" name="lastName" value={formData.lastName} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Company Name</label><input className="input dbColor" name="companyName" value={formData.companyName} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Gender</label><select className="select dbColor" name="gender" value={formData.gender} onChange={handleChange}><option value="">Select Gender</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
        <div className="formRow"><label className="label">Date of Birth</label><input type="date" className="input dbColor" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Date of Incorporation</label><input type="date" className="input dbColor" name="dateOfIncorporation" value={formData.dateOfIncorporation} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Tax Identification No</label><input className="input dbColor" name="taxIdentificationNo" value={formData.taxIdentificationNo} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Email</label><input className="input dbColor" name="email" value={formData.email} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Mobile</label><input className="input dbColor" name="mobileNumber" value={formData.mobileNumber} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Alternate Phone</label><input className="input dbColor" name="alternatePhone" value={formData.alternatePhone} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Website</label><input className="input dbColor" name="website" value={formData.website} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Country of Residence</label><select className="select dbColor" name="countryOfResidenceId" value={formData.countryOfResidenceId} onChange={handleChange}><option value="">Select Country</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || `Country ${c.id}`}</option>)}</select></div>
        <div className="formRow"><label className="label">Nationality</label><select className="select dbColor" name="nationalityId" value={formData.nationalityId} onChange={handleChange}><option value="">Select Country</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || `Country ${c.id}`}</option>)}</select></div>

        <div className="formRow"><label className="label">Physical Address</label><textarea className="input dbColor" name="physicalAddress" value={formData.physicalAddress} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Postal Address</label><textarea className="input dbColor" name="postalAddress" value={formData.postalAddress} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">City</label><input className="input dbColor" name="city" value={formData.city} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Postal Code</label><input className="input dbColor" name="postalCode" value={formData.postalCode} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">Risk Category</label><select className="select dbColor" name="riskCategoryId" value={formData.riskCategoryId} onChange={handleChange}><option value="">Select Risk</option>{options.riskCategories.map((r) => <option key={r.id} value={r.id}>{r.riskName || r.riskCode || `Risk ${r.id}`}</option>)}</select></div>
        <div className="formRow"><label className="label">Linked User</label><select className="select dbColor" name="linkedUserId" value={formData.linkedUserId} onChange={handleChange}><option value="">Optional</option>{users.map((u) => <option key={u.id} value={u.id}>{u.username ? `${u.username}${u.email ? ` (${u.email})` : ""}` : `User ${u.id}`}</option>)}</select></div>

        <div className="formRow"><label className="label">KYC Status</label><input className="input dbColor" value="INCOMPLETE (auto)" readOnly /></div>
        <div className="formRow"><label className="label">Investor Status</label><input className="input dbColor" value="Pending Approval (auto)" readOnly /></div>

        <div className="formRow"><label className="label">Source of Funds</label><textarea className="input dbColor" name="sourceOfFunds" value={formData.sourceOfFunds} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Occupation</label><input className="input dbColor" name="occupation" value={formData.occupation} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Employer Name</label><input className="input dbColor" name="employerName" value={formData.employerName} onChange={handleChange} /></div>

        <div className="formRow"><label className="label">PEP</label><input type="checkbox" className="checkbox" name="isPep" checked={formData.isPep} onChange={handleChange} /></div>
        <div className="formRow"><label className="label">Sanctioned</label><input type="checkbox" className="checkbox" name="isSanctioned" checked={formData.isSanctioned} onChange={handleChange} /></div>

        {lookupLoading && <span className="error" style={{ color: "#6b7280" }}>Loading countries and users...</span>}

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingInvestor ? "Updating..." : "Saving...") : (editingInvestor ? "Update Investor" : "Save Investor")}</button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
      <FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} />
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Investor</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };
