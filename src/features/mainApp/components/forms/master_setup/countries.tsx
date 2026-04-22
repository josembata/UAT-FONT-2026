import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import '../table.css';
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useCountries from "../../../hooks/master_setup/useCountries";
import type { Country, CreateCountryDTO } from "../../../hooks/master_setup/useCountries";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

interface FormProps {
  params: {
    form: boolean;
    setForm: (arg: boolean) => void;
  };
}

interface DataProps {
  params: {
    countries: Country[];
    pagination: PaginationState;
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    filterStatus: "all" | "active" | "inactive";
    setFilterStatus: (val: "all" | "active" | "inactive") => void;
    query: string;
    setQuery: (value: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (country: Country) => void;
    onOpenCreate: () => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

const showTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "0px",
  left: "0px",
  opacity: 1,
  pointerEvents: "auto",
  transition: "all 0.3s ease-out",
  boxShadow: '1px 2px 20px',
};

const hideTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "500px",
  left: "50px",
  opacity: 0,
  pointerEvents: "none",
  transition: "all 0.3s ease-out",
};

export default function CountriesForm() {
  const { 
    countries, 
    pagination,
    loading, 
    fetchCountries, 
    createCountry, 
    updateCountry,
    deleteCountry 
  } = useCountries();

  const [form, setForm] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, []);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this country?")) {
      try {
        await deleteCountry(id);
      } catch (err) {
        alert("Failed to delete country");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchCountries({ paged: true, page: pagination.page, size: pagination.size, q: query, status: filterStatus });
  };

  const handleOpenCreate = () => {
    setEditingCountry(null);
    setForm(true);
  };

  const handleEdit = (country: Country) => {
    setEditingCountry(country);
    setForm(true);
  };

  if (loading && countries.length === 0) {
    return (
      <div className="table-container">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading countries...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <Data 
        params={{ 
          countries, 
          pagination,
          loading, 
          form, 
          setForm, 
          filterStatus, 
          setFilterStatus,
          query,
          setQuery,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate,
          onPageChange: (page) => void fetchCountries({ paged: true, page, size: pagination.size, q: query, status: filterStatus }),
          onPageSizeChange: (size) => void fetchCountries({ paged: true, page: 0, size, q: query, status: filterStatus })
        }} 
      />
      <Form 
        params={{ form, setForm }} 
        onSave={async (data) => {
          if (editingCountry?.id) {
            return updateCountry(editingCountry.id, data);
          }
          return createCountry(data);
        }}
        editingCountry={editingCountry}
        setEditingCountry={setEditingCountry}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof Country>("countryName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSortClick = (field: keyof Country) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof Country }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? (
      <FaArrowUpLong style={{ marginLeft: 5 }} />
    ) : (
      <FaArrowDownLong style={{ marginLeft: 5 }} />
    );
  };

  const filteredData = params.countries;

  const totalCount = params.pagination.totalElements;
  const visibleCount = filteredData.length;

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc"
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }

    if (typeof aValue === "boolean" && typeof bValue === "boolean") {
      return sortDirection === "asc"
        ? Number(aValue) - Number(bValue)
        : Number(bValue) - Number(aValue);
    }

