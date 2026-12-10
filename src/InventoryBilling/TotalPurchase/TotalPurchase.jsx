import html2pdf from "html2pdf.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  clearAllPurchaseData,
  deletePurchaseSupplier,
  deletePurchaseTransaction,
  fetchTotalPurchase,
  renamePurchaseSupplier,
} from "../../Fetures/Inventory/TotalPurchaseSlice";
import styles from "./TotalPurchase.module.css";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const money = (value) => `BDT ${Number(value || 0).toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;
const getDate = (purchase) => {
  const raw = purchase.purchasedAt || purchase.date || purchase.createdAt;
  return raw ? new Date(`${String(raw).slice(0, 10)}T00:00:00`) : null;
};
const dateLabel = (purchase) => {
  const date = getDate(purchase);
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-US") : "N/A";
};
const dateKey = (date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, "0"),
  String(date.getDate()).padStart(2, "0"),
].join("-");
const toIsoDate = (value) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return `${match[3]}-${match[1]}-${match[2]}`;
};

function SupplierPurchasePdf({ supplierName, purchases, totalAmount, paidAmount, dueAmount }) {
  return (
    <div className={styles.supplierPdfDocument}>
      <header className={styles.supplierPdfTitle}>
        <span>PURCHASE SUPPLIER DETAILS</span>
        <h1>{supplierName.toUpperCase()}</h1>
      </header>

      <div className={styles.supplierPdfSummary}>
        <div>
          <span>Purchase Transactions</span>
          <strong>{purchases.length}</strong>
        </div>
        <div>
          <span>Total Purchase</span>
          <strong>{money(totalAmount)}</strong>
        </div>
      </div>

      <table className={styles.supplierPdfTable}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Purchased Items</th>
            <th>Total</th>
            <th>Paid</th>
            <th>Due</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((purchase) => {
            const transactionTotal = Number(purchase.totalAmount) || 0;
            const transactionPaid = Number(purchase.paidAmount) || 0;
            const transactionDue = Math.max(0, Number((transactionTotal - transactionPaid).toFixed(2)));
            return (
              <tr key={purchase.id}>
                <td>{dateLabel(purchase)}</td>
                <td>
                  <table className={styles.supplierPdfItemsTable}>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchase.items.map((item) => (
                        <tr key={`${purchase.id}-${item.id}`}>
                          <td>{item.productName}</td>
                          <td>{item.quantity}</td>
                          <td>{money(item.unitPrice)}</td>
                          <td>{money(item.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </td>
                <td>{money(transactionTotal)}</td>
                <td>{money(transactionPaid)}</td>
                <td>{money(transactionDue)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan="2">Company total</td>
            <td>{money(totalAmount)}</td>
            <td>{money(paidAmount)}</td>
            <td>{money(dueAmount)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function TotalPurchase() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const supplierDetailsRef = useRef(null);
  const { supplierName: activeSupplier } = useParams();
  const { items: purchases, loading, error } = useSelector((state) => state.totalPurchase);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [working, setWorking] = useState("");
  const [actionError, setActionError] = useState("");
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const refresh = useCallback((silent = false) => {
    dispatch(fetchTotalPurchase({ silent }));
  }, [dispatch]);

  useEffect(() => {
    refresh();
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refresh(true);
    };
    const timer = window.setInterval(refreshIfVisible, 30000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refresh]);

  const filteredPurchases = useMemo(() => purchases.filter((purchase) => {
    const nameMatches = !searchTerm.trim() || purchase.items.some((item) =>
      item.productName.toLowerCase().includes(searchTerm.trim().toLowerCase())
    );
    const date = getDate(purchase);
    const filterDate = selectedDate ? toIsoDate(selectedDate) : "";
    if (!date) return nameMatches && !selectedDate && !selectedMonth && !selectedDay;
    return nameMatches &&
      (!selectedDate || (filterDate && dateKey(date) === filterDate)) &&
      (!selectedMonth || String(date.getMonth() + 1) === selectedMonth) &&
      (!selectedDay || String(date.getDate()) === selectedDay);
  }), [purchases, searchTerm, selectedDate, selectedMonth, selectedDay]);

  const suppliers = useMemo(() => {
    const grouped = new Map();
    for (const purchase of filteredPurchases) {
      const name = purchase.supplierName || "Unspecified supplier";
      const group = grouped.get(name) || { name, transactions: [], total: 0 };
      group.transactions.push(purchase);
      group.total += Number(purchase.totalAmount) || 0;
      grouped.set(name, group);
    }
    return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredPurchases]);

  const selectedTransactions = useMemo(() =>
    filteredPurchases.filter((purchase) => (purchase.supplierName || "Unspecified supplier") === activeSupplier),
  [filteredPurchases, activeSupplier]);
  const visiblePurchases = activeSupplier ? selectedTransactions : filteredPurchases;
  const companyTotal = selectedTransactions.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0);
  const companyPaid = selectedTransactions.reduce((sum, purchase) => sum + (Number(purchase.paidAmount) || 0), 0);
  const companyDue = Math.max(0, Number((companyTotal - companyPaid).toFixed(2)));
  const grandTotal = suppliers.reduce((sum, supplier) => sum + supplier.total, 0);
  const visibleTotal = visiblePurchases.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0);

  function resetFilters() {
    setSearchTerm("");
    setSelectedDate("");
    setSelectedMonth("");
    setSelectedDay("");
  }

  async function runAction(key, action) {
    setWorking(key);
    setActionError("");
    try {
      await dispatch(action()).unwrap();
      await refresh(true);
      return true;
    } catch (requestError) {
      setActionError(String(requestError || "The purchase request could not be completed."));
      return false;
    } finally {
      setWorking("");
    }
  }

  function clearPurchases() {
    if (!window.confirm("Clear all purchase transactions? Stock will be adjusted where possible.")) return;
    runAction("all", () => clearAllPurchaseData());
  }

  function editSupplier(name) {
    const newName = window.prompt("Update supplier / company name:", name)?.trim();
    if (!newName || newName === name) return;
    runAction(name, () => renamePurchaseSupplier({ currentName: name, newName }));
  }

  function removeSupplier(name) {
    if (!window.confirm(`Delete all purchase transactions for ${name}?`)) return;
    runAction(name, () => deletePurchaseSupplier(name)).then((deleted) => {
      if (deleted && activeSupplier === name) navigate("/InventoryBilling/TotalPurchase");
    });
  }

  function removeTransaction(purchase) {
    if (!window.confirm(`Delete this purchase transaction from ${purchase.supplierName}? Stock will be reduced.`)) return;
    runAction(purchase.id, () => deletePurchaseTransaction(purchase.id));
  }

  function editTransaction(purchase) {
    navigate(`/InventoryBilling/Purchase?edit=${encodeURIComponent(purchase.id)}&returnTo=${encodeURIComponent(location.pathname)}`);
  }

  async function downloadSupplierPdf() {
    if (!supplierDetailsRef.current || selectedTransactions.length === 0) {
      setActionError("There is no supplier purchase data to download.");
      return;
    }

    setIsGeneratingPdf(true);
    setActionError("");
    const safeSupplierName = activeSupplier.replace(/[^a-z0-9-]+/gi, "_").replace(/^_+|_+$/g, "") || "Supplier";
    try {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const element = supplierDetailsRef.current;
      if (!element) throw new Error("Supplier purchase report is not available.");
      await html2pdf().set({
        margin: [10, 8, 10, 8],
        filename: `Purchase_Details_${safeSupplierName}_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          scrollX: 0,
          scrollY: 0,
          backgroundColor: "#ffffff",
          windowWidth: 1200,
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "landscape" },
        pagebreak: { mode: ["css", "legacy"] },
      }).from(element).save();
    } catch (pdfError) {
      console.error("Supplier purchase PDF generation failed:", pdfError);
      setActionError("Could not download the supplier purchase PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  if (loading && purchases.length === 0) {
    return <div className={styles.loadingState}>Loading purchase transactions…</div>;
  }
  if (error && purchases.length === 0) {
    return <div className={styles.errorState}>Unable to load purchases: {error}<button onClick={() => refresh()}>Retry</button></div>;
  }

  return (
    <div className={styles.purchaseContainer}>
      <div className={styles.purchaseHeader}>
        <div>
          <h2>{activeSupplier ? "Purchase Supplier Details" : "Total Purchase"}</h2>
          <p>{activeSupplier ? "Transaction history for this supplier" : "Purchase totals grouped by supplier company"}</p>
        </div>
        {activeSupplier ? (
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.pdfButton}
              onClick={downloadSupplierPdf}
              disabled={isGeneratingPdf || selectedTransactions.length === 0}
            >
              {isGeneratingPdf ? "Generating PDF…" : "Download Supplier PDF"}
            </button>
            <button className={styles.secondaryButton} onClick={() => navigate("/InventoryBilling/TotalPurchase")}>
              Back to Summary
            </button>
          </div>
        ) : (
          <button className={styles.clearButton} disabled={!purchases.length || working === "all"} onClick={clearPurchases}>
            {working === "all" ? "Clearing…" : "Clear All Purchase Data"}
          </button>
        )}
      </div>
      {error ? <p role="alert" className={styles.errorBanner}>Purchase refresh failed: {error}</p> : null}
      {actionError ? <p role="alert" className={styles.errorBanner}>{actionError}</p> : null}

      <div
        ref={activeSupplier ? supplierDetailsRef : null}
        className={activeSupplier
          ? `${styles.supplierPdfContent} ${isGeneratingPdf ? styles.supplierPdfExport : ""}`
          : undefined}
      >
      {activeSupplier && isGeneratingPdf ? (
        <SupplierPurchasePdf
          supplierName={activeSupplier}
          purchases={selectedTransactions}
          totalAmount={companyTotal}
          paidAmount={companyPaid}
          dueAmount={companyDue}
        />
      ) : (
      <>
      {activeSupplier ? (
        <>
          <div className={styles.supplierBanner}>
            <span>PURCHASE SUPPLIER DETAILS</span>
            <strong>{activeSupplier.toUpperCase()}</strong>
          </div>
          <div className={styles.summaryCards}>
            <div className={styles.card}>
              <h4>Purchase Transactions</h4>
              <h3>{selectedTransactions.length}</h3>
            </div>
            <div className={styles.card}>
              <h4>Total Purchase</h4>
              <h3>{money(companyTotal)}</h3>
            </div>
            <div className={styles.card}>
              <h4>Paid</h4>
              <h3>{money(companyPaid)}</h3>
            </div>
            <div className={styles.card}>
              <h4>Due</h4>
              <h3>{money(companyDue)}</h3>
            </div>
          </div>
        </>
      ) : null}

      <div className={styles.filterCard} data-html2canvas-ignore={activeSupplier ? "true" : undefined}>
        <div className={styles.filterGrid}>
          <div className={styles.filterItem}>
            <label htmlFor="purchase-search">Search Item</label>
            <input id="purchase-search" type="text" placeholder="Item name..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
          <div className={styles.filterItem}>
            <label htmlFor="purchase-date-filter">Specific Date</label>
            <input id="purchase-date-filter" type="text" placeholder="mm/dd/yyyy" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
          </div>
          <div className={styles.filterItem}>
            <label htmlFor="purchase-month-filter">Month</label>
            <select id="purchase-month-filter" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
              <option value="">All Months</option>
              {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </select>
          </div>
          <div className={styles.filterItem}>
            <label htmlFor="purchase-day-filter">Day</label>
            <select id="purchase-day-filter" value={selectedDay} onChange={(event) => setSelectedDay(event.target.value)}>
              <option value="">All Days</option>
              {Array.from({ length: 31 }, (_, index) => index + 1)
                .map((day) => <option key={day} value={day}>{day}</option>)}
            </select>
          </div>
          <div className={`${styles.filterItem} ${styles.btnBox}`}>
            <button className={styles.resetBtn} onClick={resetFilters}>Reset Filters</button>
          </div>
        </div>
      </div>

      <section className={styles.tableSection}>
        <h3 className={styles.sectionHeading}>{activeSupplier ? "Purchase Transactions" : "Purchase Details"}</h3>
        {activeSupplier ? (
          selectedTransactions.length ? selectedTransactions.map((purchase) => {
            const transactionTotal = Number(purchase.totalAmount) || 0;
            const transactionPaid = Number(purchase.paidAmount) || 0;
            const transactionDue = Math.max(0, Number((transactionTotal - transactionPaid).toFixed(2)));
            return (
              <article className={styles.transactionCard} key={purchase.id}>
                <div className={styles.transactionHeader}>
                  <h4>Purchase on {dateLabel(purchase)}</h4>
                  <div className={styles.actionBtnGroup} data-html2canvas-ignore="true">
                    <button className={styles.editBtn} onClick={() => editTransaction(purchase)}>Edit</button>
                    <button className={styles.deleteBtn} disabled={working === purchase.id} onClick={() => removeTransaction(purchase)}>
                      {working === purchase.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>
                <div className={styles.tableWrapper}>
                  <table className={`${styles.purchaseTable} ${styles.transactionTable}`}>
                    <thead>
                      <tr>
                        <th>Item Description</th>
                        <th className={styles.textRight}>QTY</th>
                        <th className={styles.textRight}>Purchase Price</th>
                        <th className={styles.textRight}>Selling Price</th>
                        <th className={styles.textRight}>Total Purchase</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchase.items.map((item) => (
                        <tr key={`${purchase.id}-${item.id}`}>
                          <td>{item.productName}</td>
                          <td className={styles.textRight}>{item.quantity}</td>
                          <td className={styles.textRight}>{money(item.unitPrice)}</td>
                          <td className={styles.textRight}>{money(item.sellingPrice)}</td>
                          <td className={styles.textRight}>{money(item.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan="4" className={`${styles.textRight} ${styles.bold}`}>Transaction Total</td>
                        <td className={`${styles.textRight} ${styles.bold}`}>{money(transactionTotal)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4" className={`${styles.textRight} ${styles.bold}`}>Paid</td>
                        <td className={`${styles.textRight} ${styles.bold}`}>{money(transactionPaid)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4" className={`${styles.textRight} ${styles.bold}`}>Due</td>
                        <td className={`${styles.textRight} ${styles.bold}`}>{money(transactionDue)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </article>
            );
          }) : (
            <p className={styles.noData}>No purchase transactions match these filters.</p>
          )
        ) : (
          <div className={styles.tableWrapper}>
            <table className={`${styles.purchaseTable} ${styles.purchaseDetailsTable}`}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Item Description</th>
                  <th className={styles.textRight}>QTY</th>
                  <th className={styles.textRight}>Purchase Price</th>
                  <th className={styles.textRight}>Selling Price</th>
                  <th className={styles.textRight}>Total Purchase</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visiblePurchases.length ? visiblePurchases.flatMap((purchase) =>
                  purchase.items.map((item, index) => (
                    <tr key={`${purchase.id}-${item.id}`}>
                      {index === 0 ? <td className={styles.bold} rowSpan={purchase.items.length}>{dateLabel(purchase)}</td> : null}
                      <td>{item.productName}</td>
                      <td className={styles.textRight}>{item.quantity}</td>
                      <td className={styles.textRight}>{money(item.unitPrice)}</td>
                      <td className={styles.textRight}>{money(item.sellingPrice)}</td>
                      <td className={styles.textRight}>{money(item.totalPrice)}</td>
                      {index === 0 ? (
                        <td rowSpan={purchase.items.length}>
                          <div className={styles.actionBtnGroup}>
                            <button className={styles.editBtn} onClick={() => editTransaction(purchase)}>Edit</button>
                            <button className={styles.deleteBtn} disabled={working === purchase.id} onClick={() => removeTransaction(purchase)}>
                              {working === purchase.id ? "Deleting…" : "Delete"}
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="7" className={styles.noData}>No purchase items match these filters.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="5" className={`${styles.textRight} ${styles.bold}`}>Total purchase</td>
                  <td className={`${styles.textRight} ${styles.bold}`}>{money(visibleTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
      </>
      )}
      </div>

      {!activeSupplier ? (
        <section className={styles.tableSection}>
          <h3 className={styles.sectionHeading}>Company-wise Purchase Summary</h3>
          <div className={styles.tableWrapper}>
            <table className={`${styles.purchaseTable} ${styles.companySummaryTable}`}>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Purchase Transactions</th>
                  <th className={styles.textRight}>Total Purchase</th>
                  <th className={styles.textCenter}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.length ? suppliers.map((supplier) => (
                  <tr key={supplier.name}>
                    <td>
                      <button className={styles.companyLink} onClick={() => navigate(`/InventoryBilling/TotalPurchase/supplier/${encodeURIComponent(supplier.name)}`)}>
                        {supplier.name}
                      </button>
                    </td>
                    <td>{supplier.transactions.length}</td>
                    <td className={`${styles.textRight} ${styles.bold}`}>{money(supplier.total)}</td>
                    <td>
                      <div className={styles.actionBtnGroup}>
                        <button className={styles.editBtn} disabled={working === supplier.name} onClick={() => editSupplier(supplier.name)}>Edit</button>
                        <button className={styles.deleteBtn} disabled={working === supplier.name} onClick={() => removeSupplier(supplier.name)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="4" className={styles.noData}>No purchase transactions match these filters.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="2" className={`${styles.textRight} ${styles.bold}`}>Grand Total</td>
                  <td className={`${styles.textRight} ${styles.bold} ${styles.textPrimary}`}>{money(grandTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default TotalPurchase;
