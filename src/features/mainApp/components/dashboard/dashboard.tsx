import { useContext, useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import {
  FiActivity,
  FiBarChart2,
  FiClock,
  FiDollarSign,
  FiGrid,
  FiRefreshCcw,
  FiLayers,
  FiShield,
  FiSlash,
  FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { api, markApiErrorHandled } from "../../../../config/api";
import { AuthContextProvider } from "../../../../stores/authContext";
import InvestorPortal from "../investor_portal/InvestorPortal";
import "./dashboard.css";

interface User {
  id: number;
  isActive?: boolean;
  isLocked?: boolean;
  createdAt?: string;
}

interface Role {
  id: number;
}

interface Permission {
  id: number;
}

interface Fund {
  id: number;
  fundType?: string;
  fundStatus?: string;
  fundName?: string;
  fundCode?: string;
}

interface Investor {
  id: number;
  displayName?: string;
  createdAt?: string;
}

interface Subscription {
  id: number;
  dealingDate?: string;
  amountSubscribed?: number;
  investorAccount?: {
    id?: number;
    investor?: { id?: number } | null;
  } | null;
  transactionStatus?: { statusCode?: string | null } | null;
  fund?: { fundName?: string | null; fundCode?: string | null } | null;
}

interface Redemption {
  id: number;
  dealingDate?: string;
  netAmountPayable?: number | null;
  transactionStatus?: { statusCode?: string | null } | null;
  fund?: { fundName?: string | null; fundCode?: string | null } | null;
}

interface TransactionApproval {
  id: number;
  approvalStatus?: string;
  requestedAt?: string;
}

interface ReleasedTransactionAudit {
  bankTransactionId: number;
  releasedAt?: string | null;
  releaseReason?: string | null;
  amount?: number | null;
  fundName?: string | null;
  fundId?: number | null;
}

interface ReversedPaymentAudit {
  paymentId: number;
  reversedAt?: string | null;
  fundName?: string | null;
  fundId?: number | null;
  currencyCode?: string | null;
  amountPaid?: number | null;
}

interface KpiItem {
  label: string;
  value: string;
  helper: string;
  icon: ReactElement;
  tone: "amber" | "teal" | "coral" | "blue";
}

interface BarDatum {
  label: string;
  value: number;
}

interface LineDatum {
  label: string;
  subscriptions: number;
  redemptions: number;
}

interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

interface LeaderDatum {
  label: string;
  value: number;
}

interface AgingDatum {
  label: string;
  value: number;
}

interface FunnelDatum {
  stage: string;
  value: number;
}

interface HeatCell {
  date: string;
  count: number;
  dayLabel: string;
}

function normalizeList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const obj = payload as Record<string, unknown>;
  const keys = ["content", "data", "items", "results", "rows", "records", "permissions", "users"];
  for (const key of keys) {
    const candidate = obj[key];
    if (Array.isArray(candidate)) {
      return candidate as T[];
    }
  }

  return [];
}

async function safeGet<T>(url: string): Promise<T[]> {
  try {
    const response = await api.get<unknown>(url);
    return normalizeList<T>(response.data);
  } catch (error) {
    markApiErrorHandled(error);
    return [];
  }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount);
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short" });
}

function dateKey(value?: string | null): string | null {
  if (!value) {
    return null;
  }

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return null;
  }

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isInvestorRole(roleCode: string | null | undefined): boolean {
  if (!roleCode) return false;
  const normalized = roleCode.toUpperCase().replace(/^ROLE_?/, "");
  return normalized === "INVESTOR";
}

