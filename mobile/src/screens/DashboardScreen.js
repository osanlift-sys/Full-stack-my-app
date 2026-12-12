import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import { Card, ErrorBox, Screen, Section } from "../ui";
import { colors } from "../theme";
import { money } from "../format";

function cards(d) {
  if (!d) return [];
  if (d.role === "ADMIN") return [
    ["Bills", d.bills?.count, "receipt-outline"], ["Open support", d.openSupportRequests, "headset-outline"],
    ["Active products", d.activeProductCount, "cube-outline"],
    ["Orders", Object.values(d.ordersByStatus || {}).reduce((a, b) => a + b, 0), "bag-outline"]];
  if (d.role === "CLIENT") return [
    ["Bills", d.billCount, "receipt-outline"], ["Orders", d.orderCount, "bag-outline"],
    ["Open support", d.openSupportCount, "headset-outline"], ["Outstanding", money(d.outstandingAmount), "cash-outline"]];
  if (d.role === "EMPLOYEE") return [
    ["Assigned projects", d.assignedProjectCount, "business-outline"], ["Pending requests", d.pendingAttendanceRequests, "time-outline"],
    ["Present this month", d.attendance?.PRESENT || 0, "checkmark-circle-outline"]];
  return Object.entries(d).filter(([k, v]) => k !== "role" && ["number", "string"].includes(typeof v)).slice(0, 4).map(([k, v]) => [k.replace(/([A-Z])/g, " $1"), v, "stats-chart-outline"]);
}

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(true);
  const staff = ["ADMIN", "EMPLOYEE"].includes(user.role);

  const load = useCallback(async () => {
    try { setD((await apiRequest("/reports/dashboard")).dashboard); setErr(""); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const quick = [
    ["Projects", "business-outline", "Projects"],
    ...(staff ? [["Inventory", "cube-outline", "Stocks"], ["Attendance", "calendar-outline", "Attendance"]] : []),
    ["Invoices", "receipt-outline", "Sales"], ["Support", "headset-outline", "Support"],
    ...(user.role === "ADMIN" ? [["Admin", "shield-checkmark-outline", "AdminPanel"]] : []),
  ];
  return (
    <Screen refreshing={busy} onRefresh={() => { setBusy(true); load(); }}>
      <Text style={{ color: colors.muted }}>Welcome back</Text>
      <Text style={{ color: colors.navy, fontSize: 22, fontWeight: "800", marginBottom: 12 }}>{user.name}</Text>
      {err ? <ErrorBox message={err} onRetry={load} /> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {cards(d).map(([label, value, icon]) => (
          <Card key={label} style={{ width: "48%", marginBottom: 0 }}>
            <Ionicons name={icon} size={22} color={colors.orange} />
            <Text style={{ fontSize: 24, fontWeight: "800", color: colors.navy, marginTop: 6 }}>{String(value ?? 0)}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
          </Card>
        ))}
      </View>
      <Section title="Quick access" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {quick.map(([label, icon, to]) => (
          <Pressable key={label} onPress={() => navigation.navigate(to)} style={{ width: "31%", backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 14, alignItems: "center" }}>
            <Ionicons name={icon} size={24} color={colors.navy} />
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginTop: 6 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
