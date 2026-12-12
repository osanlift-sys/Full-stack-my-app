import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { apiRequest } from "../services/api";
import { useList } from "../useList";
import { Btn, Card, Empty, ErrorBox, Loader, Screen, SearchBar } from "../ui";
import { colors } from "../theme";
import { money } from "../format";

export default function NewPurchaseScreen({ navigation }) {
  const [q, setQ] = useState("");
  const { items, loading, error, reload } = useList("/products", { search: q }, { limit: 100 });
  const [qty, setQty] = useState({});
  const [busy, setBusy] = useState(false);
  const lines = Object.entries(qty).filter(([, v]) => Number(v) > 0);
  const total = lines.reduce((s, [id, v]) => s + Number(v) * Number(items.find((p) => p.id === id)?.unitPrice || 0), 0);

  async function submit() {
    if (!lines.length) return Alert.alert("No items", "Enter a quantity for at least one item.");
    setBusy(true);
    try {
      await apiRequest("/purchases", { method: "POST", body: { items: lines.map(([productId, quantity]) => ({ productId, quantity })) } });
      Alert.alert("Purchase saved", "Stock has been updated.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (e) { Alert.alert("Could not save purchase", e.message); } finally { setBusy(false); }
  }
  return (
    <Screen>
      <SearchBar value={q} onChangeText={setQ} placeholder="Find item…" />
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {loading ? <Loader /> : !items.length ? <Empty text="No products found." /> : items.map((p) => (
        <Card key={p.id} style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", color: colors.text }}>{p.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{money(p.unitPrice)} · stock {Number(p.stockQuantity)}</Text>
          </View>
          <TextInput value={qty[p.id] || ""} onChangeText={(v) => setQty((c) => ({ ...c, [p.id]: v }))} keyboardType="decimal-pad" placeholder="Qty"
            placeholderTextColor={colors.muted} style={{ width: 70, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 8, textAlign: "center", color: colors.text }} />
        </Card>
      ))}
      <Text style={{ color: colors.navy, fontWeight: "800", marginVertical: 10 }}>Estimated total: {money(total)}</Text>
      <Btn title="Save purchase" onPress={submit} loading={busy} />
    </Screen>
  );
}