export default function DashboardPage() {
  const authCtx = useContext(AuthContextProvider);
  const navigate = useNavigate();
  const userIsInvestor = isInvestorRole(authCtx?.user?.roleCode);

  const [viewMode, setViewMode] = useState<"executive" | "operations">("executive");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [approvals, setApprovals] = useState<TransactionApproval[]>([]);
  const [releasedTransactions, setReleasedTransactions] = useState<ReleasedTransactionAudit[]>([]);
  const [reversedPayments, setReversedPayments] = useState<ReversedPaymentAudit[]>([]);
  const [auditFromDate, setAuditFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [auditToDate, setAuditToDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const load = async () => {
      if (userIsInvestor) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const [
        usersData,
        rolesData,
        permissionsData,
        fundsData,
        investorsData,
        subscriptionsData,
        redemptionsData,
        approvalsData,
        releasedTransactionsData,
        reversedPaymentsData,
      ] = await Promise.all([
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

      setUsers(usersData);
      setRoles(rolesData);
      setPermissions(permissionsData);
      setFunds(fundsData);
      setInvestors(investorsData);
      setSubscriptions(subscriptionsData);
      setRedemptions(redemptionsData);
      setApprovals(approvalsData);
      setReleasedTransactions(releasedTransactionsData);
      setReversedPayments(reversedPaymentsData);
      setLastUpdated(new Date().toLocaleString());
      setLoading(false);
    };

    void load();
  }, [userIsInvestor, auditFromDate, auditToDate]);

  const totalSubscribed = useMemo(
    () => subscriptions.reduce((sum, s) => sum + Number(s.amountSubscribed || 0), 0),
    [subscriptions]
  );
  const totalRedeemed = useMemo(
    () => redemptions.reduce((sum, r) => sum + Number(r.netAmountPayable || 0), 0),
    [redemptions]
  );
  const pendingApprovals = useMemo(
    () => approvals.filter((a) => ["PENDING", "PARTIALLY_APPROVED"].includes((a.approvalStatus || "").toUpperCase())).length,
    [approvals]
  );
  const releasedTransactionCount = useMemo(() => releasedTransactions.length, [releasedTransactions]);
  const reversedPaymentCount = useMemo(() => reversedPayments.length, [reversedPayments]);
  const reversedPaymentAmount = useMemo(
    () => reversedPayments.reduce((sum, item) => sum + Number(item.amountPaid || 0), 0),
    [reversedPayments]
  );

  const kpis: KpiItem[] = useMemo(
    () => [
      {
        label: "System Actors",
        value: `${users.length}`,
        helper: `${users.filter((u) => u.isActive).length} active users`,
        icon: <FiUsers />,
        tone: "amber",
      },
      {
        label: "Investors",
        value: `${investors.length}`,
        helper: "Investor registry size",
        icon: <FiLayers />,
        tone: "teal",
      },
      {
        label: "Subscribed Amount",
        value: `${formatCurrency(totalSubscribed)} TZS`,
        helper: `${subscriptions.length} subscription transactions`,
        icon: <FiDollarSign />,
        tone: "coral",
      },
      {
        label: "Pending Approvals",
        value: `${pendingApprovals}`,
        helper: `${approvals.length} total approval records`,
        icon: <FiClock />,
        tone: "blue",
      },
      {
        label: "Released Matches",
        value: `${releasedTransactionCount}`,
        helper: "Bank transactions released from prior matches",
        icon: <FiRefreshCcw />,
        tone: "teal",
      },
      {
        label: "Reversed Payouts",
        value: `${reversedPaymentCount}`,
        helper: `${formatCurrency(reversedPaymentAmount)} total reversed amount`,
        icon: <FiSlash />,
        tone: "coral",
      },
    ],
    [users, investors, totalSubscribed, subscriptions, pendingApprovals, approvals, releasedTransactionCount, reversedPaymentCount, reversedPaymentAmount]
  );

  const domainBars: BarDatum[] = useMemo(
    () => [
      { label: "Users", value: users.length },
      { label: "Roles", value: roles.length },
      { label: "Permissions", value: permissions.length },
      { label: "Funds", value: funds.length },
      { label: "Investors", value: investors.length },
      { label: "Subs", value: subscriptions.length },
      { label: "Redeems", value: redemptions.length },
    ],
    [users, roles, permissions, funds, investors, subscriptions, redemptions]
  );

  const monthlyFlow: LineDatum[] = useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: 6 }).map((_, index) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return {
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: monthLabel(d),
      };
    });

    const subMap = new Map<string, number>();
    const redMap = new Map<string, number>();

    subscriptions.forEach((s) => {
      const key = dateKey(s.dealingDate);
      if (!key) return;
      subMap.set(key, (subMap.get(key) || 0) + Number(s.amountSubscribed || 0));
    });

    redemptions.forEach((r) => {
      const key = dateKey(r.dealingDate);
      if (!key) return;
      redMap.set(key, (redMap.get(key) || 0) + Number(r.netAmountPayable || 0));
    });

    return buckets.map((bucket) => ({
      label: bucket.label,
      subscriptions: subMap.get(bucket.key) || 0,
      redemptions: redMap.get(bucket.key) || 0,
    }));
  }, [subscriptions, redemptions]);

  const approvalDonut: DonutDatum[] = useMemo(() => {
    const colorMap: Record<string, string> = {
      PENDING: "#f2a900",
      PARTIALLY_APPROVED: "#0ea5e9",
      APPROVED: "#10b981",
      REJECTED: "#ef4444",
      CANCELLED: "#6b7280",
    };

    const counts = new Map<string, number>();
    approvals.forEach((a) => {
      const key = (a.approvalStatus || "UNKNOWN").toUpperCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    return Array.from(counts.entries()).map(([label, value]) => ({
      label,
      value,
      color: colorMap[label] || "#7c3aed",
    }));
  }, [approvals]);

  const fundTypeBars: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    funds.forEach((fund) => {
      const type = (fund.fundType || "UNKNOWN").toUpperCase();
      map.set(type, (map.get(type) || 0) + 1);
    });

    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [funds]);

  const topFundFlow: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach((s) => {
      const key = s.fund?.fundName || s.fund?.fundCode || "UNMAPPED FUND";
      map.set(key, (map.get(key) || 0) + Number(s.amountSubscribed || 0));
    });
    redemptions.forEach((r) => {
      const key = r.fund?.fundName || r.fund?.fundCode || "UNMAPPED FUND";
      map.set(key, (map.get(key) || 0) + Number(r.netAmountPayable || 0));
    });

    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [subscriptions, redemptions]);

  const netFlow = totalSubscribed - totalRedeemed;

  const approvalAging: AgingDatum[] = useMemo(() => {
    const buckets: AgingDatum[] = [
      { label: "0-2 days", value: 0 },
      { label: "3-7 days", value: 0 },
      { label: "8-14 days", value: 0 },
      { label: "15+ days", value: 0 },
    ];

    const pending = approvals.filter((a) => ["PENDING", "PARTIALLY_APPROVED"].includes((a.approvalStatus || "").toUpperCase()));
    const now = Date.now();

    pending.forEach((item) => {
      const created = item.requestedAt ? new Date(item.requestedAt).getTime() : now;
      const days = Math.max(0, Math.floor((now - created) / (1000 * 60 * 60 * 24)));

      if (days <= 2) buckets[0].value += 1;
      else if (days <= 7) buckets[1].value += 1;
      else if (days <= 14) buckets[2].value += 1;
      else buckets[3].value += 1;
    });

    return buckets;
  }, [approvals]);

  const onboardingFunnel: FunnelDatum[] = useMemo(() => {
    const activeUsers = users.filter((u) => u.isActive).length;
    const investorCount = investors.length;
    const transactingInvestors = new Set<number>();

    subscriptions.forEach((s) => {
      const id = s.investorAccount?.investor?.id;
      if (id) transactingInvestors.add(id);
    });

    const approvedTransactions =
      subscriptions.filter((s) => {
        const code = (s.transactionStatus?.statusCode || "").toUpperCase();
        return code.includes("APPROV") || code.includes("POST");
      }).length +
      redemptions.filter((r) => {
        const code = (r.transactionStatus?.statusCode || "").toUpperCase();
        return code.includes("APPROV") || code.includes("POST");
      }).length;

    return [
      { stage: "Active Users", value: activeUsers },
      { stage: "Registered Investors", value: investorCount },
      { stage: "Transacting Investors", value: transactingInvestors.size },
      { stage: "Approved/Posted Txns", value: approvedTransactions },
    ];
  }, [users, investors, subscriptions, redemptions]);

  const dailyHeatmap: HeatCell[] = useMemo(() => {
    const map = new Map<string, number>();

    subscriptions.forEach((s) => {
      const key = s.dealingDate ? new Date(s.dealingDate).toISOString().slice(0, 10) : null;
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });

    redemptions.forEach((r) => {
      const key = r.dealingDate ? new Date(r.dealingDate).toISOString().slice(0, 10) : null;
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });

    return Array.from({ length: 30 }).map((_, index) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - index));
      const key = d.toISOString().slice(0, 10);
      return {
        date: key,
        count: map.get(key) || 0,
        dayLabel: d.toLocaleDateString("en-US", { weekday: "short" }),
      };
    });
  }, [subscriptions, redemptions]);

  const auditFlowByFund: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();

    releasedTransactions.forEach((item) => {
      const key = item.fundName || "Unmapped Fund";
      map.set(key, (map.get(key) || 0) + 1);
    });

    reversedPayments.forEach((item) => {
      const key = item.fundName || "Unmapped Fund";
      map.set(key, (map.get(key) || 0) + 1);
    });

    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [releasedTransactions, reversedPayments]);

  const auditReasons: LeaderDatum[] = useMemo(() => {
    const map = new Map<string, number>();

    releasedTransactions.forEach((item) => {
      const key = item.releaseReason || "No release reason recorded";
      map.set(key, (map.get(key) || 0) + 1);
    });

    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 4);
  }, [releasedTransactions]);

  const primaryReleasedFundId = useMemo(() => releasedTransactions.find((item) => item.fundId != null)?.fundId ?? null, [releasedTransactions]);
  const primaryReversedFundId = useMemo(() => reversedPayments.find((item) => item.fundId != null)?.fundId ?? null, [reversedPayments]);

  const openAuditView = (tab: "released-transactions" | "payment-reversals", fundId?: number | null) => {
    const params = new URLSearchParams();
    params.set("tab", tab);
    params.set("fromDate", auditFromDate);
    params.set("toDate", auditToDate);
    if (fundId != null) {
      params.set("fundId", String(fundId));
    }
    navigate(`/main-app/transactions_management/bank-transactions-management?${params.toString()}`);
  };

  if (userIsInvestor) {
    return <InvestorPortal />;
  }

  return (
    <section className="dash-shell">
      <div className="dash-hero">
        <div>
          <p className="dash-kicker">ALPHAFUND CONTROL CENTER</p>
          <h1>Portfolio and Operations Intelligence</h1>
          <p>
            Unified visibility into access control, investor onboarding, funds and transaction flows.
          </p>
        </div>
        <div className="dash-hero-metrics">
          <div>
            <span>Net Flow</span>
            <strong>{formatCurrency(netFlow)} TZS</strong>
          </div>
          <div>
            <span>Last Refresh</span>
            <strong>{lastUpdated || "Loading..."}</strong>
          </div>
        </div>
      </div>

      {loading ? <p className="dash-loading">Loading analytics...</p> : null}

      <div className="dash-tabs" role="tablist" aria-label="Dashboard views">
        <button
          className={`dash-tab ${viewMode === "executive" ? "active" : ""}`}
          type="button"
          onClick={() => setViewMode("executive")}
        >
          Executive Overview
        </button>
        <button
          className={`dash-tab ${viewMode === "operations" ? "active" : ""}`}
          type="button"
          onClick={() => setViewMode("operations")}
        >
          Operations Drilldown
        </button>
      </div>

      {viewMode === "executive" ? (
        <>
          <div className="dash-kpi-grid">
            {kpis.map((kpi) => (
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
              <input type="date" value={auditFromDate} onChange={(event) => setAuditFromDate(event.target.value)} />
            </div>
            <div className="dash-audit-filter-field">
              <label>Audit To</label>
              <input type="date" value={auditToDate} onChange={(event) => setAuditToDate(event.target.value)} />
            </div>
            <div className="dash-audit-filter-copy">
              <span>Audit range</span>
              <strong>{auditFromDate} to {auditToDate}</strong>
            </div>
          </div>

          <div className="dash-main-grid">
            <article className="dash-panel panel-wide">
              <header>
                <h2>
                  <FiBarChart2 />
                  Module Footprint
                </h2>
                <span>Entity counts by domain</span>
              </header>
              <VerticalBarChart data={domainBars} />
            </article>

            <article className="dash-panel">
              <header>
                <h2>
                  <FiShield />
                  Approval Mix
                </h2>
                <span>Workflow state distribution</span>
              </header>
              <DonutChart data={approvalDonut} />
            </article>

            <article className="dash-panel panel-wide">
              <header>
                <h2>
                  <FiActivity />
                  6-Month Flow Trend
                </h2>
                <span>Subscriptions vs Redemptions (TZS)</span>
              </header>
              <LineChart data={monthlyFlow} />
            </article>

            <article className="dash-panel">
              <header>
                <h2>
                  <FiLayers />
                  Fund Type Mix
                </h2>
                <span>Top categories</span>
              </header>
              <HorizontalLeaderboard data={fundTypeBars} compact />
            </article>

            <article className="dash-panel">
              <header>
                <h2>
                  <FiRefreshCcw />
                  Audit Signals
                </h2>
                <span>Released matches and payout reversals</span>
              </header>
              <div className="dash-panel-actions">
                <button type="button" className="dash-link-btn" onClick={() => openAuditView("released-transactions", primaryReleasedFundId)}>Open Released</button>
                <button type="button" className="dash-link-btn" onClick={() => openAuditView("payment-reversals", primaryReversedFundId)}>Open Reversed</button>
              </div>
              <ul className="ops-snapshot">
                <li>
                  <span>Released Transactions</span>
                  <strong>{releasedTransactionCount}</strong>
                </li>
                <li>
                  <span>Reversed Payments</span>
                  <strong>{reversedPaymentCount}</strong>
                </li>
                <li>
                  <span>Reversed Amount</span>
                  <strong>{formatCurrency(reversedPaymentAmount)}</strong>
                </li>
                <li>
                  <span>Audit Events</span>
                  <strong>{releasedTransactionCount + reversedPaymentCount}</strong>
                </li>
              </ul>
            </article>
          </div>

          <article className="dash-panel">
            <header>
              <h2>
                <FiDollarSign />
                Top Funds by Money Flow
              </h2>
              <span>Subscriptions + redemptions combined</span>
            </header>
            <HorizontalLeaderboard data={topFundFlow} compact={false} currency />
          </article>
        </>
      ) : (
        <div className="dash-main-grid ops-grid">
          <article className="dash-panel panel-wide">
            <header>
              <h2>
                <FiClock />
                Approval Aging Buckets
              </h2>
              <span>Pending and partially approved aging</span>
            </header>
            <AgingBuckets data={approvalAging} />
          </article>

          <article className="dash-panel">
            <header>
              <h2>
                <FiLayers />
                Onboarding Funnel
              </h2>
              <span>Conversion through lifecycle stages</span>
            </header>
            <FunnelChart data={onboardingFunnel} />
          </article>

          <article className="dash-panel panel-wide">
            <header>
              <h2>
                <FiGrid />
                Daily Transaction Heatmap
              </h2>
              <span>Subscriptions + redemptions activity (30 days)</span>
            </header>
            <TransactionHeatmap data={dailyHeatmap} />
          </article>

          <article className="dash-panel">
            <header>
              <h2>
                <FiUsers />
                Operations Snapshot
              </h2>
              <span>Quick watch indicators</span>
            </header>
            <ul className="ops-snapshot">
              <li>
                <span>Locked Users</span>
                <strong>{users.filter((u) => u.isLocked).length}</strong>
              </li>
              <li>
                <span>Pending Approvals</span>
                <strong>{pendingApprovals}</strong>
              </li>
              <li>
                <span>Net Flow</span>
                <strong>{formatCurrency(netFlow)} TZS</strong>
              </li>
              <li>
                <span>Total Transactions</span>
                <strong>{subscriptions.length + redemptions.length}</strong>
              </li>
              <li>
                <span>Released Matches</span>
                <strong>{releasedTransactionCount}</strong>
              </li>
              <li>
                <span>Reversed Payouts</span>
                <strong>{reversedPaymentCount}</strong>
              </li>
            </ul>
          </article>

          <article className="dash-panel panel-wide">
            <header>
              <h2>
                <FiRefreshCcw />
                Audit Events by Fund
              </h2>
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
              <h2>
                <FiSlash />
                Release Reasons
              </h2>
              <span>Most common release annotations</span>
            </header>
            <HorizontalLeaderboard data={auditReasons} compact />
          </article>
        </div>
      )}
    </section>
  );
}

function VerticalBarChart({ data }: { data: BarDatum[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="bar-grid">
      {data.map((d) => (
        <div className="bar-item" key={d.label}>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${(d.value / max) * 100}%` }}></div>
          </div>
          <strong>{d.value}</strong>
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data }: { data: LineDatum[] }) {
  const width = 760;
  const height = 240;
  const padding = 22;
  const maxValue = Math.max(...data.flatMap((d) => [d.subscriptions, d.redemptions]), 1);
  const stepX = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0;

  const buildPoints = (selector: (d: LineDatum) => number) =>
    data
      .map((d, index) => {
        const x = padding + index * stepX;
        const y = height - padding - (selector(d) / maxValue) * (height - padding * 2);
        return `${x},${y}`;
      })
      .join(" ");

  const subPoints = buildPoints((d) => d.subscriptions);
  const redPoints = buildPoints((d) => d.redemptions);

  return (
    <div className="line-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="line-chart" role="img" aria-label="Monthly transaction flow">
        <polyline points={subPoints} className="line-sub" />
        <polyline points={redPoints} className="line-red" />
        {data.map((d, index) => {
          const x = padding + index * stepX;
          const ySub = height - padding - (d.subscriptions / maxValue) * (height - padding * 2);
          const yRed = height - padding - (d.redemptions / maxValue) * (height - padding * 2);
          return (
            <g key={d.label}>
              <circle cx={x} cy={ySub} r="3.5" className="dot-sub" />
              <circle cx={x} cy={yRed} r="3.5" className="dot-red" />
            </g>
          );
        })}
      </svg>
      <div className="line-labels">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
      <div className="line-legend">
        <span><i className="legend-sub"></i>Subscriptions</span>
        <span><i className="legend-red"></i>Redemptions</span>
      </div>
    </div>
  );
}

function DonutChart({ data }: { data: DonutDatum[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) {
    return <p className="empty-plot">No approval data yet.</p>;
  }

  let current = 0;
  const segments = data
    .map((item) => {
      const from = (current / total) * 100;
      current += item.value;
      const to = (current / total) * 100;
      return `${item.color} ${from}% ${to}%`;
    })
    .join(", ");

  return (
    <div className="donut-wrap">
      <div className="donut-chart" style={{ background: `conic-gradient(${segments})` }}>
        <div className="donut-hole">
          <strong>{total}</strong>
          <span>items</span>
        </div>
      </div>
      <ul className="donut-legend">
        {data.map((item) => (
          <li key={item.label}>
            <i style={{ backgroundColor: item.color }}></i>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalLeaderboard({ data, compact, currency }: { data: LeaderDatum[]; compact: boolean; currency?: boolean }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  if (data.length === 0) {
    return <p className="empty-plot">No records yet.</p>;
  }

  return (
    <div className={`leader-board ${compact ? "compact" : ""}`}>
      {data.map((item) => (
        <div className="leader-row" key={item.label}>
          <div className="leader-meta">
            <span>{item.label}</span>
            <strong>{currency ? `${formatCurrency(item.value)} TZS` : item.value}</strong>
          </div>
          <div className="leader-track">
            <div className="leader-fill" style={{ width: `${(item.value / max) * 100}%` }}></div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AgingBuckets({ data }: { data: AgingDatum[] }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="aging-grid">
      {data.map((item) => (
        <div className="aging-item" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <div className="aging-track">
            <div className="aging-fill" style={{ width: `${(item.value / max) * 100}%` }}></div>
          </div>
        </div>
      ))}
    </div>
  );
}

function FunnelChart({ data }: { data: FunnelDatum[] }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  if (data.length === 0) {
    return <p className="empty-plot">No funnel data.</p>;
  }

  return (
    <div className="funnel-wrap">
      {data.map((item, index) => {
        const width = 36 + (item.value / max) * 64;
        return (
          <div className="funnel-step" key={item.stage}>
            <div className="funnel-bar" style={{ width: `${width}%` }}></div>
            <div className="funnel-meta">
              <span>{index + 1}. {item.stage}</span>
              <strong>{item.value}</strong>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TransactionHeatmap({ data }: { data: HeatCell[] }) {
  const max = Math.max(...data.map((item) => item.count), 1);
  return (
    <div className="heatmap-wrap">
      <div className="heatmap-grid">
        {data.map((cell) => {
          const intensity = cell.count / max;
          return (
            <div
              key={cell.date}
              className="heat-cell"
              title={`${cell.date}: ${cell.count} transactions`}
              style={{
                backgroundColor: `rgba(14, 165, 233, ${0.12 + intensity * 0.88})`,
              }}
            >
              {cell.count}
            </div>
          );
        })}
      </div>
      <div className="heatmap-meta">
        <span>Low activity</span>
        <div className="heatmap-scale">
          <i style={{ backgroundColor: "rgba(14, 165, 233, 0.18)" }}></i>
          <i style={{ backgroundColor: "rgba(14, 165, 233, 0.38)" }}></i>
          <i style={{ backgroundColor: "rgba(14, 165, 233, 0.58)" }}></i>
          <i style={{ backgroundColor: "rgba(14, 165, 233, 0.78)" }}></i>
          <i style={{ backgroundColor: "rgba(14, 165, 233, 1)" }}></i>
        </div>
        <span>High activity</span>
      </div>
    </div>
  );
}