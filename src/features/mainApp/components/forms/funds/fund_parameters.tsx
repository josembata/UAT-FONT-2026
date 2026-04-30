import { useEffect, useState, useMemo } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, StatsPill, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { ImStatsBars } from "react-icons/im";
import useFundParameters from "../../../hooks/funds/useFundParameters";
import type { FundParameter, CreateFundParameterDTO } from "../../../hooks/funds/useFundParameters";
import useFunds from "../../../hooks/funds/useFunds";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    parameters: FundParameter[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onDelete: (id: number) => Promise<void>;
    filterFund: string;
    setFilterFund: (val: string) => void;
  };
}

export default function FundParametersForm() {
  const { parameters, loading, error, fetchParameters, createParameter, deleteParameter } = useFundParameters();
  const { funds, fetchFunds } = useFunds();
  const [form, setForm] = useState<boolean>(false);
  const [filterFund, setFilterFund] = useState<string>("all");

  useEffect(() => {
    fetchParameters();
    fetchFunds();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this fund parameter?")) {
      await deleteParameter(id);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ parameters, loading, error, form, setForm, onDelete: handleDelete, filterFund, setFilterFund }} />
      <Form params={{ form, setForm }} funds={funds.map((f) => ({ id: f.id, name: f.fundName }))} onCreate={createParameter} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const normalized = useMemo(() => params.parameters.map((p) => ({
    ...p,
    fundName: p.fund?.fundName || "-",
    fundId: p.fund?.id || 0,
  })), [params.parameters]);

  const filtered = useMemo(() => {
    return normalized.filter((row) => {
      const text = [row.fundName, row.parameterCode, row.parameterName, row.parameterValue].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFund = params.filterFund === "all" || row.fundId.toString() === params.filterFund;
      return matchesSearch && matchesFund;
    });
  }, [normalized, searchTerm, params.filterFund]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US");
  };

  const columns: Column<typeof normalized[0]>[] = [
    { key: 'fundName', label: 'Fund', sortable: true },
    { key: 'parameterCode', label: 'Code', sortable: true, width: '150px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'parameterName', label: 'Name', sortable: true },
    { key: 'parameterValue', label: 'Value', sortable: false },
    { key: 'effectiveFrom', label: 'Effective From', sortable: true, width: '130px', render: (value) => formatDate(value) },
    { key: 'effectiveTo', label: 'Effective To', sortable: true, width: '130px', render: (value) => formatDate(value) },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Fund Parameters"
        subtitle="Fund Configuration"
        stats={
          <StatsPill>
            <ImStatsBars className="h-4 w-4 text-[var(--color-gold-500)]" />
            <span className="text-sm font-semibold">{filtered.length} of {params.parameters.length} Parameters</span>
          </StatsPill>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search parameters..." />
            <CreateButton onClick={() => params.setForm(true)}>New Parameter</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <select 
            className="select dbColor min-w-[220px]" 
            value={params.filterFund} 
            onChange={(e) => params.setFilterFund(e.target.value)}
          >
            <option value="all">All Funds</option>
            {Array.from(new Map(normalized.filter((p) => p.fundId).map((p) => [p.fundId, p.fundName])).entries()).map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
        <DataTable
          data={paginatedData}
          columns={columns}
          rowKey="id"
          serialNumberStart={(currentPage - 1) * pageSize + 1}
          loading={params.loading}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No parameters found"
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
        />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  funds: { id: number; name: string }[];
  onCreate: (data: CreateFundParameterDTO) => Promise<FundParameter>;
}

function Form({ params, funds, onCreate }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    fundId: "",
    parameterCode: "",
    parameterName: "",
    parameterValue: "",
    effectiveFrom: "",
    effectiveTo: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const v: Record<string, string> = {};
    if (!formData.fundId) v.fundId = "Fund is required";
    if (!formData.parameterCode.trim()) v.parameterCode = "Parameter code is required";
    if (!formData.parameterName.trim()) v.parameterName = "Parameter name is required";
    if (!formData.parameterValue.trim()) v.parameterValue = "Parameter value is required";
    if (!formData.effectiveFrom) v.effectiveFrom = "Effective from is required";
    if (formData.effectiveTo && formData.effectiveTo < formData.effectiveFrom) v.effectiveTo = "Effective to must be after effective from";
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
        parameterCode: formData.parameterCode,
        parameterName: formData.parameterName,
        parameterValue: formData.parameterValue,
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo || undefined,
      });
      setFormData({ fundId: "", parameterCode: "", parameterName: "", parameterValue: "", effectiveFrom: "", effectiveTo: "" });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to create parameter" });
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
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h10" />
              </svg>
            </div>
            <div>
              <div className="inv-modal-title">New Fund Parameter</div>
              <div className="inv-modal-subtitle">Capture a configurable fund setting with date effectivity</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={() => params.setForm(false)}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Parameter Details</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-form-grid">
              <F label="Fund" req error={errors.fundId}>
                <select name="fundId" value={formData.fundId} onChange={handleChange} className={`inv-select${errors.fundId ? " inv-input-error" : ""}`}>
                  <option value="">Select fund...</option>
                  {funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </F>
              <F label="Parameter Code" req error={errors.parameterCode}>
                <input name="parameterCode" value={formData.parameterCode} onChange={handleChange} className={`inv-input${errors.parameterCode ? " inv-input-error" : ""}`} />
              </F>
              <F label="Parameter Name" req error={errors.parameterName}>
                <input name="parameterName" value={formData.parameterName} onChange={handleChange} className={`inv-input${errors.parameterName ? " inv-input-error" : ""}`} />
              </F>
              <F label="Effective From" req error={errors.effectiveFrom}>
                <input type="date" name="effectiveFrom" value={formData.effectiveFrom} onChange={handleChange} className={`inv-input${errors.effectiveFrom ? " inv-input-error" : ""}`} />
              </F>
              <F label="Effective To" error={errors.effectiveTo}>
                <input type="date" name="effectiveTo" value={formData.effectiveTo} onChange={handleChange} className={`inv-input${errors.effectiveTo ? " inv-input-error" : ""}`} />
              </F>
              <div className="inv-form-col-span-2">
                <F label="Parameter Value" req error={errors.parameterValue}>
                  <textarea name="parameterValue" value={formData.parameterValue} onChange={handleChange} className={`inv-textarea${errors.parameterValue ? " inv-input-error" : ""}`} rows={3} />
                </F>
              </div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Creating..." : "Create Parameter"}
          </button>
        </div>
      </div>
    </div>
  );
}
