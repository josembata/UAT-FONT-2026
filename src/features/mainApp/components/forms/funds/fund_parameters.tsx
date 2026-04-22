import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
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
  const [sortField, setSortField] = useState<"parameterCode" | "parameterName" | "effectiveFrom">("effectiveFrom");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: "parameterCode" | "parameterName" | "effectiveFrom") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: "parameterCode" | "parameterName" | "effectiveFrom" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const normalized = params.parameters.map((p) => ({
    ...p,
    fundName: p.fund?.fundName || "-",
    fundId: p.fund?.id || 0,
  }));

  const filteredData = normalized.filter((row) => {
    const text = [row.fundName, row.parameterCode, row.parameterName, row.parameterValue].join(" ").toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    const matchesFund = params.filterFund === "all" || row.fundId.toString() === params.filterFund;
    return matchesSearch && matchesFund;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = sortField === "effectiveFrom" ? a.effectiveFrom : a[sortField];
    const bValue = sortField === "effectiveFrom" ? b.effectiveFrom : b[sortField];
    return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
  });

  const totalCount = params.parameters.length;
  const visibleCount = filteredData.length;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US");
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Fund Parameters</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Parameters</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search"><input type="text" placeholder="Search parameters..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <select className="select dbColor" value={params.filterFund} onChange={(e) => params.setFilterFund(e.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Funds</option>
          {Array.from(new Map(normalized.filter((p) => p.fundId).map((p) => [p.fundId, p.fundName])).entries()).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Fund</th>
            <th onClick={() => handleSortClick("parameterCode")}>Code <SortIcon field="parameterCode" /></th>
            <th onClick={() => handleSortClick("parameterName")}>Name <SortIcon field="parameterName" /></th>
            <th>Value</th>
            <th onClick={() => handleSortClick("effectiveFrom")}>Effective From <SortIcon field="effectiveFrom" /></th>
            <th>Effective To</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.fundName}</td>
              <td><strong>{row.parameterCode}</strong></td>
              <td>{row.parameterName}</td>
              <td>{row.parameterValue}</td>
              <td>{formatDate(row.effectiveFrom)}</td>
              <td>{formatDate(row.effectiveTo)}</td>
              <td><div className="actions-column"><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td>
            </tr>
          ))}
          {sortedData.length === 0 && (
            <tr>
              <td colSpan={7} className="no-results">{params.loading ? "Loading..." : "No results found"}</td>
            </tr>
          )}
        </tbody>
      </table>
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

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>Add Fund Parameter</h3>

        <div className="formRow"><label className="label">Fund *</label><select name="fundId" value={formData.fundId} onChange={handleChange} className="select dbColor"><option value="">Select fund</option>{funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.fundId && <span className="error">{errors.fundId}</span>}</div>

        <div className="formRow"><label className="label">Parameter Code *</label><input name="parameterCode" value={formData.parameterCode} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.parameterCode && <span className="error">{errors.parameterCode}</span>}</div>

        <div className="formRow"><label className="label">Parameter Name *</label><input name="parameterName" value={formData.parameterName} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.parameterName && <span className="error">{errors.parameterName}</span>}</div>

        <div className="formRow"><label className="label">Parameter Value *</label><textarea name="parameterValue" value={formData.parameterValue} onChange={handleChange} className="input dbColor" rows={3} /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.parameterValue && <span className="error">{errors.parameterValue}</span>}</div>

        <div className="formRow"><label className="label">Effective From *</label><input type="date" name="effectiveFrom" value={formData.effectiveFrom} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.effectiveFrom && <span className="error">{errors.effectiveFrom}</span>}</div>

        <div className="formRow"><label className="label">Effective To</label><input type="date" name="effectiveTo" value={formData.effectiveTo} onChange={handleChange} className="input dbColor" /></div>
        <div style={{ width: "100%", display: "flex" }}>{errors.effectiveTo && <span className="error">{errors.effectiveTo}</span>}</div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create Parameter"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(!params.form)} className="submit-btn">New Parameter</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
