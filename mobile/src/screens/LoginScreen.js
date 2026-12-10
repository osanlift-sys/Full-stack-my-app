import { useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";
import homeHeroImage from "../../assets/home-hero.png";

export default function LoginScreen({ onNavigate }) {
  const { signIn, sessionExpired, restoreError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await signIn(normalizedEmail, password);
    } catch (signInError) {
      if (signInError.code === "ACCOUNT_NOT_ACTIVE") {
        setError("This account is pending approval or inactive. Contact your administrator.");
      } else if (signInError.code === "ACCOUNT_NOT_APPROVED") {
        setError("Your employee account is awaiting administrator approval.");
      } else if (signInError.code === "ACCOUNT_PENDING") {
        setError(signInError.message);
      } else {
        setError(signInError.message || "Unable to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ImageBackground imageStyle={styles.loginImage} source={homeHeroImage} style={styles.loginHero}>
          <Text style={styles.eyebrow}>OSAN LIFT MANAGEMENT</Text>
          <Text style={styles.title}>Smart Lift{"\n"}Better Tomorrow</Text>
          <Text style={styles.subtitle}>Sign in to your company workspace.</Text>
        </ImageBackground>

        {sessionExpired ? (
          <Text style={styles.notice}>Your session expired. Sign in again to continue.</Text>
        ) : null}
        {restoreError ? <Text style={styles.notice}>{restoreError}</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="name@company.com"
          placeholderTextColor={colors.muted}
          returnKeyType="next"
          style={styles.input}
          value={email}
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          autoCapitalize="none"
          onChangeText={setPassword}
          onSubmitEditing={submit}
          placeholder="Your password"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={styles.input}
          value={password}
        />
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={submit}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, loading && styles.disabled]}
        >
          {loading
            ? <ActivityIndicator color={colors.background} />
            : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>
        <View style={styles.authLinks}>
          <Pressable onPress={() => onNavigate("signup")}><Text style={styles.link}>Create account</Text></Pressable>
          <Pressable onPress={() => onNavigate("verify-email")}><Text style={styles.link}>Verify email</Text></Pressable>
          <Pressable onPress={() => onNavigate("password-reset")}><Text style={styles.link}>Forgot password?</Text></Pressable>
          <Pressable onPress={() => onNavigate("services")}><Text style={styles.link}>Our services</Text></Pressable>
        </View>
        <Text style={styles.footer}>Secure access to your shared business data</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 28, paddingTop: 64 },
  loginHero: { backgroundColor: colors.nav, borderRadius: 18, justifyContent: "flex-end", marginBottom: 24, minHeight: 220, overflow: "hidden", padding: 20 },
  loginImage: { opacity: 0.92, resizeMode: "cover" },
  eyebrow: { color: "#d7e8ff", fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: "#ffffff", fontSize: 30, fontWeight: "900", marginTop: 10 },
  subtitle: { color: "#e0eafd", fontSize: 13, marginTop: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700", marginBottom: 8, marginTop: 18 },
  input: {
    backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12,
    borderWidth: 1, color: colors.text, fontSize: 16, minHeight: 52, paddingHorizontal: 15,
  },
  button: {
    alignItems: "center", backgroundColor: colors.brandAccent, borderRadius: 24,
    justifyContent: "center", marginTop: 26, minHeight: 52,
  },
  buttonPressed: { opacity: 0.84 },
  buttonText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  authLinks: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 16 },
  link: { color: colors.brandAccent, fontSize: 11, fontWeight: "700", paddingHorizontal: 7, paddingVertical: 5 },
  error: {
    backgroundColor: "#3b2026", borderColor: "#70343e", borderRadius: 10,
    borderWidth: 1, color: "#ffc4c4", lineHeight: 20, marginBottom: 8, padding: 12,
  },
  notice: { color: colors.warning, lineHeight: 20, marginBottom: 8 },
  footer: { color: colors.muted, fontSize: 12, marginTop: 28, textAlign: "center" },
});
