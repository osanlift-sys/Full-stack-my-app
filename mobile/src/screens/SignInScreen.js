import { useState } from "react";
import {
  ActivityIndicator,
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

export default function SignInScreen() {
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
      setError(signInError.message || "Unable to sign in. Please try again.");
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
        <View style={styles.brand}>
          <Text style={styles.eyebrow}>OSAN LIFT MANAGEMENT</Text>
          <Text style={styles.title}>Osan Lift</Text>
          <Text style={styles.subtitle}>Sign in to your company workspace.</Text>
        </View>
        {sessionExpired ? <Text style={styles.notice}>Your session expired. Sign in again to continue.</Text> : null}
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
          returnKeyType="done"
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
            ? <ActivityIndicator color="#ffffff" />
            : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 28 },
  brand: { backgroundColor: colors.navy, borderRadius: 18, marginBottom: 24, padding: 22 },
  eyebrow: { color: "#d7e8ff", fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: "#ffffff", fontSize: 30, fontWeight: "900", marginTop: 10 },
  subtitle: { color: "#e0eafd", fontSize: 13, marginTop: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700", marginBottom: 8, marginTop: 18 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 15,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: 24,
    justifyContent: "center",
    marginTop: 26,
    minHeight: 52,
  },
  buttonPressed: { opacity: 0.84 },
  buttonText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  error: {
    backgroundColor: "#fde2e2",
    borderColor: colors.danger,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.danger,
    lineHeight: 20,
    marginBottom: 8,
    padding: 12,
  },
  notice: { color: colors.warning, lineHeight: 20, marginBottom: 8 },
});
