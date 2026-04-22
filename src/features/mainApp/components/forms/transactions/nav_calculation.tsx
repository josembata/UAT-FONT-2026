import { useEffect, useMemo, useState } from "react";
import { FaCheckCircle, FaLock, FaPlus } from "react-icons/fa";
import {
  FiActivity,
  FiCheckSquare,
  FiClock,
  FiEye,
  FiLayers,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiUploadCloud,
  FiUnlock,
} from "react-icons/fi";
import { RiDeleteBin5Line } from "react-icons/ri";
import Overlay from "../overlay";
import "../table.css";
import "./nav_control_pack.css";
import useFunds from "../../../hooks/funds/useFunds";
import useNavPrices, {
  type CalculateNavPriceDTO,
  type NavAuditEvent,
  type NavPrice,
} from "../../../hooks/transactions/useNavPrices";

type NavCalculationFormState = {
  fundId: string;
  navDate: string;
  includeFeeAccruals: boolean;
  stalePriceThresholdDays: string;
  requiredApprovalLevel: string;
  valuationSourceName: string;
  valuationSourceReference: string;
  notes: string;
};

const defaultFormState: NavCalculationFormState = {
  fundId: "",
  navDate: new Date().toISOString().slice(0, 10),
  includeFeeAccruals: true,
  stalePriceThresholdDays: "3",
  requiredApprovalLevel: "1",
  valuationSourceName: "PORTFOLIO_SNAPSHOT",
  valuationSourceReference: "",
  notes: "",
};

const controlStatusLabels: Record<NavPrice["controlStatus"], string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  PARTIALLY_APPROVED: "Partially Approved",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  PUBLISHED: "Published",
  FROZEN: "Frozen",
};

const staleStatusLabels: Record<NavPrice["stalePriceStatus"], string> = {
  CLEAR: "Clear",
  EXCEPTION: "Exception",
  OVERRIDDEN: "Overridden",
};

const valuationStatusLabels: Record<NavPrice["valuationSourceStatus"], string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
};

function userLabel(user?: { username?: string; firstName?: string; lastName?: string } | null) {
  if (!user) {
    return "-";
  }
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return full || user.username || "-";
}

function pillClass(value: string) {
  const toneMap: Record<string, string> = {
    DRAFT: "draft",
    PENDING_APPROVAL: "pending",
    PARTIALLY_APPROVED: "partial",
    APPROVED: "approved",
    PUBLISHED: "approved",
    FROZEN: "frozen",
    REJECTED: "rejected",
    PENDING: "pending",
    CLEAR: "approved",
    EXCEPTION: "exception",
    OVERRIDDEN: "overridden",
    SIGNED: "signed",
  };
  return `nav-pack-pill nav-pack-pill--${toneMap[value] || "pale"}`;
}

function formatCurrency(value?: number | null, fractionDigits = 2, currencyCode = "USD") {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(amount);
  }
}

function formatNumber(value?: number | null, fractionDigits = 2) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number(value || 0));
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MetricCard({ label, value, note, icon }: { label: string; value: string | number; note: string; icon: React.ReactNode }) {
  return (
    <article className="nav-pack-metric">
      <div className="nav-pack-metric-top">
        <span className="nav-pack-label">{label}</span>
        <span>{icon}</span>
      </div>
      <div className="nav-pack-metric-value nav-pack-tabular">{value}</div>
      <div className="nav-pack-metric-note">{note}</div>
    </article>
  );
}

