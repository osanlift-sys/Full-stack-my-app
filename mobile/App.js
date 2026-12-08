import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import HomeScreen from "./src/screens/HomeScreen";
import LoginScreen from "./src/screens/LoginScreen";
import ProductsScreen from "./src/screens/ProductsScreen";
import { colors } from "./src/theme";

function AppContent() {
  const { user, isRestoring, signOut } = useAuth();
  const [screen, setScreen] = useState("home");
  const [signingOut, setSigningOut] = useState(false);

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
        <Pressable onPress={() => setScreen("home")}>
          <Text style={styles.brand}>OSAN<Text style={styles.brandAccent}>LIFT</Text></Text>
          <Text style={styles.role}>{user.role} WORKSPACE</Text>
        </Pressable>
        <Pressable disabled={signingOut} onPress={handleSignOut} style={styles.signOut}>
          {signingOut ? <ActivityIndicator color={colors.muted} /> : <Text style={styles.signOutText}>Sign out</Text>}
        </Pressable>
      </View>
      <View style={styles.nav}>
        <Pressable onPress={() => setScreen("home")} style={[styles.navItem, screen === "home" && styles.navSelected]}>
          <Text style={[styles.navText, screen === "home" && styles.navTextSelected]}>Home</Text>
        </Pressable>
        <Pressable onPress={() => setScreen("products")} style={[styles.navItem, screen === "products" && styles.navSelected]}>
          <Text style={[styles.navText, screen === "products" && styles.navTextSelected]}>Inventory</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        {screen === "home"
          ? <HomeScreen onNavigate={setScreen} user={user} />
          : <ProductsScreen user={user} />}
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
  brandAccent: { color: colors.accent },
  role: { color: colors.muted, fontSize: 8, fontWeight: "700", letterSpacing: 1, marginTop: 3 },
  signOut: { minHeight: 38, justifyContent: "center", paddingHorizontal: 6 },
  signOutText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  nav: { borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", gap: 24, paddingHorizontal: 20 },
  navItem: { borderBottomColor: "transparent", borderBottomWidth: 2, paddingBottom: 12, paddingTop: 13 },
  navSelected: { borderBottomColor: colors.accent },
  navText: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  navTextSelected: { color: colors.accent },
  body: { flex: 1 },
});
