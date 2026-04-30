import { useEffect, useMemo, useState } from "react";
import { FaArrowUpLong, FaPlus, FaPenToSquare } from "react-icons/fa6";
import { FaCheckCircle, FaEye } from "react-icons/fa";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import { useSearchParams } from "react-router-dom";
import "../../table.css";
import "./trade_orders_settlement.css";
import { Badge, DataTable, SearchInput, type Column } from "../../shared/DataTable";
import useFunds from "../../../../hooks/funds/useFunds";
import useInvestmentInstruments from "../../../../hooks/transactions/useInvestmentInstruments";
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
} from "../../../../hooks/transactions/useTradeOrders";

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

  const tableRows = useMemo(
    () =>
      filteredRows.map((row) => ({
        ...row,
        fundName: row.fund?.fundName || "",
        instrumentCode: row.instrument?.instrumentCode || "",
      })),
    [filteredRows],
  );

  const columns: Column<(typeof tableRows)[number]>[] = [
    {
      key: "orderReference",
      label: "Order Ref",
      sortable: true,
      width: "150px",
      render: (value) => <strong className="text-[13px] font-semibold text-[var(--color-ink-950)]">{value}</strong>,
    },
    {
      key: "fundName",
      label: "Fund",
      sortable: true,
      width: "180px",
      render: (_, row) => row.fund?.fundName || "-",
    },
    {
      key: "instrumentCode",
      label: "Instrument",
      sortable: true,
      width: "210px",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-semibold text-[var(--color-ink-950)]">{row.instrument?.instrumentCode || "-"}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.instrument?.instrumentName || "-"}</span>
        </div>
      ),
    },
    {
      key: "side",
      label: "Side",
      sortable: true,
      width: "100px",
      render: (value) => <Badge variant={value === "BUY" ? "success" : "warning"}>{value}</Badge>,
    },
    {
      key: "orderStatus",
      label: "Status",
      sortable: true,
      width: "160px",
      render: (value) => <StatusChip value={value} />,
    },
    {
      key: "approvalStatus",
      label: "Approval",
      width: "145px",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span className="text-[12px] font-semibold text-[var(--color-ink-900)]">{row.approvalStatus || "-"}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">
            {row.approvedLevel}/{row.requiredApprovalLevel} levels
          </span>
        </div>
      ),
    },
    {
      key: "orderQuantity",
      label: "Order Qty",
      sortable: true,
      align: "right",
      width: "120px",
      render: (value) => formatNumber(value, 4),
    },
    {
      key: "filledQuantity",
      label: "Filled Qty",
      sortable: true,
      align: "right",
      width: "130px",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col items-end">
          <span>{formatNumber(row.filledQuantity, 4)}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">
            {formatNumber(row.remainingQuantity || Math.max(row.orderQuantity - row.filledQuantity, 0), 4)} open
          </span>
        </div>
      ),
    },
    {
      key: "settlementStatus",
      label: "Settlement",
      width: "170px",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col gap-1">
          <StatusChip value={formatSettlementStatus(row.settlementStatus || "NOT_EXECUTED")} />
          <span className="text-[11px] text-[var(--color-slate-500)]">
            {row.settledExecutionCount || 0}/{row.executionCount || 0} settled
          </span>
        </div>
      ),
    },
    {
      key: "brokerName",
      label: "Broker",
      sortable: true,
      width: "150px",
      render: (value) => value || "-",
    },
    {
      key: "tradeDate",
      label: "Trade / Settle",
      sortable: true,
      width: "135px",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span>{formatDate(row.tradeDate)}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">{formatDate(row.settlementDate)}</span>
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      width: "220px",
      align: "center",
      render: (_, row) => (
        <div className="inv-action-rail">
          <button type="button" className="inv-icon-btn inv-icon-btn-neutral" title="View" onClick={() => onView(row)}>
            <FaEye />
          </button>
          {(row.orderStatus === "DRAFT" || row.orderStatus === "REJECTED") && (
            <button type="button" className="inv-icon-btn inv-icon-btn-primary" title="Edit" onClick={() => onEdit(row)}>
              <FaPenToSquare />
            </button>
          )}
          {row.orderStatus === "DRAFT" && (
            <button type="button" className="inv-icon-btn inv-icon-btn-accent" title="Submit" onClick={() => onSubmit(row)}>
              <FaCheckCircle />
            </button>
          )}
          {row.orderStatus === "PENDING_APPROVAL" && (
            <button type="button" className="inv-icon-btn inv-icon-btn-success" title="Approve" onClick={() => onApprove(row)}>
              <FaCheckCircle />
            </button>
          )}
          {row.orderStatus === "PENDING_APPROVAL" && (
            <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Reject" onClick={() => onReject(row)}>
              <RiDeleteBin5Line />
            </button>
          )}
          {(row.orderStatus === "APPROVED" || row.orderStatus === "PARTIALLY_FILLED") && (
            <button type="button" className="inv-icon-btn inv-icon-btn-secondary" title="Execute" onClick={() => onExecute(row)}>
              <FaPlus />
            </button>
          )}
          {!["FILLED", "CANCELLED"].includes(row.orderStatus) && (
            <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Cancel" onClick={() => onCancel(row)}>
              <RiDeleteBin5Line />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="inv-table-wrap" style={{ padding: 16 }}>
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Trade Orders</div>
          <div className="inv-toolbar-sub">Transactions Dealing Desk</div>
        </div>
        <div className="inv-toolbar-right" style={{ gap: "10px", flexWrap: "wrap" }}>
          <div className="inv-stats-pill"><ImStatsBars style={{ width: 13, height: 13 }} /><span>{filteredRows.length} of {rows.length} orders</span></div>
          <button type="button" onClick={onCreate} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />New Order</button>
          <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search trade orders..." />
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

      <DataTable
        data={tableRows}
        columns={columns}
        rowKey="id"
        loading={loading}
        emptyMessage="No trade orders found"
      />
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

  if (!open) return null;

  const F = ({ label, req, error, children }: { label: string; req?: boolean; error?: string; children: React.ReactNode }) => (
    <div className="inv-field">
      <label className={`inv-label${req ? " inv-label-req" : ""}`}>{label}</label>
      {children}
      {error && <span className="inv-error-msg">{error}</span>}
    </div>
  );

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><FaPlus /></div>
            <div>
              <div className="inv-modal-title">{editingOrder ? "Edit Trade Order" : "New Trade Order"}</div>
              <div className="inv-modal-subtitle">{editingOrder ? `Updating ${editingOrder.orderReference}` : "Capture a dealing instruction for approval and execution"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Order Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Fund" req error={errors.fundId}><select className={`inv-select${errors.fundId ? " inv-input-error" : ""}`} name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select fund...</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundCode} | {fund.fundName}</option>)}</select></F>
              <F label="Instrument" req error={errors.instrumentId}><select className={`inv-select${errors.instrumentId ? " inv-input-error" : ""}`} name="instrumentId" value={formData.instrumentId} onChange={handleChange}><option value="">Select instrument...</option>{instruments.map((instrument) => <option key={instrument.id} value={instrument.id}>{instrument.instrumentCode} | {instrument.instrumentName} | {instrument.assetClass}</option>)}</select></F>
              <F label="Side" req><select className="inv-select" name="side" value={formData.side} onChange={handleChange}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></F>
              <F label="Order Quantity" req error={errors.orderQuantity}><input className={`inv-input${errors.orderQuantity ? " inv-input-error" : ""}`} name="orderQuantity" type="number" min="0" step="0.0001" value={formData.orderQuantity} onChange={handleChange} /></F>
              <F label="Limit Price" error={errors.limitPrice}><input className={`inv-input${errors.limitPrice ? " inv-input-error" : ""}`} name="limitPrice" type="number" min="0" step="0.0001" value={formData.limitPrice} onChange={handleChange} /></F>
              <F label="Trade Date"><input className="inv-input" name="tradeDate" type="date" value={formData.tradeDate} onChange={handleChange} /></F>
              <F label="Settlement Date" error={errors.settlementDate}><input className={`inv-input${errors.settlementDate ? " inv-input-error" : ""}`} name="settlementDate" type="date" value={formData.settlementDate} onChange={handleChange} /></F>
              <F label="Broker Name"><input className="inv-input" name="brokerName" value={formData.brokerName} onChange={handleChange} /></F>
              <F label="Broker Account"><input className="inv-input" name="brokerAccount" value={formData.brokerAccount} onChange={handleChange} /></F>
              <F label="Broker Contact"><input className="inv-input" name="brokerContact" value={formData.brokerContact} onChange={handleChange} /></F>
              <F label="Approval Levels"><input className="inv-input" name="requiredApprovalLevel" type="number" min="1" step="1" value={formData.requiredApprovalLevel} onChange={handleChange} /></F>
              <div className="inv-form-col-span-2"><F label="Notes"><textarea className="inv-textarea" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></F></div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : editingOrder ? "Update Order" : "Save Order"}
          </button>
        </div>
      </div>
    </div>
  );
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

  if (!open) return null;

  const F = ({ label, req, error, children }: { label: string; req?: boolean; error?: string; children: React.ReactNode }) => (
    <div className="inv-field">
      <label className={`inv-label${req ? " inv-label-req" : ""}`}>{label}</label>
      {children}
      {error && <span className="inv-error-msg">{error}</span>}
    </div>
  );

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><FaCheckCircle /></div>
            <div>
              <div className="inv-modal-title">Record Deal Ticket</div>
              <div className="inv-modal-subtitle">{order ? `${order.orderReference} | ${order.instrument?.instrumentCode || "-"}` : "Attach execution details to the trade order"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Execution Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Trade Date" req error={errors.tradeDate}><input className={`inv-input${errors.tradeDate ? " inv-input-error" : ""}`} name="tradeDate" type="date" value={formData.tradeDate} onChange={handleChange} /></F>
              <F label="Settlement Date" req error={errors.settlementDate}><input className={`inv-input${errors.settlementDate ? " inv-input-error" : ""}`} name="settlementDate" type="date" value={formData.settlementDate} onChange={handleChange} /></F>
              <F label="Executed Quantity" req error={errors.executedQuantity}><input className={`inv-input${errors.executedQuantity ? " inv-input-error" : ""}`} name="executedQuantity" type="number" min="0" step="0.0001" value={formData.executedQuantity} onChange={handleChange} /></F>
              <F label="Executed Price" req error={errors.executedPrice}><input className={`inv-input${errors.executedPrice ? " inv-input-error" : ""}`} name="executedPrice" type="number" min="0" step="0.0001" value={formData.executedPrice} onChange={handleChange} /></F>
              <F label="Fees"><input className="inv-input" name="feesAmount" type="number" min="0" step="0.0001" value={formData.feesAmount} onChange={handleChange} /></F>
              <F label="Broker Name"><input className="inv-input" name="brokerName" value={formData.brokerName} onChange={handleChange} /></F>
              <F label="Broker Ref"><input className="inv-input" name="brokerReference" value={formData.brokerReference} onChange={handleChange} /></F>
              <div className="inv-form-col-span-2"><F label="Notes"><textarea className="inv-textarea" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></F></div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : "Save Deal Ticket"}
          </button>
        </div>
      </div>
    </div>
  );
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
  if (!open) return null;

  const executionColumns: Column<TradeOrderExecution>[] = [
    { key: "dealTicketNumber", label: "Deal Ticket", sortable: true, render: (value) => <strong>{value}</strong> },
    { key: "tradeDate", label: "Trade Date", sortable: true, render: (value) => formatDate(value) },
    { key: "settlementDate", label: "Settlement Date", sortable: true, render: (value) => formatDate(value) },
    { key: "brokerName", label: "Broker", render: (value) => value || "-" },
    { key: "executedQuantity", label: "Qty", sortable: true, align: "right", render: (value) => formatNumber(value, 4) },
    { key: "executedPrice", label: "Price", sortable: true, align: "right", render: (value) => formatNumber(value, 4) },
    {
      key: "grossAmount",
      label: "Gross",
      align: "right",
      render: (_, row) => formatNumber(row.grossAmount || row.executedQuantity * row.executedPrice, 2),
    },
    { key: "feesAmount", label: "Fees", align: "right", render: (value) => formatNumber(value, 2) },
    {
      key: "workflow",
      label: "Workflow",
      render: (_, row) => <StatusChip value={formatSettlementStatus(row.settlementWorkflow?.settlementStatus || "PENDING_INSTRUCTION")} />,
    },
    { key: "netAmount", label: "Net", align: "right", render: (value) => formatNumber(value || 0, 2) },
  ];

  const settlementColumns: Column<TradeSettlement>[] = [
    {
      key: "settlementReference",
      label: "Settlement Ref",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <strong>{row.settlementReference}</strong>
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.execution?.dealTicketNumber || "-"}</span>
        </div>
      ),
    },
    { key: "dealTicket", label: "Deal Ticket", render: (_, row) => row.execution?.dealTicketNumber || "-" },
    {
      key: "counterpartyName",
      label: "Counterparty",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span>{row.counterpartyName || "-"}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.counterpartyAccount || row.counterpartyContact || "No account/contact"}</span>
        </div>
      ),
    },
    {
      key: "custodianName",
      label: "Custodian",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span>{row.custodianName || "-"}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.custodianAccount || "No account"}</span>
        </div>
      ),
    },
    {
      key: "instructionStatus",
      label: "Instruction",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col gap-1">
          <StatusChip value={row.instructionStatus} />
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.settlementInstructionReference || "No instruction ref"}</span>
        </div>
      ),
    },
    {
      key: "confirmationStatus",
      label: "Confirmation",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col gap-1">
          <StatusChip value={row.confirmationStatus} />
          <span className="text-[11px] text-[var(--color-slate-500)]">{row.custodianConfirmationReference || "No confirmation ref"}</span>
        </div>
      ),
    },
    { key: "settlementStatus", label: "Lifecycle", render: (value) => <StatusChip value={value} /> },
    {
      key: "expectedSettlementDate",
      label: "Expected / Actual",
      render: (_, row) => (
        <div className="flex min-w-0 flex-col">
          <span>{formatDate(row.expectedSettlementDate)}</span>
          <span className="text-[11px] text-[var(--color-slate-500)]">{formatDate(row.actualSettlementDate)}</span>
        </div>
      ),
    },
    { key: "settlementAmount", label: "Amount", align: "right", render: (value) => formatNumber(value, 2) },
    {
      key: "actions",
      label: "Actions",
      align: "left",
      // width: "220px",
      render: (_, row) => (
        <div className="inv-action-rail">
          <button type="button" className="inv-icon-btn inv-icon-btn-primary" title="Update Instruction" onClick={() => onSettlementAction(row, "update")}><FaPenToSquare /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-accent" title="Issue Instruction" onClick={() => onSettlementAction(row, "issue")}><FaCheckCircle /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-neutral" title="Acknowledge Instruction" onClick={() => onSettlementAction(row, "acknowledge")}><FaCheckCircle /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-success" title="Custodian Confirm" onClick={() => onSettlementAction(row, "confirm")}><FaCheckCircle /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-danger" title="Fail Settlement" onClick={() => onSettlementAction(row, "fail")}><RiDeleteBin5Line /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-secondary" title="Mark Settled" onClick={() => onSettlementAction(row, "settle")}><FaPlus /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-success" title="Reconcile" onClick={() => onSettlementAction(row, "reconcile")}><ImStatsBars /></button>
          <button type="button" className="inv-icon-btn inv-icon-btn-secondary" title="Reopen" onClick={() => onSettlementAction(row, "reopen")}><FaArrowUpLong /></button>
          <button
            type="button"
            className={`inv-icon-btn ${selectedSettlementId === row.id ? "inv-icon-btn-primary" : "inv-icon-btn-neutral"}`}
            title="View Audit"
            onClick={() => onViewSettlementAudit(row.id)}
          >
            <FaEye />
          </button>
        </div>
      ),
    },
  ];

  const auditColumns: Column<TradeSettlementEvent>[] = [
    { key: "action", label: "Action", render: (value) => <StatusChip value={value} /> },
    {
      key: "transition",
      label: "Status Transition",
      render: (_, row) =>
        row.fromStatus
          ? `${formatSettlementStatus(row.fromStatus)} -> ${formatSettlementStatus(row.toStatus || "")}`
          : formatSettlementStatus(row.toStatus || "-"),
    },
    { key: "performedBy", label: "Performed By", render: (_, row) => row.performedBy?.fullName || row.performedBy?.username || "-" },
    { key: "performedAt", label: "Timestamp", render: (value) => formatDate(value) },
    { key: "commentText", label: "Comment", render: (value) => value || "-" },
    { key: "eventDetails", label: "Details", render: (value) => value || "-" },
  ];

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" style={{ maxWidth: "1280px", width: "96vw" }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><ImStatsBars /></div>
            <div>
              <div className="inv-modal-title">Trade Order Detail</div>
              <div className="inv-modal-subtitle">
                {order ? `${order.orderReference} | ${order.instrument?.instrumentCode || "-"} | ${order.fund?.fundName || "-"}` : "Review order lifecycle, execution, settlement, and impact"}
              </div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body" style={{ paddingBottom: 24 }}>
          {!order && <div className="inv-submit-error">No trade order selected.</div>}
          {order && (
            <>
              <div className="inv-form-section">
                <div className="inv-form-section-title"><span className="inv-form-section-title-text">Order Snapshot</span><div className="inv-form-section-line" /></div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
                  <DetailCard label="Order Ref" value={order.orderReference} />
                  <DetailCard label="Fund" value={order.fund?.fundName || "-"} />
                  <DetailCard label="Instrument" value={`${order.instrument?.instrumentCode || "-"} | ${order.instrument?.instrumentName || "-"}`} />
                  <DetailCard label="Side" value={order.side} />
                  <DetailCard label="Order Status" value={order.orderStatus} />
                  <DetailCard label="Approval Status" value={order.approvalStatus || "-"} />
                  <DetailCard label="Settlement Status" value={formatSettlementStatus(order.settlementStatus || "NOT_EXECUTED")} />
                  <DetailCard label="Settlement Progress" value={`${order.settledExecutionCount || 0}/${order.executionCount || 0} settled`} />
                  <DetailCard label="Failed Tickets" value={String(order.failedExecutionCount || 0)} />
                  <DetailCard label="Recon Pending" value={String(order.reconciliationPendingCount || 0)} />
                  <DetailCard label="Order Qty" value={formatNumber(order.orderQuantity, 4)} />
                  <DetailCard label="Filled Qty" value={formatNumber(order.filledQuantity, 4)} />
                  <DetailCard label="Average Exec Price" value={order.averageExecutedPrice == null ? "-" : formatNumber(order.averageExecutedPrice, 4)} />
                  <DetailCard label="Broker" value={order.brokerName || "-"} />
                  <DetailCard label="Trade Date" value={formatDate(order.tradeDate)} />
                  <DetailCard label="Settlement Date" value={formatDate(order.settlementDate)} />
                </div>
                <div style={{ marginTop: 14, border: "1px solid rgba(10,50,79,0.08)", borderRadius: 8, background: "#f8fafc", padding: "14px 16px", fontSize: 13, color: "#475569" }}>
                  {order.notes || "No notes recorded."}
                </div>
              </div>

              <div className="inv-form-section">
                <div className="inv-form-section-title"><span className="inv-form-section-title-text">Deal Tickets</span><div className="inv-form-section-line" /></div>
                <DataTable data={executions} columns={executionColumns} rowKey="id" emptyMessage="No deal tickets recorded" />
              </div>

              <div className="inv-form-section">
                <div className="inv-form-section-title"><span className="inv-form-section-title-text">Settlement Register</span><div className="inv-form-section-line" /></div>
                <DataTable data={settlements} columns={settlementColumns} rowKey="id" emptyMessage="No settlement workflows created yet. Record a deal ticket first." />
              </div>

              {selectedSettlementId != null && (
                <div className="inv-form-section">
                  <div className="inv-form-section-title"><span className="inv-form-section-title-text">Settlement Audit Trail</span><div className="inv-form-section-line" /></div>
                  <DataTable data={settlementAudit} columns={auditColumns} rowKey="id" emptyMessage="No audit events loaded for this settlement." />
                </div>
              )}

              <div className="inv-form-section">
                <div className="inv-form-section-title"><span className="inv-form-section-title-text">Portfolio Snapshot Impact</span><div className="inv-form-section-line" /></div>
                {portfolioImpacts.length === 0 && (
                  <div style={{ border: "1px dashed #cbd5e1", borderRadius: 8, padding: "14px 16px", color: "#64748b", fontSize: 13 }}>
                    No auto-posted portfolio rows found for the current executions yet.
                  </div>
                )}
                {portfolioImpacts.map((impact) => (
                  <div key={impact.executionId} style={{ marginBottom: 16, border: "1px solid rgba(10,50,79,0.1)", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
                    <div style={{ background: "#f8fafc", padding: "12px 14px", borderBottom: "1px solid rgba(10,50,79,0.08)" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{impact.dealTicketNumber}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>Trade {formatDate(impact.tradeDate)} | Settlement {formatDate(impact.settlementDate)}</div>
                    </div>
                    <DataTable
                      data={impact.rows}
                      rowKey="positionName"
                      emptyMessage="No current snapshot rows remain tagged to this deal ticket."
                      columns={[
                        { key: "phase", label: "Phase", render: (value) => <StatusChip value={value === "TRADE_DATE" ? "TRADE DATE" : "SETTLEMENT DATE"} /> },
                        { key: "valuationDate", label: "Date", render: (value) => formatDate(value) },
                        {
                          key: "positionName",
                          label: "Position",
                          render: (_, row) => (
                            <div className="flex min-w-0 flex-col">
                              <span className="font-semibold text-[var(--color-ink-950)]">{row.positionName}</span>
                              <span className="text-[11px] text-[var(--color-slate-500)]">
                                {row.instrumentCode ? `${row.instrumentCode} | ${row.instrumentName || "-"}` : describeCashPosition(row.positionName).subtitle}
                              </span>
                            </div>
                          ),
                        },
                        { key: "positionType", label: "Type" },
                        { key: "quantity", label: "Qty", align: "right", render: (value) => formatNumber(value, 4) },
                        { key: "price", label: "Price", align: "right", render: (value) => formatNumber(value, 4) },
                        { key: "marketValue", label: "Market Value", align: "right", render: (value) => formatNumber(value, 2) },
                      ]}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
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

  if (!open) return null;

  const F = ({ label, req, error, children }: { label: string; req?: boolean; error?: string; children: React.ReactNode }) => (
    <div className="inv-field">
      <label className={`inv-label${req ? " inv-label-req" : ""}`}>{label}</label>
      {children}
      {error && <span className="inv-error-msg">{error}</span>}
    </div>
  );

  const renderActionFields = () => {
    if (action === "update") {
      return (
        <div className="inv-form-section">
          <div className="inv-form-section-title"><span className="inv-form-section-title-text">Instruction Details</span><div className="inv-form-section-line" /></div>
          <div className="inv-form-grid">
            <F label="Counterparty" req error={errors.counterpartyName}><input id="settlement-counterpartyName" className={`inv-input${errors.counterpartyName ? " inv-input-error" : ""}`} name="counterpartyName" value={formData.counterpartyName} onChange={handleChange} /></F>
            <F label="Counterparty Account"><input id="settlement-counterpartyAccount" className="inv-input" name="counterpartyAccount" value={formData.counterpartyAccount} onChange={handleChange} /></F>
            <F label="Counterparty Contact"><input id="settlement-counterpartyContact" className="inv-input" name="counterpartyContact" value={formData.counterpartyContact} onChange={handleChange} /></F>
            <F label="Custodian"><input id="settlement-custodianName" className="inv-input" name="custodianName" value={formData.custodianName} onChange={handleChange} /></F>
            <F label="Custodian Account"><input id="settlement-custodianAccount" className="inv-input" name="custodianAccount" value={formData.custodianAccount} onChange={handleChange} /></F>
            <F label="Instruction Ref"><input id="settlement-settlementInstructionReference" className="inv-input" name="settlementInstructionReference" value={formData.settlementInstructionReference} onChange={handleChange} /></F>
            <F label="Expected Settlement Date" error={errors.expectedSettlementDate}><input id="settlement-expectedSettlementDate" className={`inv-input${errors.expectedSettlementDate ? " inv-input-error" : ""}`} name="expectedSettlementDate" type="date" value={formData.expectedSettlementDate} onChange={handleChange} /></F>
            <F label="Settlement Amount" error={errors.settlementAmount}><input id="settlement-settlementAmount" className={`inv-input${errors.settlementAmount ? " inv-input-error" : ""}`} name="settlementAmount" type="number" min="0" step="0.0001" value={formData.settlementAmount} onChange={handleChange} /></F>
            <div className="inv-form-col-span-2"><F label="Notes"><textarea id="settlement-notes" className="inv-textarea" name="notes" rows={4} value={formData.notes} onChange={handleChange} /></F></div>
          </div>
        </div>
      );
    }

    if (action === "confirm") {
      return (
        <div className="inv-form-section">
          <div className="inv-form-section-title"><span className="inv-form-section-title-text">Custodian Confirmation</span><div className="inv-form-section-line" /></div>
          <div className="inv-form-grid">
            <F label="Confirmation Reference" req error={errors.confirmationReference}><input id="settlement-confirmationReference" className={`inv-input${errors.confirmationReference ? " inv-input-error" : ""}`} name="confirmationReference" value={formData.confirmationReference} onChange={handleChange} /></F>
          </div>
        </div>
      );
    }

    if (action === "fail") {
      return (
        <div className="inv-form-section">
          <div className="inv-form-section-title"><span className="inv-form-section-title-text">Failure Handling</span><div className="inv-form-section-line" /></div>
          <div className="inv-form-grid">
            <F label="Failure Reason" req error={errors.reason}><input id="settlement-reason" className={`inv-input${errors.reason ? " inv-input-error" : ""}`} name="reason" value={formData.reason} onChange={handleChange} /></F>
            <div className="inv-form-col-span-2"><F label="Resolution Note"><textarea id="settlement-resolutionNote" className="inv-textarea" name="resolutionNote" rows={4} value={formData.resolutionNote} onChange={handleChange} /></F></div>
          </div>
        </div>
      );
    }

    if (action === "settle") {
      return (
        <div className="inv-form-section">
          <div className="inv-form-section-title"><span className="inv-form-section-title-text">Settlement Capture</span><div className="inv-form-section-line" /></div>
          <div className="inv-form-grid">
            <F label="Actual Settlement Date" req error={errors.actualSettlementDate}><input id="settlement-actualSettlementDate" className={`inv-input${errors.actualSettlementDate ? " inv-input-error" : ""}`} name="actualSettlementDate" type="date" value={formData.actualSettlementDate} onChange={handleChange} /></F>
            <F label="Settlement Amount" error={errors.settlementAmount}><input id="settlement-finalSettlementAmount" className={`inv-input${errors.settlementAmount ? " inv-input-error" : ""}`} name="settlementAmount" type="number" min="0" step="0.0001" value={formData.settlementAmount} onChange={handleChange} /></F>
          </div>
        </div>
      );
    }

    return (
      <div className="inv-form-section">
        <div className="inv-form-section-title"><span className="inv-form-section-title-text">Workflow Action</span><div className="inv-form-section-line" /></div>
        <div style={{ border: "1px solid rgba(10,50,79,0.08)", borderRadius: 8, background: "#f8fafc", padding: "14px 16px", fontSize: 13, color: "#475569" }}>
          <strong style={{ display: "block", color: "#0f172a", marginBottom: 4 }}>{titleMap[action]}</strong>
          This action will update {settlement.settlementReference} and append a new audit event in the settlement trail.
        </div>
      </div>
    );
  };

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" style={{ maxWidth: "960px", width: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><FaCheckCircle /></div>
            <div>
              <div className="inv-modal-title">{titleMap[action]}</div>
              <div className="inv-modal-subtitle">{settlement.settlementReference} | {settlement.execution?.dealTicketNumber || "No deal ticket"} | {formatSettlementStatus(settlement.settlementStatus)}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Settlement Snapshot</span><div className="inv-form-section-line" /></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
              <DetailCard label="Counterparty" value={settlement.counterpartyName || "Unassigned"} helper={settlement.counterpartyAccount || settlement.counterpartyContact || "Account/contact pending"} />
              <DetailCard label="Custodian" value={settlement.custodianName || "Unassigned"} helper={settlement.custodianAccount || "Account pending"} />
              <DetailCard label="Expected Date" value={formatDate(settlement.expectedSettlementDate)} helper={`Actual ${formatDate(settlement.actualSettlementDate)}`} />
              <DetailCard label="Amount" value={formatNumber(settlement.settlementAmount, 2)} helper={formatSettlementStatus(settlement.confirmationStatus)} />
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Workflow Progress</span><div className="inv-form-section-line" /></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: "10px" }}>
              {stepOrder.map((step, index) => (
                <div
                  key={step.key}
                  style={{
                    border: "1px solid rgba(10,50,79,0.08)",
                    borderRadius: 8,
                    padding: "10px 12px",
                    background: index === activeActionIndex ? "#faf5e8" : index < activeActionIndex ? "#e0f5f0" : "#f8fafc",
                    color: index === activeActionIndex ? "#8a650f" : index < activeActionIndex ? "#0a6e5f" : "#64748b",
                    textAlign: "center",
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  {step.label}
                </div>
              ))}
            </div>
          </div>

          {renderActionFields()}

          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Operator Comment</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-form-col-span-2"><F label="Comment"><textarea id="settlement-comment" className="inv-textarea" name="comment" rows={3} value={formData.comment} onChange={handleChange} /></F></div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button>
          <button className="inv-btn-submit" type="button" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : "Apply Action"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusChip({ value }: { value: string }) {
  const normalized = value.toUpperCase();
  const className = normalized === "FILLED" || normalized === "APPROVED" ? "is-active" : normalized === "REJECTED" || normalized === "CANCELLED" ? "is-deactive" : "is-pending";
  return <span className={className}>{value.replaceAll("_", " ")}</span>;
}

function DetailCard({ label, value, helper }: { label: string; value: string; helper?: string }) {
  return <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", backgroundColor: "#f8fafc" }}><div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b", marginBottom: "4px" }}>{label}</div><div style={{ fontWeight: 700, color: "#0f172a" }}>{value}</div>{helper ? <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{helper}</div> : null}</div>;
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
