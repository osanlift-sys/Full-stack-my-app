import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import AdminPanelScreen from "./src/screens/AdminPanelScreen";
import AuthFlowScreen from "./src/screens/AuthFlowScreen";
import FeatureScreen from "./src/screens/FeatureScreen";
import HomeScreen from "./src/screens/HomeScreen";
import LoginScreen from "./src/screens/LoginScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import PurchaseScreen from "./src/screens/PurchaseScreen";
import ProductsScreen from "./src/screens/ProductsScreen";
import WorkspaceScreen from "./src/screens/WorkspaceScreen";
import { colors } from "./src/theme";
import brandLogo from "./assets/main-logo.png";

function AppContent() {
  const { user, isRestoring, signOut } = useAuth();
  const [navigation, setNavigation] = useState({ userId: null, stack: [] });
  const [signingOut, setSigningOut] = useState(false);
  const stack = navigation.userId === user?.id && navigation.stack?.length
    ? navigation.stack
    : [{ screen: "home", params: {} }];
  const currentRoute = stack[stack.length - 1];
  const screen = currentRoute.screen;
  const canViewInventory = user?.role !== "EMPLOYEE" ||
    user.permissions?.inventory_tab_products === true;
  const canViewPurchases = user?.role === "ADMIN" ||
    (user?.role === "EMPLOYEE" && [
      "inventory_tab_products",
      "inventory_action_products",
      "inventory_action_stock",
    ].some((permission) => user.permissions?.[permission] === true));
  const navigate = (nextScreen, params = {}) => {
    setNavigation((current) => {
      const currentStack = current.userId === user?.id && current.stack?.length
        ? current.stack
        : [{ screen: "home", params: {} }];
      if (currentStack[currentStack.length - 1].screen === nextScreen) {
        return { userId: user?.id, stack: [...currentStack.slice(0, -1), { screen: nextScreen, params }] };
      }
      return { userId: user?.id, stack: [...currentStack, { screen: nextScreen, params }] };
    });
  };
  const navigateTab = (nextScreen) => setNavigation({
    userId: user?.id,
    stack: [{ screen: nextScreen, params: {} }],
  });
  const goBack = () => setNavigation((current) => ({
    userId: user?.id,
    stack: current.stack.length > 1 ? current.stack.slice(0, -1) : [{ screen: "home", params: {} }],
  }));
  const canGoBack = stack.length > 1;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } catch (error) {
      Alert.alert("Signed out on this device", error.message);
    } finally {
      setSigningOut(false);
    }
  }

  if (isRestoring) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.loadingText}>Restoring your secure session…</Text>
      </View>
    );
  }
  if (!user) {
    if (screen === "signup" || screen === "verify-email" || screen === "password-reset") {
      return <AuthFlowScreen onNavigate={navigate} routeKey={screen} />;
    }
    if (screen === "services") {
      return <FeatureScreen onNavigate={navigate} routeKey="services" user={null} />;
    }
    return <LoginScreen onNavigate={navigate} />;
  }

  return (
    <SafeAreaView style={styles.app}>
      <StatusBar barStyle="light-content" backgroundColor={colors.nav} />
      <View style={styles.topbar}>
        {canGoBack ? (
          <Pressable accessibilityRole="button" onPress={goBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => navigate("home")}>
          <View style={styles.brandRow}>
            <Image source={brandLogo} style={styles.brandLogo} />
            <Text style={styles.brand}>Osan Lift</Text>
          </View>
          <Text style={styles.role}>{user.role} WORKSPACE</Text>
        </Pressable>
        <Pressable disabled={signingOut} onPress={handleSignOut} style={styles.signOut}>
          {signingOut ? <ActivityIndicator color={colors.muted} /> : <Text style={styles.signOutText}>Sign out</Text>}
        </Pressable>
      </View>
      <View style={styles.body}>
        {screen === "home"
          ? <HomeScreen onNavigate={navigate} user={user} />
          : screen === "workspace"
            ? <WorkspaceScreen onNavigate={navigate} user={user} />
          : screen === "products" || screen === "inventory-products" || screen === "stocks"
            ? <ProductsScreen user={user} />
            : screen === "purchase"
              ? <PurchaseScreen initialView="entry" />
              : screen === "total-purchase"
                    ? <PurchaseScreen initialSupplier={currentRoute.params?.supplierName || ""} initialView="summary" />
            : screen === "admin"
              ? <AdminPanelScreen user={user} />
              : screen === "profile" || screen === "employee-profile" || screen === "client-profile"
                ? <ProfileScreen user={user} />
                : <FeatureScreen
                  onNavigate={navigate}
                  params={currentRoute.params}
                  routeKey={screen}
                  user={user}
                />}
      </View>
      <View style={styles.tabBar}>
        <TabButton icon="⌂" label="Home" onPress={() => navigateTab("home")} selected={screen === "home"} />
        <TabButton icon="▦" label="Sections" onPress={() => navigateTab("workspace")} selected={screen === "workspace"} />
        <TabButton
          icon="♙"
          label={user.role === "CLIENT" ? "Client profile" : "Profile"}
          onPress={() => navigateTab("profile")}
          selected={["profile", "employee-profile", "client-profile"].includes(screen)}
        />
        {canViewInventory ? (
          <TabButton icon="▣" label="Inventory" onPress={() => navigateTab("inventory-products")} selected={["products", "inventory-products", "stocks"].includes(screen)} />
        ) : null}
        {canViewPurchases ? (
          <TabButton icon="▤" label="Purchase" onPress={() => navigateTab("purchase")} selected={screen === "purchase" || screen === "total-purchase"} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function TabButton({ icon, label, onPress, selected }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.tabButton}>
      <Text style={[styles.tabIcon, selected && styles.tabTextSelected]}>{icon}</Text>
      <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  app: { backgroundColor: colors.background, flex: 1 },
  loading: { alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center" },
  loadingText: { color: colors.muted, fontSize: 13, marginTop: 14 },
  topbar: { alignItems: "center", backgroundColor: colors.nav, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 8 },
  backButton: { alignItems: "center", height: 38, justifyContent: "center", marginRight: 8, width: 28 },
  backText: { color: "#ffffff", fontSize: 34, lineHeight: 38 },
  brandRow: { alignItems: "center", flexDirection: "row" },
  brandLogo: { borderRadius: 16, height: 32, marginRight: 7, width: 32 },
  brand: { color: "#ffffff", fontSize: 15, fontWeight: "900", letterSpacing: 0.3 },
  brandAccent: { color: colors.brandAccent },
  role: { color: "#bfd2ed", fontSize: 8, fontWeight: "700", letterSpacing: 1, marginTop: 3 },
  signOut: { borderColor: "#4c6b93", borderRadius: 18, borderWidth: 1, justifyContent: "center", minHeight: 34, paddingHorizontal: 11 },
  signOutText: { color: "#ffffff", fontSize: 11, fontWeight: "700" },
  body: { flex: 1 },
  tabBar: { alignItems: "center", backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-around", minHeight: 60, paddingHorizontal: 4 },
  tabButton: { alignItems: "center", flex: 1, justifyContent: "center", minHeight: 48, paddingHorizontal: 3 },
  tabIcon: { color: colors.muted, fontSize: 17, fontWeight: "800", marginBottom: 2 },
  tabText: { color: colors.muted, fontSize: 9, fontWeight: "700", textAlign: "center" },
  tabTextSelected: { color: colors.brandAccent },
});
