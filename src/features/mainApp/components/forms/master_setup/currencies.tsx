import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import type { Currency, CreateCurrencyDTO } from "../../../hooks/master_setup/useCurrencies";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: {
    form: boolean;
    setForm: (arg: boolean) => void;
  };
}

interface DataProps {
  params: {
    currencies: Currency[];
    pagination: PaginationState;
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    filterStatus: "all" | "active" | "inactive";
    setFilterStatus: (status: "all" | "active" | "inactive") => void;
    query: string;
    setQuery: (value: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (currency: Currency) => void;
    onOpenCreate: () => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function CurrenciesForm() {
  const { 
    currencies, 
    pagination,
    loading, 
    fetchCurrencies, 
    createCurrency, 
    updateCurrency,
    deleteCurrency 
  } = useCurrencies();

  const formRoute = useRouteDrivenForm();
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);

  useEffect(() => {
    void fetchCurrencies({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, []);

  useEffect(() => {
    void fetchCurrencies({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = currencies.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingCurrency(matched);
  }, [formRoute.editId, currencies]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this currency?")) {
      try {
        await deleteCurrency(id);
      } catch (err) {
        alert("Failed to delete currency");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchCurrencies({ paged: true, page: pagination.page, size: pagination.size, q: query, status: filterStatus });
  };

  const handleOpenCreate = () => {
    setEditingCurrency(null);
    formRoute.openCreate();
  };

  const handleEdit = (currency: Currency) => {
    setEditingCurrency(currency);
    formRoute.openEdit(currency.id);
  };

  const handleCloseForm = () => {
    setEditingCurrency(null);
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data 
        params={{ 
          currencies, 
          pagination,
          loading, 
          form: formRoute.isOpen, 
          setForm: formRoute.setOpen, 
          filterStatus, 
          setFilterStatus,
          query,
          setQuery,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate,
          onPageChange: (page) => void fetchCurrencies({ paged: true, page, size: pagination.size, q: query, status: filterStatus }),
          onPageSizeChange: (size) => void fetchCurrencies({ paged: true, page: 0, size, q: query, status: filterStatus })
        }} 
      />
      <Form 
        params={{ form: formRoute.isOpen, setForm: handleCloseForm }} 
        onSave={async (data) => {
          if (editingCurrency?.id) {
            return updateCurrency(editingCurrency.id, data);
          }
          return createCurrency(data);
        }}
        editingCurrency={editingCurrency}
        setEditingCurrency={setEditingCurrency}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const columns: Column<Currency>[] = [
    { key: 'currencyCode', label: 'Code', sortable: true, width: '100px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'currencyName', label: 'Name', sortable: true },
    { key: 'symbol', label: 'Symbol', sortable: true, width: '100px' },
    { key: 'decimalPlaces', label: 'Decimals', sortable: true, width: '100px' },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);
  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Currencies</div>
          <div className="inv-toolbar-sub">Master Setup</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{params.currencies.length} / {params.pagination.totalElements}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" value={params.query} onChange={(e) => params.setQuery(e.target.value)} placeholder="Search currencies..." />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}>
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>Create Currency</CreateButton>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 18px", flexWrap: "wrap" }}>
        <button type="button" onClick={() => params.setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary" style={{ opacity: params.filterStatus === "all" ? 1 : 0.75 }}>All</button>
        <button type="button" onClick={() => params.setFilterStatus("active")} className="inv-action-btn inv-action-btn-success" style={{ opacity: params.filterStatus === "active" ? 1 : 0.75 }}>Active</button>
        <button type="button" onClick={() => params.setFilterStatus("inactive")} className="inv-action-btn inv-action-btn-danger" style={{ opacity: params.filterStatus === "inactive" ? 1 : 0.75 }}>Inactive</button>
      </div>
      <DataTable
        data={params.currencies}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No currencies found"
      />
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

interface FormExtendedProps extends FormProps {
  onSave: (data: CreateCurrencyDTO) => Promise<Currency>;
  editingCurrency: Currency | null;
  setEditingCurrency: (currency: Currency | null) => void;
}

function Form({ params, onSave, editingCurrency, setEditingCurrency }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    currencyCode: editingCurrency?.currencyCode || "",
    currencyName: editingCurrency?.currencyName || "",
    symbol: editingCurrency?.symbol || "",
    decimalPlaces: editingCurrency?.decimalPlaces?.toString() || "2",
    isActive: editingCurrency?.isActive ?? true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingCurrency) {
      setFormData({
        currencyCode: editingCurrency.currencyCode,
        currencyName: editingCurrency.currencyName,
        symbol: editingCurrency.symbol || "",
        decimalPlaces: editingCurrency.decimalPlaces.toString(),
        isActive: editingCurrency.isActive
      });
      return;
    }

    if (params.form) {
      setFormData({
        currencyCode: "",
        currencyName: "",
        symbol: "",
        decimalPlaces: "2",
        isActive: true
      });
    }
  }, [editingCurrency, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.currencyCode.trim()) {
      newErrors.currencyCode = "Currency code is required";
    } else if (formData.currencyCode.length !== 3) {
      newErrors.currencyCode = "Must be exactly 3 characters";
    } else if (!/^[A-Z]{3}$/.test(formData.currencyCode)) {
      newErrors.currencyCode = "Must be 3 uppercase letters";
    }

    if (!formData.currencyName.trim()) {
      newErrors.currencyName = "Currency name is required";
    }

    const decimalPlaces = parseInt(formData.decimalPlaces);
    if (isNaN(decimalPlaces) || decimalPlaces < 0 || decimalPlaces > 6) {
      newErrors.decimalPlaces = "Must be between 0 and 6";
    }

    if (formData.symbol && formData.symbol.length > 10) {
      newErrors.symbol = "Symbol too long (max 10 characters)";
    }

    return newErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const currencyData: CreateCurrencyDTO = {
        currencyCode: formData.currencyCode,
        currencyName: formData.currencyName,
        symbol: formData.symbol || undefined,
        decimalPlaces: parseInt(formData.decimalPlaces),
        isActive: formData.isActive
      };

      await onSave(currencyData);

      setFormData({
        currencyCode: "",
        currencyName: "",
        symbol: "",
        decimalPlaces: "2",
        isActive: true
      });
      setErrors({});
      setEditingCurrency(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingCurrency ? 'Failed to update currency. Please try again.' : 'Failed to save currency. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingCurrency(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingCurrency ? "Edit Currency" : "New Currency"}</div>
              <div className="inv-modal-subtitle">Register currency identity, symbol precision, and active state.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingCurrency(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Currency Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Currency Code</label>
                <input name="currencyCode" value={formData.currencyCode} onChange={handleChange} className={`inv-input${errors.currencyCode ? " inv-input-error" : ""}`} maxLength={3} placeholder="e.g., USD" style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.currencyCode && <span className="inv-error-msg">{errors.currencyCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Currency Name</label>
                <input name="currencyName" value={formData.currencyName} onChange={handleChange} className={`inv-input${errors.currencyName ? " inv-input-error" : ""}`} placeholder="e.g., US Dollar" disabled={isSubmitting} />
                {errors.currencyName && <span className="inv-error-msg">{errors.currencyName}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Symbol</label>
                <input name="symbol" value={formData.symbol} onChange={handleChange} className={`inv-input${errors.symbol ? " inv-input-error" : ""}`} placeholder="e.g., $" maxLength={10} disabled={isSubmitting} />
                {errors.symbol && <span className="inv-error-msg">{errors.symbol}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Decimal Places</label>
                <select name="decimalPlaces" value={formData.decimalPlaces} onChange={handleChange} className={`inv-select${errors.decimalPlaces ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2 (Standard)</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                  <option value="6">6</option>
                </select>
                {errors.decimalPlaces && <span className="inv-error-msg">{errors.decimalPlaces}</span>}
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} disabled={isSubmitting} />Currency is active</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingCurrency(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : (editingCurrency ? "Update Currency" : "Create Currency")}
          </button>
        </div>
      </div>
    </div>
  );
}