function EmptyState({ title, copy, actionLabel, onAction }: { title: string; copy: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="nav-pack-empty">
      <h4>{title}</h4>
      <p>{copy}</p>
      {actionLabel && onAction ? (
        <button type="button" className="nav-pack-button nav-pack-button--ink" onClick={onAction}>
          <FaPlus />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="nav-pack-detail-item">
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

export default function NavCalculation() {
  const { funds, fetchFunds } = useFunds();
  const {
    navPrices,
    loading,
    error,
    fetchNavPrices,
    getNavPrice,
    getNavPriceAudit,
    calculateNavPrice,
    deleteNavPrice,
    approveValuationSource,
    overrideStalePrice,
    submitNavPack,
    approveNavPack,
    rejectNavPack,
    publishNavPack,
    freezeNavPack,
    reopenNavPack,
    signOffNavPack,
  } = useNavPrices();

  const [fundFilter, setFundFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [formState, setFormState] = useState<NavCalculationFormState>(defaultFormState);
  const [selectedNav, setSelectedNav] = useState<NavPrice | null>(null);
  const [auditTrail, setAuditTrail] = useState<NavAuditEvent[]>([]);

  useEffect(() => {
    void fetchFunds();
  }, []);

  useEffect(() => {
    void fetchNavPrices({
      fundId: fundFilter === "all" ? undefined : Number(fundFilter),
      status: statusFilter === "all" ? undefined : statusFilter,
    });
  }, [fundFilter, statusFilter]);

  const filteredRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return navPrices;
    }
    return navPrices.filter((row) =>
      [
        row.packReference,
        row.fund?.fundCode || "",
        row.fund?.fundName || "",
        row.navDate,
        controlStatusLabels[row.controlStatus],
        staleStatusLabels[row.stalePriceStatus],
        valuationStatusLabels[row.valuationSourceStatus],
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [navPrices, searchTerm]);

  const summary = useMemo(() => {
    const published = filteredRows.filter((row) => row.controlStatus === "PUBLISHED").length;
    const frozen = filteredRows.filter((row) => row.controlStatus === "FROZEN").length;
    const staleExceptions = filteredRows.filter((row) => row.stalePriceStatus === "EXCEPTION").length;
    const signedOff = filteredRows.filter((row) => !!row.signedOffAt).length;
    const latest = filteredRows[0] || null;
    return { published, frozen, staleExceptions, signedOff, latest };
  }, [filteredRows]);

  const openDetail = async (id: number) => {
    const [detail, audit] = await Promise.all([getNavPrice(id), getNavPriceAudit(id)]);
    setSelectedNav(detail);
    setAuditTrail(audit);
    setDetailOpen(true);
  };

  const refreshDetail = async (id: number) => {
    const [detail, audit] = await Promise.all([getNavPrice(id), getNavPriceAudit(id)]);
    setSelectedNav(detail);
    setAuditTrail(audit);
  };

  const handleRefresh = async () => {
    await fetchNavPrices({
      fundId: fundFilter === "all" ? undefined : Number(fundFilter),
      status: statusFilter === "all" ? undefined : statusFilter,
    });
    if (selectedNav?.id) {
      await refreshDetail(selectedNav.id);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this NAV pack?")) {
      return;
    }
    await deleteNavPrice(id);
    if (selectedNav?.id === id) {
      setDetailOpen(false);
      setSelectedNav(null);
      setAuditTrail([]);
    }
    setNotice("NAV pack deleted");
  };

  const submitCalculation = async () => {
    const payload: CalculateNavPriceDTO = {
      fundId: Number(formState.fundId),
      navDate: formState.navDate,
      includeFeeAccruals: formState.includeFeeAccruals,
      stalePriceThresholdDays: Number(formState.stalePriceThresholdDays || 3),
      requiredApprovalLevel: Number(formState.requiredApprovalLevel || 1),
      valuationSourceName: formState.valuationSourceName,
      valuationSourceReference: formState.valuationSourceReference,
      notes: formState.notes,
    };
    const created = await calculateNavPrice(payload);
    setNotice(`NAV control pack ${created.packReference} calculated`);
    setFormOpen(false);
    setFormState(defaultFormState);
    await openDetail(created.id);
  };

  const runAction = async (action: string, nav: NavPrice) => {
    let updated: NavPrice | null = null;
    if (action === "approve-valuation-source") {
      const comment = window.prompt("Valuation source approval note (optional):") || undefined;
      updated = await approveValuationSource(nav.id, comment);
      setNotice(`Valuation source approved for ${nav.packReference}`);
    }
    if (action === "override-stale-price") {
      const comment = window.prompt("Stale price override note:");
      if (!comment) {
        return;
      }
      updated = await overrideStalePrice(nav.id, comment);
      setNotice(`Stale price exception overridden for ${nav.packReference}`);
    }
    if (action === "submit") {
      const comment = window.prompt("Submission note (optional):") || undefined;
      updated = await submitNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} submitted`);
    }
    if (action === "approve") {
      const comment = window.prompt("Approval note (optional):") || undefined;
      updated = await approveNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} approved`);
    }
    if (action === "reject") {
      const comment = window.prompt("Rejection reason:");
      if (!comment) {
        return;
      }
      updated = await rejectNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} rejected`);
    }
    if (action === "publish") {
      const comment = window.prompt("Publication note (optional):") || undefined;
      updated = await publishNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} published`);
    }
    if (action === "freeze") {
      const comment = window.prompt("Freeze reason (optional):") || undefined;
      updated = await freezeNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} frozen`);
    }
    if (action === "reopen") {
      const comment = window.prompt("Reopen reason:");
      if (!comment) {
        return;
      }
      updated = await reopenNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} reopened`);
    }
    if (action === "signoff") {
      const comment = window.prompt("Signoff comment:");
      if (!comment) {
        return;
      }
      updated = await signOffNavPack(nav.id, comment);
      setNotice(`NAV pack ${nav.packReference} signed off`);
    }

    if (updated) {
      await handleRefresh();
      await refreshDetail(updated.id);
    }
  };

  const latestCurrency = summary.latest?.fund?.baseCurrency?.currencyCode || "USD";

  return (
    <div className="nav-pack-page">
      <div className="nav-pack-layout">
        <section className="nav-pack-hero">
          <div className="nav-pack-hero-grid">
            <div>
              <div className="nav-pack-kicker">
                <FiLayers />
                 NAV Control Pack
              </div>
             
            
            </div>

            <aside className="nav-pack-hero-panel">
              <div className="nav-pack-panel-title">Control Window</div>
              <div className="nav-pack-head-actions">
                <div className="nav-pack-filter" style={{ flex: "1 1 220px" }}>
                  <label>Fund</label>
                  <select className="nav-pack-select" value={fundFilter} onChange={(event) => setFundFilter(event.target.value)}>
                    <option value="all">All funds</option>
                    {funds.map((fund) => (
                      <option key={fund.id} value={fund.id}>{fund.fundCode} - {fund.fundName}</option>
                    ))}
                  </select>
                </div>
                <div className="nav-pack-filter" style={{ flex: "1 1 220px" }}>
                  <label>Status</label>
                  <select className="nav-pack-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="all">All statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PENDING_APPROVAL">Pending approval</option>
                    <option value="PARTIALLY_APPROVED">Partially approved</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="FROZEN">Frozen</option>
                  </select>
                </div>
              </div>
              <div className="nav-pack-actions">
                <button type="button" className="nav-pack-button nav-pack-button--secondary" onClick={() => void handleRefresh()} disabled={loading}>
                  <FiRefreshCw />
                  Refresh
                </button>
                <button type="button" className="nav-pack-button nav-pack-button--primary" onClick={() => setFormOpen(true)}>
                  <FaPlus />
                  New NAV Pack
                </button>
              </div>
              <div className="nav-pack-callout">
                Use the status filter to separate draft packs from published or frozen ones. Signoff remains visible as a separate control even after publication.
              </div>
            </aside>
          </div>
        </section>

        {notice ? <div className="nav-pack-notice"><FiShield /> {notice}</div> : null}
        {error ? <div className="nav-pack-error"><RiDeleteBin5Line /> {error}</div> : null}

        <section className="nav-pack-metrics">
          <MetricCard label="Latest NAV" value={summary.latest ? formatCurrency(summary.latest.navPerUnit, 4, latestCurrency) : "-"} note={summary.latest ? `${summary.latest.packReference} on ${summary.latest.navDate}` : "No NAV pack yet"} icon={<FiActivity />} />
          <MetricCard label="Published Packs" value={summary.published} note="Published and available for downstream use" icon={<FiUploadCloud />} />
          <MetricCard label="Frozen Packs" value={summary.frozen} note="Operationally locked after publication" icon={<FaLock />} />
          <MetricCard label="Stale Exceptions" value={summary.staleExceptions} note="Need override before submission" icon={<FiClock />} />
          <MetricCard label="Signed Off" value={summary.signedOff} note="Packs with final audit signoff" icon={<FaCheckCircle />} />
        </section>

        <section className="nav-pack-body-grid">
          <div className="nav-pack-card">
            <div className="nav-pack-table-toolbar">
              <div>
                <h3 className="nav-pack-card-title">NAV Control Register</h3>
                <p className="nav-pack-card-copy">Monitor source approval, stale exceptions, fee inclusion, maker-checker progress, and publication lifecycle in one register.</p>
              </div>
              <div className="nav-pack-table-actions">
                <div className="nav-pack-searchbox">
                  <FiSearch />
                  <input className="nav-pack-input" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search pack, fund, date, or status" />
                </div>
                <span className="nav-pack-table-meta">{filteredRows.length} pack{filteredRows.length === 1 ? "" : "s"}</span>
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <EmptyState title="No NAV packs in this scope" copy="Create a new control pack to start the governed NAV workflow for a fund and date." actionLabel="Create NAV Pack" onAction={() => setFormOpen(true)} />
            ) : (
              <div className="tblBox">
                <table>
                  <thead>
                    <tr>
                      <th>Pack</th>
                      <th>Fund</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Valuation</th>
                      <th>Stale Check</th>
                      <th>Fee Accrual</th>
                      <th>NAV/Unit</th>
                      <th>Approval</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row) => {
                      const currencyCode = row.fund?.baseCurrency?.currencyCode || "USD";
                      return (
                        <tr key={row.id}>
                          <td>
                            <div><strong>{row.packReference}</strong></div>
                            <small>{row.navDate}</small>
                          </td>
                          <td>{row.fund?.fundName || row.fund?.fundCode || `Fund ${row.fund?.id}`}</td>
                          <td>{row.valuationDateUsed || row.navDate}</td>
                          <td><span className={pillClass(row.controlStatus)}>{controlStatusLabels[row.controlStatus]}</span></td>
                          <td><span className={pillClass(row.valuationSourceStatus)}>{valuationStatusLabels[row.valuationSourceStatus]}</span></td>
                          <td>
                            <div><span className={pillClass(row.stalePriceStatus)}>{staleStatusLabels[row.stalePriceStatus]}</span></div>
                            <small>{row.stalePriceCount || 0} rows, {row.stalePriceDays || 0} day gap</small>
                          </td>
                          <td className="nav-pack-tabular">{row.feeAccrualIncluded ? formatCurrency(row.feeAccrualAmount, 2, currencyCode) : "Excluded"}</td>
                          <td className="nav-pack-tabular">{formatCurrency(row.navPerUnit, 4, currencyCode)}</td>
                          <td>{row.approvedLevel}/{row.requiredApprovalLevel}</td>
                          <td>
                            <div className="actions-column">
                              <span className="action-button" title="View pack" onClick={() => void openDetail(row.id)} style={{ cursor: "pointer", color: "#1e78a3" }}><FiEye /></span>
                              <span className="action-button" title="Delete pack" onClick={() => void handleDelete(row.id)} style={{ cursor: "pointer", color: "#b54a3f" }}><RiDeleteBin5Line /></span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="nav-pack-stack">
            <div className="nav-pack-card">
              <div className="nav-pack-card-head">
                <div>
                  <h3 className="nav-pack-card-title">Lifecycle Guide</h3>
                  <p className="nav-pack-card-copy">The register is designed to reflect the production control path for each NAV pack.</p>
                </div>
              </div>
              <div className="nav-pack-inline">
                <span className={pillClass("DRAFT")}>Draft</span>
                <span className={pillClass("PENDING_APPROVAL")}>Pending approval</span>
                <span className={pillClass("PARTIALLY_APPROVED")}>Partial approval</span>
                <span className={pillClass("APPROVED")}>Approved</span>
                <span className={pillClass("PUBLISHED")}>Published</span>
                <span className={pillClass("FROZEN")}>Frozen</span>
              </div>
              <div className="nav-pack-callout">
                Approve the valuation source first, resolve or override stale-price exceptions, submit for maker-checker, then publish, freeze, and sign off.
              </div>
            </div>

            <div className="nav-pack-card">
              <div className="nav-pack-card-head">
                <div>
                  <h3 className="nav-pack-card-title">Exception Watch</h3>
                  <p className="nav-pack-card-copy">Quickly identify the packs that cannot progress yet.</p>
                </div>
              </div>
              {filteredRows.filter((row) => row.stalePriceStatus === "EXCEPTION" || row.valuationSourceStatus === "PENDING").length === 0 ? (
                <EmptyState title="No open control exceptions" copy="All visible packs are either ready for approval or already beyond the exception stage." />
              ) : (
                <div className="nav-pack-stack">
                  {filteredRows
                    .filter((row) => row.stalePriceStatus === "EXCEPTION" || row.valuationSourceStatus === "PENDING")
                    .slice(0, 5)
                    .map((row) => (
                      <div key={row.id} className="nav-pack-callout">
                        <strong>{row.packReference}</strong>
                        {row.fund?.fundName || row.fund?.fundCode} needs {row.valuationSourceStatus === "PENDING" ? "valuation approval" : "stale-price override"} before submission.
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {formOpen ? (
          <div className="nav-pack-modal-shell">
            <div className="nav-pack-overlay-dismiss" onClick={() => setFormOpen(false)}><Overlay /></div>
            <section className="nav-pack-modal-panel">
              <div className="nav-pack-modal-content">
                <div className="nav-pack-modal-head">
                  <div>
                    <h3 className="nav-pack-modal-title">Create NAV Control Pack</h3>
                    <p className="nav-pack-modal-copy">Calculate the draft NAV pack, capture valuation source metadata, include fee accruals, and define the control thresholds up front.</p>
                  </div>
                </div>

                <div className="nav-pack-fieldset">
                  <div className="nav-pack-fieldset-title">Calculation Inputs</div>
                  <div className="nav-pack-form-grid">
                    <label className="nav-pack-field">
                      <span>Fund</span>
                      <select className="nav-pack-select" value={formState.fundId} onChange={(event) => setFormState((current) => ({ ...current, fundId: event.target.value }))}>
                        <option value="">Select fund</option>
                        {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundCode} - {fund.fundName}</option>)}
                      </select>
                    </label>
                    <label className="nav-pack-field">
                      <span>NAV Date</span>
                      <input className="nav-pack-input" type="date" value={formState.navDate} onChange={(event) => setFormState((current) => ({ ...current, navDate: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field">
                      <span>Stale Threshold Days</span>
                      <input className="nav-pack-input" type="number" min="0" max="30" value={formState.stalePriceThresholdDays} onChange={(event) => setFormState((current) => ({ ...current, stalePriceThresholdDays: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field">
                      <span>Required Approval Level</span>
                      <input className="nav-pack-input" type="number" min="1" max="5" value={formState.requiredApprovalLevel} onChange={(event) => setFormState((current) => ({ ...current, requiredApprovalLevel: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field">
                      <span>Valuation Source Name</span>
                      <input className="nav-pack-input" value={formState.valuationSourceName} onChange={(event) => setFormState((current) => ({ ...current, valuationSourceName: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field">
                      <span>Valuation Source Reference</span>
                      <input className="nav-pack-input" value={formState.valuationSourceReference} onChange={(event) => setFormState((current) => ({ ...current, valuationSourceReference: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field nav-pack-span-2">
                      <span>Notes</span>
                      <textarea className="nav-pack-textarea" value={formState.notes} onChange={(event) => setFormState((current) => ({ ...current, notes: event.target.value }))} />
                    </label>
                    <label className="nav-pack-field nav-pack-span-2" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input type="checkbox" checked={formState.includeFeeAccruals} onChange={(event) => setFormState((current) => ({ ...current, includeFeeAccruals: event.target.checked }))} />
                      <span>Include outstanding fee accruals in NAV liabilities</span>
                    </label>
                  </div>
                </div>

                <div className="nav-pack-modal-actions">
                  <button type="button" className="nav-pack-button nav-pack-button--ghost" onClick={() => setFormOpen(false)}>Cancel</button>
                  <button type="button" className="nav-pack-button nav-pack-button--primary" onClick={() => void submitCalculation()} disabled={!formState.fundId || loading}>
                    Calculate Pack
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {detailOpen && selectedNav ? (
          <div className="nav-pack-modal-shell">
            <div className="nav-pack-overlay-dismiss" onClick={() => setDetailOpen(false)}><Overlay /></div>
            <section className="nav-pack-modal-panel">
              <div className="nav-pack-modal-content">
                <div className="nav-pack-modal-head">
                  <div>
                    <h3 className="nav-pack-modal-title">{selectedNav.packReference}</h3>
                    <p className="nav-pack-modal-copy">{selectedNav.fund?.fundName || selectedNav.fund?.fundCode} | NAV date {selectedNav.navDate}</p>
                  </div>
                  <div className="nav-pack-inline">
                    <span className={pillClass(selectedNav.controlStatus)}>{controlStatusLabels[selectedNav.controlStatus]}</span>
                    <span className={pillClass(selectedNav.stalePriceStatus)}>{staleStatusLabels[selectedNav.stalePriceStatus]}</span>
                    <span className={pillClass(selectedNav.valuationSourceStatus)}>{valuationStatusLabels[selectedNav.valuationSourceStatus]}</span>
                    {selectedNav.signedOffAt ? <span className={pillClass("SIGNED")}>Signed off</span> : null}
                  </div>
                </div>

                <div className="nav-pack-detail-grid">
                  <DetailItem label="NAV per Unit" value={formatCurrency(selectedNav.navPerUnit, 4, selectedNav.fund?.baseCurrency?.currencyCode || "USD")} />
                  <DetailItem label="Net Assets" value={formatCurrency(Number(selectedNav.totalAssets || 0) - Number(selectedNav.totalLiabilities || 0), 2, selectedNav.fund?.baseCurrency?.currencyCode || "USD")} />
                  <DetailItem label="Total Assets" value={formatCurrency(selectedNav.totalAssets, 2, selectedNav.fund?.baseCurrency?.currencyCode || "USD")} />
                  <DetailItem label="Total Liabilities" value={formatCurrency(selectedNav.totalLiabilities, 2, selectedNav.fund?.baseCurrency?.currencyCode || "USD")} />
                  <DetailItem label="Fee Accrual Included" value={selectedNav.feeAccrualIncluded ? formatCurrency(selectedNav.feeAccrualAmount, 2, selectedNav.fund?.baseCurrency?.currencyCode || "USD") : "No"} />
                  <DetailItem label="Total Units" value={formatNumber(selectedNav.totalUnits, 4)} />
                  <DetailItem label="Valuation Date Used" value={selectedNav.valuationDateUsed || "-"} />
                  <DetailItem label="Valuation Source" value={`${selectedNav.valuationSourceName || "-"}${selectedNav.valuationSourceReference ? ` | ${selectedNav.valuationSourceReference}` : ""}`} />
                  <DetailItem label="Stale Gap" value={`${selectedNav.stalePriceDays || 0} days`} />
                  <DetailItem label="Stale Price Rows" value={selectedNav.stalePriceCount || 0} />
                  <DetailItem label="Approval Progress" value={`${selectedNav.approvedLevel}/${selectedNav.requiredApprovalLevel}`} />
                  <DetailItem label="Pack Maker" value={userLabel(selectedNav.createdBy)} />
                  <DetailItem label="Approved By" value={userLabel(selectedNav.approvedBy)} />
                  <DetailItem label="Published By" value={userLabel(selectedNav.publishedBy)} />
                  <DetailItem label="Frozen By" value={userLabel(selectedNav.frozenBy)} />
                  <DetailItem label="Signed Off By" value={userLabel(selectedNav.signedOffBy)} />
                  <DetailItem label="Signoff Comment" value={selectedNav.signoffComment || "-"} />
                </div>

                {selectedNav.notes ? <div className="nav-pack-callout"><strong>Pack Notes</strong><br />{selectedNav.notes}</div> : null}
                {selectedNav.stalePriceNote ? <div className="nav-pack-callout"><strong>Stale Override Note</strong><br />{selectedNav.stalePriceNote}</div> : null}

                <div className="nav-pack-card">
                  <div className="nav-pack-card-head">
                    <div>
                      <h3 className="nav-pack-card-title">Control Actions</h3>
                      <p className="nav-pack-card-copy">Only the actions valid for the current lifecycle state should be executed.</p>
                    </div>
                  </div>
                  <div className="nav-pack-detail-actions">
                    {selectedNav.valuationSourceStatus === "PENDING" ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("approve-valuation-source", selectedNav)}><FiCheckSquare /> Approve valuation source</button> : null}
                    {selectedNav.stalePriceStatus === "EXCEPTION" ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("override-stale-price", selectedNav)}><FiClock /> Override stale price</button> : null}
                    {selectedNav.controlStatus === "DRAFT" ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("submit", selectedNav)}><FiUploadCloud /> Submit</button> : null}
                    {(selectedNav.controlStatus === "PENDING_APPROVAL" || selectedNav.controlStatus === "PARTIALLY_APPROVED") ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("approve", selectedNav)}><FaCheckCircle /> Approve</button> : null}
                    {(selectedNav.controlStatus === "PENDING_APPROVAL" || selectedNav.controlStatus === "PARTIALLY_APPROVED") ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("reject", selectedNav)}><RiDeleteBin5Line /> Reject</button> : null}
                    {selectedNav.controlStatus === "APPROVED" ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("publish", selectedNav)}><FiUploadCloud /> Publish</button> : null}
                    {selectedNav.controlStatus === "PUBLISHED" ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("freeze", selectedNav)}><FaLock /> Freeze</button> : null}
                    {["APPROVED", "REJECTED", "PUBLISHED", "FROZEN"].includes(selectedNav.controlStatus) ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("reopen", selectedNav)}><FiUnlock /> Reopen</button> : null}
                    {["PUBLISHED", "FROZEN"].includes(selectedNav.controlStatus) ? <button type="button" className="nav-pack-action-button" onClick={() => void runAction("signoff", selectedNav)}><FiShield /> Sign off</button> : null}
                    <button type="button" className="nav-pack-action-button" onClick={() => void handleDelete(selectedNav.id)}><RiDeleteBin5Line /> Delete</button>
                  </div>
                </div>

                <div className="nav-pack-card">
                  <div className="nav-pack-card-head">
                    <div>
                      <h3 className="nav-pack-card-title">Audit Trail</h3>
                      <p className="nav-pack-card-copy">Every control decision is logged here to support operational review and NAV signoff.</p>
                    </div>
                  </div>
                  {auditTrail.length === 0 ? (
                    <EmptyState title="No audit events recorded yet" copy="Once the pack moves through valuation approval, submission, approval, publication, and signoff, events will appear here." />
                  ) : (
                    <div className="tblBox">
                      <table>
                        <thead>
                          <tr>
                            <th>When</th>
                            <th>Action</th>
                            <th>By</th>
                            <th>Status</th>
                            <th>Comment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditTrail.map((event) => (
                            <tr key={event.id}>
                              <td>{formatDateTime(event.performedAt)}</td>
                              <td>{event.action.replaceAll("_", " ")}</td>
                              <td>{userLabel(event.performedBy)}</td>
                              <td>{event.fromStatus || "-"} {event.toStatus ? `→ ${event.toStatus}` : ""}</td>
                              <td>{event.commentText || event.eventDetails || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="nav-pack-modal-actions">
                  <button type="button" className="nav-pack-button nav-pack-button--ghost" onClick={() => setDetailOpen(false)}>Close</button>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {loading ? <div className="nav-pack-processing"><FiRefreshCw /> Processing NAV control request...</div> : null}
      </div>
    </div>
  );
}
