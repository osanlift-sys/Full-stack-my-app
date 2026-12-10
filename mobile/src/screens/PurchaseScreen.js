import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

const syncIntervalMs = 30000;
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
let nextRowId = 0;

const money = (value) => `BDT ${Number(value || 0).toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

function blankRow(item = {}) {
  return {
    id: ++nextRowId,
    productName: item.productName || "",
    quantity: item.quantity || "",
    unitPrice: item.unitPrice || "",
    sellingPrice: item.sellingPrice || "",
  };
}

function todayDisplay() {
  const today = new Date();
  return `${String(today.getMonth() + 1).padStart(2, "0")}/${String(today.getDate()).padStart(2, "0")}/${today.getFullYear()}`;
}

function toIsoDate(value) {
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
}

function displayDate(value) {
  const isoDate = String(value || "").slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? `${match[2]}/${match[3]}/${match[1]}` : "N/A";
}

function dateKey(purchase) {
  return String(purchase.purchasedAt || purchase.date || purchase.createdAt || "").slice(0, 10);
}

function lineTotal(item) {
  return Number(((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)).toFixed(2));
}

function Field({ label, onChangeText, value, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        onChangeText={onChangeText}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
        {...props}
      />
    </View>
  );
}

function Notice({ children, error = false }) {
  if (!children) return null;
  return (
    <View style={[styles.notice, error && styles.errorNotice]}>
      <Text style={[styles.noticeText, error && styles.errorText]}>{children}</Text>
    </View>
  );
}

export default function PurchaseScreen({ initialView = "entry", initialSupplier = "" }) {
  const [view, setView] = useState(initialSupplier ? "detail" : initialView);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [working, setWorking] = useState("");

  const [rows, setRows] = useState([blankRow()]);
  const [purchaseDate, setPurchaseDate] = useState(todayDisplay);
  const [supplierName, setSupplierName] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [formMessage, setFormMessage] = useState("");
  const [formMessageIsSuccess, setFormMessageIsSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(initialSupplier);

  const [searchItem, setSearchItem] = useState("");
  const [specificDate, setSpecificDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [picker, setPicker] = useState("");
  const [supplierModal, setSupplierModal] = useState(false);
  const [supplierDraft, setSupplierDraft] = useState("");
  const [renamingSupplier, setRenamingSupplier] = useState("");

  const loadPurchases = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const allPurchases = [];
      let page = 1;
      let total = 0;
      do {
        const result = await apiRequest(`/purchases?limit=100&page=${page}`);
        if (!Array.isArray(result?.items) || !Number.isFinite(Number(result.total))) {
          throw new Error("The purchase response is missing its transaction list.");
        }
        allPurchases.push(...result.items);
        total = Number(result.total);
        if (result.items.length === 0 && allPurchases.length < total) {
          throw new Error("The purchase list ended before all transactions were loaded.");
        }
        page += 1;
      } while (allPurchases.length < total);
      setPurchases(allPurchases);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(() => loadPurchases(true), 0);
    const timer = setInterval(() => loadPurchases(true), syncIntervalMs);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") loadPurchases(true);
    });
    return () => {
      clearTimeout(initialLoad);
      clearInterval(timer);
      listener.remove();
    };
  }, [loadPurchases]);

  const supplierOptions = useMemo(() => [...new Set(
    purchases.map((purchase) => purchase.supplierName).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b)), [purchases]);

  const totalPurchase = rows.reduce((sum, item) => sum + lineTotal(item), 0);
  const dueAmount = totalPurchase - (Number(paidAmount) || 0);

  const filteredPurchases = useMemo(() => purchases.filter((purchase) => {
    const itemMatches = !searchItem.trim() || purchase.items.some((item) =>
      item.productName.toLowerCase().includes(searchItem.trim().toLowerCase())
    );
    const key = dateKey(purchase);
    if (!key) return itemMatches && !specificDate && !selectedMonth && !selectedDay;
    const [year, month, day] = key.split("-").map(Number);
    const isoFilterDate = specificDate ? toIsoDate(specificDate) : null;
    return itemMatches &&
      (!specificDate || (isoFilterDate && key === isoFilterDate)) &&
      (!selectedMonth || month === Number(selectedMonth)) &&
      (!selectedDay || day === Number(selectedDay)) &&
      Boolean(year);
  }), [purchases, searchItem, specificDate, selectedMonth, selectedDay]);

  const supplierGroups = useMemo(() => {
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

  const supplierTransactions = useMemo(() =>
    filteredPurchases.filter((purchase) =>
      (purchase.supplierName || "Unspecified supplier") === selectedSupplier
    ), [filteredPurchases, selectedSupplier]);
  const supplierTotal = supplierTransactions.reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0);
  const supplierPaid = supplierTransactions.reduce((sum, purchase) => sum + Number(purchase.paidAmount || 0), 0);

  function resetForm() {
    setRows([blankRow()]);
    setPurchaseDate(todayDisplay());
    setSupplierName("");
    setPaidAmount("0");
    setFormMessage("");
    setFormMessageIsSuccess(false);
  }

  function editPurchase(purchase) {
    setEditingId(purchase.id);
    setRows(purchase.items.map((item) => blankRow(item)));
    setPurchaseDate(displayDate(purchase.purchasedAt));
    setSupplierName(purchase.supplierName || "");
    setPaidAmount(String(purchase.paidAmount || "0"));
    setFormMessage("");
    setFormMessageIsSuccess(false);
    setView("entry");
  }

  async function submitPurchase() {
    setFormMessage("");
    setFormMessageIsSuccess(false);
    const isoDate = toIsoDate(purchaseDate);
    if (!isoDate) {
      setFormMessage("Enter a valid Purchase Date in MM/DD/YYYY format.");
      return;
    }
    if (!supplierName.trim()) {
      setFormMessage("Supplier / Company is required.");
      return;
    }
    if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(paidAmount) || Number(paidAmount) < 0) {
      setFormMessage("Enter a valid non-negative paid amount.");
      return;
    }
    const invalidRow = rows.find((item) =>
      !item.productName.trim() ||
      !/^\d{1,9}(?:\.\d{1,3})?$/.test(item.quantity) || Number(item.quantity) <= 0 ||
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(item.unitPrice) ||
      !/^\d{1,12}(?:\.\d{1,2})?$/.test(item.sellingPrice || "0")
    );
    if (invalidRow) {
      setFormMessage("Enter an item name, positive quantity, and valid prices for every row.");
      return;
    }

    setSaving(true);
    const payload = {
      date: isoDate,
      supplierName: supplierName.trim(),
      paidAmount,
      items: rows.map((item) => ({
        productName: item.productName.trim(),
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        sellingPrice: item.sellingPrice || "0",
      })),
    };
    try {
      await apiRequest(editingId ? `/purchases/${encodeURIComponent(editingId)}` : "/purchases", {
        method: editingId ? "PATCH" : "POST",
        body: payload,
      });
      await loadPurchases(true);
      if (editingId) {
        setEditingId(null);
        setView("summary");
        setFormMessage("");
      } else {
        resetForm();
        setFormMessage("Purchase saved successfully.");
        setFormMessageIsSuccess(true);
      }
    } catch (requestError) {
      setFormMessage(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function runAction(key, path, method, body) {
    setWorking(key);
    setActionError("");
    try {
      await apiRequest(path, { method, ...(body ? { body } : {}) });
      await loadPurchases(true);
      return true;
    } catch (requestError) {
      setActionError(requestError.message);
      return false;
    } finally {
      setWorking("");
    }
  }

  function clearAllPurchases() {
    Alert.alert(
      "Clear all purchase data?",
      "This deletes every purchase transaction and adjusts shared stock where possible.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear all", style: "destructive", onPress: () => runAction("all", "/purchases", "DELETE") },
      ]
    );
  }

  function deleteSupplier(name) {
    Alert.alert(
      "Delete supplier purchases?",
      `Delete all purchase transactions for ${name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const deleted = await runAction(name, `/purchases/suppliers/${encodeURIComponent(name)}`, "DELETE");
            if (deleted && selectedSupplier === name) setView("summary");
          },
        },
      ]
    );
  }

  function deleteTransaction(purchase) {
    Alert.alert(
      "Delete purchase transaction?",
      `Delete this transaction from ${purchase.supplierName}? Shared stock will be adjusted.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => runAction(
            purchase.id,
            `/purchases/${encodeURIComponent(purchase.id)}`,
            "DELETE"
          ),
        },
      ]
    );
  }

  function openSupplierRename(name) {
    setRenamingSupplier(name);
    setSupplierDraft(name);
    setSupplierModal(true);
  }

  async function saveSupplierName() {
    const newName = supplierDraft.trim();
    if (!newName) {
      setActionError("Supplier / Company name is required.");
      return;
    }
    if (newName === renamingSupplier) {
      setSupplierModal(false);
      return;
    }
    const saved = await runAction(renamingSupplier, "/purchases/suppliers", "PATCH", {
      currentName: renamingSupplier,
      newName,
    });
    if (saved) {
      if (selectedSupplier === renamingSupplier) setSelectedSupplier(newName);
      setSupplierModal(false);
    }
  }

  function resetFilters() {
    setSearchItem("");
    setSpecificDate("");
    setSelectedMonth("");
    setSelectedDay("");
  }

  const activePickerOptions = picker === "month"
    ? ["", ...months.map((_, index) => String(index + 1))]
    : ["", ...Array.from({ length: 31 }, (_, index) => String(index + 1))];
  const activePickerLabels = picker === "month"
    ? ["All Months", ...months]
    : ["All Days", ...Array.from({ length: 31 }, (_, index) => String(index + 1))];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={() => {
              setRefreshing(true);
              loadPurchases(true);
            }}
            refreshing={refreshing}
            tintColor={colors.accent}
          />
        }
      >
        {view === "entry" ? (
          <>
            <View style={styles.heading}>
              <View style={styles.headingCopy}>
                <Text style={styles.eyebrow}>SHARED INVENTORY</Text>
                <Text style={styles.title}>{editingId ? "Edit Purchase" : "Purchase Entry Form"}</Text>
              </View>
              <Pressable onPress={() => setView("summary")} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Total Purchase</Text>
              </Pressable>
            </View>

            <View style={styles.panel}>
              <Field
                autoCapitalize="none"
                label="Purchase Date (MM/DD/YYYY)"
                onChangeText={setPurchaseDate}
                placeholder="MM/DD/YYYY"
                value={purchaseDate}
              />
              <Field
                autoCapitalize="words"
                label="Supplier / Company"
                onChangeText={setSupplierName}
                placeholder="Supplier or company name"
                value={supplierName}
              />
              {supplierName.trim() ? (
                <View style={styles.suggestions}>
                  {supplierOptions
                    .filter((name) => name.toLowerCase().includes(supplierName.trim().toLowerCase()))
                    .slice(0, 5)
                    .map((name) => (
                      <Pressable key={name} onPress={() => setSupplierName(name)} style={styles.suggestion}>
                        <Text style={styles.suggestionText}>{name}</Text>
                      </Pressable>
                    ))}
                </View>
              ) : null}
              <Field
                keyboardType="decimal-pad"
                label="Paid Amount (BDT)"
                onChangeText={setPaidAmount}
                value={paidAmount}
              />
              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Total Purchase</Text>
                  <Text style={styles.kpiValue}>{money(totalPurchase)}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Due Amount</Text>
                  <Text style={styles.kpiValue}>{money(dueAmount)}</Text>
                </View>
              </View>
            </View>

            <Notice error={!formMessageIsSuccess}>{formMessage}</Notice>
            {rows.map((item, index) => (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>Item {index + 1} · SL {index + 1}</Text>
                  <Pressable
                    disabled={rows.length === 1}
                    onPress={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                  >
                    <Text style={[styles.dangerText, rows.length === 1 && styles.disabledText]}>Delete</Text>
                  </Pressable>
                </View>
                <Field
                  autoCapitalize="words"
                  label="Item Name"
                  onChangeText={(value) => setRows((current) => current.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, productName: value } : row
                  ))}
                  placeholder="Item name"
                  value={item.productName}
                />
                <View style={styles.twoColumns}>
                  <Field
                    keyboardType="decimal-pad"
                    label="Qty"
                    onChangeText={(value) => setRows((current) => current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, quantity: value } : row
                    ))}
                    placeholder="0"
                    value={item.quantity}
                  />
                  <Field
                    keyboardType="decimal-pad"
                    label="Unit Price"
                    onChangeText={(value) => setRows((current) => current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, unitPrice: value } : row
                    ))}
                    placeholder="0.00"
                    value={item.unitPrice}
                  />
                </View>
                <View style={styles.twoColumns}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Total Price</Text>
                    <View style={styles.readOnly}>
                      <Text style={styles.readOnlyText}>{money(lineTotal(item))}</Text>
                    </View>
                  </View>
                  <Field
                    keyboardType="decimal-pad"
                    label="Selling Price"
                    onChangeText={(value) => setRows((current) => current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, sellingPrice: value } : row
                    ))}
                    placeholder="0.00"
                    value={item.sellingPrice}
                  />
                </View>
              </View>
            ))}

            <View style={styles.formActions}>
              <Pressable onPress={() => setRows((current) => [...current, blankRow()])} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>+ Add Item Row</Text>
              </Pressable>
              <Pressable onPress={resetForm} style={styles.ghostButton}>
                <Text style={styles.ghostButtonText}>Reset</Text>
              </Pressable>
            </View>
            <Pressable disabled={saving} onPress={submitPurchase} style={[styles.primaryButton, saving && styles.disabledButton]}>
              {saving
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.primaryButtonText}>{editingId ? "Update Purchase" : "Submit All Purchases"}</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.heading}>
              <View style={styles.headingCopy}>
                <Text style={styles.eyebrow}>SHARED INVENTORY</Text>
                <Text style={styles.title}>{view === "detail" ? "Supplier Details" : "Total Purchase"}</Text>
              </View>
              {view === "detail" ? (
                <Pressable onPress={() => setView("summary")} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Back</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    setEditingId(null);
                    resetForm();
                    setView("entry");
                  }}
                  style={styles.primarySmallButton}
                >
                  <Text style={styles.primaryButtonText}>+ Purchase</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.subtitle}>
              {view === "detail" ? "Transaction history for this supplier" : "Company-wise Purchase Summary"}
            </Text>
            {view === "summary" ? (
              <View style={styles.headerActions}>
                <Text style={styles.helperText}>Purchase totals grouped by supplier company</Text>
                <Pressable
                  disabled={!purchases.length || working === "all"}
                  onPress={clearAllPurchases}
                  style={[styles.dangerButton, (!purchases.length || working === "all") && styles.disabledButton]}
                >
                  <Text style={styles.dangerButtonText}>{working === "all" ? "Clearing…" : "Clear All Purchase Data"}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.supplierBanner}>
                <Text style={styles.bannerLabel}>PURCHASE SUPPLIER DETAILS</Text>
                <Text style={styles.bannerName}>{selectedSupplier.toUpperCase()}</Text>
              </View>
            )}

            {error ? <Notice error>{error}</Notice> : null}
            {actionError ? <Notice error>{actionError}</Notice> : null}
            {loading && purchases.length === 0 ? (
              <View style={styles.loadingState}>
                <ActivityIndicator color={colors.accent} size="large" />
                <Text style={styles.helperText}>Loading purchase transactions…</Text>
              </View>
            ) : error && purchases.length === 0 ? (
              <Pressable onPress={() => loadPurchases()} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Retry</Text>
              </Pressable>
            ) : (
              <>
                <View style={styles.filters}>
                  <Field
                    autoCapitalize="none"
                    label="Search Item"
                    onChangeText={setSearchItem}
                    placeholder="Item name..."
                    value={searchItem}
                  />
                  <Field
                    autoCapitalize="none"
                    label="Specific Date (MM/DD/YYYY)"
                    onChangeText={setSpecificDate}
                    placeholder="MM/DD/YYYY"
                    value={specificDate}
                  />
                  <View style={styles.twoColumns}>
                    <View style={styles.field}>
                      <Text style={styles.label}>Month</Text>
                      <Pressable onPress={() => setPicker("month")} style={styles.select}>
                        <Text style={styles.selectText}>{selectedMonth ? months[Number(selectedMonth) - 1] : "All Months"}</Text>
                      </Pressable>
                    </View>
                    <View style={styles.field}>
                      <Text style={styles.label}>Day</Text>
                      <Pressable onPress={() => setPicker("day")} style={styles.select}>
                        <Text style={styles.selectText}>{selectedDay || "All Days"}</Text>
                      </Pressable>
                    </View>
                  </View>
                  <Pressable onPress={resetFilters} style={styles.ghostButton}>
                    <Text style={styles.ghostButtonText}>Reset Filters</Text>
                  </Pressable>
                </View>

                {view === "detail" ? (
                  <>
                    <View style={styles.kpiRow}>
                      <View style={styles.kpiCard}>
                        <Text style={styles.kpiLabel}>Purchase Transactions</Text>
                        <Text style={styles.kpiValue}>{supplierTransactions.length}</Text>
                      </View>
                      <View style={styles.kpiCard}>
                        <Text style={styles.kpiLabel}>Total Purchase</Text>
                        <Text style={styles.kpiValue}>{money(supplierTotal)}</Text>
                      </View>
                    </View>
                    {supplierTransactions.length ? supplierTransactions.map((purchase) => (
                      <View key={purchase.id} style={styles.transactionCard}>
                        <Text style={styles.transactionDate}>{displayDate(purchase.purchasedAt)}</Text>
                        <Text style={styles.label}>PURCHASED ITEMS</Text>
                        {(purchase.items || []).map((item) => (
                          <View key={item.id} style={styles.purchaseItem}>
                            <Text style={styles.purchaseItemName}>{item.productName}</Text>
                            <Text style={styles.purchaseItemMeta}>
                              Qty {item.quantity} · {money(item.unitPrice)} each
                            </Text>
                            <Text style={styles.purchaseItemTotal}>{money(item.totalPrice)}</Text>
                          </View>
                        ))}
                        <View style={styles.transactionTotals}>
                          <Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{money(purchase.totalAmount)}</Text>
                          <Text style={styles.totalLabel}>Paid</Text><Text style={styles.totalValue}>{money(purchase.paidAmount)}</Text>
                          <Text style={styles.totalLabel}>Due</Text><Text style={styles.totalValue}>
                            {money(Number(purchase.totalAmount) - Number(purchase.paidAmount))}
                          </Text>
                        </View>
                        <View style={styles.rowActions}>
                          <Pressable onPress={() => editPurchase(purchase)} style={styles.actionButton}>
                            <Text style={styles.actionText}>Edit</Text>
                          </Pressable>
                          <Pressable
                            disabled={working === purchase.id}
                            onPress={() => deleteTransaction(purchase)}
                            style={styles.actionButton}
                          >
                            <Text style={styles.dangerText}>{working === purchase.id ? "Deleting…" : "Delete"}</Text>
                          </Pressable>
                        </View>
                      </View>
                    )) : (
                      <View style={styles.emptyState}><Text style={styles.helperText}>No transactions match these filters.</Text></View>
                    )}
                    <View style={styles.companyTotals}>
                      <Text style={styles.companyTotalTitle}>Company total</Text>
                      <Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{money(supplierTotal)}</Text>
                      <Text style={styles.totalLabel}>Paid</Text><Text style={styles.totalValue}>{money(supplierPaid)}</Text>
                      <Text style={styles.totalLabel}>Due</Text><Text style={styles.totalValue}>{money(supplierTotal - supplierPaid)}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    {supplierGroups.length ? supplierGroups.map((supplier) => (
                      <View key={supplier.name} style={styles.supplierCard}>
                        <Pressable
                          onPress={() => {
                            setSelectedSupplier(supplier.name);
                            setView("detail");
                          }}
                          style={styles.supplierSummary}
                        >
                          <Text style={styles.supplierName}>{supplier.name}</Text>
                          <Text style={styles.helperText}>{supplier.transactions.length} purchase transactions</Text>
                          <Text style={styles.supplierTotal}>{money(supplier.total)}</Text>
                        </Pressable>
                        <View style={styles.rowActions}>
                          <Pressable onPress={() => openSupplierRename(supplier.name)} style={styles.actionButton}>
                            <Text style={styles.actionText}>Edit</Text>
                          </Pressable>
                          <Pressable
                            disabled={working === supplier.name}
                            onPress={() => deleteSupplier(supplier.name)}
                            style={styles.actionButton}
                          >
                            <Text style={styles.dangerText}>Delete</Text>
                          </Pressable>
                        </View>
                      </View>
                    )) : (
                      <View style={styles.emptyState}>
                        <Text style={styles.helperText}>{loading ? "Loading purchases…" : "No purchase transactions match these filters."}</Text>
                      </View>
                    )}
                    <View style={styles.grandTotal}>
                      <Text style={styles.grandTotalLabel}>Grand Total</Text>
                      <Text style={styles.grandTotalValue}>
                        {money(supplierGroups.reduce((sum, supplier) => sum + supplier.total, 0))}
                      </Text>
                    </View>
                  </>
                )}
              </>
            )}
          </>
        )}
        <Text style={styles.syncHint}>Purchase data refreshes every 30 seconds and syncs with the web workspace.</Text>
      </ScrollView>

      <Modal animationType="slide" onRequestClose={() => setPicker("")} transparent visible={Boolean(picker)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{picker === "month" ? "Select Month" : "Select Day"}</Text>
            <ScrollView style={styles.pickerList}>
              {activePickerOptions.map((option, index) => (
                <Pressable
                  key={option || "all"}
                  onPress={() => {
                    if (picker === "month") setSelectedMonth(option);
                    else setSelectedDay(option);
                    setPicker("");
                  }}
                  style={styles.pickerOption}
                >
                  <Text style={styles.pickerOptionText}>{activePickerLabels[index]}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setPicker("")} style={styles.ghostButton}>
              <Text style={styles.ghostButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal animationType="slide" onRequestClose={() => setSupplierModal(false)} transparent visible={supplierModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Edit Supplier / Company</Text>
            <Field label="Supplier / Company" onChangeText={setSupplierDraft} value={supplierDraft} />
            <Notice error>{actionError}</Notice>
            <View style={styles.rowActions}>
              <Pressable onPress={() => setSupplierModal(false)} style={styles.ghostButton}>
                <Text style={styles.ghostButtonText}>Cancel</Text>
              </Pressable>
              <Pressable disabled={Boolean(working)} onPress={saveSupplierName} style={styles.primarySmallButton}>
                <Text style={styles.primaryButtonText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 42 },
  heading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  headingCopy: { flex: 1, paddingRight: 10 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 24, fontWeight: "800", marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 13, marginBottom: 12 },
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginBottom: 14, padding: 14 },
  field: { flex: 1, marginBottom: 13, minWidth: 0 },
  label: { color: colors.muted, fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, color: colors.text, fontSize: 14, minHeight: 44, paddingHorizontal: 11, paddingVertical: 9 },
  suggestions: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, marginBottom: 10, marginTop: -7, overflow: "hidden" },
  suggestion: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  suggestionText: { color: colors.text, fontSize: 13 },
  kpiRow: { flexDirection: "row", gap: 10, marginTop: 3 },
  kpiCard: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 11, borderWidth: 1, flex: 1, minWidth: 0, padding: 13 },
  kpiLabel: { color: colors.muted, fontSize: 10, fontWeight: "700", marginBottom: 7 },
  kpiValue: { color: colors.text, fontSize: 15, fontWeight: "800" },
  itemCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, marginBottom: 12, padding: 13 },
  itemHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  twoColumns: { flexDirection: "row", gap: 10 },
  readOnly: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, justifyContent: "center", minHeight: 44, paddingHorizontal: 11 },
  readOnlyText: { color: colors.accent, fontSize: 13, fontWeight: "700" },
  formActions: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 12 },
  primaryButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 10, justifyContent: "center", minHeight: 48, paddingHorizontal: 14 },
  primarySmallButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 9, justifyContent: "center", minHeight: 40, paddingHorizontal: 13 },
  primaryButtonText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  secondaryButton: { alignItems: "center", backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 11 },
  secondaryButtonText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  ghostButton: { alignItems: "center", borderColor: colors.border, borderRadius: 9, borderWidth: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 12 },
  ghostButtonText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  dangerButton: { alignItems: "center", backgroundColor: colors.danger, borderRadius: 9, justifyContent: "center", minHeight: 40, paddingHorizontal: 12 },
  dangerButtonText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  disabledButton: { opacity: 0.55 },
  disabledText: { opacity: 0.45 },
  dangerText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
  actionText: { color: colors.accent, fontSize: 12, fontWeight: "800" },
  notice: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, marginBottom: 12, padding: 12 },
  errorNotice: { borderColor: colors.danger },
  noticeText: { color: colors.text, fontSize: 12, lineHeight: 18 },
  errorText: { color: colors.danger },
  headerActions: { alignItems: "flex-start", gap: 10, marginBottom: 13 },
  helperText: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  supplierBanner: { backgroundColor: "#111827", borderRadius: 13, marginBottom: 14, padding: 18 },
  bannerLabel: { color: "#cbd5e1", fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  bannerName: { color: "#fff", fontSize: 19, fontWeight: "900", marginTop: 7 },
  filters: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, marginBottom: 14, padding: 13 },
  select: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: 9, borderWidth: 1, justifyContent: "center", minHeight: 44, paddingHorizontal: 10 },
  selectText: { color: colors.text, fontSize: 12 },
  supplierCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, marginBottom: 10, padding: 14 },
  supplierSummary: { paddingBottom: 10 },
  supplierName: { color: colors.text, fontSize: 16, fontWeight: "800" },
  supplierTotal: { color: colors.accent, fontSize: 17, fontWeight: "800", marginTop: 7 },
  rowActions: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 18, justifyContent: "flex-end", marginTop: 10, paddingTop: 10 },
  actionButton: { minHeight: 32, justifyContent: "center", paddingHorizontal: 5 },
  grandTotal: { alignItems: "center", backgroundColor: colors.raised, borderRadius: 11, flexDirection: "row", justifyContent: "space-between", marginTop: 7, padding: 15 },
  grandTotalLabel: { color: colors.text, fontSize: 14, fontWeight: "800" },
  grandTotalValue: { color: colors.accent, fontSize: 16, fontWeight: "900" },
  transactionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, marginBottom: 11, padding: 14 },
  transactionDate: { color: colors.text, fontSize: 15, fontWeight: "800", marginBottom: 14 },
  purchaseItem: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingVertical: 9 },
  purchaseItemName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  purchaseItemMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  purchaseItemTotal: { color: colors.text, fontSize: 12, fontWeight: "700", marginTop: 4 },
  transactionTotals: { columnGap: 8, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 12 },
  totalLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", paddingVertical: 4, width: "28%" },
  totalValue: { color: colors.text, fontSize: 11, fontWeight: "800", paddingVertical: 4, textAlign: "right", width: "68%" },
  companyTotals: { backgroundColor: colors.raised, borderRadius: 11, flexDirection: "row", flexWrap: "wrap", marginTop: 3, padding: 14 },
  companyTotalTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 9, width: "100%" },
  emptyState: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, padding: 20 },
  loadingState: { alignItems: "center", gap: 12, padding: 30 },
  syncHint: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 19, textAlign: "center" },
  modalBackdrop: { alignItems: "center", backgroundColor: "#0009", flex: 1, justifyContent: "center", padding: 22 },
  modal: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, maxHeight: "85%", padding: 18, width: "100%" },
  modalTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginBottom: 14 },
  pickerList: { maxHeight: 420 },
  pickerOption: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingVertical: 12 },
  pickerOptionText: { color: colors.text, fontSize: 14 },
});
