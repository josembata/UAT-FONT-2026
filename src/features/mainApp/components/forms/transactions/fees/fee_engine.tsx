import { useEffect, useMemo, useState } from "react";
import { FaCalendarAlt, FaMoneyBillWave, FaPlay, FaPlus } from "react-icons/fa";
import {
  FiActivity,
  FiArrowRight,
  FiLayers,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiTrendingUp,
} from "react-icons/fi";
import { RiDeleteBin5Line } from "react-icons/ri";
import Overlay from "../../overlay";
import "../../table.css";
import "./fee_engine.css";
import { Badge, DataTable, type Column } from "../../shared/DataTable";
import useFunds from "../../../../hooks/funds/useFunds";
import useFundBankAccounts from "../../../../hooks/funds/useFundBankAccounts";
import useFeeEngine, {
  type FeePaymentDTO,
  type FundFeeAccrual,
  type FundFeeAccrualStatus,
  type FundFeeCalculationMethod,
  type FundFeePayment,
  type FundFeeSetup,
  type FundFeeType,
  type SaveFundFeeSetupDTO,
} from "../../../../hooks/transactions/useFeeEngine";
import { useSearchParams } from "react-router-dom";

type SetupFormState = {
  id?: number;
  feeType: FundFeeType;
  calculationMethod: FundFeeCalculationMethod;
  feeName: string;
  expenseType: string;
  feeRate: string;
  fixedAmount: string;
  effectiveFrom: string;
  effectiveTo: string;
  highWatermarkEnabled: boolean;
  highWatermarkNav: string;
  hurdleRate: string;
  hurdleBaseNav: string;
  hurdleStartDate: string;
  expenseAccountCode: string;
  payableAccountCode: string;
  payeeName: string;
  isActive: boolean;
  notes: string;
};

type PaymentFormState = {
  feeSetupId: string;
  fundBankAccountId: string;
  paymentDate: string;
  amount: string;
  payeeName: string;
  notes: string;
};

const today = new Date().toISOString().slice(0, 10);

const defaultSetupState: SetupFormState = {
  feeType: "MANAGEMENT",
  calculationMethod: "ANNUAL_RATE_ON_NET_ASSETS",
  feeName: "",
  expenseType: "",
  feeRate: "",
  fixedAmount: "",
  effectiveFrom: today,
  effectiveTo: "",
  highWatermarkEnabled: false,
  highWatermarkNav: "",
  hurdleRate: "",
  hurdleBaseNav: "",
  hurdleStartDate: "",
  expenseAccountCode: "",
  payableAccountCode: "",
  payeeName: "",
  isActive: true,
  notes: "",
};

const defaultPaymentState: PaymentFormState = {
  feeSetupId: "",
  fundBankAccountId: "",
  paymentDate: today,
  amount: "",
  payeeName: "",
  notes: "",
};

const typeLabels: Record<FundFeeType, string> = {
  MANAGEMENT: "Management",
  PERFORMANCE: "Performance",
  EXPENSE: "Expense",
};

const methodLabels: Record<FundFeeCalculationMethod, string> = {
  ANNUAL_RATE_ON_NET_ASSETS: "Annual Rate On Net Assets",
  FIXED_DAILY_AMOUNT: "Fixed Daily Amount",
  FIXED_MONTHLY_AMOUNT: "Fixed Monthly Amount",
  PERFORMANCE_RATE_ON_GAIN: "Performance Rate On Gain",
};

const accrualStatusLabels: Record<FundFeeAccrualStatus, string> = {
  ACCRUED: "Accrued",
  POSTED: "Posted",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
};

function getPillTone(value: string) {
  switch (value) {
    case "MANAGEMENT":
    case "PAID":
    case "POSTED":
    case "ACTIVE":
      return "management";
    case "PERFORMANCE":
    case "PARTIALLY_PAID":
      return "performance";
    case "EXPENSE":
    case "ACCRUED":
      return "expense";
    case "INACTIVE":
    case "CANCELLED":
      return "inactive";
    default:
      return "active";
  }
}

function formatMoney(formatter: Intl.NumberFormat, value?: number | null) {
  return formatter.format(Number(value || 0));
}

function describeSetupValue(setup: FundFeeSetup, formatter: Intl.NumberFormat) {
  if (setup.feeRate != null) {
    return `${setup.feeRate}`;
  }
  return formatMoney(formatter, Number(setup.fixedAmount || 0));
}

function pillClass(value: string) {
  return `fee-engine-pill fee-engine-pill--${getPillTone(value)}`;
}

type MetricCardProps = {
  label: string;
  value: string | number;
  note: string;
  icon: React.ReactNode;
};

function MetricCard({ label, value, note, icon }: MetricCardProps) {
  return (
    <article className="fee-engine-metric">
      <div className="fee-engine-metric-head">
        <span className="fee-engine-metric-label">{label}</span>
        <span className="fee-engine-inline-tags">{icon}</span>
      </div>
      <div className="fee-engine-metric-value fee-engine-tabular">{value}</div>
      <div className="fee-engine-metric-note">{note}</div>
    </article>
  );
}

