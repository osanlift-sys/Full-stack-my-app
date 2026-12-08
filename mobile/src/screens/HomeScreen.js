import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { colors } from "../theme";

const refreshIntervalMs = 30000;

function summaryFor(dashboard) {
  if (!dashboard) return [];
  if (dashboard.role === "ADMIN") {
    return [
      ["Active products", dashboard.activeProductCount],
      ["Bills", dashboard.bills?.count],
      ["Open support", dashboard.openSupportRequests],
      ["Orders", Object.values(dashboard.ordersByStatus || {}).reduce((sum, value) => sum + value, 0)],
    ];
  }
  if (dashboard.role === "CLIENT") {
    return [
      ["Bills", dashboard.billCount],
      ["Orders", dashboard.orderCount],
      ["Open support", dashboard.openSupportCount],
      ["Outstanding", dashboard.outstandingAmount],
    ];
  }
  if (dashboard.role === "EMPLOYEE") {
    return [
      ["Assigned projects", dashboard.assignedProjectCount],
      ["Pending requests", dashboard.pendingAttendanceRequests],
      ["Present this month", dashboard.attendance?.PRESENT || 0],
    ];
  }
  return Object.entries(dashboard)
    .filter(([key, value]) => key !== "role" && (typeof value === "number" || typeof value === "string"))
    .slice(0, 4)
    .map(([key, value]) => [key.replace(/([A-Z])/g, " $1"), value]);
}

export default function HomeScreen({ user, onNavigate }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const result = await apiRequest("/reports/dashboard");
      setDashboard(result.dashboard);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, refreshIntervalMs);
    const stateListener = AppState.addEventListener("change", (state) => {
      if (state === "active") loadDashboard();
    });
    return () => {
      clearInterval(timer);
      stateListener.remove();
    };
  }, [loadDashboard]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>YOUR WORKSPACE</Text>
      <Text style={styles.title}>Hello, {user.name?.split(" ")[0] || "there"}</Text>
      <Text style={styles.subtitle}>Here is your latest business overview.</Text>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Overview</Text>
        {loading ? <ActivityIndicator color={colors.accent} /> : null}
      </View>
      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={loadDashboard}><Text style={styles.retry}>Try again</Text></Pressable>
        </View>
      ) : (
        <View style={styles.grid}>
          {summaryFor(dashboard).map(([label, value]) => (
            <View key={label} style={styles.metric}>
              <Text style={styles.metricValue}>{value ?? "—"}</Text>
              <Text style={styles.metricLabel}>{label}</Text>
            </View>
          ))}
          {!loading && !dashboard ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>No dashboard data is available for this account.</Text>
            </View>
          ) : null}
        </View>
      )}

      <Text style={[styles.sectionTitle, styles.modulesTitle]}>Quick access</Text>
      <Pressable onPress={() => onNavigate("products")} style={styles.moduleCard}>
        <View style={styles.moduleIcon}><Text style={styles.iconText}>▦</Text></View>
        <View style={styles.moduleCopy}>
          <Text style={styles.moduleTitle}>Inventory & products</Text>
          <Text style={styles.moduleSubtitle}>Search and manage shared stock</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      <Text style={styles.syncNote}>Data syncs with your web workspace automatically while this app is open.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 22, paddingBottom: 40 },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.8, marginTop: 8 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", marginTop: 8 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 7 },
  sectionHeading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 14, marginTop: 32 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metric: {
    backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14,
    borderWidth: 1, minHeight: 100, justifyContent: "center", padding: 16, width: "48%",
  },
  metricValue: { color: colors.text, fontSize: 22, fontWeight: "800" },
  metricLabel: { color: colors.muted, fontSize: 12, marginTop: 7, textTransform: "capitalize" },
  modulesTitle: { marginBottom: 14, marginTop: 32 },
  moduleCard: {
    alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border,
    borderRadius: 14, borderWidth: 1, flexDirection: "row", padding: 15,
  },
  moduleIcon: { alignItems: "center", backgroundColor: colors.raised, borderRadius: 10, height: 42, justifyContent: "center", width: 42 },
  iconText: { color: colors.accent, fontSize: 20, fontWeight: "800" },
  moduleCopy: { flex: 1, marginLeft: 13 },
  moduleTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  moduleSubtitle: { color: colors.muted, fontSize: 12, marginTop: 5 },
  chevron: { color: colors.muted, fontSize: 25, paddingHorizontal: 5 },
  syncNote: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 18 },
  errorCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, padding: 14, width: "100%" },
  errorText: { color: colors.warning, lineHeight: 19 },
  retry: { color: colors.accent, fontWeight: "700", marginTop: 10 },
});
