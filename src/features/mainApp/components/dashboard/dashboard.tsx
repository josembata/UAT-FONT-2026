import { useContext, useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import {
  FiActivity, FiBarChart2, FiClock, FiDollarSign,
  FiGrid, FiRefreshCcw, FiLayers, FiShield, FiSlash, FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { api, markApiErrorHandled } from "../../../../config/api";
import { AuthContextProvider } from "../../../../stores/authContext";
import InvestorPortal from "../investor_portal/InvestorPortal";
import "./dashboard.css";

/* ─── Types ──────────────────────────────────────────── */
interface User           { id: number; isActive?: boolean; isLocked?: boolean; createdAt?: string }
interface Role           { id: number }
interface Permission     { id: number }
interface Fund           { id: number; fundType?: string; fundStatus?: string; fundName?: string; fundCode?: string }
interface Investor       { id: number; displayName?: string; createdAt?: string }
interface Subscription   { id: number; dealingDate?: string; amountSubscribed?: number; investorAccount?: { id?: number; investor?: { id?: number } | null } | null; transactionStatus?: { statusCode?: string | null } | null; fund?: { fundName?: string | null; fundCode?: string | null } | null }
interface Redemption     { id: number; dealingDate?: string; netAmountPayable?: number | null; transactionStatus?: { statusCode?: string | null } | null; fund?: { fundName?: string | null; fundCode?: string | null } | null }
interface TransactionApproval { id: number; approvalStatus?: string; requestedAt?: string }
interface ReleasedTransactionAudit { bankTransactionId: number; releasedAt?: string | null; releaseReason?: string | null; amount?: number | null; fundName?: string | null; fundId?: number | null }
interface ReversedPaymentAudit     { paymentId: number; reversedAt?: string | null; fundName?: string | null; fundId?: number | null; currencyCode?: string | null; amountPaid?: number | null }

interface KpiItem      { label: string; value: string; helper: string; icon: ReactElement; tone: "amber" | "teal" | "coral" | "blue" }
interface BarDatum     { label: string; value: number }
interface LineDatum    { label: string; subscriptions: number; redemptions: number }
interface DonutDatum   { label: string; value: number; color: string }
interface LeaderDatum  { label: string; value: number }
interface AgingDatum   { label: string; value: number }
interface FunnelDatum  { stage: string; value: number }
interface HeatCell     { date: string; count: number; dayLabel: string }

/* ─── Helpers ────────────────────────────────────────── */
function normalizeList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ["content","data","items","results","rows","records","permissions","users"]) {
    const c = obj[key];
    if (Array.isArray(c)) return c as T[];
  }
  return [];
}

async function safeGet<T>(url: string): Promise<T[]> {
  try {
    const res = await api.get<unknown>(url);
    return normalizeList<T>(res.data);
  } catch (e) { markApiErrorHandled(e); return []; }
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short" });
}