type SetupCardProps = {
  setup: FundFeeSetup;
  formatter: Intl.NumberFormat;
  onEdit: (setup: FundFeeSetup) => void;
  onDelete: (setup: FundFeeSetup) => void;
};

function SetupCard({ setup, formatter, onEdit, onDelete }: SetupCardProps) {
  return (
    <article className="fee-engine-setup-card">
      <div className="fee-engine-setup-head">
        <div>
          <h4 className="fee-engine-setup-name">{setup.feeName}</h4>
          <div className="fee-engine-setup-tags">
            <span className={pillClass(setup.feeType)}>{typeLabels[setup.feeType]}</span>
            <span className={pillClass(setup.isActive ? "ACTIVE" : "INACTIVE")}>{setup.isActive ? "Active" : "Inactive"}</span>
          </div>
        </div>
        <span className={pillClass(setup.feeType)}>{methodLabels[setup.calculationMethod]}</span>
      </div>

      <div className="fee-engine-detail-list">
        <div className="fee-engine-detail-row">
          <span>Rate / Amount</span>
          <span className="fee-engine-tabular">{describeSetupValue(setup, formatter)}</span>
        </div>
        <div className="fee-engine-detail-row">
          <span>Effective Window</span>
          <span>{setup.effectiveFrom}{setup.effectiveTo ? ` to ${setup.effectiveTo}` : " onward"}</span>
        </div>
        <div className="fee-engine-detail-row">
          <span>Payable Account</span>
          <span>{setup.payableAccountCode || "Not assigned"}</span>
        </div>
        <div className="fee-engine-detail-row">
          <span>Expense Account</span>
          <span>{setup.expenseAccountCode || "Not assigned"}</span>
        </div>
        {setup.feeType === "PERFORMANCE" ? (
          <>
            <div className="fee-engine-detail-row">
              <span>High Watermark</span>
              <span>{setup.highWatermarkEnabled ? "Enabled" : "Disabled"}</span>
            </div>
            <div className="fee-engine-detail-row">
              <span>Hurdle Rate</span>
              <span>{setup.hurdleRate != null ? setup.hurdleRate : "Not set"}</span>
            </div>
          </>
        ) : null}
        {setup.feeType === "EXPENSE" ? (
          <div className="fee-engine-detail-row">
            <span>Expense Type</span>
            <span>{setup.expenseType || "General"}</span>
          </div>
        ) : null}
      </div>

      {setup.notes ? <div className="fee-engine-callout"><strong>Notes</strong>{setup.notes}</div> : null}

      <div className="fee-engine-card-actions">
        <button type="button" className="fee-engine-card-button fee-engine-card-button--edit" onClick={() => onEdit(setup)}>
          Edit Setup
        </button>
        <button type="button" className="fee-engine-card-button fee-engine-card-button--delete" onClick={() => onDelete(setup)}>
          Remove
        </button>
      </div>
    </article>
  );
}

type EmptyStateProps = {
  title: string;
  copy: string;
  actionLabel?: string;
  onAction?: () => void;
};

