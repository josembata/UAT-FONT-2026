import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import useFunds from "../../../hooks/funds/useFunds";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import useFundShareClasses, { type FundShareClass, type SaveFundShareClassDTO } from "../../../hooks/funds/useFundShareClasses";
import useShareClassNavs from "../../../hooks/transactions/useShareClassNavs";
const initialShareClassForm = {
  id: "",
  fundId: "",
  classCode: "",
  className: "",
  classType: "Retail",
  dealingCurrencyId: "",
  defaultClass: false,
  isActive: true,
  minimumSubscriptionAmount: "",
  minimumRedemptionUnits: "",
  navDecimalPlaces: "",
  unitDecimalPlaces: "",
  managementFeeRate: "",
  performanceFeeRate: "",
  notes: "",
};

const initialNavForm = {
  shareClassId: "",
  navDate: new Date().toISOString().slice(0, 10),
  fxRate: "1",
  feeAdjustmentPerUnit: "",
  notes: "",
};

export default function FundShareClassesForm() {
  const { funds, fetchFunds } = useFunds();
  const { currencies, fetchCurrencies } = useCurrencies();
  const { shareClasses, error: shareClassError, loading: shareClassLoading, fetchShareClasses, saveShareClass, deleteShareClass } = useFundShareClasses();
  const { navs, error: navError, loading: navLoading, fetchShareClassNavs, calculateShareClassNav } = useShareClassNavs();

  const [selectedFundId, setSelectedFundId] = useState<string>("");
  const [shareClassForm, setShareClassForm] = useState(initialShareClassForm);
  const [navForm, setNavForm] = useState(initialNavForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [navFormError, setNavFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [navSubmitting, setNavSubmitting] = useState(false);

  useEffect(() => {
    void fetchFunds();
    void fetchCurrencies();
    void fetchShareClasses();
    void fetchShareClassNavs();
  }, []);

  useEffect(() => {
    const fundId = selectedFundId ? Number(selectedFundId) : undefined;
    void fetchShareClasses(fundId);
    void fetchShareClassNavs(fundId ? { fundId } : undefined);
  }, [selectedFundId]);

  const filteredShareClasses = useMemo(() => {
    if (!selectedFundId) {
      return shareClasses;
    }
    return shareClasses.filter((shareClass) => String(shareClass.fund?.id ?? "") === selectedFundId);
  }, [selectedFundId, shareClasses]);

  const selectedShareClass = useMemo(
    () => filteredShareClasses.find((shareClass) => String(shareClass.id) === navForm.shareClassId),
    [filteredShareClasses, navForm.shareClassId],
  );

  const resetShareClassForm = () => {
    setShareClassForm({
      ...initialShareClassForm,
      fundId: selectedFundId,
    });
    setFormError(null);
  };

  const handleEdit = (shareClass: FundShareClass) => {
    setShareClassForm({
      id: String(shareClass.id),
      fundId: String(shareClass.fund?.id ?? ""),
      classCode: shareClass.classCode || "",
      className: shareClass.className || "",
      classType: shareClass.classType || "Retail",
      dealingCurrencyId: shareClass.dealingCurrency?.id ? String(shareClass.dealingCurrency.id) : "",
      defaultClass: Boolean(shareClass.defaultClass),
      isActive: Boolean(shareClass.isActive),
      minimumSubscriptionAmount: shareClass.minimumSubscriptionAmount != null ? String(shareClass.minimumSubscriptionAmount) : "",
      minimumRedemptionUnits: shareClass.minimumRedemptionUnits != null ? String(shareClass.minimumRedemptionUnits) : "",
      navDecimalPlaces: shareClass.navDecimalPlaces != null ? String(shareClass.navDecimalPlaces) : "",
      unitDecimalPlaces: shareClass.unitDecimalPlaces != null ? String(shareClass.unitDecimalPlaces) : "",
      managementFeeRate: shareClass.managementFeeRate != null ? String(shareClass.managementFeeRate) : "",
      performanceFeeRate: shareClass.performanceFeeRate != null ? String(shareClass.performanceFeeRate) : "",
      notes: shareClass.notes || "",
    });
    setFormError(null);
  };

  const submitShareClass = async () => {
    if (!shareClassForm.fundId) {
      setFormError("Fund is required.");
      return;
    }
    if (!shareClassForm.classCode.trim() || !shareClassForm.className.trim()) {
      setFormError("Class code and class name are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload: SaveFundShareClassDTO = {
        id: shareClassForm.id ? Number(shareClassForm.id) : undefined,
        fund: { id: Number(shareClassForm.fundId) },
        classCode: shareClassForm.classCode.trim(),
        className: shareClassForm.className.trim(),
        classType: shareClassForm.classType.trim(),
        dealingCurrency: shareClassForm.dealingCurrencyId ? { id: Number(shareClassForm.dealingCurrencyId) } : undefined,
        defaultClass: shareClassForm.defaultClass,
        isActive: shareClassForm.isActive,
        minimumSubscriptionAmount: shareClassForm.minimumSubscriptionAmount ? Number(shareClassForm.minimumSubscriptionAmount) : undefined,
        minimumRedemptionUnits: shareClassForm.minimumRedemptionUnits ? Number(shareClassForm.minimumRedemptionUnits) : undefined,
        navDecimalPlaces: shareClassForm.navDecimalPlaces ? Number(shareClassForm.navDecimalPlaces) : undefined,
        unitDecimalPlaces: shareClassForm.unitDecimalPlaces ? Number(shareClassForm.unitDecimalPlaces) : undefined,
        managementFeeRate: shareClassForm.managementFeeRate ? Number(shareClassForm.managementFeeRate) : undefined,
        performanceFeeRate: shareClassForm.performanceFeeRate ? Number(shareClassForm.performanceFeeRate) : undefined,
        notes: shareClassForm.notes.trim() || undefined,
      };
      await saveShareClass(payload);
      setSelectedFundId(shareClassForm.fundId);
      resetShareClassForm();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to save share class.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (shareClass: FundShareClass) => {
    if (!window.confirm(`Delete share class ${shareClass.classCode || shareClass.className}?`)) {
      return;
    }
    try {
      await deleteShareClass(shareClass.id, shareClass.fund?.id);
    } catch {
      setFormError("Failed to delete share class.");
    }
  };

  const submitNav = async () => {
    if (!navForm.shareClassId || !navForm.navDate) {
      setNavFormError("Share class and NAV date are required.");
      return;
    }
    setNavSubmitting(true);
    setNavFormError(null);
    try {
      await calculateShareClassNav({
        shareClassId: Number(navForm.shareClassId),
        navDate: navForm.navDate,
        fxRate: navForm.fxRate ? Number(navForm.fxRate) : undefined,
        feeAdjustmentPerUnit: navForm.feeAdjustmentPerUnit ? Number(navForm.feeAdjustmentPerUnit) : undefined,
        notes: navForm.notes.trim() || undefined,
      });
      setNavForm((current) => ({ ...current, feeAdjustmentPerUnit: "", notes: "" }));
    } catch (error) {
      setNavFormError(error instanceof Error ? error.message : "Failed to calculate share-class NAV.");
    } finally {
      setNavSubmitting(false);
    }
  };

  const shareClassCount = filteredShareClasses.length;
  const activeClassCount = filteredShareClasses.filter((shareClass) => shareClass.isActive).length;
  const defaultClass = filteredShareClasses.find((shareClass) => shareClass.defaultClass);

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div className="p-0" style={{ display: "grid", gap: 16 }}>
        <div className="top-sub-container-left" style={{ alignItems: "flex-start" }}>
          <div>
            <h2 className="heading"><span>Share Classes</span><span className="gradient-line"></span></h2>
            <p style={{ margin: "8px 0 0", color: "#5b6472" }}>Manage retail, institutional, currency, and fee-differentiated classes with their own dealing currency, fee profile, and operating thresholds.</p>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <StatCard label="Classes" value={String(shareClassCount)} />
            <StatCard label="Active" value={String(activeClassCount)} />
            <StatCard label="Default" value={defaultClass?.classCode || "None"} />
          </div>
        </div>

        <div className="inv-mobile-two-pane" style={{ display: "grid", gridTemplateColumns: "minmax(240px, 320px) 1fr", gap: 16 }}>
          <div style={panelStyle}>
            <label style={fieldLabelStyle}>Fund Scope</label>
            <select className="select dbColor" value={selectedFundId} onChange={(event) => { setSelectedFundId(event.target.value); setNavForm((current) => ({ ...current, shareClassId: "" })); }}>
              <option value="">All Funds</option>
              {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode}</option>)}
            </select>
            <button type="button" className="submit pbColor lColor1" style={{ marginTop: 12 }} onClick={resetShareClassForm}>New Share Class</button>
            {(shareClassError || navError) && <div className="error" style={{ marginTop: 12 }}>{shareClassError || navError}</div>}
          </div>

          <div style={panelStyle}>
            <h3 style={panelTitleStyle}>{shareClassForm.id ? "Edit Share Class" : "Class Definition"}</h3>
            <div className="inv-mobile-detail-grid" style={formGridStyle}>
              <Field label="Fund *">
                <select className="select dbColor" value={shareClassForm.fundId} onChange={(event) => setShareClassForm((current) => ({ ...current, fundId: event.target.value }))}>
                  <option value="">Select fund</option>
                  {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode}</option>)}
                </select>
              </Field>
              <Field label="Currency">
                <select className="select dbColor" value={shareClassForm.dealingCurrencyId} onChange={(event) => setShareClassForm((current) => ({ ...current, dealingCurrencyId: event.target.value }))}>
                  <option value="">Use fund base currency</option>
                  {currencies.map((currency) => <option key={currency.id} value={currency.id}>{currency.currencyCode} - {currency.currencyName}</option>)}
                </select>
              </Field>
              <Field label="Class Code *"><input className="input dbColor" value={shareClassForm.classCode} onChange={(event) => setShareClassForm((current) => ({ ...current, classCode: event.target.value }))} /></Field>
              <Field label="Class Name *"><input className="input dbColor" value={shareClassForm.className} onChange={(event) => setShareClassForm((current) => ({ ...current, className: event.target.value }))} /></Field>
              <Field label="Class Type"><input className="input dbColor" value={shareClassForm.classType} onChange={(event) => setShareClassForm((current) => ({ ...current, classType: event.target.value }))} /></Field>
              <Field label="Minimum Subscription"><input type="number" className="input dbColor" value={shareClassForm.minimumSubscriptionAmount} onChange={(event) => setShareClassForm((current) => ({ ...current, minimumSubscriptionAmount: event.target.value }))} /></Field>
              <Field label="Minimum Redemption Units"><input type="number" className="input dbColor" value={shareClassForm.minimumRedemptionUnits} onChange={(event) => setShareClassForm((current) => ({ ...current, minimumRedemptionUnits: event.target.value }))} /></Field>
              <Field label="NAV Decimals"><input type="number" className="input dbColor" value={shareClassForm.navDecimalPlaces} onChange={(event) => setShareClassForm((current) => ({ ...current, navDecimalPlaces: event.target.value }))} /></Field>
              <Field label="Unit Decimals"><input type="number" className="input dbColor" value={shareClassForm.unitDecimalPlaces} onChange={(event) => setShareClassForm((current) => ({ ...current, unitDecimalPlaces: event.target.value }))} /></Field>
              <Field label="Management Fee %"><input type="number" step="0.0001" className="input dbColor" value={shareClassForm.managementFeeRate} onChange={(event) => setShareClassForm((current) => ({ ...current, managementFeeRate: event.target.value }))} /></Field>
              <Field label="Performance Fee %"><input type="number" step="0.0001" className="input dbColor" value={shareClassForm.performanceFeeRate} onChange={(event) => setShareClassForm((current) => ({ ...current, performanceFeeRate: event.target.value }))} /></Field>
              <Field label="Notes"><textarea className="input dbColor" rows={3} value={shareClassForm.notes} onChange={(event) => setShareClassForm((current) => ({ ...current, notes: event.target.value }))} /></Field>
            </div>
            <div className="inv-mobile-filter-row" style={{ display: "flex", gap: 20, flexWrap: "wrap", marginTop: 12 }}>
              <label style={checkboxLabelStyle}><input type="checkbox" checked={shareClassForm.defaultClass} onChange={(event) => setShareClassForm((current) => ({ ...current, defaultClass: event.target.checked }))} /> Default Class</label>
              <label style={checkboxLabelStyle}><input type="checkbox" checked={shareClassForm.isActive} onChange={(event) => setShareClassForm((current) => ({ ...current, isActive: event.target.checked }))} /> Active</label>
            </div>
            {formError && <div className="error" style={{ marginTop: 12 }}>{formError}</div>}
            <div className="inv-mobile-filter-row" style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <button type="button" className="submit pbColor lColor1" onClick={() => void submitShareClass()} disabled={submitting || shareClassLoading}>{submitting ? "Saving..." : shareClassForm.id ? "Update Class" : "Save Class"}</button>
              <button type="button" className="submit lColor1 cancel-button" onClick={resetShareClassForm}>Clear</button>
            </div>
          </div>
        </div>
      </div>

      <div className="inv-mobile-two-pane" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}>
        <div className="p-0">
          <table className="table">
            <thead>
              <tr className="th-row">
                <th className="round-top-left-corner">Fund</th>
                <th>Class</th>
                <th>Type</th>
                <th>Currency</th>
                <th>Fees</th>
                <th>Status</th>
                <th className="round-top-right-corner">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredShareClasses.map((shareClass) => (
                <tr key={shareClass.id} className="td-row">
                  <td>{shareClass.fund?.fundName || shareClass.fund?.fundCode || "-"}</td>
                  <td><strong>{shareClass.classCode}</strong><div style={mutedTextStyle}>{shareClass.className}</div></td>
                  <td>{shareClass.classType || "-"}</td>
                  <td>{shareClass.dealingCurrency?.currencyCode || "Fund Base"}</td>
                  <td>{formatPercent(shareClass.managementFeeRate)} / {formatPercent(shareClass.performanceFeeRate)}</td>
                  <td>{shareClass.isActive ? (shareClass.defaultClass ? "Default + Active" : "Active") : "Inactive"}</td>
                  <td>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="submit pbColor lColor1" style={miniButtonStyle} onClick={() => handleEdit(shareClass)}>Edit</button>
                      <button type="button" className="submit pbColor lColor1" style={miniButtonStyle} onClick={() => { setNavForm((current) => ({ ...current, shareClassId: String(shareClass.id) })); setSelectedFundId(String(shareClass.fund?.id ?? "")); }}>NAV</button>
                      <button type="button" className="submit lColor1 cancel-button" style={miniButtonStyle} onClick={() => void handleDelete(shareClass)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredShareClasses.length === 0 && <tr><td colSpan={7} className="no-results">{shareClassLoading ? "Loading..." : "No share classes found"}</td></tr>}
            </tbody>
          </table>
        </div>

        <div style={panelStyle}>
          <h3 style={panelTitleStyle}>Class NAV Desk</h3>
          <div className="inv-mobile-detail-grid" style={formGridStyle}>
            <Field label="Share Class *">
              <select className="select dbColor" value={navForm.shareClassId} onChange={(event) => setNavForm((current) => ({ ...current, shareClassId: event.target.value }))}>
                <option value="">Select share class</option>
                {filteredShareClasses.map((shareClass) => <option key={shareClass.id} value={shareClass.id}>{shareClass.classCode} - {shareClass.className}</option>)}
              </select>
            </Field>
            <Field label="NAV Date *"><input type="date" className="input dbColor" value={navForm.navDate} onChange={(event) => setNavForm((current) => ({ ...current, navDate: event.target.value }))} /></Field>
            <Field label="FX Rate"><input type="number" step="0.000001" className="input dbColor" value={navForm.fxRate} onChange={(event) => setNavForm((current) => ({ ...current, fxRate: event.target.value }))} /></Field>
            <Field label="Fee Adj / Unit"><input type="number" step="0.000001" className="input dbColor" value={navForm.feeAdjustmentPerUnit} onChange={(event) => setNavForm((current) => ({ ...current, feeAdjustmentPerUnit: event.target.value }))} /></Field>
            <Field label="Notes"><textarea className="input dbColor" rows={3} value={navForm.notes} onChange={(event) => setNavForm((current) => ({ ...current, notes: event.target.value }))} /></Field>
          </div>
          {selectedShareClass && (
            <div style={insightCardStyle}>
              <strong>{selectedShareClass.classCode}</strong>
              <div style={mutedTextStyle}>{selectedShareClass.className} · {selectedShareClass.dealingCurrency?.currencyCode || "Fund Base"}</div>
              <div style={{ marginTop: 8 }}>Mgmt Fee: {formatPercent(selectedShareClass.managementFeeRate)} | Perf Fee: {formatPercent(selectedShareClass.performanceFeeRate)}</div>
            </div>
          )}
          {navFormError && <div className="error" style={{ marginTop: 12 }}>{navFormError}</div>}
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="button" className="submit pbColor lColor1" onClick={() => void submitNav()} disabled={navSubmitting || navLoading}>{navSubmitting ? "Calculating..." : "Calculate NAV"}</button>
          </div>

          <div style={{ marginTop: 20 }}>
            <h4 style={{ margin: "0 0 10px", color: "#1f2937" }}>Recent Class NAVs</h4>
            <div style={{ display: "grid", gap: 10, maxHeight: 420, overflowY: "auto" }}>
              {navs.slice(0, 10).map((nav) => (
                <div key={nav.id} style={insightCardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <strong>{nav.shareClass?.classCode || nav.shareClass?.className || `Class ${nav.shareClass?.id}`}</strong>
                    <span>{nav.navDate}</span>
                  </div>
                  <div style={mutedTextStyle}>{nav.shareClass?.fund?.fundName || nav.shareClass?.fund?.fundCode || "-"}</div>
                  <div style={{ marginTop: 8 }}>NAV/Unit: {formatNumber(nav.navPerUnit)} | Units: {formatNumber(nav.totalUnits)}</div>
                  <div>Total Net Assets: {formatNumber(nav.totalNetAssets)}</div>
                </div>
              ))}
              {navs.length === 0 && <div className="no-results">{navLoading ? "Loading..." : "No class NAV records found"}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={fieldLabelStyle}>{label}</span>
      {children}
    </label>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ minWidth: 110, padding: "10px 14px", borderRadius: 16, background: "rgba(255,255,255,0.92)", border: "1px solid rgba(10,50,79,0.08)" }}>
      <div style={{ fontSize: 11, color: "#637083", textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: "#16213a" }}>{value}</div>
    </div>
  );
}

const panelStyle: CSSProperties = {
  background: "rgba(255,255,255,0.94)",
  border: "1px solid rgba(10,50,79,0.08)",
  borderRadius: 22,
  padding: 18,
  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
};

const panelTitleStyle: CSSProperties = {
  margin: "0 0 14px",
  color: "#14213d",
  fontSize: 16,
};

const formGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 12,
};

const fieldLabelStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: "#5f6c7b",
  textTransform: "uppercase",
  letterSpacing: 0.6,
};

const checkboxLabelStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#334155",
  fontWeight: 600,
};

const insightCardStyle: CSSProperties = {
  border: "1px solid rgba(10,50,79,0.08)",
  borderRadius: 16,
  padding: 12,
  background: "rgba(248,250,252,0.96)",
};

const mutedTextStyle: CSSProperties = {
  color: "#6b7280",
  fontSize: 13,
};

const miniButtonStyle: CSSProperties = {
  width: "auto",
  padding: "8px 12px",
  fontSize: 12,
};

function formatPercent(value?: number | null) {
  if (value == null) {
    return "-";
  }
  return `${Number(value).toFixed(4)}%`;
}

function formatNumber(value?: number | null) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 }).format(value || 0);
}
