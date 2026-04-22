import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImStatsBars } from "react-icons/im";
import useOperationsWorkQueue, { type OperationsQueueItem } from "../../../hooks/transactions/useOperationsWorkQueue";
import "../table.css";

const SEVERITY_STYLE: Record<string, { background: string; color: string }> = {
  CRITICAL: { background: "#fee2e2", color: "#991b1b" },
  HIGH: { background: "#fef3c7", color: "#92400e" },
  MEDIUM: { background: "#dbeafe", color: "#1d4ed8" },
};

const CATEGORY_LABELS: Record<string, string> = {
  FAILED_POSTING: "Failed Posting",
  UNMATCHED_BANK_LINE: "Unmatched Bank Line",
  MISSING_NAV: "Missing NAV",
  STALE_POSITION: "Stale Position",
  INVESTOR_READINESS: "Investor Readiness",
  SETTLEMENT_BREAK: "Settlement Break",
  OVERDUE_APPROVAL: "Overdue Approval",
};

export default function OperationsWorkQueue() {
  const navigate = useNavigate();
  const { queue, loading, error, fetchQueue } = useOperationsWorkQueue();
  const [asOfDate, setAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [overdueApprovalDays, setOverdueApprovalDays] = useState("2");
  const [postingDelayDays, setPostingDelayDays] = useState("1");
  const [stalePositionDays, setStalePositionDays] = useState("2");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    void fetchQueue({
      asOfDate,
      overdueApprovalDays: Number(overdueApprovalDays),
      postingDelayDays: Number(postingDelayDays),
      stalePositionDays: Number(stalePositionDays),
    });
  }, []);

  const filteredItems = useMemo(() => {
    const items = queue?.items || [];
    return items.filter((item) => {
      const matchesCategory = categoryFilter === "ALL" || item.category === categoryFilter;
      const matchesSeverity = severityFilter === "ALL" || item.severity === severityFilter;
      const haystack = [
        item.title,
        item.reference,
        item.subtitle,
        item.fundCode,
        item.fundName,
        item.investorCode,
        item.status,
        item.message,
      ].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSeverity && matchesSearch;
    });
  }, [categoryFilter, queue?.items, searchTerm, severityFilter]);

  const selectedItem = useMemo(() => {
    if (!filteredItems.length) {
      return null;
    }
    return filteredItems.find((item) => buildItemKey(item) === selectedKey) || filteredItems[0];
  }, [filteredItems, selectedKey]);

  useEffect(() => {
    if (selectedItem) {
      setSelectedKey(buildItemKey(selectedItem));
    } else {
      setSelectedKey(null);
    }
  }, [selectedItem?.category, selectedItem?.entityId, selectedItem?.reference]);

  const categoryOptions = useMemo(() => {
    return Object.keys(queue?.summary.categoryCounts || {});
  }, [queue?.summary.categoryCounts]);

  const refreshQueue = async () => {
    await fetchQueue({
      asOfDate,
      overdueApprovalDays: Number(overdueApprovalDays),
      postingDelayDays: Number(postingDelayDays),
      stalePositionDays: Number(stalePositionDays),
    });
  };

  return (
    <div className="table-container" style={{ display: "grid", gap: 18 }}>
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Exception and Operations Work Queue</span>
          <span className="gradient-line"></span>
          <span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filteredItems.length} of {queue?.summary.totalItems || 0} Items</span></span>
        </h2>
        <div className="top-sub-container-right" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input className="input dbColor" type="date" value={asOfDate} onChange={(event) => setAsOfDate(event.target.value)} style={{ width: 150 }} />
          <input className="input dbColor" type="number" min="0" value={overdueApprovalDays} onChange={(event) => setOverdueApprovalDays(event.target.value)} style={{ width: 120 }} placeholder="Approval days" />
          <input className="input dbColor" type="number" min="0" value={postingDelayDays} onChange={(event) => setPostingDelayDays(event.target.value)} style={{ width: 120 }} placeholder="Posting days" />
          <input className="input dbColor" type="number" min="0" value={stalePositionDays} onChange={(event) => setStalePositionDays(event.target.value)} style={{ width: 120 }} placeholder="Stale days" />
          <button type="button" className="submit pbColor lColor1" style={{ width: "auto", padding: "10px 18px" }} onClick={() => void refreshQueue()}>
            Refresh Queue
          </button>
        </div>
      </div>

      {error ? <div className="no-results" style={{ color: "#991b1b" }}>{error}</div> : null}

      <SummaryCards queue={queue} />

      <section style={{ display: "grid", gridTemplateColumns: "minmax(300px, 2fr) minmax(320px, 1fr)", gap: 16 }}>
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <select className="select dbColor" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="ALL">All Categories</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>{labelForCategory(category)}</option>
              ))}
            </select>
            <select className="select dbColor" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}>
              <option value="ALL">All Severity</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
            </select>
            <div className="table-search" style={{ flex: 1, minWidth: 220 }}>
              <input type="text" placeholder="Search queue items..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
            </div>
          </div>

          <table className="table">
            <thead>
              <tr className="th-row">
                <th className="round-top-left-corner">Category</th>
                <th>Severity</th>
                <th>Reference</th>
                <th>Fund</th>
                <th>Status</th>
                <th>Age</th>
                <th className="round-top-right-corner">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const itemKey = buildItemKey(item);
                const active = itemKey === buildItemKey(selectedItem);
                const severityStyle = SEVERITY_STYLE[item.severity] || { background: "#e2e8f0", color: "#334155" };
                return (
                  <tr key={itemKey} className="td-row" style={active ? { backgroundColor: "#f8fafc" } : undefined} onClick={() => setSelectedKey(itemKey)}>
                    <td>{labelForCategory(item.category)}</td>
                    <td><span style={{ padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: severityStyle.background, color: severityStyle.color }}>{item.severity}</span></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.reference || "-"}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{item.title}</div>
                    </td>
                    <td>
                      <div>{item.fundCode || "-"}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{item.fundName || item.investorCode || item.subtitle || "-"}</div>
                    </td>
                    <td>{item.status}</td>
                    <td>{item.ageDays} day(s)</td>
                    <td>
                      <button
                        type="button"
                        className="submit lColor1 cancel-button"
                        style={{ width: "auto", padding: "6px 12px", fontSize: 11 }}
                        onClick={(event) => {
                          event.stopPropagation();
                          navigate(item.routePath);
                        }}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredItems.length === 0 ? <tr><td colSpan={7} className="no-results">{loading ? "Loading queue..." : "No operational exceptions matched the current filters."}</td></tr> : null}
            </tbody>
          </table>
        </div>

        <DetailPanel item={selectedItem} navigate={navigate} />
      </section>
    </div>
  );
}

