import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong, FaPlus, FaPenToSquare } from "react-icons/fa6";
import { FaCheckCircle, FaEye } from "react-icons/fa";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import { useSearchParams } from "react-router-dom";
import "../table.css";
import "./trade_orders_settlement.css";
import useFunds from "../../../hooks/funds/useFunds";
import useInvestmentInstruments from "../../../hooks/transactions/useInvestmentInstruments";
import useTradeOrders, {
  type SaveTradeOrderDTO,
  type SaveTradeOrderExecutionDTO,
  type TradeSettlement,
  type TradeSettlementEvent,
  type TradeOrder,
  type TradeOrderExecution,
  type TradeOrderExecutionPortfolioImpact,
  type TradeOrderSide,
  type TradeOrderStatus,
} from "../../../hooks/transactions/useTradeOrders";

export type SettlementWorkflowAction = "update" | "issue" | "acknowledge" | "confirm" | "fail" | "settle" | "reconcile" | "reopen";

const defaultSettlementActionForm = {
  counterpartyName: "",
  counterpartyAccount: "",
  counterpartyContact: "",
  custodianName: "",
  custodianAccount: "",
  settlementInstructionReference: "",
  expectedSettlementDate: "",
  settlementAmount: "",
  notes: "",
  confirmationReference: "",
  reason: "",
  resolutionNote: "",
  actualSettlementDate: new Date().toISOString().slice(0, 10),
  comment: "",
};

const defaultOrderForm = {
  fundId: "",
  instrumentId: "",
  side: "BUY" as TradeOrderSide,
  orderQuantity: "",
  limitPrice: "",
  tradeDate: new Date().toISOString().slice(0, 10),
  settlementDate: "",
  brokerName: "",
  brokerAccount: "",
  brokerContact: "",
  requiredApprovalLevel: "1",
  notes: "",
};

const defaultExecutionForm = {
  tradeDate: new Date().toISOString().slice(0, 10),
  settlementDate: "",
  executedQuantity: "",
  executedPrice: "",
  feesAmount: "0",
  brokerName: "",
  brokerReference: "",
  notes: "",
};

