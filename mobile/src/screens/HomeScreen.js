import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiRequest } from "../services/api";
import { canOpenRoute, mobileRoutes } from "../navigation/routeRegistry";
import { colors } from "../theme";
import homeHeroImage from "../../assets/home-hero.png";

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
  const quickLinks = [
    ["inventory-products", "Inventory", "▦"],
    ["client-list", "Clients", "♙"],
    ["ai-bay", "AI Assistant", "✦"],
    ["projects-summary", "Projects", "▣"],
    ["admin", "Admin Panel", "⚙"],
    ["reports", "Reports", "▤"],
  ].filter(([key]) => canOpenRoute(user, mobileRoutes.find((item) => item.key === key)));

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
    const initialLoad = setTimeout(loadDashboard, 0);
    const timer = setInterval(loadDashboard, refreshIntervalMs);
    const stateListener = AppState.addEventListener("change", (state) => {
      if (state === "active") loadDashboard();
    });
    return () => {
      clearInterval(timer);
      clearTimeout(initialLoad);
      stateListener.remove();
    };
  }, [loadDashboard]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ImageBackground imageStyle={styles.heroImage} source={homeHeroImage} style={styles.hero}>
        <Text style={styles.eyebrow}>OSAN LIFT WORKSPACE</Text>
        <Text style={styles.title}>Smart Lift{"\n"}Better Tomorrow</Text>
        <Text style={styles.subtitle}>Welcome back, {user.name?.split(" ")[0] || "there"}.</Text>
        <Pressable onPress={() => onNavigate("services")} style={styles.heroButton}>
          <Text style={styles.heroButtonText}>Our services  →</Text>
        </Pressable>
      </ImageBackground>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Dashboard</Text>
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

      <View style={styles.quickHeader}>
        <Text style={[styles.sectionTitle, styles.modulesTitle]}>Quick access</Text>
        <Pressable onPress={() => onNavigate("workspace")}><Text style={styles.viewAll}>View all →</Text></Pressable>
      </View>
      <View style={styles.quickGrid}>
        {quickLinks.map(([key, label, icon]) => (
          <QuickTile icon={icon} key={key} label={label} onPress={() => onNavigate(key)} />
        ))}
      </View>
      <Text style={styles.syncNote}>Data syncs with your web workspace automatically while this app is open.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 22, paddingBottom: 40 },
  hero: { backgroundColor: colors.nav, borderRadius: 18, justifyContent: "flex-end", marginBottom: 25, minHeight: 224, overflow: "hidden", padding: 20 },
  heroImage: { opacity: 0.84, resizeMode: "cover" },
  eyebrow: { color: "#e5efff", fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: "#ffffff", fontSize: 29, fontWeight: "900", marginTop: 8 },
  subtitle: { color: "#e1ecff", fontSize: 13, marginTop: 6 },
  heroButton: { alignSelf: "flex-start", backgroundColor: colors.brandAccent, borderRadius: 22, marginTop: 14, paddingHorizontal: 15, paddingVertical: 9 },
  heroButtonText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  sectionHeading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 14, marginTop: 5 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: {
    backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15,
    borderWidth: 1, minHeight: 93, justifyContent: "center", padding: 15, width: "48%",
    shadowColor: "#173d72", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
  },
  metricValue: { color: colors.nav, fontSize: 23, fontWeight: "900" },
  metricLabel: { color: colors.muted, fontSize: 12, marginTop: 7, textTransform: "capitalize" },
  quickHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12, marginTop: 26 },
  modulesTitle: { marginBottom: 0, marginTop: 0 },
  viewAll: { color: colors.brandAccent, fontSize: 12, fontWeight: "800" },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickTile: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, justifyContent: "center", minHeight: 88, padding: 10, width: "31%" },
  quickIcon: { color: colors.accent, fontSize: 23, fontWeight: "900" },
  quickLabel: { color: colors.nav, fontSize: 10, fontWeight: "800", marginTop: 6, textAlign: "center" },
  syncNote: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 18 },
  errorCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, padding: 14, width: "100%" },
  errorText: { color: colors.warning, lineHeight: 19 },
  retry: { color: colors.accent, fontWeight: "700", marginTop: 10 },
});

function QuickTile({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.quickTile}>
      <Text style={styles.quickIcon}>{icon}</Text>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}
