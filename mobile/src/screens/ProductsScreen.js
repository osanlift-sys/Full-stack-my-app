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
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

const syncIntervalMs = 30000;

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

function blankProduct() {
  return {
    name: "",
    sku: "",
    unit: "",
    unitPrice: "0",
    sellingPrice: "0",
    stockQuantity: "0",
    isPublic: false,
  };
}

export default function ProductsScreen({ user }) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [settledSearch, setSettledSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(blankProduct);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [stockProduct, setStockProduct] = useState(null);
  const [stockDirection, setStockDirection] = useState("IN");
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockReason, setStockReason] = useState("");

  const canView = user.role !== "EMPLOYEE" || user.permissions?.inventory_tab_products === true;
  const canManage = user.role === "ADMIN" || user.role === "SELLER" ||
    (user.role === "EMPLOYEE" && user.permissions?.inventory_action_products === true);
  const canAdjustStock = user.role === "ADMIN" || user.role === "SELLER" ||
    (user.role === "EMPLOYEE" &&
      user.permissions?.inventory_action_products === true &&
      user.permissions?.inventory_action_stock === true);

  const loadProducts = useCallback(async (quiet = false, requestedPage = 1, append = false) => {
    if (!quiet) setLoading(true);
    if (append) setLoadingMore(true);
    try {
      const params = new URLSearchParams({ limit: "50", page: String(requestedPage) });
      if (settledSearch) params.set("search", settledSearch);
      const result = await apiRequest(`/products?${params.toString()}`);
      setProducts((current) => append ? [...current, ...(result.items || [])] : result.items || []);
      setTotal(result.total || 0);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [settledSearch]);

  useEffect(() => {
    const timer = setTimeout(() => setSettledSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const initialLoad = setTimeout(loadProducts, 0);
    const timer = setInterval(() => loadProducts(true), syncIntervalMs);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") loadProducts(true);
    });
    return () => {
      clearInterval(timer);
      clearTimeout(initialLoad);
      listener.remove();
    };
  }, [loadProducts]);

  const visibleProducts = useMemo(() => products, [products]);
  const categories = useMemo(() => [...new Set(
    products.map((product) => product.category?.name).filter(Boolean)
  )], [products]);
  const filteredProducts = useMemo(() =>
    categoryFilter
      ? visibleProducts.filter((product) => product.category?.name === categoryFilter)
      : visibleProducts,
  [categoryFilter, visibleProducts]);

  function openCreate() {
    setEditingProduct(null);
    setForm(blankProduct());
    setModalError("");
    setModalVisible(true);
  }

  function openEdit(product) {
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      sku: product.sku || "",
      unit: product.unit || "",
      unitPrice: String(product.unitPrice ?? "0"),
      sellingPrice: String(product.sellingPrice ?? "0"),
      stockQuantity: "0",
      isPublic: Boolean(product.isPublic),
    });
    setModalError("");
    setModalVisible(true);
  }

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProduct() {
    if (!form.name.trim()) {
      setModalError("Product name is required.");
      return;
    }
    if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(form.unitPrice) ||
        !/^\d{1,12}(?:\.\d{1,2})?$/.test(form.sellingPrice)) {
      setModalError("Enter valid non-negative prices with up to two decimal places.");
      return;
    }
    if (!editingProduct && !/^\d{1,9}(?:\.\d{1,3})?$/.test(form.stockQuantity)) {
      setModalError("Enter valid starting stock with up to three decimal places.");
      return;
    }

    setSaving(true);
    setModalError("");
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || null,
      unit: form.unit.trim() || null,
      unitPrice: form.unitPrice,
      sellingPrice: form.sellingPrice,
      isPublic: form.isPublic,
      ...(!editingProduct ? { stockQuantity: form.stockQuantity } : {}),
    };
    try {
      if (editingProduct) {
        await apiRequest(`/products/${encodeURIComponent(editingProduct.id)}`, {
          method: "PATCH",
          body: payload,
        });
      } else {
        await apiRequest("/products", { method: "POST", body: payload });
      }
      setModalVisible(false);
      setModalError("");
      await loadProducts(true);
    } catch (requestError) {
      setModalError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function deactivateProduct(product) {
    Alert.alert(
      "Deactivate product?",
      `${product.name} will be marked inactive in the shared inventory.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deactivate",
          style: "destructive",
          onPress: async () => {
            try {
              await apiRequest(`/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
              await loadProducts(true);
            } catch (requestError) {
              setError(requestError.message);
            }
          },
        },
      ]
    );
  }

  async function adjustStock() {
    if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(stockQuantity) || Number(stockQuantity) <= 0) {
      setModalError("Enter a stock adjustment greater than zero.");
      return;
    }
    if (!stockReason.trim()) {
      setModalError("Enter a reason for this stock adjustment.");
      return;
    }
    setSaving(true);
    setModalError("");
    try {
      await apiRequest(`/products/${encodeURIComponent(stockProduct.id)}/stock`, {
        method: "PATCH",
        body: { direction: stockDirection, quantity: stockQuantity, reason: stockReason.trim() },
      });
      setStockProduct(null);
      setModalError("");
      setStockQuantity("");
      setStockReason("");
      await loadProducts(true);
    } catch (requestError) {
      setModalError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return (
      <View style={styles.permission}>
        <Text style={styles.permissionTitle}>Inventory access is not enabled</Text>
        <Text style={styles.muted}>Ask an administrator to grant the inventory products permission.</Text>
      </View>
    );
  }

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
              loadProducts(true);
            }}
            refreshing={refreshing}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.heading}>
          <View>
            <Text style={styles.eyebrow}>INVENTORY</Text>
            <Text style={styles.title}>Products</Text>
            <Text style={styles.subtitle}>{total} products in your catalog</Text>
          </View>
          {canManage ? (
            <Pressable onPress={openCreate} style={styles.addButton}>
              <Text style={styles.addButtonText}>+ Add</Text>
            </Pressable>
          ) : null}
        </View>

        <TextInput
          onChangeText={setSearch}
          placeholder="⌕  Search items..."
          placeholderTextColor={colors.muted}
          style={styles.search}
          value={search}
        />
        <ScrollView horizontal contentContainerStyle={styles.categoryFilters} showsHorizontalScrollIndicator={false}>
          {["", ...categories].map((category) => (
            <Pressable
              key={category || "all"}
              onPress={() => setCategoryFilter(category)}
              style={[styles.categoryChip, categoryFilter === category && styles.categoryChipSelected]}
            >
              <Text style={[styles.categoryText, categoryFilter === category && styles.categoryTextSelected]}>
                {category || "All"}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => loadProducts()}><Text style={styles.retry}>Retry</Text></Pressable>
          </View>
        ) : null}
        {loading ? (
          <ActivityIndicator color={colors.accent} size="large" style={styles.loader} />
        ) : filteredProducts.length ? filteredProducts.map((product) => (
          <View key={product.id} style={styles.productCard}>
            <View style={styles.productHeading}>
              <View style={styles.productIdentity}>
                <Text numberOfLines={1} style={styles.productName}>{product.name}</Text>
                <Text style={styles.sku}>{product.sku || "No SKU"}{product.unit ? ` · ${product.unit}` : ""}</Text>
              </View>
              <Text style={[styles.status, product.status === "ACTIVE" ? styles.active : styles.inactive]}>
                {product.status}
              </Text>
            </View>
            <View style={styles.productStats}>
              <View>
                <Text style={styles.statLabel}>SELLING PRICE</Text>
                <Text style={styles.statValue}>{product.sellingPrice}</Text>
              </View>
              <View>
                <Text style={styles.statLabel}>IN STOCK</Text>
                <Text style={styles.statValue}>{product.stockQuantity}</Text>
              </View>
              {product.category?.name ? (
                <View>
                  <Text style={styles.statLabel}>CATEGORY</Text>
                  <Text numberOfLines={1} style={styles.statValue}>{product.category.name}</Text>
                </View>
              ) : null}
            </View>
            {canManage ? (
              <View style={styles.actions}>
                <Pressable onPress={() => openEdit(product)} style={styles.actionButton}>
                  <Text style={styles.actionText}>Edit details</Text>
                </Pressable>
                {canAdjustStock ? (
                  <Pressable
                    onPress={() => {
                      setStockProduct(product);
                      setStockDirection("IN");
                      setStockQuantity("");
                      setStockReason("");
                      setModalError("");
                    }}
                    style={styles.actionButton}
                  >
                    <Text style={styles.actionText}>Adjust stock</Text>
                  </Pressable>
                ) : null}
                {product.status === "ACTIVE" ? (
                  <Pressable onPress={() => deactivateProduct(product)} style={styles.actionButton}>
                    <Text style={styles.dangerText}>Deactivate</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        )) : (
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.muted}>Try another search or add your first product.</Text>
            </View>
          ) : null
        )}
        {!loading && products.length < total ? (
          <Pressable
            disabled={loadingMore}
            onPress={() => loadProducts(true, Math.floor(products.length / 50) + 1, true)}
            style={styles.loadMore}
          >
            {loadingMore
              ? <ActivityIndicator color={colors.accent} />
              : <Text style={styles.actionText}>Load more products</Text>}
          </Pressable>
        ) : null}
        <Text style={styles.syncHint}>Inventory refreshes automatically every 30 seconds while this screen is open.</Text>
      </ScrollView>

      <Modal animationType="slide" onRequestClose={() => setModalVisible(false)} transparent visible={modalVisible}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modal}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingProduct ? "Edit product" : "New product"}</Text>
                <Pressable onPress={() => setModalVisible(false)}><Text style={styles.close}>×</Text></Pressable>
              </View>
              {modalError ? <Text style={styles.modalError}>{modalError}</Text> : null}
              <Field label="Product name *" onChangeText={(value) => updateForm("name", value)} value={form.name} />
              <Field label="SKU" onChangeText={(value) => updateForm("sku", value)} value={form.sku} />
              <Field label="Unit" onChangeText={(value) => updateForm("unit", value)} value={form.unit} />
              <View style={styles.row}>
                <View style={styles.half}>
                  <Field keyboardType="decimal-pad" label="Cost price" onChangeText={(value) => updateForm("unitPrice", value)} value={form.unitPrice} />
                </View>
                <View style={styles.half}>
                  <Field keyboardType="decimal-pad" label="Selling price" onChangeText={(value) => updateForm("sellingPrice", value)} value={form.sellingPrice} />
                </View>
              </View>
              {!editingProduct ? (
                <Field keyboardType="decimal-pad" label="Starting stock" onChangeText={(value) => updateForm("stockQuantity", value)} value={form.stockQuantity} />
              ) : null}
              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.label}>Visible in public catalog</Text>
                  <Text style={styles.muted}>Controls public product listing</Text>
                </View>
                <Switch
                  onValueChange={(value) => updateForm("isPublic", value)}
                  thumbColor={form.isPublic ? colors.accent : colors.muted}
                  trackColor={{ false: colors.border, true: "#287d69" }}
                  value={form.isPublic}
                />
              </View>
              <Pressable disabled={saving} onPress={saveProduct} style={[styles.saveButton, saving && styles.disabled]}>
                {saving ? <ActivityIndicator color={colors.background} /> : <Text style={styles.saveText}>Save to shared inventory</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal animationType="slide" onRequestClose={() => setStockProduct(null)} transparent visible={Boolean(stockProduct)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modal}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Adjust stock</Text>
                <Pressable onPress={() => setStockProduct(null)}><Text style={styles.close}>×</Text></Pressable>
              </View>
              {modalError ? <Text style={styles.modalError}>{modalError}</Text> : null}
              <Text style={styles.muted}>{stockProduct?.name}</Text>
              <View style={styles.row}>
                {["IN", "OUT"].map((direction) => (
                  <Pressable
                    key={direction}
                    onPress={() => setStockDirection(direction)}
                    style={[styles.direction, stockDirection === direction && styles.directionSelected]}
                  >
                    <Text style={[styles.directionText, stockDirection === direction && styles.directionTextSelected]}>
                      {direction === "IN" ? "Stock in" : "Stock out"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Field keyboardType="decimal-pad" label="Quantity *" onChangeText={setStockQuantity} value={stockQuantity} />
              <Field label="Reason *" onChangeText={setStockReason} value={stockReason} />
              <Pressable disabled={saving} onPress={adjustStock} style={[styles.saveButton, saving && styles.disabled]}>
                {saving ? <ActivityIndicator color={colors.background} /> : <Text style={styles.saveText}>Apply adjustment</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 36 },
  heading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 5 },
  addButton: { backgroundColor: colors.brandAccent, borderRadius: 22, paddingHorizontal: 15, paddingVertical: 11 },
  addButtonText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
  search: {
    backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12,
    borderWidth: 1, color: colors.text, fontSize: 14, marginBottom: 16, minHeight: 48, paddingHorizontal: 14,
  },
  categoryFilters: { gap: 7, marginBottom: 14 },
  categoryChip: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 7 },
  categoryChipSelected: { backgroundColor: colors.nav, borderColor: colors.nav },
  categoryText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  categoryTextSelected: { color: "#ffffff" },
  loader: { marginTop: 45 },
  productCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, marginBottom: 12, padding: 15, shadowColor: "#173d72", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1 },
  productHeading: { alignItems: "flex-start", flexDirection: "row", justifyContent: "space-between" },
  productIdentity: { flex: 1, paddingRight: 10 },
  productName: { color: colors.text, fontSize: 16, fontWeight: "700" },
  sku: { color: colors.muted, fontSize: 12, marginTop: 5 },
  status: { borderRadius: 20, fontSize: 9, fontWeight: "800", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 5 },
  active: { backgroundColor: "#def5e9", color: colors.success },
  inactive: { backgroundColor: "#fff0df", color: colors.brandAccent },
  productStats: { borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", gap: 20, marginTop: 18, paddingBottom: 14 },
  statLabel: { color: colors.muted, fontSize: 9, fontWeight: "700", letterSpacing: 0.6 },
  statValue: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: 5 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 13 },
  actionButton: { backgroundColor: colors.raised, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  actionText: { color: colors.text, fontSize: 11, fontWeight: "700" },
  dangerText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  empty: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 14, padding: 26 },
  loadMore: { alignItems: "center", backgroundColor: colors.raised, borderRadius: 10, marginTop: 4, padding: 13 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", marginBottom: 7 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  syncHint: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 10, textAlign: "center" },
  errorBanner: { backgroundColor: "#3b2026", borderColor: "#70343e", borderRadius: 10, borderWidth: 1, marginBottom: 14, padding: 12 },
  errorText: { color: "#ffc4c4", fontSize: 13, lineHeight: 19 },
  modalError: { color: "#ffc4c4", fontSize: 13, lineHeight: 19, marginBottom: 8 },
  retry: { color: colors.accent, fontSize: 12, fontWeight: "700", marginTop: 8 },
  permission: { alignItems: "center", flex: 1, justifyContent: "center", padding: 30, backgroundColor: colors.background },
  permissionTitle: { color: colors.text, fontSize: 18, fontWeight: "800", marginBottom: 8, textAlign: "center" },
  modalBackdrop: { backgroundColor: "#000a", flex: 1, justifyContent: "flex-end" },
  modalScroll: { flexGrow: 1, justifyContent: "flex-end" },
  modal: { backgroundColor: colors.background, borderColor: colors.border, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, padding: 20, paddingBottom: 30 },
  modalHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: "800" },
  close: { color: colors.muted, fontSize: 30, paddingHorizontal: 8 },
  field: { flex: 1, marginBottom: 13 },
  label: { color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 7 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, color: colors.text, minHeight: 46, paddingHorizontal: 12 },
  row: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  switchRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  saveButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 11, justifyContent: "center", marginTop: 14, minHeight: 50 },
  saveText: { color: colors.background, fontSize: 14, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  direction: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, borderWidth: 1, flex: 1, paddingVertical: 12 },
  directionSelected: { backgroundColor: "#153c36", borderColor: colors.accent },
  directionText: { color: colors.muted, fontWeight: "700" },
  directionTextSelected: { color: colors.accent },
});