    return 0;
  });

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Countries Database</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: '15px' }} />
            <span>{visibleCount} on this page of {totalCount} Countries</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button type="button" onClick={params.onOpenCreate}
            style={{ cursor: 'pointer' }} className="submit-btn">
            Create Country
          </button>
          
          <button 
            className="submit-btn" 
            onClick={params.onRefresh}
            style={{ marginLeft: '10px', backgroundColor: '#64748b' }}
            disabled={params.loading}
          >
            {params.loading ? 'Refreshing...' : '🔄 Refresh'}
          </button>

          <div className="table-search">
            <input
              type="text"
              placeholder="Search countries..."
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px' }}>
        <button 
          onClick={() => params.setFilterStatus("all")}
          className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          All
        </button>
        <button 
          onClick={() => params.setFilterStatus("active")}
          className={params.filterStatus === "active" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Active
        </button>
        <button 
          onClick={() => params.setFilterStatus("inactive")}
          className={params.filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Inactive
        </button>
      </div>

      {params.loading && (
        <div style={{ textAlign: 'center', padding: '10px', color: '#64748b' }}>
          Refreshing data...
        </div>
      )}

      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th onClick={() => handleSortClick("isoCode2")} className="round-top-left-corner">
              ISO 2 <SortIcon field="isoCode2" />
            </th>
            <th onClick={() => handleSortClick("isoCode3")}>
              ISO 3 <SortIcon field="isoCode3" />
            </th>
            <th onClick={() => handleSortClick("countryName")}>
              Country Name <SortIcon field="countryName" />
            </th>
            <th onClick={() => handleSortClick("nationalityName")}>
              Nationality <SortIcon field="nationalityName" />
            </th>
            <th onClick={() => handleSortClick("isActive")}>
              Status <SortIcon field="isActive" />
            </th>
            <th className="round-top-right-corner">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.isoCode2}</strong></td>
              <td>{row.isoCode3 || "-"}</td>
              <td>{row.countryName}</td>
              <td>{row.nationalityName || "-"}</td>
              <td>
                <span className={row.isActive ? "is-active" : 'is-deactive'}>
                  {row.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td>
                <div className="actions-column">
                  <span 
                    className="action-button" 
                    title="delete"
                    onClick={() => params.onDelete(row.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <RiDeleteBin5Line />
                  </span>
                  <span className="action-button" title="edit" onClick={() => params.onEdit(row)} style={{ cursor: 'pointer' }}>
                    <HiOutlinePencilSquare />
                  </span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && !params.loading && (
            <tr>
              <td colSpan={6} className="no-results">
                No results found
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onSave: (data: CreateCountryDTO) => Promise<Country>;
  editingCountry: Country | null;
  setEditingCountry: (country: Country | null) => void;
}

function Form({ params, onSave, editingCountry, setEditingCountry }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    isoCode2: editingCountry?.isoCode2 || "",
    isoCode3: editingCountry?.isoCode3 || "",
    countryName: editingCountry?.countryName || "",
    nationalityName: editingCountry?.nationalityName || "",
    isActive: editingCountry?.isActive ?? true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingCountry) {
      setFormData({
        isoCode2: editingCountry.isoCode2,
        isoCode3: editingCountry.isoCode3 || "",
        countryName: editingCountry.countryName,
        nationalityName: editingCountry.nationalityName || "",
        isActive: editingCountry.isActive
      });
      return;
    }

    if (params.form) {
      setFormData({
        isoCode2: "",
        isoCode3: "",
        countryName: "",
        nationalityName: "",
        isActive: true
      });
    }
  }, [editingCountry, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const handleSubmit = async () => {
    setErrors({});

    setIsSubmitting(true);

    try {
      const countryData: CreateCountryDTO = {
        isoCode2: formData.isoCode2,
        isoCode3: formData.isoCode3 || undefined,
        countryName: formData.countryName,
        nationalityName: formData.nationalityName || undefined,
        isActive: formData.isActive
      };

      await onSave(countryData);

      setFormData({
        isoCode2: "",
        isoCode3: "",
        countryName: "",
        nationalityName: "",
        isActive: true
      });
      setErrors({});
      setEditingCountry(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingCountry ? 'Failed to update country. Please try again.' : 'Failed to create country. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      style={
        params.form
          ? {
              ...showTransitionAnime,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              position: "fixed",
              top: "0px",
              left: "0px",
              width: "100vw",
              height: "100vh",
              zIndex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
            }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingCountry ? 'Edit Country' : 'Add New Country'}
        </h3>

        <div className="formRow">
          <label className="label">ISO Code 2 *</label>
          <input
            className="input dbColor"
            name="isoCode2"
            value={formData.isoCode2}
            onChange={handleChange}
            maxLength={2}
            placeholder="e.g., US"
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.isoCode2 && <span className="error">{errors.isoCode2}</span>}
        </div>

        <div className="formRow">
          <label className="label">ISO Code 3</label>
          <input
            className="input dbColor"
            name="isoCode3"
            value={formData.isoCode3}
            onChange={handleChange}
            maxLength={3}
            placeholder="e.g., USA"
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.isoCode3 && <span className="error">{errors.isoCode3}</span>}
        </div>

        <div className="formRow">
          <label className="label">Country Name *</label>
          <input
            className="input dbColor"
            name="countryName"
            value={formData.countryName}
            onChange={handleChange}
            placeholder="e.g., United States"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.countryName && <span className="error">{errors.countryName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Nationality</label>
          <input
            className="input dbColor"
            name="nationalityName"
            value={formData.nationalityName}
            onChange={handleChange}
            placeholder="e.g., American"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.nationalityName && <span className="error">{errors.nationalityName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Is Active</label>
          <input
            className="checkbox"
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            disabled={isSubmitting}
          />
        </div>

        {errors.submit && (
          <div style={{ width: "100%", display: 'flex', marginBottom: '10px' }}>
            <span className="error">{errors.submit}</span>
          </div>
        )}

        <div className="formRowSubmit">
          <button
            className="submit pbColor lColor1"
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : (editingCountry ? 'Update Country' : 'Create Country')}
          </button>

          <button
            className="submit lColor1 cancel-button"
            type="button"
            onClick={() => { setEditingCountry(null); params.setForm(false); }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingCountry(null); params.setForm(false); }}>
        <Overlay />
      </div>
    </section>
  );
}