function SummaryCards({ queue }: { queue: ReturnType<typeof useOperationsWorkQueue>["queue"] }) {
  const summary = queue?.summary;
  const cards = [
    { label: "Open Exceptions", value: summary?.totalItems || 0, helper: "All queue items in scope", color: "#0f172a" },
    { label: "Critical", value: summary?.criticalItems || 0, helper: "Immediate operational attention", color: "#991b1b" },
    { label: "High", value: summary?.highItems || 0, helper: "Escalation recommended today", color: "#92400e" },
    { label: "Medium", value: summary?.mediumItems || 0, helper: "Monitor and clear in workflow", color: "#1d4ed8" },
  ];

  return (
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14 }}>
      {cards.map((card) => (
        <article key={card.label} style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", color: "#64748b" }}>{card.label}</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: card.color, marginTop: 8 }}>{card.value}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>{card.helper}</div>
        </article>
      ))}
    </section>
  );
}

function DetailPanel({ item, navigate }: { item: OperationsQueueItem | null; navigate: ReturnType<typeof useNavigate> }) {
  if (!item) {
    return (
      <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, backgroundColor: "#ffffff" }}>
        <div className="no-results">Select a queue item to inspect the operational detail.</div>
      </section>
    );
  }

  const severityStyle = SEVERITY_STYLE[item.severity] || { background: "#e2e8f0", color: "#334155" };

  return (
    <section style={{ border: "1px solid #e2e8f0", borderRadius: 18, padding: 18, backgroundColor: "#ffffff", display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "#64748b", fontWeight: 700 }}>{labelForCategory(item.category)}</div>
          <h3 style={{ margin: "6px 0 0", fontSize: 22, color: "#0f172a" }}>{item.title}</h3>
        </div>
        <span style={{ padding: "4px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: severityStyle.background, color: severityStyle.color }}>{item.severity}</span>
      </div>

      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        <DetailField label="Reference" value={item.reference} />
        <DetailField label="Status" value={item.status} />
        <DetailField label="Fund" value={item.fundCode ? `${item.fundCode} | ${item.fundName || ""}` : item.fundName} />
        <DetailField label="Investor" value={item.investorCode} />
        <DetailField label="Business Date" value={formatDate(item.businessDate)} />
        <DetailField label="Age" value={`${item.ageDays} day(s)`} />
      </div>

      <article style={{ borderRadius: 14, backgroundColor: "#f8fafc", padding: 14 }}>
        <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "#64748b", fontWeight: 700 }}>Operational context</div>
        <div style={{ marginTop: 8, color: "#0f172a", lineHeight: 1.5 }}>{item.message}</div>
      </article>

      <article style={{ borderRadius: 14, backgroundColor: "#fff7ed", padding: 14 }}>
        <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "#9a3412", fontWeight: 700 }}>Recommended next step</div>
        <div style={{ marginTop: 8, color: "#7c2d12", lineHeight: 1.5 }}>{item.recommendedAction}</div>
      </article>

      <button type="button" className="submit pbColor lColor1" style={{ width: "100%" }} onClick={() => navigate(item.routePath)}>
        {item.routeLabel}
      </button>
    </section>
  );
}

function DetailField({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 14, padding: 12 }}>
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.4, color: "#64748b", fontWeight: 700 }}>{label}</div>
      <div style={{ marginTop: 6, color: "#0f172a", fontWeight: 600 }}>{value || "-"}</div>
    </div>
  );
}

function buildItemKey(item: OperationsQueueItem | null | undefined) {
  if (!item) {
    return "";
  }
  return `${item.category}:${item.entityId ?? "na"}:${item.reference ?? "na"}`;
}

function labelForCategory(category: string) {
  return CATEGORY_LABELS[category] || category.replaceAll("_", " ");
}

function formatDate(value: string | null) {
  if (!value) {
    return "-";
  }
  return new Date(value).toLocaleDateString();
}