import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  clearStatus,
  savePurchaseData,
  updatePurchaseData,
} from "../../../Fetures/Inventory/PurchaseSlice";
import { fetchTotalPurchase } from "../../../Fetures/Inventory/TotalPurchaseSlice";
import Style from "./PurchaseInput.module.css";

let rowSequence = 0;
const makeRow = (item = {}) => ({
  rowId: ++rowSequence,
  ItemsName: item.productName || "",
  QTY: item.quantity || "",
  UnitPrice: item.unitPrice || "",
  SalingPrice: item.sellingPrice || "",
});
const getToday = () => {
  const today = new Date();
  return `${String(today.getMonth() + 1).padStart(2, "0")}/${String(today.getDate()).padStart(2, "0")}/${today.getFullYear()}`;
};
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
const displayDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
  return match ? `${match[2]}/${match[3]}/${match[1]}` : "";
};
const money = (value) => `BDT ${Number(value || 0).toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;
const lineTotal = (item) => Number((
  (Number(item.QTY) || 0) * (Number(item.UnitPrice) || 0)
).toFixed(2));

function PurchaseInput() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const returnTo = searchParams.get("returnTo");
  const { loading, error } = useSelector((state) => state.purchase);
  const purchases = useSelector((state) => state.totalPurchase.items);
  const [items, setItems] = useState(() => [makeRow()]);
  const [purchaseDate, setPurchaseDate] = useState(getToday);
  const [supplierName, setSupplierName] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [message, setMessage] = useState("");
  const hydratedEditId = useRef(null);

  useEffect(() => {
    dispatch(fetchTotalPurchase({ silent: true }));
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        dispatch(fetchTotalPurchase({ silent: true }));
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [dispatch]);

  useEffect(() => {
    if (!editId) {
      hydratedEditId.current = null;
      return;
    }
    if (hydratedEditId.current === editId) return;
    const purchase = purchases.find((entry) => entry.id === editId);
    if (!purchase) return;
    const timer = window.setTimeout(() => {
      setItems(purchase.items.map(makeRow));
      setPurchaseDate(displayDate(purchase.purchasedAt));
      setSupplierName(purchase.supplierName || "");
      setPaidAmount(purchase.paidAmount || "0");
      hydratedEditId.current = editId;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [editId, purchases]);

  const supplierOptions = useMemo(() => [...new Set(
    purchases.map((purchase) => purchase.supplierName).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b)), [purchases]);
  const totalPurchase = items.reduce((sum, item) => sum + lineTotal(item), 0);
  const paidAmountNumber = Number(paidAmount) || 0;
  const dueAmount = Math.max(0, Number((totalPurchase - paidAmountNumber).toFixed(2)));

  const handleInput = (index, event) => {
    const { name, value } = event.target;
    setItems((current) => current.map((item, rowIndex) =>
      rowIndex === index ? { ...item, [name]: value } : item
    ));
  };

  const resetForm = () => {
    setItems([makeRow()]);
    setPurchaseDate(getToday());
    setSupplierName("");
    setPaidAmount("0");
    setMessage("");
    dispatch(clearStatus());
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    const isoDate = toIsoDate(purchaseDate);
    if (!isoDate) {
      setMessage("Enter a valid Purchase Date in MM/DD/YYYY format.");
      return;
    }
    if (!supplierName.trim()) {
      setMessage("Supplier / Company is required.");
      return;
    }
    if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(paidAmount) || Number(paidAmount) < 0) {
      setMessage("Enter a valid non-negative paid amount.");
      return;
    }
    if (Number(paidAmount) > totalPurchase) {
      setMessage("Paid Amount cannot exceed the Total Purchase.");
      return;
    }
    const invalidItem = items.find((item) =>
      !item.ItemsName.trim() ||
      !/^\d{1,9}(?:\.\d{1,3})?$/.test(item.QTY) || Number(item.QTY) <= 0 ||
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(item.UnitPrice) ||
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(item.SalingPrice || "0")
    );
    if (invalidItem) {
      setMessage("Enter a name, positive quantity, and valid prices for every item row.");
      return;
    }

    const purchase = {
      date: isoDate,
      supplierName: supplierName.trim(),
      paidAmount,
      items: items.map((item) => ({
        productName: item.ItemsName.trim(),
        quantity: item.QTY,
        unitPrice: item.UnitPrice,
        sellingPrice: item.SalingPrice || "0",
      })),
    };
    try {
      if (editId) {
        await dispatch(updatePurchaseData({ id: editId, purchase })).unwrap();
        await dispatch(fetchTotalPurchase()).unwrap();
        navigate(returnTo || "/InventoryBilling/TotalPurchase", { replace: true });
        return;
      }
      await dispatch(savePurchaseData(purchase)).unwrap();
      await dispatch(fetchTotalPurchase()).unwrap();
      resetForm();
      setMessage("Purchase saved successfully.");
    } catch (saveError) {
      setMessage(String(saveError || "The purchase could not be saved."));
    }
  }

  const existingEdit = editId && purchases.find((purchase) => purchase.id === editId);

  return (
    <div className={Style.PurchaseInputContainer}>
      <div className={Style.headingContainer}>
        <h2 className={Style.heading_3}>{editId ? "Edit Purchase" : "Purchase Entry Form"}</h2>
        {editId ? (
          <button
            type="button"
            className={Style.cancelBtn}
            onClick={() => navigate(returnTo || "/InventoryBilling/TotalPurchase")}
          >
            Cancel Edit
          </button>
        ) : null}
      </div>
      {editId && !existingEdit && !error ? <p role="status">Loading purchase details…</p> : null}
      <form onSubmit={handleSubmit}>
        <div className={Style.purchaseMeta}>
          <label className={Style.metaField}>
            Purchase Date <span>MM/DD/YYYY</span>
            <input
              type="text"
              placeholder="MM/DD/YYYY"
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
              required
            />
          </label>
          <label className={Style.metaField}>
            Supplier / Company
            <input
              type="text"
              list="purchase-supplier-suggestions"
              placeholder="Supplier or company name"
              value={supplierName}
              onChange={(event) => setSupplierName(event.target.value)}
              required
            />
            <datalist id="purchase-supplier-suggestions">
              {supplierOptions.map((supplier) => <option key={supplier} value={supplier} />)}
            </datalist>
          </label>
          <label className={Style.metaField}>
            Paid Amount (BDT)
            <input
              type="number"
              min="0"
              max={totalPurchase || 0}
              step="0.01"
              value={paidAmount}
              onChange={(event) => setPaidAmount(event.target.value)}
              required
            />
          </label>
        </div>

        <div className={Style.liveSummary} aria-live="polite">
          <div><span>Total Purchase</span><strong>{money(totalPurchase)}</strong></div>
          <div><span>Paid Amount</span><strong>{money(paidAmountNumber)}</strong></div>
          <div><span>Due Amount</span><strong>{money(dueAmount)}</strong></div>
        </div>

        {message || error ? (
          <p className={error && !message ? Style.errorMessage : Style.statusMessage} role="alert">
            {message || error}
          </p>
        ) : null}
        <div className={Style.tableWrapper}>
          <table className={Style.table}>
            <thead>
              <tr>
                <th className={Style.narrow}>SL</th>
                <th>Item Name</th>
                <th className={Style.medium}>Qty</th>
                <th className={Style.medium}>Unit Price</th>
                <th className={Style.medium}>Total Price</th>
                <th className={Style.medium}>Selling Price</th>
                <th className={Style.narrow}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.rowId}>
                  <td className={Style.narrow} data-label="SL">{index + 1}</td>
                  <td data-label="Item Name">
                    <input
                      type="text"
                      name="ItemsName"
                      placeholder="Item name"
                      value={item.ItemsName}
                      onChange={(event) => handleInput(index, event)}
                      required
                    />
                  </td>
                  <td className={Style.medium} data-label="Qty">
                    <input
                      type="number"
                      name="QTY"
                      min="0.001"
                      step="0.001"
                      placeholder="0"
                      value={item.QTY}
                      onChange={(event) => handleInput(index, event)}
                      required
                    />
                  </td>
                  <td className={Style.medium} data-label="Unit Price">
                    <input
                      type="number"
                      name="UnitPrice"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={item.UnitPrice}
                      onChange={(event) => handleInput(index, event)}
                      required
                    />
                  </td>
                  <td className={Style.medium} data-label="Total Price">
                    <input
                      type="text"
                      value={money(lineTotal(item))}
                      readOnly
                      className={Style.readOnlyInput}
                    />
                  </td>
                  <td className={Style.medium} data-label="Selling Price">
                    <input
                      type="number"
                      name="SalingPrice"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={item.SalingPrice}
                      onChange={(event) => handleInput(index, event)}
                      required
                    />
                  </td>
                  <td className={Style.narrow} data-label="Action">
                    <button
                      type="button"
                      className={Style.deleteBtn}
                      disabled={items.length === 1}
                      onClick={() => setItems((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={Style.buttonGroup}>
          <div className={Style.leftButtons}>
            <button type="button" className={Style.addBtn} onClick={() => setItems((current) => [...current, makeRow()])}>
              + Add Item Row
            </button>
            <button type="button" className={Style.resetBtn} onClick={resetForm}>
              Reset
            </button>
          </div>
          <button type="submit" className={Style.submitBtn} disabled={loading}>
            {loading ? "Saving…" : editId ? "Update Purchase" : "Submit All Purchases"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PurchaseInput;