function dateKey(v?: string | null): string | null {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isInvestorRole(rc: string | null | undefined): boolean {
  if (!rc) return false;
  return rc.toUpperCase().replace(/^ROLE_?/, "") === "INVESTOR";
}

/* ═══════════════════════════════════════════════════════
   DASHBOARD PAGE
═══════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const authCtx  = useContext(AuthContextProvider);
  const navigate = useNavigate();
  const userIsInvestor = isInvestorRole(authCtx?.user?.roleCode);

  const [viewMode, setViewMode] = useState<"executive" | "operations">("executive");
  const [loading, setLoading]   = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [users, setUsers]             = useState<User[]>([]);
  const [roles, setRoles]             = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [funds, setFunds]             = useState<Fund[]>([]);
  const [investors, setInvestors]     = useState<Investor[]>([]);
  const [subscriptions, setSubscriptions]   = useState<Subscription[]>([]);
  const [redemptions, setRedemptions]       = useState<Redemption[]>([]);
  const [approvals, setApprovals]           = useState<TransactionApproval[]>([]);
  const [releasedTransactions, setReleasedTransactions] = useState<ReleasedTransactionAudit[]>([]);
  const [reversedPayments, setReversedPayments]         = useState<ReversedPaymentAudit[]>([]);
  const [auditFromDate, setAuditFromDate] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
  );
  const [auditToDate, setAuditToDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const load = async () => {
      if (userIsInvestor) { setLoading(false); return; }
      setLoading(true);
      const [u, r, p, f, inv, sub, red, app, rel, rev] = await Promise.all([
        safeGet<User>("/foundation/users"),
        safeGet<Role>("/foundation/roles"),
        safeGet<Permission>("/foundation/permissions"),
        safeGet<Fund>("/foundation/funds"),
        safeGet<Investor>("/investor/investors"),
        safeGet<Subscription>("/transaction/subscriptions"),
        safeGet<Redemption>("/transaction/redemptions"),
        safeGet<TransactionApproval>("/transaction/transaction-approvals"),
        safeGet<ReleasedTransactionAudit>(`/transaction/bank-transactions/reports/released-transactions?fromDate=${auditFromDate}&toDate=${auditToDate}`),
        safeGet<ReversedPaymentAudit>(`/transaction/redemption-payments/reports/reversal-history?fromDate=${auditFromDate}&toDate=${auditToDate}`),
      ]);
      setUsers(u); setRoles(r); setPermissions(p); setFunds(f); setInvestors(inv);
      setSubscriptions(sub); setRedemptions(red); setApprovals(app);
      setReleasedTransactions(rel); setReversedPayments(rev);
      setLastUpdated(new Date().toLocaleString());
      setLoading(false);
    };
    void load();
  }, [userIsInvestor, auditFromDate, auditToDate]);

  /* ─── Derived ─────────────────────────────────────── */
  const totalSubscribed = useMemo(() => subscriptions.reduce((s, x) => s + Number(x.amountSubscribed || 0), 0), [subscriptions]);
  const totalRedeemed   = useMemo(() => redemptions.reduce((s, x) => s + Number(x.netAmountPayable || 0), 0), [redemptions]);
  const netFlow         = totalSubscribed - totalRedeemed;
  const pendingApprovals = useMemo(() => approvals.filter(a => ["PENDING","PARTIALLY_APPROVED"].includes((a.approvalStatus || "").toUpperCase())).length, [approvals]);
  const releasedTransactionCount = useMemo(() => releasedTransactions.length, [releasedTransactions]);
  const reversedPaymentCount     = useMemo(() => reversedPayments.length, [reversedPayments]);
  const reversedPaymentAmount    = useMemo(() => reversedPayments.reduce((s, x) => s + Number(x.amountPaid || 0), 0), [reversedPayments]);

  const kpis: KpiItem[] = useMemo(() => [
    { label: "System Actors",     value: `${users.length}`,                       helper: `${users.filter(u => u.isActive).length} active users`,          icon: <FiUsers />,      tone: "amber" },
    { label: "Investors",         value: `${investors.length}`,                    helper: "Investor registry size",                                         icon: <FiLayers />,     tone: "teal"  },
    { label: "Subscribed Amount", value: `${formatCurrency(totalSubscribed)} TZS`, helper: `${subscriptions.length} subscription transactions`,              icon: <FiDollarSign />, tone: "coral" },
    { label: "Pending Approvals", value: `${pendingApprovals}`,                    helper: `${approvals.length} total approval records`,                     icon: <FiClock />,      tone: "blue"  },
    { label: "Released Matches",  value: `${releasedTransactionCount}`,            helper: "Bank transactions released from prior matches",                  icon: <FiRefreshCcw />, tone: "teal"  },
    { label: "Reversed Payouts",  value: `${reversedPaymentCount}`,                helper: `${formatCurrency(reversedPaymentAmount)} total reversed amount`, icon: <FiSlash />,      tone: "coral" },
  ], [users, investors, totalSubscribed, subscriptions, pendingApprovals, approvals, releasedTransactionCount, reversedPaymentCount, reversedPaymentAmount]);

  const domainBars: BarDatum[] = useMemo(() => [
    { label: "Users", value: users.length },
    { label: "Roles", value: roles.length },
    { label: "Perms", value: permissions.length },
    { label: "Funds", value: funds.length },
    { label: "Investors", value: investors.length },
    { label: "Subs", value: subscriptions.length },
    { label: "Redeems", value: redemptions.length },
  ], [users, roles, permissions, funds, investors, subscriptions, redemptions]);

  const monthlyFlow: LineDatum[] = useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: monthLabel(d) };
    });
    const sm = new Map<string, number>(); const rm = new Map<string, number>();
    subscriptions.forEach(s => { const k = dateKey(s.dealingDate); if (k) sm.set(k, (sm.get(k) || 0) + Number(s.amountSubscribed || 0)); });
    redemptions.forEach(r   => { const k = dateKey(r.dealingDate); if (k) rm.set(k, (rm.get(k) || 0) + Number(r.netAmountPayable || 0)); });
    return buckets.map(b => ({ label: b.label, subscriptions: sm.get(b.key) || 0, redemptions: rm.get(b.key) || 0 }));
  }, [subscriptions, redemptions]);

  const approvalDonut: DonutDatum[] = useMemo(() => {
    const cm: Record<string, string> = { PENDING:"#f2a900", PARTIALLY_APPROVED:"#0ea5e9", APPROVED:"#10b981", REJECTED:"#ef4444", CANCELLED:"#6b7280" };
    const counts = new Map<string, number>();
    approvals.forEach(a => { const k = (a.approvalStatus || "UNKNOWN").toUpperCase(); counts.set(k, (counts.get(k) || 0) + 1); });
    return Array.from(counts.entries()).map(([label, value]) => ({ label, value, color: cm[label] || "#7c3aed" }));
  }, [approvals]);

  const fundTypeBars: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    funds.forEach(f => { const t = (f.fundType || "UNKNOWN").toUpperCase(); map.set(t, (map.get(t) || 0) + 1); });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [funds]);

  const topFundFlow: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach(s => { const k = s.fund?.fundName || s.fund?.fundCode || "UNMAPPED FUND"; map.set(k, (map.get(k) || 0) + Number(s.amountSubscribed || 0)); });
    redemptions.forEach(r   => { const k = r.fund?.fundName || r.fund?.fundCode || "UNMAPPED FUND"; map.set(k, (map.get(k) || 0) + Number(r.netAmountPayable || 0)); });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [subscriptions, redemptions]);

  const approvalAging: AgingDatum[] = useMemo(() => {
    const buckets: AgingDatum[] = [{ label: "0–2 days", value: 0 }, { label: "3–7 days", value: 0 }, { label: "8–14 days", value: 0 }, { label: "15+ days", value: 0 }];
    const pending = approvals.filter(a => ["PENDING","PARTIALLY_APPROVED"].includes((a.approvalStatus || "").toUpperCase()));
    const now = Date.now();
    pending.forEach(item => {
      const days = Math.max(0, Math.floor((now - (item.requestedAt ? new Date(item.requestedAt).getTime() : now)) / 86400000));
      if (days <= 2) buckets[0].value++;
      else if (days <= 7) buckets[1].value++;
      else if (days <= 14) buckets[2].value++;
      else buckets[3].value++;
    });
    return buckets;
  }, [approvals]);

  const onboardingFunnel: FunnelDatum[] = useMemo(() => {
    const activeUsers = users.filter(u => u.isActive).length;
    const transacting = new Set<number>();
    subscriptions.forEach(s => { const id = s.investorAccount?.investor?.id; if (id) transacting.add(id); });
    const approved = subscriptions.filter(s => { const c = (s.transactionStatus?.statusCode || "").toUpperCase(); return c.includes("APPROV") || c.includes("POST"); }).length
                   + redemptions.filter(r => { const c = (r.transactionStatus?.statusCode || "").toUpperCase(); return c.includes("APPROV") || c.includes("POST"); }).length;
    return [
      { stage: "Active Users", value: activeUsers },
      { stage: "Registered Investors", value: investors.length },
      { stage: "Transacting Investors", value: transacting.size },
      { stage: "Approved/Posted Txns", value: approved },
    ];
  }, [users, investors, subscriptions, redemptions]);

  const dailyHeatmap: HeatCell[] = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach(s => { const k = s.dealingDate ? new Date(s.dealingDate).toISOString().slice(0, 10) : null; if (k) map.set(k, (map.get(k) || 0) + 1); });
    redemptions.forEach(r   => { const k = r.dealingDate ? new Date(r.dealingDate).toISOString().slice(0, 10) : null; if (k) map.set(k, (map.get(k) || 0) + 1); });
    return Array.from({ length: 30 }).map((_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key, count: map.get(key) || 0, dayLabel: d.toLocaleDateString("en-US", { weekday: "short" }) };
    });
  }, [subscriptions, redemptions]);

  const auditFlowByFund: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    releasedTransactions.forEach(x => { const k = x.fundName || "Unmapped Fund"; map.set(k, (map.get(k) || 0) + 1); });
    reversedPayments.forEach(x     => { const k = x.fundName || "Unmapped Fund"; map.set(k, (map.get(k) || 0) + 1); });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [releasedTransactions, reversedPayments]);

  const auditReasons: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    releasedTransactions.forEach(x => { const k = x.releaseReason || "No reason recorded"; map.set(k, (map.get(k) || 0) + 1); });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 4);
  }, [releasedTransactions]);

  const primaryReleasedFundId = useMemo(() => releasedTransactions.find(x => x.fundId != null)?.fundId ?? null, [releasedTransactions]);
  const primaryReversedFundId = useMemo(() => reversedPayments.find(x => x.fundId != null)?.fundId ?? null, [reversedPayments]);

  const openAuditView = (tab: "released-transactions" | "payment-reversals", fundId?: number | null) => {
    const p = new URLSearchParams({ tab, fromDate: auditFromDate, toDate: auditToDate });
    if (fundId != null) p.set("fundId", String(fundId));
    navigate(`/main-app/transactions_management/bank-transactions-management?${p.toString()}`);
  };

  if (userIsInvestor) return <InvestorPortal />;

  return (
    <section className="dash-shell">

      {/* ── Hero ── */}
      <div className="dash-hero">
        <div>
          <p className="dash-kicker">AlphaFund Control Center</p>
          <h1>Portfolio &amp; Operations Intelligence</h1>
          <p>Unified visibility into access control, investor onboarding, funds and transaction flows.</p>
        </div>
        <div className="dash-hero-metrics">
          <div>
            <span>Net Flow</span>
            <strong>{formatCurrency(netFlow)} TZS</strong>
          </div>
          <div>
            <span>Last Refresh</span>
            <strong>{lastUpdated || "Loading…"}</strong>
          </div>
        </div>
      </div>

      {loading && <p className="dash-loading">Loading analytics…</p>}

      {/* ── Tabs ── */}
      <div className="dash-tabs" role="tablist" aria-label="Dashboard views">
        <button className={`dash-tab${viewMode === "executive" ? " active" : ""}`} type="button" onClick={() => setViewMode("executive")}>
          Executive Overview
        </button>
        <button className={`dash-tab${viewMode === "operations" ? " active" : ""}`} type="button" onClick={() => setViewMode("operations")}>
          Operations Drilldown
        </button>
      </div>

      {/* ════════ EXECUTIVE ════════ */}
      {viewMode === "executive" && (
        <>
          <div className="dash-kpi-grid">
            {kpis.map(kpi => (
              <article key={kpi.label} className={`dash-kpi dash-kpi-${kpi.tone}`}>
                <div className="dash-kpi-icon">{kpi.icon}</div>
                <p>{kpi.label}</p>
                <h3>{kpi.value}</h3>
                <span>{kpi.helper}</span>
              </article>
            ))}
          </div>

          <div className="dash-audit-filter-bar">
            <div className="dash-audit-filter-field">
              <label>Audit From</label>
              <input type="date" value={auditFromDate} onChange={e => setAuditFromDate(e.target.value)} />
            </div>
            <div className="dash-audit-filter-field">
              <label>Audit To</label>
              <input type="date" value={auditToDate} onChange={e => setAuditToDate(e.target.value)} />
            </div>
            <div className="dash-audit-filter-copy">
              <span>Audit range</span>
              <strong>{auditFromDate} → {auditToDate}</strong>
            </div>
          </div>

          <div className="dash-main-grid">
            <article className="dash-panel panel-wide">
              <header>
                <h2><FiBarChart2 />Module Footprint</h2>
                <span>Entity counts by domain</span>
              </header>
              <VerticalBarChart data={domainBars} />
            </article>

            <article className="dash-panel">
              <header>
                <h2><FiShield />Approval Mix</h2>
                <span>Workflow state distribution</span>
              </header>
              <DonutChart data={approvalDonut} />
            </article>

            <article className="dash-panel panel-wide">
              <header>
                <h2><FiActivity />6-Month Flow Trend</h2>
                <span>Subscriptions vs Redemptions (TZS)</span>
              </header>
              <LineChart data={monthlyFlow} />
            </article>

            <article className="dash-panel">
              <header>
                <h2><FiLayers />Fund Type Mix</h2>
                <span>Top categories</span>
              </header>
              <HorizontalLeaderboard data={fundTypeBars} compact />
            </article>

            <article className="dash-panel">
              <header>
                <h2><FiRefreshCcw />Audit Signals</h2>
                <span>Released matches &amp; payout reversals</span>
              </header>
              <div className="dash-panel-actions">
                <button type="button" className="dash-link-btn" onClick={() => openAuditView("released-transactions", primaryReleasedFundId)}>Open Released</button>
                <button type="button" className="dash-link-btn" onClick={() => openAuditView("payment-reversals", primaryReversedFundId)}>Open Reversed</button>
              </div>
              <ul className="ops-snapshot">
                <li><span>Released Transactions</span><strong>{releasedTransactionCount}</strong></li>
                <li><span>Reversed Payments</span><strong>{reversedPaymentCount}</strong></li>
                <li><span>Reversed Amount</span><strong>{formatCurrency(reversedPaymentAmount)}</strong></li>
                <li><span>Total Audit Events</span><strong>{releasedTransactionCount + reversedPaymentCount}</strong></li>
              </ul>
            </article>
          </div>

          <article className="dash-panel" style={{ margin: "16px 40px 0" }}>
            <header>
              <h2><FiDollarSign />Top Funds by Money Flow</h2>
              <span>Subscriptions + redemptions combined</span>
            </header>
            <HorizontalLeaderboard data={topFundFlow} compact={false} currency />
          </article>
        </>
      )}

      {/* ════════ OPERATIONS ════════ */}
      {viewMode === "operations" && (
        <div className="dash-main-grid ops-grid">
          <article className="dash-panel panel-wide">
            <header>
              <h2><FiClock />Approval Aging Buckets</h2>
              <span>Pending and partially approved aging</span>
            </header>
            <AgingBuckets data={approvalAging} />
          </article>

          <article className="dash-panel">
            <header>
              <h2><FiLayers />Onboarding Funnel</h2>
              <span>Conversion through lifecycle stages</span>
            </header>
            <FunnelChart data={onboardingFunnel} />
          </article>

          <article className="dash-panel panel-wide">
            <header>
              <h2><FiGrid />Daily Transaction Heatmap</h2>
              <span>Subscriptions + redemptions activity (30 days)</span>
            </header>
            <TransactionHeatmap data={dailyHeatmap} />
          </article>

          <article className="dash-panel">
            <header>
              <h2><FiUsers />Operations Snapshot</h2>
              <span>Quick watch indicators</span>
            </header>
            <ul className="ops-snapshot">
              <li><span>Locked Users</span><strong>{users.filter(u => u.isLocked).length}</strong></li>
              <li><span>Pending Approvals</span><strong>{pendingApprovals}</strong></li>
              <li><span>Net Flow</span><strong>{formatCurrency(netFlow)} TZS</strong></li>
              <li><span>Total Transactions</span><strong>{subscriptions.length + redemptions.length}</strong></li>
              <li><span>Released Matches</span><strong>{releasedTransactionCount}</strong></li>
              <li><span>Reversed Payouts</span><strong>{reversedPaymentCount}</strong></li>
            </ul>
          </article>

          <article className="dash-panel panel-wide">
            <header>
              <h2><FiRefreshCcw />Audit Events by Fund</h2>
              <span>Released transactions and reversed payouts</span>
            </header>
            <div className="dash-panel-actions">
              <button type="button" className="dash-link-btn" onClick={() => openAuditView("released-transactions", primaryReleasedFundId)}>Drill Into Released</button>
              <button type="button" className="dash-link-btn" onClick={() => openAuditView("payment-reversals", primaryReversedFundId)}>Drill Into Reversed</button>
            </div>
            <HorizontalLeaderboard data={auditFlowByFund} compact={false} />
          </article>

          <article className="dash-panel">
            <header>
              <h2><FiSlash />Release Reasons</h2>
              <span>Most common release annotations</span>
            </header>
            <HorizontalLeaderboard data={auditReasons} compact />
          </article>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   CHART COMPONENTS
═══════════════════════════════════════════════════════ */

/* Bar colors for legend */
const BAR_COLORS = ["#c9a961","#0a6e5f","#5b3fa8","#0a73b5","#085049","#b45309","#b83226"];

/**
 * VerticalBarChart — animated rising bars with value labels and color legend
 */
function VerticalBarChart({ data }: { data: BarDatum[] }) {
  const max = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="bar-chart-wrap">
      <div className="bar-chart-canvas">
        {data.map((d) => {
          const heightPct = Math.max((d.value / max) * 100, 2);
          return (
            <div className="bar-col" key={d.label}>
              <div className="bar-col-inner">
                {/* Tooltip */}
                <div className="bar-tooltip">{d.label}: {d.value}</div>
                {/* Value above bar */}
                <div className="bar-val">{d.value}</div>
                {/* The bar itself */}
                <div
                  className="bar-pill"
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <div className="bar-label">{d.label}</div>
            </div>
          );
        })}
      </div>

      {/* Color legend */}
      <div className="bar-legend">
        {data.map((d, i) => (
          <div className="bar-legend-item" key={d.label}>
            <div className="bar-legend-dot" style={{ background: BAR_COLORS[i % BAR_COLORS.length] }} />
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChart({ data }: { data: LineDatum[] }) {
  const width = 760; const height = 240; const pad = 22;
  const maxVal = Math.max(...data.flatMap(d => [d.subscriptions, d.redemptions]), 1);
  const stepX = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const pts = (fn: (d: LineDatum) => number) =>
    data.map((d, i) => `${pad + i * stepX},${height - pad - (fn(d) / maxVal) * (height - pad * 2)}`).join(" ");

  return (
    <div className="line-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="line-chart" role="img" aria-label="Monthly transaction flow">
        <polyline points={pts(d => d.subscriptions)} className="line-sub" />
        <polyline points={pts(d => d.redemptions)}   className="line-red" />
        {data.map((d, i) => {
          const x = pad + i * stepX;
          const ySub = height - pad - (d.subscriptions / maxVal) * (height - pad * 2);
          const yRed = height - pad - (d.redemptions   / maxVal) * (height - pad * 2);
          return (
            <g key={d.label}>
              <circle cx={x} cy={ySub} r="3.5" className="dot-sub" />
              <circle cx={x} cy={yRed} r="3.5" className="dot-red" />
            </g>
          );
        })}
      </svg>
      <div className="line-labels">{data.map(d => <span key={d.label}>{d.label}</span>)}</div>
      <div className="line-legend">
        <span><i className="legend-sub" />Subscriptions</span>
        <span><i className="legend-red" />Redemptions</span>
      </div>
    </div>
  );
}

function DonutChart({ data }: { data: DonutDatum[] }) {
  const total = data.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <p className="empty-plot">No approval data yet.</p>;
  let current = 0;
  const segments = data.map(x => {
    const from = (current / total) * 100;
    current += x.value;
    return `${x.color} ${from}% ${(current / total) * 100}%`;
  }).join(", ");

  return (
    <div className="donut-wrap">
      <div className="donut-chart" style={{ background: `conic-gradient(${segments})` }}>
        <div className="donut-hole">
          <strong>{total}</strong>
          <span>items</span>
        </div>
      </div>
      <ul className="donut-legend">
        {data.map(x => (
          <li key={x.label}>
            <i style={{ backgroundColor: x.color }} />
            <span>{x.label}</span>
            <strong>{x.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalLeaderboard({ data, compact, currency }: { data: LeaderDatum[]; compact: boolean; currency?: boolean }) {
  const max = Math.max(...data.map(x => x.value), 1);
  if (!data.length) return <p className="empty-plot">No records yet.</p>;
  return (
    <div className={`leader-board${compact ? " compact" : ""}`}>
      {data.map(x => (
        <div className="leader-row" key={x.label}>
          <div className="leader-meta">
            <span>{x.label}</span>
            <strong>{currency ? `${formatCurrency(x.value)} TZS` : x.value}</strong>
          </div>
          <div className="leader-track">
            <div className="leader-fill" style={{ width: `${(x.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function AgingBuckets({ data }: { data: AgingDatum[] }) {
  const max = Math.max(...data.map(x => x.value), 1);
  return (
    <div className="aging-grid">
      {data.map(x => (
        <div className="aging-item" key={x.label}>
          <span>{x.label}</span>
          <strong>{x.value}</strong>
          <div className="aging-track">
            <div className="aging-fill" style={{ width: `${(x.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function FunnelChart({ data }: { data: FunnelDatum[] }) {
  const max = Math.max(...data.map(x => x.value), 1);
  if (!data.length) return <p className="empty-plot">No funnel data.</p>;
  return (
    <div className="funnel-wrap">
      {data.map((x, i) => (
        <div className="funnel-step" key={x.stage}>
          <div className="funnel-bar" style={{ width: `${36 + (x.value / max) * 64}%` }} />
          <div className="funnel-meta">
            <span>{i + 1}. {x.stage}</span>
            <strong>{x.value}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}

function TransactionHeatmap({ data }: { data: HeatCell[] }) {
  const max = Math.max(...data.map(x => x.count), 1);
  return (
    <div className="heatmap-wrap">
      <div className="heatmap-grid">
        {data.map(cell => (
          <div
            key={cell.date}
            className="heat-cell"
            title={`${cell.date}: ${cell.count} transactions`}
            style={{ backgroundColor: `rgba(14,165,233,${0.12 + (cell.count / max) * 0.88})` }}
          >
            {cell.count}
          </div>
        ))}
      </div>
      <div className="heatmap-meta">
        <span>Low activity</span>
        <div className="heatmap-scale">
          {[0.18, 0.38, 0.58, 0.78, 1].map(a => (
            <i key={a} style={{ backgroundColor: `rgba(14,165,233,${a})` }} />
          ))}
        </div>
        <span>High activity</span>
      </div>
    </div>
  );
}
