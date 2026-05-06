import { useEffect, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { ImStatsBars } from "react-icons/im";
import useInvestorIdentifications from "../../../hooks/investor_management/useInvestorIdentifications";
import type { InvestorIdentification, CreateInvestorIdentificationDTO } from "../../../hooks/investor_management/useInvestorIdentifications";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useIdentificationTypes from "../../../hooks/investor_config/useIdentificationTypes";
import useCountries from "../../../hooks/master_setup/useCountries";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorIdentification[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorIdentification) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorIdentificationsForm() {
  const { investorIdentifications, loading, error, fetchInvestorIdentifications, createInvestorIdentification, updateInvestorIdentification, deleteInvestorIdentification } = useInvestorIdentifications();
  const { investors, fetchInvestors } = useInvestors();
  const { identificationTypes, fetchIdentificationTypes } = useIdentificationTypes();
  const { countries, fetchCountries } = useCountries();
  const formRoute = useRouteDrivenForm();
  const form = formRoute.isOpen;
  const [editingIdentification, setEditingIdentification] = useState<InvestorIdentification | null>(null);

  useEffect(() => {
    fetchInvestorIdentifications();
    fetchInvestors();
    fetchIdentificationTypes();
    fetchCountries();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedIdentification = investorIdentifications.find((item) => String(item.id) === formRoute.editId);
    if (matchedIdentification) setEditingIdentification(matchedIdentification);
  }, [formRoute.editId, investorIdentifications]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this identification?")) {
      await deleteInvestorIdentification(id);
    }
  };

  const handleEdit = (item: InvestorIdentification) => {
    setEditingIdentification(item);
    formRoute.openEdit(item.id);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    formRoute.setOpen(isOpen);
    setEditingIdentification(null);
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorIdentifications, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingIdentification={editingIdentification} onCreate={createInvestorIdentification} onUpdate={updateInvestorIdentification} investors={investors} identificationTypes={identificationTypes} countries={countries} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filtered = params.rows.filter((r) => {
    const type = r.idType || r.identificationType;
    const country = r.issueCountry || r.issuingCountry;
    return [r.investor?.displayName || "", type?.idTypeName || type?.typeName || type?.idTypeCode || type?.typeCode || "", r.idNumber || "", country?.countryName || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: Column<InvestorIdentification>[] = [
    { key: "investor", label: "Investor", sortable: true, render: (value: InvestorIdentification["investor"]) => value?.displayName || "-" },
    { key: "idType", label: "ID Type", sortable: true, render: (value: InvestorIdentification["idType"], row) => value?.idTypeName || value?.typeName || value?.idTypeCode || value?.typeCode || row.identificationType?.idTypeName || row.identificationType?.typeName || row.identificationType?.idTypeCode || row.identificationType?.typeCode || "-" },
    { key: "idNumber", label: "ID Number", sortable: true, render: (value) => <span className="font-semibold text-[var(--color-ink-950)]">{value || "-"}</span> },
    { key: "issueDate", label: "Issue Date", sortable: true, render: (value) => value || "-" },
    { key: "expiryDate", label: "Expiry Date", sortable: true, render: (value) => value || "-" },
    { key: "issueCountry", label: "Country", sortable: true, render: (value: InvestorIdentification["issueCountry"], row) => value?.countryName || value?.countryCode || row.issuingCountry?.countryName || row.issuingCountry?.countryCode || "-" },
    { key: "isPrimary", label: "Primary", sortable: true, render: (value) => <Badge variant={value ? "info" : "default"}>{value ? "Yes" : "No"}</Badge> },
  ];

  return <div className="p-0"><TableContainer title="Investor Identifications" subtitle="Portfolio Management" stats={<StatsPill><ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" /><span className="text-sm font-semibold">{paginated.length} on this page of {filtered.length} IDs</span></StatsPill>} actions={<><SearchInput value={searchTerm} onChange={(value) => { setSearchTerm(value); setCurrentPage(1); }} placeholder="Search identifications..." /><CreateButton onClick={() => params.setForm(true)}>New Identification</CreateButton></>}><DataTable data={paginated} columns={columns} rowKey="id" serialNumberStart={(currentPage - 1) * pageSize + 1} loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No investor identifications found" /><Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} /></TableContainer></div>;
}

interface ExtendedFormProps extends FormProps { editingIdentification: InvestorIdentification | null; onCreate: (data: CreateInvestorIdentificationDTO) => Promise<InvestorIdentification>; onUpdate: (id: number, data: Partial<CreateInvestorIdentificationDTO>) => Promise<InvestorIdentification>; investors: any[]; identificationTypes: any[]; countries: any[] }
function Form({ params, editingIdentification, onCreate, onUpdate, investors, identificationTypes, countries }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", identificationTypeId: "", idNumber: "", issueDate: "", expiryDate: "", issuingCountryId: "", isPrimary: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingIdentification) {
      setFormData({
        investorId: editingIdentification.investor?.id ? String(editingIdentification.investor.id) : "",
        identificationTypeId: editingIdentification.idType?.id ? String(editingIdentification.idType.id) : "",
        idNumber: editingIdentification.idNumber || "",
        issueDate: editingIdentification.issueDate || "",
        expiryDate: editingIdentification.expiryDate || "",
        issuingCountryId: editingIdentification.issueCountry?.id ? String(editingIdentification.issueCountry.id) : "",
        isPrimary: !!editingIdentification.isPrimary,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", identificationTypeId: "", idNumber: "", issueDate: "", expiryDate: "", issuingCountryId: "", isPrimary: false });
      setErrors({});
    }
  }, [editingIdentification, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.identificationTypeId) v.identificationTypeId = "Identification type required";
    if (!formData.idNumber.trim()) v.idNumber = "ID number required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, idType: { id: Number(formData.identificationTypeId) }, idNumber: formData.idNumber, issueDate: formData.issueDate || undefined, expiryDate: formData.expiryDate || undefined, issueCountry: formData.issuingCountryId ? { id: Number(formData.issuingCountryId) } : undefined, isPrimary: formData.isPrimary };
      if (editingIdentification) await onUpdate(editingIdentification.id, payload); else await onCreate(payload);
      params.setForm(false);
    } finally { setIsSubmitting(false); }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6.5h16" />
                <path d="M7 3.5h10v17H7z" />
                <path d="M9.5 10.5h5" />
                <path d="M9.5 14.5h5" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">{editingIdentification ? "Edit Identification" : "New Identification"}</div>
              <div className="inv-modal-subtitle">{editingIdentification ? `Updating ${editingIdentification.idNumber || `ID ${editingIdentification.id}`}` : "Capture the investor document details"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Identification Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Investor" req error={errors.investorId}>
                <select className={`inv-select${errors.investorId ? " inv-input-error" : ""}`} name="investorId" value={formData.investorId} onChange={handleChange}>
                  <option value="">Select investor...</option>
                  {investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}
                </select>
              </F>
              <F label="Identification Type" req error={errors.identificationTypeId}>
                <select className={`inv-select${errors.identificationTypeId ? " inv-input-error" : ""}`} name="identificationTypeId" value={formData.identificationTypeId} onChange={handleChange}>
                  <option value="">Select type...</option>
                  {identificationTypes.map((t) => <option key={t.id} value={t.id}>{t.idTypeName || t.typeName || t.idTypeCode || t.typeCode}</option>)}
                </select>
              </F>
              <div className="inv-form-col-span-2">
                <F label="ID Number" req error={errors.idNumber}>
                  <input className={`inv-input${errors.idNumber ? " inv-input-error" : ""}`} name="idNumber" value={formData.idNumber} onChange={handleChange} placeholder="Enter document number" />
                </F>
              </div>
              <F label="Issue Date">
                <input type="date" className="inv-input" name="issueDate" value={formData.issueDate} onChange={handleChange} />
              </F>
              <F label="Expiry Date">
                <input type="date" className="inv-input" name="expiryDate" value={formData.expiryDate} onChange={handleChange} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Issuing Country">
                  <select className="inv-select" name="issuingCountryId" value={formData.issuingCountryId} onChange={handleChange}>
                    <option value="">Select country...</option>
                    {countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || c.countryCode}</option>)}
                  </select>
                </F>
              </div>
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
                    Mark as primary identification
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? (editingIdentification ? "Updating..." : "Saving...") : (editingIdentification ? "Update Identification" : "Save Identification")}
          </button>
        </div>
      </div>
    </div>
  );
}
