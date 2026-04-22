import { useEffect, useState } from "react";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import '../table.css';
import { ImStatsBars } from "react-icons/im";
import { FaHistory, FaUser, FaCheckCircle, FaPlus, FaEdit, FaTrash, FaEye, FaTimesCircle } from "react-icons/fa";
import useAuditTrail from "../../../hooks/transactions/useAuditTrail";
import type { AuditTrailEventRow } from "../../../hooks/transactions/useAuditTrail";

// ================= MAIN =================
export default function AuditTrail() {
  const { events, loading, error, pageState, fetchAuditEvents } = useAuditTrail();
  const [filterModule, setFilterModule] = useState<string>("");
  const [filterAction, setFilterAction] = useState<string>("");
  const [filterUser, setFilterUser] = useState<string>("");
  const [filterEntityType, setFilterEntityType] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedEvent, setSelectedEvent] = useState<AuditTrailEventRow | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchAuditEvents({
        q: searchTerm,
        action: filterAction,
        module: filterModule,
        username: filterUser,
        entityType: filterEntityType,
        fromDate,
        toDate,
        size: 250,
      }).catch(() => undefined);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchTerm, filterAction, filterModule, filterUser, filterEntityType, fromDate, toDate]);

  useEffect(() => {
    if (!selectedEvent && events.length > 0) {
      setSelectedEvent(events[0]);
    }
    if (selectedEvent && !events.some((event) => event.id === selectedEvent.id)) {
      setSelectedEvent(events[0] ?? null);
    }
  }, [events, selectedEvent]);

  const modules = Array.from(new Set(events.map((event) => event.moduleName).filter(isDefinedString))).sort();
  const actions = Array.from(new Set(events.map((event) => event.action).filter(isDefinedString))).sort();
  const users = Array.from(new Set(events.map((event) => event.username).filter(isDefinedString))).sort();
  const entityTypes = Array.from(new Set(events.map((event) => event.entityType).filter(isDefinedString))).sort();

  return (
    <div style={{ position: 'relative' }}>
      <Data
        events={events}
        loading={loading}
        error={error}
        totalElements={pageState?.totalElements ?? events.length}
        filterModule={filterModule}
        setFilterModule={setFilterModule}
        filterAction={filterAction}
        setFilterAction={setFilterAction}
        filterUser={filterUser}
        setFilterUser={setFilterUser}
        filterEntityType={filterEntityType}
        setFilterEntityType={setFilterEntityType}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        fromDate={fromDate}
        setFromDate={setFromDate}
        toDate={toDate}
        setToDate={setToDate}
        modules={modules}
        actions={actions}
        users={users}
        entityTypes={entityTypes}
        selectedEvent={selectedEvent}
        setSelectedEvent={setSelectedEvent}
      />
    </div>
  );
}

function isDefinedString(value: string | null | undefined): value is string {
  return typeof value === "string" && value.length > 0;
}

interface DataProps {
  events: AuditTrailEventRow[];
  loading: boolean;
  error: string | null;
  totalElements: number;
  filterModule: string;
  setFilterModule: (value: string) => void;
  filterAction: string;
  setFilterAction: (value: string) => void;
  filterUser: string;
  setFilterUser: (value: string) => void;
  filterEntityType: string;
  setFilterEntityType: (value: string) => void;
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  fromDate: string;
  setFromDate: (value: string) => void;
  toDate: string;
  setToDate: (value: string) => void;
  modules: string[];
  actions: string[];
  users: string[];
  entityTypes: string[];
  selectedEvent: AuditTrailEventRow | null;
  setSelectedEvent: (value: AuditTrailEventRow | null) => void;
}