function EmptyState({ title, copy, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="fee-engine-empty">
      <h4>{title}</h4>
      <p>{copy}</p>
      {actionLabel && onAction ? (
        <button type="button" className="fee-engine-button fee-engine-button--ink" onClick={onAction}>
          <FiArrowRight />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export default function FeeEngineForm() {
  const [searchParams] = useSearchParams();
  const { funds, fetchFunds } = useFunds();
  const { accounts, fetchAccounts } = useFundBankAccounts();
  const {
    setups,
    accruals,
    payments,
    loading,
    error,
    fetchSetups,
    saveSetup,
    deleteSetup,
    fetchAccruals,
    generateAccruals,
    postMonthlyAccruals,
    fetchPayments,
    createPayment,
  } = useFeeEngine();

  const [selectedFundId, setSelectedFundId] = useState<string>("");
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [setupForm, setSetupForm] = useState<SetupFormState>(defaultSetupState);
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>(defaultPaymentState);
  const [fromDate, setFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(today);
  const [periodDate, setPeriodDate] = useState(today);
  const [notice, setNotice] = useState<string | null>(null);
  const [setupSearch, setSetupSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const focusFundId = searchParams.get("fundId") || "";
  const focusSearch = searchParams.get("search") || "";

  useEffect(() => {
    void fetchFunds().then((items) => {
      if (!selectedFundId && focusFundId && items.some((item) => String(item.id) === focusFundId)) {
        setSelectedFundId(focusFundId);
        return;
      }
      if (!selectedFundId && items.length > 0) {
        setSelectedFundId(String(items[0].id));
      }
    });
  }, []);

  useEffect(() => {
    if (!focusSearch) {
      return;
    }
    setLedgerSearch(focusSearch);
  }, [focusSearch]);

  useEffect(() => {
    if (!selectedFundId) {
      return;
    }
    const fundId = Number(selectedFundId);
    void Promise.all([
      fetchSetups(fundId),
      fetchAccruals(fundId, fromDate, toDate),
      fetchPayments(fundId),
      fetchAccounts(fundId),
    ]);
  }, [selectedFundId]);

  useEffect(() => {
    if (!paymentModalOpen || paymentForm.fundBankAccountId || accounts.length === 0) {
      return;
    }
    const preferredAccount = accounts[0];
    setPaymentForm((current) => ({ ...current, fundBankAccountId: String(preferredAccount.id) }));
  }, [paymentModalOpen, paymentForm.fundBankAccountId, accounts]);

  useEffect(() => {
    if (!paymentModalOpen || !paymentForm.feeSetupId || paymentForm.payeeName) {
      return;
    }
    const matchingSetup = setups.find((setup) => String(setup.id) === paymentForm.feeSetupId);
    if (!matchingSetup?.payeeName) {
      return;
    }
    setPaymentForm((current) => ({ ...current, payeeName: matchingSetup.payeeName || "" }));
  }, [paymentModalOpen, paymentForm.feeSetupId, paymentForm.payeeName, setups]);

  const selectedFund = useMemo(
    () => funds.find((fund) => String(fund.id) === selectedFundId),
    [funds, selectedFundId]
  );

  const summary = useMemo(() => {
    const totalAccrued = accruals.reduce((sum, item) => sum + Number(item.accruedAmount || 0), 0);
    const totalPaid = accruals.reduce((sum, item) => sum + Number(item.paidAmount || 0), 0);
    const totalOutstanding = accruals.reduce(
      (sum, item) => sum + Math.max(Number(item.accruedAmount || 0) - Number(item.paidAmount || 0), 0),
      0
    );
    const postedRows = accruals.filter(
      (item) => item.accrualStatus === "POSTED" || item.accrualStatus === "PARTIALLY_PAID" || item.accrualStatus === "PAID"
    ).length;
    const activeSetups = setups.filter((item) => item.isActive).length;
    const performanceRules = setups.filter((item) => item.feeType === "PERFORMANCE").length;
    const latestAccrualDate = accruals[0]?.accrualDate || null;
    return { totalAccrued, totalPaid, totalOutstanding, postedRows, activeSetups, performanceRules, latestAccrualDate };
  }, [accruals, setups]);

  const editableExpense = setupForm.feeType === "EXPENSE";
  const performanceMode = setupForm.feeType === "PERFORMANCE";

  const currencyFormatter = useMemo(
    () => new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    []
  );

  const filteredSetups = useMemo(() => {
    const term = setupSearch.trim().toLowerCase();
    if (!term) {
      return setups;
    }
    return setups.filter((setup) =>
      [setup.feeName, typeLabels[setup.feeType], methodLabels[setup.calculationMethod], setup.expenseType || "", setup.notes || ""]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [setups, setupSearch]);

  const filteredAccruals = useMemo(() => {
    const term = ledgerSearch.trim().toLowerCase();
    if (!term) {
      return accruals;
    }
    return accruals.filter((item) =>
      [
        item.id,
        item.feeName,
        item.accrualDate,
        accrualStatusLabels[item.accrualStatus],
        item.journalReference || "",
        item.paymentReference || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [accruals, ledgerSearch]);

  const filteredPayments = useMemo(() => {
    const term = paymentSearch.trim().toLowerCase();
    if (!term) {
      return payments;
    }
    return payments.filter((item) =>
      [
        item.paymentReference,
        item.paymentDate,
        item.feeSetup?.feeName || "",
        item.payeeName || "",
        item.journalReference || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [payments, paymentSearch]);

  const accrualColumns: Column<FundFeeAccrual>[] = useMemo(() => [
    { key: "accrualDate", label: "Date", sortable: true },
    {
      key: "feeName",
      label: "Fee",
      sortable: true,
      render: (value, row) => (
        <div style={{ display: "grid", gap: 6 }}>
          <span>{value}</span>
          <div className="fee-engine-inline-tags">
            <Badge variant={row.feeType === "MANAGEMENT" ? "success" : row.feeType === "PERFORMANCE" ? "info" : "warning"}>
              {typeLabels[row.feeType]}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      key: "accrualStatus",
      label: "Status",
      sortable: true,
      render: (value) => <Badge variant={value === "PAID" || value === "POSTED" ? "success" : value === "PARTIALLY_PAID" ? "info" : "warning"}>{accrualStatusLabels[value as FundFeeAccrualStatus]}</Badge>,
    },
    { key: "baseAmount", label: "Base", sortable: true, align: "right", render: (value) => formatMoney(currencyFormatter, Number(value || 0)) },
    { key: "accruedAmount", label: "Accrued", sortable: true, align: "right", render: (value) => formatMoney(currencyFormatter, Number(value || 0)) },
    { key: "paidAmount", label: "Paid", sortable: true, align: "right", render: (value) => formatMoney(currencyFormatter, Number(value || 0)) },
    { key: "journalReference", label: "Journal", sortable: true, render: (value) => value || "-" },
  ], [currencyFormatter]);

  const paymentColumns: Column<FundFeePayment>[] = useMemo(() => [
    { key: "paymentReference", label: "Reference", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "paymentDate", label: "Date", sortable: true },
    { key: "feeSetup", label: "Fee Setup", render: (value) => (value as FundFeePayment["feeSetup"])?.feeName || "-" },
    { key: "appliedAmount", label: "Applied", sortable: true, align: "right", render: (value) => formatMoney(currencyFormatter, Number(value || 0)) },
    { key: "payeeName", label: "Payee", sortable: true, render: (value) => value || "-" },
    { key: "journalReference", label: "Journal", sortable: true, render: (value) => value || "-" },
  ], [currencyFormatter]);

  const handleRefresh = async () => {
    if (!selectedFundId) {
      return;
    }
    const fundId = Number(selectedFundId);
    await Promise.all([
      fetchSetups(fundId),
      fetchAccruals(fundId, fromDate, toDate),
      fetchPayments(fundId),
      fetchAccounts(fundId),
    ]);
  };

  const openCreateSetup = () => {
    setNotice(null);
    setSetupForm(defaultSetupState);
    setSetupModalOpen(true);
  };

  const openEditSetup = (setup: FundFeeSetup) => {
    setNotice(null);
    setSetupForm({
      id: setup.id,
      feeType: setup.feeType,
      calculationMethod: setup.calculationMethod,
      feeName: setup.feeName,
      expenseType: setup.expenseType || "",
      feeRate: setup.feeRate != null ? String(setup.feeRate) : "",
      fixedAmount: setup.fixedAmount != null ? String(setup.fixedAmount) : "",
      effectiveFrom: setup.effectiveFrom,
      effectiveTo: setup.effectiveTo || "",
      highWatermarkEnabled: setup.highWatermarkEnabled,
      highWatermarkNav: setup.highWatermarkNav != null ? String(setup.highWatermarkNav) : "",
      hurdleRate: setup.hurdleRate != null ? String(setup.hurdleRate) : "",
      hurdleBaseNav: setup.hurdleBaseNav != null ? String(setup.hurdleBaseNav) : "",
      hurdleStartDate: setup.hurdleStartDate || "",
      expenseAccountCode: setup.expenseAccountCode || "",
      payableAccountCode: setup.payableAccountCode || "",
      payeeName: setup.payeeName || "",
      isActive: setup.isActive,
      notes: setup.notes || "",
    });
    setSetupModalOpen(true);
  };

  const openPaymentModal = () => {
    setNotice(null);
    setPaymentForm(defaultPaymentState);
    setPaymentModalOpen(true);
  };

  const handleDeleteSetup = async (setup: FundFeeSetup) => {
    if (!selectedFundId) {
      return;
    }
    if (!window.confirm(`Remove fee setup "${setup.feeName}"?`)) {
      return;
    }
    await deleteSetup(setup.id, Number(selectedFundId));
    await handleRefresh();
    setNotice(`Fee setup ${setup.feeName} removed`);
  };

  const submitSetup = async () => {
    if (!selectedFundId) {
      return;
    }
    const payload: SaveFundFeeSetupDTO = {
      fund: { id: Number(selectedFundId) },
      feeType: setupForm.feeType,
      calculationMethod: setupForm.calculationMethod,
      feeName: setupForm.feeName,
      expenseType: setupForm.expenseType || undefined,
      feeRate: setupForm.feeRate ? Number(setupForm.feeRate) : null,
      fixedAmount: setupForm.fixedAmount ? Number(setupForm.fixedAmount) : null,
      effectiveFrom: setupForm.effectiveFrom,
      effectiveTo: setupForm.effectiveTo || null,
      highWatermarkEnabled: setupForm.highWatermarkEnabled,
      highWatermarkNav: setupForm.highWatermarkNav ? Number(setupForm.highWatermarkNav) : null,
      hurdleRate: setupForm.hurdleRate ? Number(setupForm.hurdleRate) : null,
      hurdleBaseNav: setupForm.hurdleBaseNav ? Number(setupForm.hurdleBaseNav) : null,
      hurdleStartDate: setupForm.hurdleStartDate || null,
      expenseAccountCode: setupForm.expenseAccountCode || undefined,
      payableAccountCode: setupForm.payableAccountCode || undefined,
      payeeName: setupForm.payeeName || undefined,
      isActive: setupForm.isActive,
      notes: setupForm.notes || undefined,
    };
    await saveSetup(payload, setupForm.id);
    await handleRefresh();
    setSetupModalOpen(false);
    setNotice(setupForm.id ? "Fee setup updated" : "Fee setup created");
  };

  const submitAccrualRun = async () => {
    if (!selectedFundId) {
      return;
    }
    const created = await generateAccruals(Number(selectedFundId), fromDate, toDate);
    await handleRefresh();
    setNotice(`${created.length} daily accrual rows generated`);
  };

  const submitPosting = async () => {
    if (!selectedFundId) {
      return;
    }
    const posted = await postMonthlyAccruals(Number(selectedFundId), periodDate);
    await handleRefresh();
    setNotice(`${posted.length} accrual rows posted for ${periodDate.slice(0, 7)}`);
  };

  const submitPayment = async () => {
    if (!selectedFundId || !paymentForm.feeSetupId) {
      return;
    }
    const payload: FeePaymentDTO = {
      fundId: Number(selectedFundId),
      feeSetupId: Number(paymentForm.feeSetupId),
      fundBankAccountId: paymentForm.fundBankAccountId ? Number(paymentForm.fundBankAccountId) : undefined,
      paymentDate: paymentForm.paymentDate,
      amount: paymentForm.amount ? Number(paymentForm.amount) : null,
      payeeName: paymentForm.payeeName || undefined,
      notes: paymentForm.notes || undefined,
    };
    const payment = await createPayment(payload);
    await handleRefresh();
    setPaymentModalOpen(false);
    setPaymentForm(defaultPaymentState);
    setNotice(`Payment ${payment.paymentReference} posted`);
  };

  return (
    <div className="fee-engine-page inv-table-wrap" style={{ padding: 16 }}>
      <div className="fee-engine-layout">
        <section className="fee-engine-hero">
          <div className="fee-engine-hero-grid">
            <div>
              <div className="fee-engine-kicker">
                <FiLayers />
                Fee And Expense Engine
              </div>
              <h1 className="fee-engine-title">Elegant control over accruals, posting, and fee settlement.</h1>
              <p className="fee-engine-copy">
                Keep management fees, performance fees, and operating expenses in one polished operating view with clearer setup governance,
                cleaner posting windows, and a calmer ledger experience.
              </p>
              <div className="fee-engine-hero-tags">
                <span className="fee-engine-tag">{summary.activeSetups} active setup{summary.activeSetups === 1 ? "" : "s"}</span>
                <span className="fee-engine-tag">{summary.postedRows} posted accrual row{summary.postedRows === 1 ? "" : "s"}</span>
                <span className="fee-engine-tag">Outstanding {formatMoney(currencyFormatter, summary.totalOutstanding)}</span>
              </div>
              <div className="fee-engine-hero-brief">
                <div className="fee-engine-hero-brief-card">
                  <span>Current window</span>
                  <strong>{fromDate} to {toDate}</strong>
                </div>
                <div className="fee-engine-hero-brief-card">
                  <span>Latest accrual</span>
                  <strong>{summary.latestAccrualDate || "Not generated yet"}</strong>
                </div>
              </div>
            </div>

            <aside className="fee-engine-hero-panel">
              <h3 className="fee-engine-panel-title">Fund Focus</h3>
              <div className="fee-engine-toolbar">
                <label className="fee-engine-select-wrap" style={{ flex: "1 1 240px" }}>
                  <span>Selected Fund</span>
                  <select
                    value={selectedFundId}
                    onChange={(event) => setSelectedFundId(event.target.value)}
                    className="fee-engine-select"
                  >
                    <option value="">Select fund</option>
                    {funds.map((fund) => (
                      <option key={fund.id} value={fund.id}>
                        {fund.fundCode} - {fund.fundName}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="fee-engine-actions">
                  <button type="button" className="fee-engine-button fee-engine-button--secondary" onClick={() => void handleRefresh()} disabled={!selectedFundId || loading}>
                    <FiRefreshCw />
                    Refresh
                  </button>
                </div>
              </div>
              <div className="fee-engine-inline-tags">
                <span className="fee-engine-tag">Fund code: {selectedFund?.fundCode || "Not selected"}</span>
                <span className="fee-engine-tag">Window: {fromDate} to {toDate}</span>
              </div>
              <div className="fee-engine-callout">
                <strong>{selectedFund?.fundName || "Select a fund to begin"}</strong>
                {selectedFund
                  ? `The dashboard is scoped to ${selectedFund.fundName}. Refresh the view after changing the analysis window or posting month.`
                  : "Choose a fund to load fee setups, accrual history, and available payment accounts."}
              </div>
            </aside>
          </div>
        </section>

        {notice ? <div className="fee-engine-notice"><FiShield />{notice}</div> : null}
        {error ? <div className="fee-engine-error"><RiDeleteBin5Line />{error}</div> : null}

        <section className="fee-engine-metrics">
          <MetricCard
            label="Accrued In View"
            value={formatMoney(currencyFormatter, summary.totalAccrued)}
            note="Across the current date window"
            icon={<FaCalendarAlt />}
          />
          <MetricCard
            label="Outstanding Payable"
            value={formatMoney(currencyFormatter, summary.totalOutstanding)}
            note="Still open against posted accruals"
            icon={<FiActivity />}
          />
          <MetricCard
            label="Paid Against Accruals"
            value={formatMoney(currencyFormatter, summary.totalPaid)}
            note="Settled through payment runs"
            icon={<FaMoneyBillWave />}
          />
          <MetricCard
            label="Active Setups"
            value={summary.activeSetups}
            note={`${summary.performanceRules} performance rule${summary.performanceRules === 1 ? "" : "s"} active`}
            icon={<FiLayers />}
          />
          <MetricCard
            label="Posted Rows"
            value={summary.postedRows}
            note={summary.latestAccrualDate ? `Latest accrual ${summary.latestAccrualDate}` : "No accrual history loaded"}
            icon={<FiTrendingUp />}
          />
        </section>

        <section className="fee-engine-body-grid">
          <div className="fee-engine-surface fee-engine-surface--feature fee-engine-surface--tall">
            <div className="fee-engine-surface-head">
              <div>
                <h3 className="fee-engine-surface-title">Setup Catalogue</h3>
                <p className="fee-engine-surface-copy">
                  Review active fee rules, threshold controls, account mappings, and payee details before accrual generation.
                </p>
              </div>
              <div className="fee-engine-surface-actions">
                <div className="fee-engine-search">
                  <FiSearch />
                  <input
                    value={setupSearch}
                    onChange={(event) => setSetupSearch(event.target.value)}
                    className="fee-engine-input"
                    placeholder="Search setup name, type, method, or notes"
                  />
                </div>
                <button type="button" className="fee-engine-button fee-engine-button--primary" onClick={openCreateSetup} disabled={!selectedFundId}>
                  <FaPlus />
                  New Setup
                </button>
              </div>
            </div>

            {filteredSetups.length === 0 ? (
              <EmptyState
                title="No fee setups in scope"
                copy="Create a management, performance, or expense rule to start generating accrual activity for the selected fund."
                actionLabel="Create Fee Setup"
                onAction={openCreateSetup}
              />
            ) : (
              <div className="fee-engine-setup-grid">
                {filteredSetups.map((setup) => (
                  <SetupCard
                    key={setup.id}
                    setup={setup}
                    formatter={currencyFormatter}
                    onEdit={openEditSetup}
                    onDelete={(item) => void handleDeleteSetup(item)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="fee-engine-stack fee-engine-stack--workflow">
            <div className="fee-engine-surface fee-engine-pillar">
              <div>
                <h3 className="fee-engine-surface-title">Accrual Run Desk</h3>
                <p className="fee-engine-surface-copy">Drive the daily view window, generate accruals, and keep the ledger aligned with the current range.</p>
              </div>
              <div className="fee-engine-run-grid">
                <div className="fee-engine-run-row">
                  <label className="fee-engine-date-wrap">
                    <span>From Date</span>
                    <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="fee-engine-input" />
                  </label>
                  <label className="fee-engine-date-wrap">
                    <span>To Date</span>
                    <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="fee-engine-input" />
                  </label>
                </div>
                <div className="fee-engine-actions">
                  <button type="button" className="fee-engine-button fee-engine-button--ink" onClick={() => void handleRefresh()} disabled={!selectedFundId || loading}>
                    <FiRefreshCw />
                    Apply View Window
                  </button>
                  <button type="button" className="fee-engine-button fee-engine-button--mint" onClick={() => void submitAccrualRun()} disabled={!selectedFundId || loading}>
                    <FaPlay />
                    Generate Daily Accruals
                  </button>
                </div>
              </div>
              <div className="fee-engine-callout">
                <strong>What this run does</strong>
                The engine evaluates active setups across the selected range and adds accrual rows that feed the posting and payment workflow.
              </div>
            </div>

            <div className="fee-engine-surface fee-engine-pillar">
              <div>
                <h3 className="fee-engine-surface-title">Posting And Settlement</h3>
                <p className="fee-engine-surface-copy">Post the month’s accrued amounts to accounting and clear outstanding balances through payment journals.</p>
              </div>
              <label className="fee-engine-date-wrap">
                <span>Posting Month</span>
                <input type="date" value={periodDate} onChange={(event) => setPeriodDate(event.target.value)} className="fee-engine-input" />
              </label>
              <div className="fee-engine-actions">
                <button type="button" className="fee-engine-button fee-engine-button--violet" onClick={() => void submitPosting()} disabled={!selectedFundId || loading}>
                  <FaMoneyBillWave />
                  Post Monthly Accruals
                </button>
                <button type="button" className="fee-engine-button fee-engine-button--danger" onClick={openPaymentModal} disabled={!selectedFundId || loading || setups.length === 0}>
                  <FaPlus />
                  Record Expense Payment
                </button>
              </div>
              <div className="fee-engine-callout">
                <strong>Control note</strong>
                Performance rules can enforce high watermark and hurdle logic. Expense payments can be posted against a specific fee setup and bank account.
              </div>
            </div>
          </div>
        </section>

        <section className="fee-engine-ledger-grid">
        <section className="fee-engine-surface fee-engine-table-card">
          <div className="fee-engine-table-toolbar">
            <div>
              <h3 className="fee-engine-surface-title">Accrual Ledger</h3>
              <p className="fee-engine-surface-copy">Inspect base amounts, posted status, and accounting references for each accrual row in the current window.</p>
            </div>
            <div className="fee-engine-surface-actions">
              <div className="fee-engine-search">
                <FiSearch />
                <input
                  value={ledgerSearch}
                  onChange={(event) => setLedgerSearch(event.target.value)}
                  className="fee-engine-input"
                  placeholder="Search fee name, status, journal, or payment reference"
                />
              </div>
              <span className="fee-engine-table-meta">{filteredAccruals.length} row{filteredAccruals.length === 1 ? "" : "s"} in view</span>
            </div>
          </div>

          {filteredAccruals.length === 0 ? (
            <EmptyState title="No accrual rows in the current window" copy="Broaden the date range or run a fresh accrual batch for the selected fund." />
          ) : (
            <div className="fee-engine-data-table">
              <DataTable
                data={filteredAccruals}
                columns={accrualColumns}
                rowKey="id"
                showSerialNumber
                emptyMessage="No accrual rows in the current window"
              />
            </div>
          )}
        </section>

        <section className="fee-engine-surface fee-engine-table-card mt-3">
          <div className="fee-engine-table-toolbar">
            <div>
              <h3 className="fee-engine-surface-title">Payment History</h3>
              <p className="fee-engine-surface-copy">Track payment references, payees, and journal links created against posted fee accruals.</p>
            </div>
            <div className="fee-engine-surface-actions">
              <div className="fee-engine-search">
                <FiSearch />
                <input
                  value={paymentSearch}
                  onChange={(event) => setPaymentSearch(event.target.value)}
                  className="fee-engine-input"
                  placeholder="Search payment reference, fee setup, payee, or journal"
                />
              </div>
              <span className="fee-engine-table-meta">{filteredPayments.length} payment{filteredPayments.length === 1 ? "" : "s"}</span>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <EmptyState title="No payment history yet" copy="Post monthly accruals first, then record a fee payment to create settlement history for the selected fund." />
          ) : (
            <div className="fee-engine-data-table">
              <DataTable
                data={filteredPayments}
                columns={paymentColumns}
                rowKey="id"
                showSerialNumber
                emptyMessage="No payment history yet"
              />
            </div>
          )}
        </section>
        </section>

        {setupModalOpen ? (
          <div className="fee-engine-modal-shell">
            <div className="fee-engine-overlay-dismiss" onClick={() => setSetupModalOpen(false)}>
              <Overlay />
            </div>
            <section className="fee-engine-modal-panel">
              <div className="fee-engine-modal-head">
                <h3 className="fee-engine-modal-title">{setupForm.id ? "Edit Fee Setup" : "New Fee Setup"}</h3>
                <p className="fee-engine-modal-copy">
                  Define the operational rule, account mapping, and threshold logic that will be used during accrual and posting runs.
                </p>
              </div>

              <div className="fee-engine-modal-body">
                <div className="fee-engine-fieldset">
                  <div className="fee-engine-fieldset-legend">Core Setup</div>
                  <div className="fee-engine-form-grid">
                    <label className="fee-engine-field">
                      <span>Fee Type</span>
                      <select
                        value={setupForm.feeType}
                        onChange={(event) => setSetupForm((current) => ({ ...current, feeType: event.target.value as FundFeeType }))}
                        className="fee-engine-select"
                      >
                        <option value="MANAGEMENT">Management</option>
                        <option value="PERFORMANCE">Performance</option>
                        <option value="EXPENSE">Expense</option>
                      </select>
                    </label>
                    <label className="fee-engine-field">
                      <span>Calculation Method</span>
                      <select
                        value={setupForm.calculationMethod}
                        onChange={(event) => setSetupForm((current) => ({ ...current, calculationMethod: event.target.value as FundFeeCalculationMethod }))}
                        className="fee-engine-select"
                      >
                        <option value="ANNUAL_RATE_ON_NET_ASSETS">Annual Rate On Net Assets</option>
                        <option value="FIXED_DAILY_AMOUNT">Fixed Daily Amount</option>
                        <option value="FIXED_MONTHLY_AMOUNT">Fixed Monthly Amount</option>
                        <option value="PERFORMANCE_RATE_ON_GAIN">Performance Rate On Gain</option>
                      </select>
                    </label>
                    <label className="fee-engine-field">
                      <span>Fee Name</span>
                      <input value={setupForm.feeName} onChange={(event) => setSetupForm((current) => ({ ...current, feeName: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Expense Type</span>
                      <input value={setupForm.expenseType} onChange={(event) => setSetupForm((current) => ({ ...current, expenseType: event.target.value }))} disabled={!editableExpense} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Fee Rate</span>
                      <input type="number" step="0.000001" value={setupForm.feeRate} onChange={(event) => setSetupForm((current) => ({ ...current, feeRate: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Fixed Amount</span>
                      <input type="number" step="0.01" value={setupForm.fixedAmount} onChange={(event) => setSetupForm((current) => ({ ...current, fixedAmount: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Effective From</span>
                      <input type="date" value={setupForm.effectiveFrom} onChange={(event) => setSetupForm((current) => ({ ...current, effectiveFrom: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Effective To</span>
                      <input type="date" value={setupForm.effectiveTo} onChange={(event) => setSetupForm((current) => ({ ...current, effectiveTo: event.target.value }))} className="fee-engine-input" />
                    </label>
                  </div>
                </div>

                <div className="fee-engine-fieldset">
                  <div className="fee-engine-fieldset-legend">Accounting And Settlement</div>
                  <div className="fee-engine-form-grid">
                    <label className="fee-engine-field">
                      <span>Expense Account</span>
                      <input value={setupForm.expenseAccountCode} onChange={(event) => setSetupForm((current) => ({ ...current, expenseAccountCode: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Payable Account</span>
                      <input value={setupForm.payableAccountCode} onChange={(event) => setSetupForm((current) => ({ ...current, payableAccountCode: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Payee Name</span>
                      <input value={setupForm.payeeName} onChange={(event) => setSetupForm((current) => ({ ...current, payeeName: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field fee-engine-field--span-2">
                      <span>Notes</span>
                      <textarea value={setupForm.notes} onChange={(event) => setSetupForm((current) => ({ ...current, notes: event.target.value }))} className="fee-engine-textarea" />
                    </label>
                    <label className="fee-engine-toggle fee-engine-field--span-2">
                      <input type="checkbox" checked={setupForm.isActive} onChange={(event) => setSetupForm((current) => ({ ...current, isActive: event.target.checked }))} />
                      Active setup
                    </label>
                  </div>
                </div>

                {performanceMode ? (
                  <div className="fee-engine-fieldset">
                    <div className="fee-engine-fieldset-legend">Performance Controls</div>
                    <div className="fee-engine-form-grid">
                      <label className="fee-engine-toggle">
                        <input type="checkbox" checked={setupForm.highWatermarkEnabled} onChange={(event) => setSetupForm((current) => ({ ...current, highWatermarkEnabled: event.target.checked }))} />
                        High watermark enabled
                      </label>
                      <label className="fee-engine-field">
                        <span>High Watermark NAV</span>
                        <input type="number" step="0.00000001" value={setupForm.highWatermarkNav} onChange={(event) => setSetupForm((current) => ({ ...current, highWatermarkNav: event.target.value }))} className="fee-engine-input" />
                      </label>
                      <label className="fee-engine-field">
                        <span>Hurdle Rate</span>
                        <input type="number" step="0.000001" value={setupForm.hurdleRate} onChange={(event) => setSetupForm((current) => ({ ...current, hurdleRate: event.target.value }))} className="fee-engine-input" />
                      </label>
                      <label className="fee-engine-field">
                        <span>Hurdle Base NAV</span>
                        <input type="number" step="0.00000001" value={setupForm.hurdleBaseNav} onChange={(event) => setSetupForm((current) => ({ ...current, hurdleBaseNav: event.target.value }))} className="fee-engine-input" />
                      </label>
                      <label className="fee-engine-field fee-engine-field--span-2">
                        <span>Hurdle Start Date</span>
                        <input type="date" value={setupForm.hurdleStartDate} onChange={(event) => setSetupForm((current) => ({ ...current, hurdleStartDate: event.target.value }))} className="fee-engine-input" />
                      </label>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="fee-engine-modal-actions">
                <button type="button" className="fee-engine-button fee-engine-button--ghost" onClick={() => setSetupModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="fee-engine-button fee-engine-button--primary" onClick={() => void submitSetup()} disabled={!selectedFundId || loading}>
                  {setupForm.id ? "Update Setup" : "Create Setup"}
                </button>
              </div>
            </section>
          </div>
        ) : null}

        {paymentModalOpen ? (
          <div className="fee-engine-modal-shell">
            <div className="fee-engine-overlay-dismiss" onClick={() => setPaymentModalOpen(false)}>
              <Overlay />
            </div>
            <section className="fee-engine-modal-panel" style={{ width: "min(720px, 100%)" }}>
              <div className="fee-engine-modal-head">
                <h3 className="fee-engine-modal-title">Record Fee Payment</h3>
                <p className="fee-engine-modal-copy">Select the setup, source bank account, and optional amount to settle the oldest outstanding accrual balance.</p>
              </div>

              <div className="fee-engine-modal-body">
                <div className="fee-engine-fieldset">
                  <div className="fee-engine-fieldset-legend">Payment Details</div>
                  <div className="fee-engine-form-grid fee-engine-form-grid--single">
                    <label className="fee-engine-field">
                      <span>Fee Setup</span>
                      <select value={paymentForm.feeSetupId} onChange={(event) => setPaymentForm((current) => ({ ...current, feeSetupId: event.target.value }))} className="fee-engine-select">
                        <option value="">Select setup</option>
                        {setups.map((setup) => (
                          <option key={setup.id} value={setup.id}>
                            {setup.feeName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="fee-engine-field">
                      <span>Fund Bank Account</span>
                      <select value={paymentForm.fundBankAccountId} onChange={(event) => setPaymentForm((current) => ({ ...current, fundBankAccountId: event.target.value }))} className="fee-engine-select">
                        <option value="">Default cash account</option>
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.bankName} - {account.accountNumber}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="fee-engine-field">
                      <span>Payment Date</span>
                      <input type="date" value={paymentForm.paymentDate} onChange={(event) => setPaymentForm((current) => ({ ...current, paymentDate: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Amount</span>
                      <input type="number" step="0.01" value={paymentForm.amount} onChange={(event) => setPaymentForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Leave blank to clear full outstanding" className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Payee Name</span>
                      <input value={paymentForm.payeeName} onChange={(event) => setPaymentForm((current) => ({ ...current, payeeName: event.target.value }))} className="fee-engine-input" />
                    </label>
                    <label className="fee-engine-field">
                      <span>Notes</span>
                      <textarea value={paymentForm.notes} onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))} className="fee-engine-textarea" />
                    </label>
                  </div>
                </div>
              </div>

              <div className="fee-engine-modal-actions">
                <button type="button" className="fee-engine-button fee-engine-button--ghost" onClick={() => setPaymentModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="fee-engine-button fee-engine-button--danger" onClick={() => void submitPayment()} disabled={!selectedFundId || !paymentForm.feeSetupId || loading}>
                  Post Payment
                </button>
              </div>
            </section>
          </div>
        ) : null}

        {loading ? (
          <div className="fee-engine-processing">
            <FiRefreshCw />
            Processing fee engine request...
          </div>
        ) : null}
      </div>
    </div>
  );
}
