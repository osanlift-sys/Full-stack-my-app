import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import AdminPanelScreen from "./src/screens/AdminPanelScreen";
import HomeScreen from "./src/screens/HomeScreen";
import LoginScreen from "./src/screens/LoginScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import PurchaseScreen from "./src/screens/PurchaseScreen";
import ProductsScreen from "./src/screens/ProductsScreen";
import { colors } from "./src/theme";

function AppContent() {
  const { user, isRestoring, signOut } = useAuth();
  const [navigation, setNavigation] = useState({ userId: null, screen: null });
  const [signingOut, setSigningOut] = useState(false);
  const screen = navigation.userId === user?.id && navigation.screen
    ? navigation.screen
    : user?.role === "ADMIN" ? "home" : "profile";
  const canViewInventory = user?.role !== "EMPLOYEE" ||
    user.permissions?.inventory_tab_products === true;
  const canViewPurchases = user?.role === "ADMIN" ||
    (user?.role === "EMPLOYEE" && [
      "inventory_tab_products",
      "inventory_action_products",
      "inventory_action_stock",
    ].some((permission) => user.permissions?.[permission] === true));
  const navigate = (nextScreen) => setNavigation({ userId: user?.id, screen: nextScreen });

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
  if (!user) return <LoginScreen />;

  return (
    <SafeAreaView style={styles.app}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.topbar}>
        <Pressable onPress={() => navigate("home")}>
          <Text style={styles.brand}>OSAN<Text style={styles.brandAccent}>LIFT</Text></Text>
          <Text style={styles.role}>{user.role} WORKSPACE</Text>
        </Pressable>
        <Pressable disabled={signingOut} onPress={handleSignOut} style={styles.signOut}>
          {signingOut ? <ActivityIndicator color={colors.muted} /> : <Text style={styles.signOutText}>Sign out</Text>}
        </Pressable>
      </View>
      <View style={styles.nav}>
        <ScrollView horizontal contentContainerStyle={styles.navItems} showsHorizontalScrollIndicator={false}>
          <Pressable onPress={() => navigate("home")} style={[styles.navItem, screen === "home" && styles.navSelected]}>
            <Text style={[styles.navText, screen === "home" && styles.navTextSelected]}>Home</Text>
          </Pressable>
          {canViewInventory ? (
            <Pressable onPress={() => navigate("products")} style={[styles.navItem, screen === "products" && styles.navSelected]}>
              <Text style={[styles.navText, screen === "products" && styles.navTextSelected]}>Inventory</Text>
            </Pressable>
          ) : null}
          {canViewPurchases ? (
            <>
              <Pressable onPress={() => navigate("purchase")} style={[styles.navItem, screen === "purchase" && styles.navSelected]}>
                <Text style={[styles.navText, screen === "purchase" && styles.navTextSelected]}>Purchase</Text>
              </Pressable>
              <Pressable onPress={() => navigate("total-purchase")} style={[styles.navItem, screen === "total-purchase" && styles.navSelected]}>
                <Text style={[styles.navText, screen === "total-purchase" && styles.navTextSelected]}>Total Purchase</Text>
              </Pressable>
            </>
          ) : null}
          <Pressable onPress={() => navigate("profile")} style={[styles.navItem, screen === "profile" && styles.navSelected]}>
            <Text style={[styles.navText, screen === "profile" && styles.navTextSelected]}>
              {user.role === "CLIENT" ? "Client profile" : "My profile"}
            </Text>
          </Pressable>
          {user.role === "ADMIN" ? (
            <Pressable onPress={() => navigate("admin")} style={[styles.navItem, screen === "admin" && styles.navSelected]}>
              <Text style={[styles.navText, screen === "admin" && styles.navTextSelected]}>Admin Panel</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
      <View style={styles.body}>
        {screen === "home"
          ? <HomeScreen onNavigate={navigate} user={user} />
          : screen === "products"
            ? <ProductsScreen user={user} />
            : screen === "purchase"
              ? <PurchaseScreen initialView="entry" />
              : screen === "total-purchase"
                ? <PurchaseScreen initialView="summary" />
            : screen === "admin"
              ? <AdminPanelScreen user={user} />
              : <ProfileScreen user={user} />}
      </View>
    </SafeAreaView>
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
  topbar: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14 },
  brand: { color: colors.text, fontSize: 16, fontWeight: "900", letterSpacing: 1.2 },
  brandAccent: { color: colors.brandAccent },
  role: { color: colors.muted, fontSize: 8, fontWeight: "700", letterSpacing: 1, marginTop: 3 },
  signOut: { minHeight: 38, justifyContent: "center", paddingHorizontal: 6 },
  signOutText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  nav: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingHorizontal: 20 },
  navItems: { flexDirection: "row", gap: 24 },
  navItem: { borderBottomColor: "transparent", borderBottomWidth: 2, paddingBottom: 12, paddingTop: 13 },
  navSelected: { borderBottomColor: colors.accent },
  navText: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  navTextSelected: { color: colors.accent },
  body: { flex: 1 },
});