function Data({
  events,
  loading,
  error,
  totalElements,
  filterModule,
  setFilterModule,
  filterAction,
  setFilterAction,
  filterUser,
  setFilterUser,
  filterEntityType,
  setFilterEntityType,
  searchTerm,
  setSearchTerm,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  modules,
  actions,
  users,
  entityTypes,
  selectedEvent,
  setSelectedEvent,
}: DataProps) {
  const [sortField, setSortField] = useState<keyof AuditTrailEventRow>("occurredAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const handleSortClick = (field: keyof AuditTrailEventRow) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof AuditTrailEventRow }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? (
      <FaArrowUpLong style={{ marginLeft: 5 }} />
    ) : (
      <FaArrowDownLong style={{ marginLeft: 5 }} />
    );
  };

  const sortedLogs = [...events].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    return 0;
  });

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getActionIcon = (action: string) => {
    switch(action) {
      case "CREATE": return <FaPlus style={{ color: '#3b82f6' }} />;
      case "UPDATE": return <FaEdit style={{ color: '#f59e0b' }} />;
      case "DELETE": return <FaTrash style={{ color: '#ef4444' }} />;
      case "SUBMIT": return <FaArrowUpLong style={{ color: '#8b5cf6' }} />;
      case "APPROVE": return <FaCheckCircle style={{ color: '#10b981' }} />;
      case "REJECT": return <FaTimesCircle style={{ color: '#ef4444' }} />;
      case "PUBLISH": return <FaCheckCircle style={{ color: '#10b981' }} />;
      case "POST": return <FaCheckCircle style={{ color: '#10b981' }} />;
      case "RECONCILE": return <FaCheckCircle style={{ color: '#10b981' }} />;
      case "VIEW": return <FaEye style={{ color: '#64748b' }} />;
      case "LOGIN": return <FaUser style={{ color: '#10b981' }} />;
      case "LOGOUT": return <FaUser style={{ color: '#ef4444' }} />;
      case "CALCULATE": return <FaHistory style={{ color: '#8b5cf6' }} />;
      default: return <FaHistory style={{ color: '#64748b' }} />;
    }
  };

  const getActionColor = (action: string): string => {
    switch(action) {
      case "CREATE": return '#dbeafe';
      case "UPDATE": return '#fef3c7';
      case "DELETE": return '#fee2e2';
      case "SUBMIT": return '#e0e7ff';
      case "APPROVE": return '#d1fae5';
      case "REJECT": return '#fee2e2';
      case "PUBLISH": return '#d1fae5';
      case "POST": return '#d1fae5';
      default: return '#f1f5f9';
    }
  };

  const createCount = events.filter((event) => event.action === "CREATE").length;
  const approveCount = events.filter((event) => event.action === "APPROVE").length;
  const rejectCount = events.filter((event) => event.action === "REJECT").length;
  const updateCount = events.filter((event) => event.action === "UPDATE").length;

  const detailBefore = prettyPrintJson(selectedEvent?.beforeState);
  const detailAfter = prettyPrintJson(selectedEvent?.afterState);

  return (
    <div className="table-container">
      {/* Header */}
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Audit Trail</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: '15px' }} />
            <span>{totalElements} Events</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <div className="table-search">
            <input type="text" placeholder="Search audit trail..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px', flexWrap: 'wrap', alignItems: 'center' }}>
        <select className="select dbColor" value={filterModule} onChange={(e) => setFilterModule(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m} value={m}>{m}</option>)}
        </select>

        <select className="select dbColor" value={filterAction} onChange={(e) => setFilterAction(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="">All Actions</option>
          {actions.map(a => <option key={a} value={a}>{a}</option>)}
        </select>

        <select className="select dbColor" value={filterUser} onChange={(e) => setFilterUser(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="">All Users</option>
          {users.map(u => <option key={u} value={u}>{u}</option>)}
        </select>

        <select className="select dbColor" value={filterEntityType} onChange={(e) => setFilterEntityType(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="">All Entities</option>
          {entityTypes.map(entityType => <option key={entityType} value={entityType}>{entityType}</option>)}
        </select>

        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
          style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
          style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '15px', marginBottom: '20px', padding: '0 5px' }}>
        <div style={{ backgroundColor: '#dbeafe', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: '#1e40af', marginBottom: '4px' }}>Creates</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e40af' }}>{createCount}</div>
        </div>
        <div style={{ backgroundColor: '#d1fae5', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: '#065f46', marginBottom: '4px' }}>Approves</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#065f46' }}>{approveCount}</div>
        </div>
        <div style={{ backgroundColor: '#fee2e2', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: '#991b1b', marginBottom: '4px' }}>Rejects</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#991b1b' }}>{rejectCount}</div>
        </div>
        <div style={{ backgroundColor: '#fef3c7', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: '#92400e', marginBottom: '4px' }}>Updates</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#92400e' }}>{updateCount}</div>
        </div>
      </div>

      {/* Maker-Checker Compliance Check */}
      <div style={{
        marginBottom: '20px', padding: '15px', borderRadius: '8px',
        backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaCheckCircle style={{ color: '#10b981', fontSize: '18px' }} />
          <span style={{ fontWeight: 600, color: '#166534' }}>Maker-Checker Compliance</span>
        </div>
        <div style={{ fontSize: '13px', color: '#166534', marginTop: '8px' }}>
          Review approval rows below and open details to compare before and after states across create, approve, reject, post, reverse, publish, and login actions.
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: '15px', padding: '12px 14px', borderRadius: '8px', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' }}>
          {error}
        </div>
      )}

      {/* Audit Table */}
      <table className="table">
        <thead>
          <tr className="th-row">
            <th onClick={() => handleSortClick("occurredAt")} className="round-top-left-corner">Timestamp <SortIcon field="occurredAt" /></th>
            <th onClick={() => handleSortClick("username")}>User <SortIcon field="username" /></th>
            <th onClick={() => handleSortClick("action")}>Action <SortIcon field="action" /></th>
            <th onClick={() => handleSortClick("moduleName")}>Module <SortIcon field="moduleName" /></th>
            <th onClick={() => handleSortClick("entityName")}>Entity <SortIcon field="entityName" /></th>
            <th onClick={() => handleSortClick("details")}>Details <SortIcon field="details" /></th>
            <th className="round-top-right-corner">Source</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={7} className="no-results">Loading audit trail...</td></tr>
          )}
          {!loading && sortedLogs.map((row) => (
            <tr key={row.id} className="td-row" onClick={() => setSelectedEvent(row)} style={{ cursor: 'pointer', backgroundColor: selectedEvent?.id === row.id ? '#f8fafc' : undefined }}>
              <td style={{ fontSize: '12px' }}>{formatDateTime(row.occurredAt)}</td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <FaUser style={{ color: '#64748b', fontSize: '12px' }} />
                  <div>
                    <div style={{ fontWeight: 500 }}>{row.username || 'System'}</div>
                    <div style={{ fontSize: '10px', color: '#64748b' }}>{row.userRole || 'System'}</div>
                  </div>
                </div>
              </td>
              <td>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                  padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 500,
                  backgroundColor: getActionColor(row.action)
                }}>
                  {getActionIcon(row.action)}
                  {row.action}
                </span>
              </td>
              <td>{row.moduleName}</td>
              <td>
                <div>
                  <div style={{ fontWeight: 500 }}>{row.entityName || row.entityReference || row.entityId || 'Record'}</div>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>{row.entityType}{row.entityId ? `: ${row.entityId}` : ''}</div>
                </div>
              </td>
              <td>{row.details || 'Operational event recorded'}</td>
              <td>
                <div style={{ fontSize: '11px', color: '#475569' }}>{row.requestMethod || 'POST'}</div>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>{row.ipAddress || row.sourcePath || '—'}</div>
              </td>
            </tr>
          ))}
          {!loading && sortedLogs.length === 0 && (
            <tr><td colSpan={7} className="no-results">No audit logs found</td></tr>
          )}
        </tbody>
      </table>

      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', backgroundColor: '#ffffff' }}>
          <h3 style={{ margin: '0 0 12px', color: '#0f172a' }}>Event Details</h3>
          {!selectedEvent && <div style={{ color: '#64748b', fontSize: '13px' }}>Select an audit row to inspect metadata and value changes.</div>}
          {selectedEvent && (
            <div style={{ display: 'grid', gap: '10px', fontSize: '13px' }}>
              <DetailRow label="Action" value={selectedEvent.action} />
              <DetailRow label="Module" value={selectedEvent.moduleName} />
              <DetailRow label="Entity" value={`${selectedEvent.entityType}${selectedEvent.entityId ? ` #${selectedEvent.entityId}` : ''}`} />
              <DetailRow label="Reference" value={selectedEvent.entityReference || '—'} />
              <DetailRow label="User" value={selectedEvent.username || 'System'} />
              <DetailRow label="Role" value={selectedEvent.userRole || 'System'} />
              <DetailRow label="Timestamp" value={formatDateTime(selectedEvent.occurredAt)} />
              <DetailRow label="IP Address" value={selectedEvent.ipAddress || '—'} />
              <DetailRow label="Endpoint" value={selectedEvent.sourcePath || '—'} />
              <DetailRow label="Details" value={selectedEvent.details || 'Operational event recorded'} />
            </div>
          )}
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', backgroundColor: '#ffffff' }}>
          <h3 style={{ margin: '0 0 12px', color: '#0f172a' }}>Before</h3>
          <JsonPanel value={detailBefore} emptyLabel="No before-state captured for this event." />
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', backgroundColor: '#ffffff' }}>
          <h3 style={{ margin: '0 0 12px', color: '#0f172a' }}>After</h3>
          <JsonPanel value={detailAfter} emptyLabel="No after-state captured for this event." />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '10px' }}>
      <div style={{ color: '#64748b' }}>{label}</div>
      <div style={{ color: '#0f172a', fontWeight: 500, wordBreak: 'break-word' }}>{value}</div>
    </div>
  );
}

function JsonPanel({ value, emptyLabel }: { value: string | null; emptyLabel: string }) {
  if (!value) {
    return <div style={{ color: '#64748b', fontSize: '13px' }}>{emptyLabel}</div>;
  }

  return (
    <pre style={{
      margin: 0,
      padding: '14px',
      maxHeight: '340px',
      overflow: 'auto',
      fontSize: '12px',
      lineHeight: 1.45,
      backgroundColor: '#f8fafc',
      borderRadius: '8px',
      border: '1px solid #e2e8f0',
      color: '#0f172a',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
    }}>{value}</pre>
  );
}

function prettyPrintJson(value?: string | null) {
  if (!value) {
    return null;
  }

  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}