export default function TradeOrdersForm() {
  const [searchParams] = useSearchParams();
  const { funds, fetchFunds } = useFunds();
  const { instruments, fetchInstruments } = useInvestmentInstruments();
  const {
    tradeOrders,
    executions,
    settlements,
    settlementAudit,
    portfolioImpacts,
    loading,
    error,
    fetchTradeOrders,
    getTradeOrder,
    saveTradeOrder,
    submitTradeOrderForApproval,
    approveTradeOrder,
    rejectTradeOrder,
    cancelTradeOrder,
    fetchExecutions,
    fetchSettlements,
    fetchSettlementAudit,
    fetchPortfolioImpact,
    recordExecution,
    updateSettlementInstruction,
    issueSettlementInstruction,
    acknowledgeSettlementInstruction,
    confirmCustodianSettlement,
    failSettlement,
    settleTradeSettlement,
    reconcileTradeSettlement,
    reopenTradeSettlement,
  } = useTradeOrders();
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [executionOpen, setExecutionOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<TradeOrder | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<TradeOrder | null>(null);
  const [selectedSettlementId, setSelectedSettlementId] = useState<number | null>(null);
  const [settlementActionOpen, setSettlementActionOpen] = useState(false);
  const [settlementAction, setSettlementAction] = useState<SettlementWorkflowAction>("update");
  const [activeSettlement, setActiveSettlement] = useState<TradeSettlement | null>(null);
  const focusOrderReference = searchParams.get("orderReference");
  const focusSettlementId = searchParams.get("settlementId");

  useEffect(() => {
    void Promise.allSettled([fetchFunds(), fetchInstruments(), fetchTradeOrders()]);
  }, []);

  useEffect(() => {
    if (!focusOrderReference || detailOpen) {
      return;
    }
    const match = tradeOrders.find((row) => row.orderReference === focusOrderReference);
    if (!match) {
      return;
    }
    void handleOpenDetail(match);
  }, [detailOpen, focusOrderReference, tradeOrders]);

  useEffect(() => {
    if (!focusSettlementId || !selectedOrder) {
      return;
    }
    const settlementId = Number(focusSettlementId);
    const availableSettlements = settlements[selectedOrder.id] || [];
    if (!availableSettlements.some((item) => item.id === settlementId)) {
      return;
    }
    setSelectedSettlementId(settlementId);
    void fetchSettlementAudit(settlementId);
  }, [focusSettlementId, selectedOrder, settlements]);

  const handleOpenCreate = () => {
    setEditingOrder(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (order: TradeOrder) => {
    setEditingOrder(order);
    setFormOpen(true);
  };

  const handleOpenDetail = async (order: TradeOrder) => {
    const detail = await getTradeOrder(order.id);
    setSelectedOrder(detail);
    setSelectedSettlementId(null);
    await Promise.all([fetchExecutions(order.id), fetchPortfolioImpact(order.id), fetchSettlements(order.id)]);
    setDetailOpen(true);
  };

  const handleOpenExecution = async (order: TradeOrder) => {
    const detail = await getTradeOrder(order.id);
    setSelectedOrder(detail);
    await Promise.all([fetchExecutions(order.id), fetchPortfolioImpact(order.id), fetchSettlements(order.id)]);
    setExecutionOpen(true);
  };

  const handleWorkflowAction = async (order: TradeOrder, action: "submit" | "approve" | "reject" | "cancel") => {
    const comment = window.prompt(`${action === "submit" ? "Submission" : `${action.charAt(0).toUpperCase()}${action.slice(1)}`} comment (optional):`) ?? undefined;
    if (action === "submit") await submitTradeOrderForApproval(order.id, comment || undefined);
    if (action === "approve") await approveTradeOrder(order.id, comment || undefined);
    if (action === "reject") await rejectTradeOrder(order.id, comment || undefined);
    if (action === "cancel") await cancelTradeOrder(order.id, comment || undefined);
    if (selectedOrder?.id === order.id) {
      setSelectedOrder(await getTradeOrder(order.id));
      await Promise.all([fetchExecutions(order.id), fetchPortfolioImpact(order.id), fetchSettlements(order.id)]);
    }
  };

  const refreshSelectedOrderContext = async (tradeOrderId: number) => {
    const detail = await getTradeOrder(tradeOrderId);
    setSelectedOrder(detail);
    await Promise.all([fetchExecutions(tradeOrderId), fetchPortfolioImpact(tradeOrderId), fetchSettlements(tradeOrderId)]);
  };

  const handleSaveOrder = async (payload: SaveTradeOrderDTO) => {
    const saved = await saveTradeOrder(payload);
    setFormOpen(false);
    setEditingOrder(null);
    return saved;
  };

  const handleSaveExecution = async (tradeOrderId: number, payload: SaveTradeOrderExecutionDTO) => {
    const saved = await recordExecution(tradeOrderId, payload);
    await refreshSelectedOrderContext(tradeOrderId);
    setExecutionOpen(false);
    return saved;
  };

  const handleViewSettlementAudit = async (settlementId: number) => {
    setSelectedSettlementId(settlementId);
    await fetchSettlementAudit(settlementId);
  };

  const handleOpenSettlementAction = (settlement: TradeSettlement, action: SettlementWorkflowAction) => {
    setActiveSettlement(settlement);
    setSettlementAction(action);
    setSettlementActionOpen(true);
  };

  const handleSubmitSettlementAction = async (action: SettlementWorkflowAction, settlement: TradeSettlement, payload: typeof defaultSettlementActionForm) => {
    const tradeOrderId = selectedOrder?.id;
    if (!tradeOrderId) return;

    if (action === "update") {
      await updateSettlementInstruction(settlement.id, tradeOrderId, {
        counterpartyName: payload.counterpartyName || undefined,
        counterpartyAccount: payload.counterpartyAccount || undefined,
        counterpartyContact: payload.counterpartyContact || undefined,
        custodianName: payload.custodianName || undefined,
        custodianAccount: payload.custodianAccount || undefined,
        settlementInstructionReference: payload.settlementInstructionReference || undefined,
        expectedSettlementDate: payload.expectedSettlementDate || undefined,
        settlementAmount: payload.settlementAmount ? Number(payload.settlementAmount) : undefined,
        notes: payload.notes || undefined,
        comment: payload.comment || undefined,
      });
    }
    if (action === "issue") {
      await issueSettlementInstruction(settlement.id, tradeOrderId, { comment: payload.comment || undefined });
    }
    if (action === "acknowledge") {
      await acknowledgeSettlementInstruction(settlement.id, tradeOrderId, { comment: payload.comment || undefined });
    }
    if (action === "confirm") {
      await confirmCustodianSettlement(settlement.id, tradeOrderId, {
        confirmationReference: payload.confirmationReference || undefined,
        comment: payload.comment || undefined,
      });
    }
    if (action === "fail") {
      await failSettlement(settlement.id, tradeOrderId, {
        reason: payload.reason,
        resolutionNote: payload.resolutionNote || undefined,
        comment: payload.comment || undefined,
      });
    }
    if (action === "settle") {
      await settleTradeSettlement(settlement.id, tradeOrderId, {
        actualSettlementDate: payload.actualSettlementDate || undefined,
        settlementAmount: payload.settlementAmount ? Number(payload.settlementAmount) : undefined,
        comment: payload.comment || undefined,
      });
    }
    if (action === "reconcile") {
      await reconcileTradeSettlement(settlement.id, tradeOrderId, { comment: payload.comment || undefined });
    }
    if (action === "reopen") {
      await reopenTradeSettlement(settlement.id, tradeOrderId, { comment: payload.comment || undefined });
    }

    await refreshSelectedOrderContext(tradeOrderId);
    if (selectedSettlementId === settlement.id) {
      await fetchSettlementAudit(settlement.id);
    }
    setSettlementActionOpen(false);
    setActiveSettlement(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <TradeOrdersTable
        rows={tradeOrders}
        loading={loading}
        error={error}
        onCreate={handleOpenCreate}
        onEdit={handleOpenEdit}
        onView={handleOpenDetail}
        onExecute={handleOpenExecution}
        onSubmit={(order) => void handleWorkflowAction(order, "submit")}
        onApprove={(order) => void handleWorkflowAction(order, "approve")}
        onReject={(order) => void handleWorkflowAction(order, "reject")}
        onCancel={(order) => void handleWorkflowAction(order, "cancel")}
      />
      <TradeOrderModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditingOrder(null); }}
        editingOrder={editingOrder}
        funds={funds}
        instruments={instruments.filter((instrument) => instrument.isActive)}
        onSave={handleSaveOrder}
      />
      <DealTicketModal
        open={executionOpen}
        onClose={() => setExecutionOpen(false)}
        order={selectedOrder}
        onSave={handleSaveExecution}
      />
      <TradeOrderDetailModal
        open={detailOpen}
        onClose={() => { setDetailOpen(false); setSelectedSettlementId(null); }}
        order={selectedOrder}
        executions={selectedOrder ? executions[selectedOrder.id] || [] : []}
        settlements={selectedOrder ? settlements[selectedOrder.id] || [] : []}
        settlementAudit={selectedSettlementId ? settlementAudit[selectedSettlementId] || [] : []}
        selectedSettlementId={selectedSettlementId}
        portfolioImpacts={selectedOrder ? portfolioImpacts[selectedOrder.id] || [] : []}
        onSettlementAction={handleOpenSettlementAction}
        onViewSettlementAudit={(settlementId) => void handleViewSettlementAudit(settlementId)}
      />
      <SettlementWorkflowModal
        open={settlementActionOpen}
        onClose={() => { setSettlementActionOpen(false); setActiveSettlement(null); }}
        action={settlementAction}
        settlement={activeSettlement}
        onSubmit={handleSubmitSettlementAction}
      />
    </div>
  );
}

function TradeOrdersTable({
  rows,
  loading,
  error,
  onCreate,
  onEdit,
  onView,
  onExecute,
  onSubmit,
  onApprove,
  onReject,
  onCancel,
}: {
  rows: TradeOrder[];
  loading: boolean;
  error: string | null;
  onCreate: () => void;
  onEdit: (order: TradeOrder) => void;
  onView: (order: TradeOrder) => void;
  onExecute: (order: TradeOrder) => void;
  onSubmit: (order: TradeOrder) => void;
  onApprove: (order: TradeOrder) => void;
  onReject: (order: TradeOrder) => void;
  onCancel: (order: TradeOrder) => void;
}) {
  const [sortField, setSortField] = useState<keyof TradeOrder | "fundName" | "instrumentCode">("orderReference");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TradeOrderStatus>("all");
  const [sideFilter, setSideFilter] = useState<"all" | TradeOrderSide>("all");
  const [settlementFilter, setSettlementFilter] = useState<"all" | "pending" | "overdue" | "settled">("all");

  const filteredRows = useMemo(() => rows.filter((row) => {
    const haystack = [
      row.orderReference,
      row.fund?.fundName || "",
      row.instrument?.instrumentCode || "",
      row.instrument?.instrumentName || "",
      row.side,
      row.orderStatus,
      row.approvalStatus || "",
      row.brokerName || "",
    ].join(" ").toLowerCase();
    const matchesSearch = haystack.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || row.orderStatus === statusFilter;
    const matchesSide = sideFilter === "all" || row.side === sideFilter;
    const settlementStatus = row.settlementStatus || "NOT_EXECUTED";
    const settlementDate = row.settlementDate || null;
    const today = new Date().toISOString().slice(0, 10);
    const matchesSettlement = settlementFilter === "all"
      || (settlementFilter === "settled" && settlementStatus === "SETTLED")
      || (settlementFilter === "pending" && ["UNSETTLED", "PARTIALLY_SETTLED"].includes(settlementStatus) && (!!settlementDate ? settlementDate >= today : true))
      || (settlementFilter === "overdue" && ["UNSETTLED", "PARTIALLY_SETTLED"].includes(settlementStatus) && !!settlementDate && settlementDate < today);
    return matchesSearch && matchesStatus && matchesSide && matchesSettlement;
  }), [rows, searchTerm, statusFilter, sideFilter, settlementFilter]);

  const sortedRows = useMemo(() => [...filteredRows].sort((left, right) => {
    const leftValue = sortField === "fundName" ? left.fund?.fundName || "" : sortField === "instrumentCode" ? left.instrument?.instrumentCode || "" : left[sortField];
    const rightValue = sortField === "fundName" ? right.fund?.fundName || "" : sortField === "instrumentCode" ? right.instrument?.instrumentCode || "" : right[sortField];
    const leftNumber = Number(leftValue);
    const rightNumber = Number(rightValue);
    if (!Number.isNaN(leftNumber) && !Number.isNaN(rightNumber) && String(leftValue ?? "").trim() !== "" && String(rightValue ?? "").trim() !== "") {
      return sortDirection === "asc" ? leftNumber - rightNumber : rightNumber - leftNumber;
    }
    return sortDirection === "asc" ? String(leftValue ?? "").localeCompare(String(rightValue ?? "")) : String(rightValue ?? "").localeCompare(String(leftValue ?? ""));
  }), [filteredRows, sortField, sortDirection]);

  const SortIcon = ({ field }: { field: keyof TradeOrder | "fundName" | "instrumentCode" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const toggleSort = (field: keyof TradeOrder | "fundName" | "instrumentCode") => {
    if (sortField === field) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
      return;
    }
    setSortField(field);
    setSortDirection("asc");
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Trade Orders</span>
          <span className="gradient-line"></span>
          <span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filteredRows.length} of {rows.length} Orders</span></span>
        </h2>
        <div className="top-sub-container-right" style={{ gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={onCreate} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />New Order</button>
          <div className="table-search"><input type="text" placeholder="Search trade orders..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <select className="select dbColor" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | TradeOrderStatus)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="PARTIALLY_FILLED">Partially Filled</option>
          <option value="FILLED">Filled</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <select className="select dbColor" value={sideFilter} onChange={(event) => setSideFilter(event.target.value as "all" | TradeOrderSide)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Sides</option>
          <option value="BUY">Buy</option>
          <option value="SELL">Sell</option>
        </select>
        <select className="select dbColor" value={settlementFilter} onChange={(event) => setSettlementFilter(event.target.value as "all" | "pending" | "overdue" | "settled")} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Settlements</option>
          <option value="pending">Pending Settlement</option>
          <option value="overdue">Overdue Settlement</option>
          <option value="settled">Fully Settled</option>
        </select>
      </div>

      {error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{error}</div>}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("orderReference")}>Order Ref <SortIcon field="orderReference" /></th>
            <th onClick={() => toggleSort("fundName")}>Fund <SortIcon field="fundName" /></th>
            <th onClick={() => toggleSort("instrumentCode")}>Instrument <SortIcon field="instrumentCode" /></th>
            <th onClick={() => toggleSort("side")}>Side <SortIcon field="side" /></th>
            <th onClick={() => toggleSort("orderStatus")}>Status <SortIcon field="orderStatus" /></th>
            <th>Approval</th>
            <th onClick={() => toggleSort("orderQuantity")}>Order Qty <SortIcon field="orderQuantity" /></th>
            <th onClick={() => toggleSort("filledQuantity")}>Filled Qty <SortIcon field="filledQuantity" /></th>
            <th>Settlement</th>
            <th>Broker</th>
            <th>Trade / Settle</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.orderReference}</strong></td>
              <td>{row.fund?.fundName || "-"}</td>
              <td><div style={{ fontWeight: 700 }}>{row.instrument?.instrumentCode || "-"}</div><div style={{ fontSize: "12px", color: "#64748b" }}>{row.instrument?.instrumentName || "-"}</div></td>
              <td><span className={row.side === "BUY" ? "is-active" : "is-pending"}>{row.side}</span></td>
              <td><StatusChip value={row.orderStatus} /></td>
              <td><div style={{ fontSize: "12px", fontWeight: 700 }}>{row.approvalStatus || "-"}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{row.approvedLevel}/{row.requiredApprovalLevel} levels</div></td>
              <td style={{ textAlign: "right" }}>{formatNumber(row.orderQuantity, 4)}</td>
              <td style={{ textAlign: "right" }}>{formatNumber(row.filledQuantity, 4)}<div style={{ fontSize: "11px", color: "#64748b" }}>{formatNumber(row.remainingQuantity || Math.max(row.orderQuantity - row.filledQuantity, 0), 4)} open</div></td>
              <td><StatusChip value={formatSettlementStatus(row.settlementStatus || "NOT_EXECUTED")} /><div style={{ fontSize: "11px", color: "#64748b" }}>{row.settledExecutionCount || 0}/{row.executionCount || 0} settled</div></td>
              <td>{row.brokerName || "-"}</td>
              <td><div>{formatDate(row.tradeDate)}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{formatDate(row.settlementDate)}</div></td>
              <td><div className="actions-column"><span className="action-button" title="View" onClick={() => onView(row)} style={{ cursor: "pointer", color: "#0f766e" }}><FaEye /></span>{(row.orderStatus === "DRAFT" || row.orderStatus === "REJECTED") && <span className="action-button" title="Edit" onClick={() => onEdit(row)} style={{ cursor: "pointer", color: "#2563eb" }}><FaPenToSquare /></span>}{row.orderStatus === "DRAFT" && <span className="action-button" title="Submit" onClick={() => onSubmit(row)} style={{ cursor: "pointer", color: "#7c3aed" }}><FaCheckCircle /></span>}{row.orderStatus === "PENDING_APPROVAL" && <span className="action-button" title="Approve" onClick={() => onApprove(row)} style={{ cursor: "pointer", color: "#16a34a" }}><FaCheckCircle /></span>}{row.orderStatus === "PENDING_APPROVAL" && <span className="action-button" title="Reject" onClick={() => onReject(row)} style={{ cursor: "pointer", color: "#dc2626" }}><RiDeleteBin5Line /></span>}{(row.orderStatus === "APPROVED" || row.orderStatus === "PARTIALLY_FILLED") && <span className="action-button" title="Execute" onClick={() => onExecute(row)} style={{ cursor: "pointer", color: "#0f766e" }}><FaPlus /></span>}{!["FILLED", "CANCELLED"].includes(row.orderStatus) && <span className="action-button" title="Cancel" onClick={() => onCancel(row)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>}</div></td>
            </tr>
          ))}
          {sortedRows.length === 0 && <tr><td colSpan={12} className="no-results">{loading ? "Loading..." : "No trade orders found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function TradeOrderModal({ open, onClose, editingOrder, funds, instruments, onSave }: { open: boolean; onClose: () => void; editingOrder: TradeOrder | null; funds: Array<{ id: number; fundName: string; fundCode: string }>; instruments: Array<{ id: number; instrumentCode: string; instrumentName: string; assetClass: string }>; onSave: (payload: SaveTradeOrderDTO) => Promise<TradeOrder>; }) {
  const [formData, setFormData] = useState(defaultOrderForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingOrder) {
      setFormData({ fundId: String(editingOrder.fund?.id || ""), instrumentId: String(editingOrder.instrument?.id || ""), side: editingOrder.side, orderQuantity: String(editingOrder.orderQuantity), limitPrice: editingOrder.limitPrice == null ? "" : String(editingOrder.limitPrice), tradeDate: editingOrder.tradeDate || new Date().toISOString().slice(0, 10), settlementDate: editingOrder.settlementDate || "", brokerName: editingOrder.brokerName || "", brokerAccount: editingOrder.brokerAccount || "", brokerContact: editingOrder.brokerContact || "", requiredApprovalLevel: String(editingOrder.requiredApprovalLevel || 1), notes: editingOrder.notes || "" });
      setErrors({});
      return;
    }
    setFormData(defaultOrderForm);
    setErrors({});
  }, [open, editingOrder]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async () => {
    const validationErrors: Record<string, string> = {};
    if (!formData.fundId) validationErrors.fundId = "Fund is required";
    if (!formData.instrumentId) validationErrors.instrumentId = "Instrument is required";
    if (!formData.orderQuantity || Number(formData.orderQuantity) <= 0) validationErrors.orderQuantity = "Order quantity must be greater than zero";
    if (formData.limitPrice && Number(formData.limitPrice) <= 0) validationErrors.limitPrice = "Limit price must be greater than zero";
    if (formData.tradeDate && formData.settlementDate && formData.settlementDate < formData.tradeDate) validationErrors.settlementDate = "Settlement date cannot be before trade date";
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setIsSubmitting(true);
    try {
      await onSave({ id: editingOrder?.id, fund: { id: Number(formData.fundId) }, instrument: { id: Number(formData.instrumentId) }, side: formData.side, orderQuantity: Number(formData.orderQuantity), limitPrice: formData.limitPrice ? Number(formData.limitPrice) : undefined, tradeDate: formData.tradeDate || undefined, settlementDate: formData.settlementDate || undefined, brokerName: formData.brokerName.trim() || undefined, brokerAccount: formData.brokerAccount.trim() || undefined, brokerContact: formData.brokerContact.trim() || undefined, requiredApprovalLevel: Number(formData.requiredApprovalLevel || 1), notes: formData.notes.trim() || undefined });
      onClose();
    } catch {
      setErrors({ submit: "Failed to save trade order" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return <section style={open ? showSectionStyle : hideSectionStyle}><form className="form" onSubmit={(event) => event.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingOrder ? "Edit Trade Order" : "New Trade Order"}</h3><div className="formRow"><label className="label">Fund *</label><select className="select dbColor" name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select Fund</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundCode} | {fund.fundName}</option>)}</select></div>{errors.fundId && <span className="error">{errors.fundId}</span>}<div className="formRow"><label className="label">Instrument *</label><select className="select dbColor" name="instrumentId" value={formData.instrumentId} onChange={handleChange}><option value="">Select Instrument</option>{instruments.map((instrument) => <option key={instrument.id} value={instrument.id}>{instrument.instrumentCode} | {instrument.instrumentName} | {instrument.assetClass}</option>)}</select></div>{errors.instrumentId && <span className="error">{errors.instrumentId}</span>}<div className="formRow"><label className="label">Side *</label><select className="select dbColor" name="side" value={formData.side} onChange={handleChange}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></div><div className="formRow"><label className="label">Order Quantity *</label><input className="input dbColor" name="orderQuantity" type="number" min="0" step="0.0001" value={formData.orderQuantity} onChange={handleChange} /></div>{errors.orderQuantity && <span className="error">{errors.orderQuantity}</span>}<div className="formRow"><label className="label">Limit Price</label><input className="input dbColor" name="limitPrice" type="number" min="0" step="0.0001" value={formData.limitPrice} onChange={handleChange} /></div>{errors.limitPrice && <span className="error">{errors.limitPrice}</span>}<div className="formRow"><label className="label">Trade Date</label><input className="input dbColor" name="tradeDate" type="date" value={formData.tradeDate} onChange={handleChange} /></div><div className="formRow"><label className="label">Settlement Date</label><input className="input dbColor" name="settlementDate" type="date" value={formData.settlementDate} onChange={handleChange} /></div>{errors.settlementDate && <span className="error">{errors.settlementDate}</span>}<div className="formRow"><label className="label">Broker Name</label><input className="input dbColor" name="brokerName" value={formData.brokerName} onChange={handleChange} /></div><div className="formRow"><label className="label">Broker Account</label><input className="input dbColor" name="brokerAccount" value={formData.brokerAccount} onChange={handleChange} /></div><div className="formRow"><label className="label">Broker Contact</label><input className="input dbColor" name="brokerContact" value={formData.brokerContact} onChange={handleChange} /></div><div className="formRow"><label className="label">Approval Levels</label><input className="input dbColor" name="requiredApprovalLevel" type="number" min="1" step="1" value={formData.requiredApprovalLevel} onChange={handleChange} /></div><div className="formRow"><label className="label">Notes</label><textarea className="input dbColor" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingOrder ? "Update Order" : "Save Order"}</button><button className="submit lColor1 cancel-button" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button></div></form><div onClick={onClose}><Overlay /></div></section>;
}

function DealTicketModal({ open, onClose, order, onSave }: { open: boolean; onClose: () => void; order: TradeOrder | null; onSave: (tradeOrderId: number, payload: SaveTradeOrderExecutionDTO) => Promise<TradeOrderExecution>; }) {
  const [formData, setFormData] = useState(defaultExecutionForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormData({ ...defaultExecutionForm, tradeDate: order?.tradeDate || defaultExecutionForm.tradeDate, settlementDate: order?.settlementDate || "", brokerName: order?.brokerName || "" });
    setErrors({});
  }, [open, order]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!order) return;
    const validationErrors: Record<string, string> = {};
    if (!formData.tradeDate) validationErrors.tradeDate = "Trade date is required";
    if (!formData.settlementDate) validationErrors.settlementDate = "Settlement date is required";
    if (!formData.executedQuantity || Number(formData.executedQuantity) <= 0) validationErrors.executedQuantity = "Executed quantity must be greater than zero";
    if (!formData.executedPrice || Number(formData.executedPrice) <= 0) validationErrors.executedPrice = "Executed price must be greater than zero";
    if (formData.settlementDate && formData.tradeDate && formData.settlementDate < formData.tradeDate) validationErrors.settlementDate = "Settlement date cannot be before trade date";
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }
    setIsSubmitting(true);
    try {
      await onSave(order.id, { tradeDate: formData.tradeDate, settlementDate: formData.settlementDate, executedQuantity: Number(formData.executedQuantity), executedPrice: Number(formData.executedPrice), feesAmount: formData.feesAmount ? Number(formData.feesAmount) : 0, brokerName: formData.brokerName.trim() || undefined, brokerReference: formData.brokerReference.trim() || undefined, notes: formData.notes.trim() || undefined });
      onClose();
    } catch {
      setErrors({ submit: "Failed to record deal ticket" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return <section style={open ? showSectionStyle : hideSectionStyle}><form className="form" onSubmit={(event) => event.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>Record Deal Ticket</h3><div style={{ marginBottom: "12px", fontSize: "13px", color: "#475569" }}>{order ? `${order.orderReference} | ${order.instrument?.instrumentCode || "-"}` : ""}</div><div className="formRow"><label className="label">Trade Date *</label><input className="input dbColor" name="tradeDate" type="date" value={formData.tradeDate} onChange={handleChange} /></div>{errors.tradeDate && <span className="error">{errors.tradeDate}</span>}<div className="formRow"><label className="label">Settlement Date *</label><input className="input dbColor" name="settlementDate" type="date" value={formData.settlementDate} onChange={handleChange} /></div>{errors.settlementDate && <span className="error">{errors.settlementDate}</span>}<div className="formRow"><label className="label">Executed Quantity *</label><input className="input dbColor" name="executedQuantity" type="number" min="0" step="0.0001" value={formData.executedQuantity} onChange={handleChange} /></div>{errors.executedQuantity && <span className="error">{errors.executedQuantity}</span>}<div className="formRow"><label className="label">Executed Price *</label><input className="input dbColor" name="executedPrice" type="number" min="0" step="0.0001" value={formData.executedPrice} onChange={handleChange} /></div>{errors.executedPrice && <span className="error">{errors.executedPrice}</span>}<div className="formRow"><label className="label">Fees</label><input className="input dbColor" name="feesAmount" type="number" min="0" step="0.0001" value={formData.feesAmount} onChange={handleChange} /></div><div className="formRow"><label className="label">Broker Name</label><input className="input dbColor" name="brokerName" value={formData.brokerName} onChange={handleChange} /></div><div className="formRow"><label className="label">Broker Ref</label><input className="input dbColor" name="brokerReference" value={formData.brokerReference} onChange={handleChange} /></div><div className="formRow"><label className="label">Notes</label><textarea className="input dbColor" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Deal Ticket"}</button><button className="submit lColor1 cancel-button" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button></div></form><div onClick={onClose}><Overlay /></div></section>;
}

function TradeOrderDetailModal({
  open,
  onClose,
  order,
  executions,
  settlements,
  settlementAudit,
  selectedSettlementId,
  portfolioImpacts,
  onSettlementAction,
  onViewSettlementAudit,
}: {
  open: boolean;
  onClose: () => void;
  order: TradeOrder | null;
  executions: TradeOrderExecution[];
  settlements: TradeSettlement[];
  settlementAudit: TradeSettlementEvent[];
  selectedSettlementId: number | null;
  portfolioImpacts: TradeOrderExecutionPortfolioImpact[];
  onSettlementAction: (settlement: TradeSettlement, action: SettlementWorkflowAction) => void;
  onViewSettlementAudit: (settlementId: number) => void;
}) {
  return <section style={open ? showSectionStyle : hideSectionStyle}><div className="form" style={{ maxWidth: "1280px", width: "96vw" }}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>Trade Order Detail</h3>{!order && <div>No trade order selected.</div>}{order && <><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", marginBottom: "20px" }}><DetailCard label="Order Ref" value={order.orderReference} /><DetailCard label="Fund" value={order.fund?.fundName || "-"} /><DetailCard label="Instrument" value={`${order.instrument?.instrumentCode || "-"} | ${order.instrument?.instrumentName || "-"}`} /><DetailCard label="Side" value={order.side} /><DetailCard label="Order Status" value={order.orderStatus} /><DetailCard label="Approval Status" value={order.approvalStatus || "-"} /><DetailCard label="Settlement Status" value={formatSettlementStatus(order.settlementStatus || "NOT_EXECUTED")} /><DetailCard label="Settlement Progress" value={`${order.settledExecutionCount || 0}/${order.executionCount || 0} settled`} /><DetailCard label="Failed Tickets" value={String(order.failedExecutionCount || 0)} /><DetailCard label="Recon Pending" value={String(order.reconciliationPendingCount || 0)} /><DetailCard label="Order Qty" value={formatNumber(order.orderQuantity, 4)} /><DetailCard label="Filled Qty" value={formatNumber(order.filledQuantity, 4)} /><DetailCard label="Average Exec Price" value={order.averageExecutedPrice == null ? "-" : formatNumber(order.averageExecutedPrice, 4)} /><DetailCard label="Broker" value={order.brokerName || "-"} /><DetailCard label="Trade Date" value={formatDate(order.tradeDate)} /><DetailCard label="Settlement Date" value={formatDate(order.settlementDate)} /></div><div style={{ marginBottom: "18px", fontSize: "13px", color: "#475569" }}>{order.notes || "No notes recorded."}</div><h4 style={{ marginBottom: "10px", color: "#1e293b" }}>Deal Tickets</h4><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Deal Ticket</th><th>Trade Date</th><th>Settlement Date</th><th>Broker</th><th style={{ textAlign: "right" }}>Qty</th><th style={{ textAlign: "right" }}>Price</th><th style={{ textAlign: "right" }}>Gross</th><th style={{ textAlign: "right" }}>Fees</th><th>Workflow</th><th className="round-top-right-corner" style={{ textAlign: "right" }}>Net</th></tr></thead><tbody>{executions.map((execution) => <tr key={execution.id} className="td-row"><td><strong>{execution.dealTicketNumber}</strong></td><td>{formatDate(execution.tradeDate)}</td><td>{formatDate(execution.settlementDate)}</td><td>{execution.brokerName || "-"}</td><td style={{ textAlign: "right" }}>{formatNumber(execution.executedQuantity, 4)}</td><td style={{ textAlign: "right" }}>{formatNumber(execution.executedPrice, 4)}</td><td style={{ textAlign: "right" }}>{formatNumber(execution.grossAmount || execution.executedQuantity * execution.executedPrice, 2)}</td><td style={{ textAlign: "right" }}>{formatNumber(execution.feesAmount, 2)}</td><td><StatusChip value={formatSettlementStatus(execution.settlementWorkflow?.settlementStatus || "PENDING_INSTRUCTION")} /></td><td style={{ textAlign: "right" }}>{formatNumber(execution.netAmount || 0, 2)}</td></tr>)}{executions.length === 0 && <tr><td colSpan={10} className="no-results">No deal tickets recorded</td></tr>}</tbody></table><h4 style={{ margin: "18px 0 10px", color: "#1e293b" }}>Settlement Register</h4><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Settlement Ref</th><th>Deal Ticket</th><th>Counterparty</th><th>Custodian</th><th>Instruction</th><th>Confirmation</th><th>Lifecycle</th><th>Expected / Actual</th><th style={{ textAlign: "right" }}>Amount</th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{settlements.map((settlement) => <tr key={settlement.id} className="td-row"><td><div style={{ fontWeight: 700 }}>{settlement.settlementReference}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{settlement.execution?.dealTicketNumber || "-"}</div></td><td>{settlement.execution?.dealTicketNumber || "-"}</td><td><div>{settlement.counterpartyName || "-"}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{settlement.counterpartyAccount || settlement.counterpartyContact || "No account/contact"}</div></td><td><div>{settlement.custodianName || "-"}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{settlement.custodianAccount || "No account"}</div></td><td><div><StatusChip value={settlement.instructionStatus} /></div><div style={{ fontSize: "11px", color: "#64748b" }}>{settlement.settlementInstructionReference || "No instruction ref"}</div></td><td><div><StatusChip value={settlement.confirmationStatus} /></div><div style={{ fontSize: "11px", color: "#64748b" }}>{settlement.custodianConfirmationReference || "No confirmation ref"}</div></td><td><StatusChip value={settlement.settlementStatus} /></td><td><div>{formatDate(settlement.expectedSettlementDate)}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{formatDate(settlement.actualSettlementDate)}</div></td><td style={{ textAlign: "right" }}>{formatNumber(settlement.settlementAmount, 2)}</td><td><div className="actions-column" style={{ gap: "8px", flexWrap: "wrap" }}><span className="action-button" title="Update Instruction" onClick={() => onSettlementAction(settlement, "update")} style={{ cursor: "pointer", color: "#2563eb" }}><FaPenToSquare /></span><span className="action-button" title="Issue Instruction" onClick={() => onSettlementAction(settlement, "issue")} style={{ cursor: "pointer", color: "#7c3aed" }}><FaCheckCircle /></span><span className="action-button" title="Acknowledge Instruction" onClick={() => onSettlementAction(settlement, "acknowledge")} style={{ cursor: "pointer", color: "#0f766e" }}><FaCheckCircle /></span><span className="action-button" title="Custodian Confirm" onClick={() => onSettlementAction(settlement, "confirm")} style={{ cursor: "pointer", color: "#16a34a" }}><FaCheckCircle /></span><span className="action-button" title="Fail Settlement" onClick={() => onSettlementAction(settlement, "fail")} style={{ cursor: "pointer", color: "#dc2626" }}><RiDeleteBin5Line /></span><span className="action-button" title="Mark Settled" onClick={() => onSettlementAction(settlement, "settle")} style={{ cursor: "pointer", color: "#0f766e" }}><FaPlus /></span><span className="action-button" title="Reconcile" onClick={() => onSettlementAction(settlement, "reconcile")} style={{ cursor: "pointer", color: "#16a34a" }}><ImStatsBars /></span><span className="action-button" title="Reopen" onClick={() => onSettlementAction(settlement, "reopen")} style={{ cursor: "pointer", color: "#f59e0b" }}><FaArrowUpLong /></span><span className="action-button" title="View Audit" onClick={() => onViewSettlementAudit(settlement.id)} style={{ cursor: "pointer", color: selectedSettlementId === settlement.id ? "#0f172a" : "#475569" }}><FaEye /></span></div></td></tr>)}{settlements.length === 0 && <tr><td colSpan={10} className="no-results">No settlement workflows created yet. Record a deal ticket first.</td></tr>}</tbody></table>{selectedSettlementId != null && <><h4 style={{ margin: "18px 0 10px", color: "#1e293b" }}>Settlement Audit Trail</h4><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Action</th><th>Status Transition</th><th>Performed By</th><th>Timestamp</th><th>Comment</th><th className="round-top-right-corner">Details</th></tr></thead><tbody>{settlementAudit.map((event) => <tr key={event.id} className="td-row"><td><StatusChip value={event.action} /></td><td>{event.fromStatus ? `${formatSettlementStatus(event.fromStatus)} -> ${formatSettlementStatus(event.toStatus || "")}` : formatSettlementStatus(event.toStatus || "-")}</td><td>{event.performedBy?.fullName || event.performedBy?.username || "-"}</td><td>{formatDate(event.performedAt)}</td><td>{event.commentText || "-"}</td><td>{event.eventDetails || "-"}</td></tr>)}{settlementAudit.length === 0 && <tr><td colSpan={6} className="no-results">No audit events loaded for this settlement.</td></tr>}</tbody></table></>}<h4 style={{ margin: "18px 0 10px", color: "#1e293b" }}>Portfolio Snapshot Impact</h4>{portfolioImpacts.length === 0 && <div style={{ border: "1px dashed #cbd5e1", borderRadius: "10px", padding: "14px", color: "#64748b", fontSize: "13px" }}>No auto-posted portfolio rows found for the current executions yet.</div>}{portfolioImpacts.map((impact) => <div key={impact.executionId} style={{ marginBottom: "16px", border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden" }}><div style={{ backgroundColor: "#f8fafc", padding: "12px 14px", borderBottom: "1px solid #e2e8f0" }}><div style={{ fontWeight: 700, color: "#0f172a" }}>{impact.dealTicketNumber}</div><div style={{ fontSize: "12px", color: "#64748b" }}>Trade {formatDate(impact.tradeDate)} | Settlement {formatDate(impact.settlementDate)}</div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Phase</th><th>Date</th><th>Position</th><th>Type</th><th style={{ textAlign: "right" }}>Qty</th><th style={{ textAlign: "right" }}>Price</th><th className="round-top-right-corner" style={{ textAlign: "right" }}>Market Value</th></tr></thead><tbody>{impact.rows.map((row, index) => <tr key={`${impact.executionId}-${row.phase}-${row.positionId ?? row.positionName}-${index}`} className="td-row"><td><StatusChip value={row.phase === "TRADE_DATE" ? "TRADE DATE" : "SETTLEMENT DATE"} /></td><td>{formatDate(row.valuationDate)}</td><td><div style={{ fontWeight: 700 }}>{row.positionName}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{row.instrumentCode ? `${row.instrumentCode} | ${row.instrumentName || "-"}` : describeCashPosition(row.positionName).subtitle}</div></td><td>{row.positionType}</td><td style={{ textAlign: "right" }}>{formatNumber(row.quantity, 4)}</td><td style={{ textAlign: "right" }}>{formatNumber(row.price, 4)}</td><td style={{ textAlign: "right" }}>{formatNumber(row.marketValue, 2)}</td></tr>)}{impact.rows.length === 0 && <tr><td colSpan={7} className="no-results">No current snapshot rows remain tagged to this deal ticket.</td></tr>}</tbody></table></div>)}<div className="formRowSubmit" style={{ marginTop: "18px" }}><button className="submit lColor1 cancel-button" type="button" onClick={onClose}>Close</button></div></>}</div><div onClick={onClose}><Overlay /></div></section>;
}

export function SettlementWorkflowModal({
  open,
  onClose,
  action,
  settlement,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  action: SettlementWorkflowAction;
  settlement: TradeSettlement | null;
  onSubmit: (action: SettlementWorkflowAction, settlement: TradeSettlement, payload: typeof defaultSettlementActionForm) => Promise<void>;
}) {
  const [formData, setFormData] = useState(defaultSettlementActionForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !settlement) return;
    setFormData({
      counterpartyName: settlement.counterpartyName || "",
      counterpartyAccount: settlement.counterpartyAccount || "",
      counterpartyContact: settlement.counterpartyContact || "",
      custodianName: settlement.custodianName || "",
      custodianAccount: settlement.custodianAccount || "",
      settlementInstructionReference: settlement.settlementInstructionReference || "",
      expectedSettlementDate: settlement.expectedSettlementDate || settlement.execution?.settlementDate || "",
      settlementAmount: settlement.settlementAmount == null ? "" : String(settlement.settlementAmount),
      notes: settlement.notes || "",
      confirmationReference: settlement.custodianConfirmationReference || "",
      reason: settlement.failReason || "",
      resolutionNote: settlement.failResolutionNote || "",
      actualSettlementDate: settlement.actualSettlementDate || new Date().toISOString().slice(0, 10),
      comment: "",
    });
    setErrors({});
  }, [open, settlement, action]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!settlement) return;
    const validationErrors: Record<string, string> = {};
    if (action === "update") {
      if (!formData.counterpartyName.trim()) validationErrors.counterpartyName = "Counterparty is required";
      if (formData.expectedSettlementDate && settlement.execution?.settlementDate && formData.expectedSettlementDate < (settlement.execution.settlementDate || "")) {
        validationErrors.expectedSettlementDate = "Expected settlement date cannot be before the deal ticket settlement date";
      }
      if (formData.settlementAmount && Number(formData.settlementAmount) < 0) validationErrors.settlementAmount = "Settlement amount cannot be negative";
    }
    if (action === "confirm" && !formData.confirmationReference.trim()) {
      validationErrors.confirmationReference = "Confirmation reference is required";
    }
    if (action === "fail" && !formData.reason.trim()) {
      validationErrors.reason = "Failure reason is required";
    }
    if (action === "settle") {
      if (!formData.actualSettlementDate) validationErrors.actualSettlementDate = "Actual settlement date is required";
      if (formData.settlementAmount && Number(formData.settlementAmount) < 0) validationErrors.settlementAmount = "Settlement amount cannot be negative";
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(action, settlement, formData);
      onClose();
    } catch {
      setErrors({ submit: "Failed to complete settlement action" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!settlement) {
    return null;
  }

  const titleMap: Record<SettlementWorkflowAction, string> = {
    update: "Update Settlement Instruction",
    issue: "Issue Settlement Instruction",
    acknowledge: "Acknowledge Instruction",
    confirm: "Confirm Custodian",
    fail: "Fail Settlement",
    settle: "Mark Trade Settled",
    reconcile: "Reconcile Settlement",
    reopen: "Reopen Settlement",
  };

  const stepOrder: Array<{ key: SettlementWorkflowAction; label: string }> = [
    { key: "update", label: "Prepare" },
    { key: "issue", label: "Issue" },
    { key: "acknowledge", label: "Ack" },
    { key: "confirm", label: "Confirm" },
    { key: "settle", label: "Settle" },
    { key: "reconcile", label: "Reconcile" },
    { key: "fail", label: "Fail" },
    { key: "reopen", label: "Reopen" },
  ];

  const activeActionIndex = stepOrder.findIndex((item) => item.key === action);

  const actionTone = action === "fail"
    ? "trade-settlement-panel danger"
    : action === "confirm" || action === "reconcile" || action === "settle"
      ? "trade-settlement-panel success"
      : "trade-settlement-panel";

  return <section style={open ? showSectionStyle : hideSectionStyle}><div className={actionTone}><form className="trade-settlement-form" onSubmit={(event) => event.preventDefault()}><div className="trade-settlement-header"><div><div className="trade-settlement-kicker">Settlement Operations</div><h3>{titleMap[action]}</h3><p>Drive the trade from instruction through confirmation, settlement, and reconciliation without leaving the order context.</p></div><div className="trade-settlement-refcard"><span>{settlement.settlementReference}</span><strong>{settlement.execution?.dealTicketNumber || "No deal ticket"}</strong><small>{formatSettlementStatus(settlement.settlementStatus)}</small></div></div><div className="trade-settlement-stepper">{stepOrder.map((step, index) => <div key={step.key} className={`trade-settlement-step ${index === activeActionIndex ? "active" : ""} ${index < activeActionIndex ? "complete" : ""}`}><span>{step.label}</span></div>)}</div><div className="trade-settlement-summary"><div className="trade-settlement-summary-card"><span>Counterparty</span><strong>{settlement.counterpartyName || "Unassigned"}</strong><small>{settlement.counterpartyAccount || settlement.counterpartyContact || "Account/contact pending"}</small></div><div className="trade-settlement-summary-card"><span>Custodian</span><strong>{settlement.custodianName || "Unassigned"}</strong><small>{settlement.custodianAccount || "Account pending"}</small></div><div className="trade-settlement-summary-card"><span>Expected Date</span><strong>{formatDate(settlement.expectedSettlementDate)}</strong><small>Actual {formatDate(settlement.actualSettlementDate)}</small></div><div className="trade-settlement-summary-card"><span>Amount</span><strong>{formatNumber(settlement.settlementAmount, 2)}</strong><small>{formatSettlementStatus(settlement.confirmationStatus)}</small></div></div>{action === "update" && <div className="trade-settlement-grid"><div className="formRow"><label className="label" htmlFor="settlement-counterpartyName">Counterparty *</label><input id="settlement-counterpartyName" className="input dbColor" name="counterpartyName" value={formData.counterpartyName} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-counterpartyAccount">Counterparty Account</label><input id="settlement-counterpartyAccount" className="input dbColor" name="counterpartyAccount" value={formData.counterpartyAccount} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-counterpartyContact">Counterparty Contact</label><input id="settlement-counterpartyContact" className="input dbColor" name="counterpartyContact" value={formData.counterpartyContact} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-custodianName">Custodian</label><input id="settlement-custodianName" className="input dbColor" name="custodianName" value={formData.custodianName} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-custodianAccount">Custodian Account</label><input id="settlement-custodianAccount" className="input dbColor" name="custodianAccount" value={formData.custodianAccount} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-settlementInstructionReference">Instruction Ref</label><input id="settlement-settlementInstructionReference" className="input dbColor" name="settlementInstructionReference" value={formData.settlementInstructionReference} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-expectedSettlementDate">Expected Settlement Date</label><input id="settlement-expectedSettlementDate" className="input dbColor" name="expectedSettlementDate" type="date" value={formData.expectedSettlementDate} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-settlementAmount">Settlement Amount</label><input id="settlement-settlementAmount" className="input dbColor" name="settlementAmount" type="number" min="0" step="0.0001" value={formData.settlementAmount} onChange={handleChange} /></div><div className="formRow trade-settlement-grid-span"><label className="label" htmlFor="settlement-notes">Notes</label><textarea id="settlement-notes" className="input dbColor" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></div></div>}{action === "confirm" && <div className="trade-settlement-grid single"><div className="formRow"><label className="label" htmlFor="settlement-confirmationReference">Confirmation Reference *</label><input id="settlement-confirmationReference" className="input dbColor" name="confirmationReference" value={formData.confirmationReference} onChange={handleChange} /></div></div>}{action === "fail" && <div className="trade-settlement-grid single"><div className="formRow"><label className="label" htmlFor="settlement-reason">Failure Reason *</label><input id="settlement-reason" className="input dbColor" name="reason" value={formData.reason} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-resolutionNote">Resolution Note</label><textarea id="settlement-resolutionNote" className="input dbColor" name="resolutionNote" rows={4} value={formData.resolutionNote} onChange={handleChange} /></div></div>}{action === "settle" && <div className="trade-settlement-grid single"><div className="formRow"><label className="label" htmlFor="settlement-actualSettlementDate">Actual Settlement Date *</label><input id="settlement-actualSettlementDate" className="input dbColor" name="actualSettlementDate" type="date" value={formData.actualSettlementDate} onChange={handleChange} /></div><div className="formRow"><label className="label" htmlFor="settlement-finalSettlementAmount">Settlement Amount</label><input id="settlement-finalSettlementAmount" className="input dbColor" name="settlementAmount" type="number" min="0" step="0.0001" value={formData.settlementAmount} onChange={handleChange} /></div></div>}{action !== "update" && action !== "confirm" && action !== "fail" && action !== "settle" && <div className="trade-settlement-callout"><strong>{titleMap[action]}</strong><span>This action will update {settlement.settlementReference} and append a new audit event in the settlement trail.</span></div>}<div className="trade-settlement-meta"><div className="trade-settlement-errors">{errors.counterpartyName && <span className="error">{errors.counterpartyName}</span>}{errors.expectedSettlementDate && <span className="error">{errors.expectedSettlementDate}</span>}{errors.settlementAmount && <span className="error">{errors.settlementAmount}</span>}{errors.confirmationReference && <span className="error">{errors.confirmationReference}</span>}{errors.reason && <span className="error">{errors.reason}</span>}{errors.actualSettlementDate && <span className="error">{errors.actualSettlementDate}</span>}{errors.submit && <span className="error">{errors.submit}</span>}</div><div className="formRow trade-settlement-comment"><label className="label" htmlFor="settlement-comment">Operator Comment</label><textarea id="settlement-comment" className="input dbColor" name="comment" rows={3} value={formData.comment} onChange={handleChange} /></div></div><div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Apply Action"}</button><button className="submit lColor1 cancel-button" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button></div></form></div><div onClick={onClose}><Overlay /></div></section>;
}

function StatusChip({ value }: { value: string }) {
  const normalized = value.toUpperCase();
  const className = normalized === "FILLED" || normalized === "APPROVED" ? "is-active" : normalized === "REJECTED" || normalized === "CANCELLED" ? "is-deactive" : "is-pending";
  return <span className={className}>{value.replaceAll("_", " ")}</span>;
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", backgroundColor: "#f8fafc" }}><div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b", marginBottom: "4px" }}>{label}</div><div style={{ fontWeight: 700, color: "#0f172a" }}>{value}</div></div>;
}

function formatSettlementStatus(value: string) {
  return value.replaceAll("_", " ");
}

function describeCashPosition(positionName?: string | null) {
  const normalized = (positionName || "").trim().toUpperCase();
  if (normalized === "CASH - UNSETTLED TRADE RECEIVABLE") {
    return { badge: "Unsettled Cash In", subtitle: "Pending settlement receipt from executed sell trades" };
  }
  if (normalized === "CASH - UNSETTLED TRADE PAYABLE") {
    return { badge: "Unsettled Cash Out", subtitle: "Pending settlement payment for executed buy trades" };
  }
  if (normalized === "CASH - TRADE SETTLEMENT") {
    return { badge: "Settled Cash", subtitle: "Settled dealing cash balance" };
  }
  return { badge: "Portfolio Row", subtitle: "Manual cash line" };
}

function formatDate(value?: string | null) {
  return value || "-";
}

function formatNumber(value?: number | null, decimals = 2) {
  if (value == null || Number.isNaN(Number(value))) return "-";
  return Number(value).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

const showSectionStyle: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", opacity: 1, transition: "all 0.3s ease-out", zIndex: 1 };
const hideSectionStyle: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", height: "0px", overflow: "hidden", opacity: 0, transition: "all 0.3s ease-out", zIndex: -2 };