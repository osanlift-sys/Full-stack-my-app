import { useState } from "react";
import { Alert } from "react-native";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useOne } from "../useList";
import { Btn, Card, Chips, ErrorBox, Field, KV, Loader, Screen, Section, Tag } from "../ui";
import { money } from "../format";

export default function ProductDetailScreen({ route }) {
  const { id } = route.params;
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useOne(`/products/${id}`);
  const [dir, setDir] = useState("IN");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (loading && !p) return <Screen><Loader /></Screen>;
  if (error) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!p) return null;
  async function adjust() {
    if (!(Number(qty) > 0) || !reason.trim()) return Alert.alert("Missing details", "Enter a quantity above zero and a reason.");
    setBusy(true);
    try {
      await apiRequest(`/products/${id}/stock`, { method: "PATCH", body: { direction: dir, quantity: qty, reason: reason.trim() } });
      setQty(""); setReason(""); await reload();
      Alert.alert("Saved", "Stock updated.");
    } catch (e) { Alert.alert("Could not update stock", e.message); } finally { setBusy(false); }
  }
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Card>
        <KV label="Name" value={p.name} />
        <KV label="SKU" value={p.sku || "-"} />
        <KV label="Category" value={p.category?.name || p.category || "-"} />
        <KV label="In stock" value={`${Number(p.stockQuantity)} ${p.unit || ""}`} />
        <KV label="Buying price" value={money(p.unitPrice)} />
        <KV label="Selling price" value={money(p.sellingPrice)} />
        <KV label="Status" value={p.status || "-"} />
        {p.description ? <KV label="Description" value={p.description} /> : null}
      </Card>
      {["ADMIN", "EMPLOYEE"].includes(user.role) ? (
        <>
          <Section title="Adjust stock" />
          <Chips options={[{ label: "Stock in", value: "IN" }, { label: "Stock out", value: "OUT" }]} value={dir} onChange={setDir} />
          <Field label="Quantity" value={qty} onChangeText={setQty} keyboardType="decimal-pad" placeholder="0" />
          <Field label="Reason" value={reason} onChangeText={setReason} placeholder="e.g. Used on Sky Tower service" />
          <Btn title="Save stock change" onPress={adjust} loading={busy} />
        </>
      ) : null}
    </Screen>
  );
}
